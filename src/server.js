const express=require('express');
const {schema,entity,business,compliance,risk,ValidationError}=require('./validation');
const {saveTransaction,getByIdempotency,saveIdempotency,uuid}=require('./store');
const {publish}=require('./events');
const {withMutex}=require('./mutex');
const app=express(); app.use(express.json());
app.get('/health',(req,res)=>res.json({status:'ok'}));
app.post('/api/v1/transactions',async(req,res)=>{
  const idem=req.header('Idempotency-Key');
  const apiKey=req.header('X-Api-Key');
  try{
    if(!apiKey) throw new ValidationError('ENTITY_MERCHANT_NOT_FOUND','entity','X-Api-Key is required');
    const body={...req.body,__apiKey:apiKey}; schema(body,{'idempotency-key':idem});
    const existing=getByIdempotency(`${apiKey}:${idem}`); if(existing) return res.status(200).json({data:existing,idempotent:true});
    const ctx=entity(body); business(body,ctx); const complianceResult=compliance(body); const riskResult=risk(body);
    const owner=uuid();
    const txn=await withMutex(`mutex:merchant_balance:${ctx.merchant.merchant_id}`,owner,async()=>{
      const t={transaction_id:uuid(),merchant_id:ctx.merchant.merchant_id,payment_method:ctx.pm.method_id,amount:body.amount,currency:body.currency,reference_id:body.reference_id,status:riskResult.review?'processing':'authorized',customer_email:body.customer?.email||null,customer_phone:body.customer?.phone||null,reporting_flag:complianceResult.reporting_flag,risk_score:riskResult.score,created_at:Date.now()};
      saveTransaction(t); saveIdempotency(`${apiKey}:${idem}`,t); return t;
    });
    publish('transaction.initiated',{txn_id:txn.transaction_id,merchant_id:txn.merchant_id,amount:txn.amount},txn.transaction_id);
    publish('transaction.processing',{txn_id:txn.transaction_id,validation_result:'passed'},txn.transaction_id);
    if(txn.status==='authorized') publish('transaction.authorized',{txn_id:txn.transaction_id,auth_code:`AUTH-${txn.transaction_id.slice(0,8)}`},txn.transaction_id);
    return res.status(201).json({data:txn});
  }catch(err){if(err instanceof ValidationError)return res.status(400).json({error:{code:err.code,layer:err.layer,message:err.message}});console.error(err);return res.status(500).json({error:{code:'INTERNAL_ERROR',message:err.message}})}
});
app.get('/api/v1/events',(req,res)=>res.json({events:require('./store').events}));
app.get('/api/v1/dlq',(req,res)=>res.json({events:require('./store').dlq}));
if(require.main===module) app.listen(process.env.PORT||8000,()=>console.log(`iSupayX Node API running on http://localhost:${process.env.PORT||8000}`));
module.exports=app;
