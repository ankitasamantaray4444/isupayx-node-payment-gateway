const transitions={created:['processing','failed'],processing:['authorized','failed'],authorized:['captured','failed'],captured:['settled','refunded','disputed'],settled:['refunded','disputed'],failed:[],refunded:[],disputed:[]};
function canTransition(from,to){return (transitions[from]||[]).includes(to)}
function transition(txn,to){if(!canTransition(txn.status,to)) throw new Error('INVALID_STATE_TRANSITION');txn.status=to;return txn}
module.exports={transitions,canTransition,transition};
