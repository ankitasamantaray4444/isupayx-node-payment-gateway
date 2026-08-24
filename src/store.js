const crypto = require('crypto');

const paymentMethods = new Map([
  ['upi', {method_id:'upi', name:'UPI', min_amount:1, max_amount:200000, processing_fee_percent:0, is_active:true}],
  ['credit_card', {method_id:'credit_card', name:'Credit Card', min_amount:100, max_amount:500000, processing_fee_percent:2.5, is_active:true}],
  ['debit_card', {method_id:'debit_card', name:'Debit Card', min_amount:100, max_amount:200000, processing_fee_percent:1.8, is_active:true}],
  ['netbanking', {method_id:'netbanking', name:'Net Banking', min_amount:10, max_amount:1000000, processing_fee_percent:1.2, is_active:true}],
  ['wallet', {method_id:'wallet', name:'Digital Wallet', min_amount:10, max_amount:100000, processing_fee_percent:1.5, is_active:true}]
]);

const merchants = new Map();
function addMerchant(m){ merchants.set(m.merchant_id, m); }
addMerchant({merchant_id:'test_merchant_001', api_key:'test_key_merchant_001', name:'Active Test Merchant', onboarding_status:'activated', kyc_status:'approved', daily_transaction_limit:1000000, monthly_transaction_limit:30000000, per_transaction_limit:500000, is_active:true});
addMerchant({merchant_id:'test_merchant_002', api_key:'test_key_merchant_002', name:'Active Merchant #2', onboarding_status:'activated', kyc_status:'verified', daily_transaction_limit:500000, monthly_transaction_limit:15000000, per_transaction_limit:200000, is_active:true});
addMerchant({merchant_id:'inactive_merchant', api_key:'test_key_inactive_merchant', name:'Inactive Test Merchant', onboarding_status:'review', kyc_status:'approved', daily_transaction_limit:100000, monthly_transaction_limit:3000000, per_transaction_limit:50000, is_active:false});
addMerchant({merchant_id:'pending_kyc_merchant', api_key:'test_key_pending_kyc', name:'Pending KYC Merchant', onboarding_status:'activated', kyc_status:'pending', daily_transaction_limit:50000, monthly_transaction_limit:1500000, per_transaction_limit:10000, is_active:true});
addMerchant({merchant_id:'not_started_kyc', api_key:'test_key_not_started', name:'Not Started KYC', onboarding_status:'activated', kyc_status:'not_started', daily_transaction_limit:10000, monthly_transaction_limit:300000, per_transaction_limit:5000, is_active:true});

const merchantMethods = new Map([
  ['test_merchant_001:upi',{is_enabled:true,min_override:null,max_override:null,priority:1}],
  ['test_merchant_001:credit_card',{is_enabled:true,min_override:null,max_override:null,priority:2}],
  ['test_merchant_001:netbanking',{is_enabled:true,min_override:null,max_override:null,priority:3}],
  ['test_merchant_002:upi',{is_enabled:true,min_override:null,max_override:null,priority:1}]
]);

const transactions = [];
const idempotency = new Map();
const dlq = [];
const events = [];

function findMerchantByApiKey(key){ return [...merchants.values()].find(m => m.api_key === key); }
function findRecentDuplicate(merchant_id, reference_id){
  const cutoff = Date.now() - 24*60*60*1000;
  return transactions.find(t => t.merchant_id===merchant_id && t.reference_id===reference_id && t.created_at>=cutoff);
}
function totals(merchant_id){
  const now=Date.now(), day=now-86400000, month=now-30*86400000;
  return transactions.filter(t=>t.merchant_id===merchant_id && t.created_at>=month && ['processing','authorized','captured','settled'].includes(t.status)).reduce((a,t)=>{a.monthly+=t.amount;if(t.created_at>=day)a.daily+=t.amount;return a},{daily:0,monthly:0});
}
function saveTransaction(t){ transactions.push(t); return t; }
function getByIdempotency(k){ return idempotency.get(k); }
function saveIdempotency(k,t){ idempotency.set(k,t); }
function uuid(){return crypto.randomUUID();}
module.exports={paymentMethods,merchants,merchantMethods,transactions,idempotency,dlq,events,findMerchantByApiKey,findRecentDuplicate,totals,saveTransaction,getByIdempotency,saveIdempotency,uuid};
