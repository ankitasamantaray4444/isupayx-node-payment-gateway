const {paymentMethods,merchantMethods,findMerchantByApiKey,findRecentDuplicate,totals}=require('./store');
class ValidationError extends Error { constructor(code,layer,message){super(message);this.code=code;this.layer=layer;} }
function fail(code,layer,message){throw new ValidationError(code,layer,message)}
function schema(body, headers){
  if(!body || typeof body!=='object') fail('SCHEMA_INVALID_TYPE','schema','JSON object required');
  for(const f of ['merchant_id','amount','currency','payment_method','reference_id']) if(body[f]===undefined) fail('SCHEMA_MISSING_FIELD','schema',`${f} is required`);
  if(typeof body.merchant_id!=='string'||typeof body.payment_method!=='string'||typeof body.currency!=='string'||typeof body.reference_id!=='string') fail('SCHEMA_INVALID_TYPE','schema','invalid field type');
  if(typeof body.amount!=='number') fail('SCHEMA_INVALID_TYPE','schema','amount must be numeric');
  if(!Number.isFinite(body.amount)||body.amount<=0||Math.round(body.amount*100)!==body.amount*100) fail('SCHEMA_INVALID_AMOUNT','schema','amount must be positive with max 2 decimals');
  if(!/^[A-Z]{3}$/.test(body.currency)) fail('SCHEMA_INVALID_ENUM','schema','currency must be ISO 4217');
  if(body.reference_id.length>128) fail('SCHEMA_VALUE_TOO_LONG','schema','reference_id max 128 chars');
  if(!headers['idempotency-key']) fail('SCHEMA_MISSING_FIELD','schema','Idempotency-Key is required');
  if(body.customer?.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(body.customer.email)) fail('SCHEMA_INVALID_FORMAT','schema','invalid email');
  if(body.customer?.phone && !/^\+?[1-9]\d{7,14}$/.test(body.customer.phone)) fail('SCHEMA_INVALID_FORMAT','schema','invalid phone');
}
function entity(body){
  const merchant=findMerchantByApiKey(body.__apiKey);
  if(!merchant || merchant.merchant_id!==body.merchant_id) fail('ENTITY_MERCHANT_NOT_FOUND','entity','merchant not found');
  if(!merchant.is_active || merchant.onboarding_status!=='activated') fail('ENTITY_MERCHANT_INACTIVE','entity','merchant inactive');
  if(!['approved','verified'].includes(merchant.kyc_status)) fail('ENTITY_MERCHANT_KYC_INVALID','entity','KYC not approved');
  const pm=paymentMethods.get(body.payment_method);
  if(!pm) fail('ENTITY_PAYMENT_METHOD_NOT_FOUND','entity','payment method not found');
  if(!pm.is_active) fail('ENTITY_PAYMENT_METHOD_INACTIVE','entity','payment method inactive');
  const mm=merchantMethods.get(`${merchant.merchant_id}:${pm.method_id}`);
  if(!mm || !mm.is_enabled) fail('ENTITY_MERCHANT_METHOD_INACTIVE','entity','payment method disabled for merchant');
  return {merchant,pm,mm};
}
function business(body,ctx){
  const {merchant,pm,mm}=ctx;
  const min=Math.max(pm.min_amount,mm.min_override??0), max=Math.min(pm.max_amount,mm.max_override??Infinity);
  if(body.amount<min) fail('RULE_AMOUNT_BELOW_MIN','business','amount below minimum');
  if(body.amount>max || body.amount>merchant.per_transaction_limit) fail('RULE_AMOUNT_ABOVE_MAX','business','amount above allowed maximum');
  const t=totals(merchant.merchant_id);
  if(t.daily+body.amount>merchant.daily_transaction_limit) fail('RULE_DAILY_VOLUME_EXCEEDED','business','daily limit exceeded');
  if(t.monthly+body.amount>merchant.monthly_transaction_limit) fail('RULE_MONTHLY_VOLUME_EXCEEDED','business','monthly limit exceeded');
  if(findRecentDuplicate(merchant.merchant_id,body.reference_id)) fail('RULE_DUPLICATE_REFERENCE','business','duplicate reference in 24h');
  if(body.payment_method==='upi' && body.currency!=='INR') fail('RULE_CURRENCY_MISMATCH','business','UPI only supports INR');
}
function compliance(body){
  if(body.ip_country && !['IN','India'].includes(body.ip_country)) fail('COMPLIANCE_GEO_RESTRICTED','compliance','restricted geography');
  const hour=new Date().toLocaleString('en-IN',{timeZone:'Asia/Kolkata',hour:'2-digit',hour12:false});
  const h=Number(hour); if(body.payment_method==='upi' && h===2 && new Date().getMinutes()<30) fail('COMPLIANCE_TIME_RESTRICTED','compliance','outside allowed hours');
  return {reporting_flag:body.amount>200000};
}
function risk(body){
  const score=Number(body.risk_score??0);
  if(score>0.85) fail('RISK_FRAUD_DETECTED','risk','fraud risk too high');
  if(score>=0.60) return {review:true,score};
  return {review:false,score};
}
module.exports={ValidationError,schema,entity,business,compliance,risk};
