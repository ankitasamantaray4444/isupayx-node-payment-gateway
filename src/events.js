const {events,dlq,uuid}=require('./store');
function envelope(event_type,data,correlation_id){return {event_id:uuid(),event_type,version:'1.0',timestamp:new Date().toISOString(),source:'isupayx-node',correlation_id,causation_id:null,data,metadata:{actor:'system'}}}
function publish(event_type,data,correlation_id){const e=envelope(event_type,data,correlation_id);events.push(e);return e}
function processWithRetry(event,handler){const delays=[1000,5000,30000];let last;for(let i=0;i<3;i++){try{return handler(event)}catch(err){last=err;}}dlq.push({...event,failed_attempts:3,last_error:last?.message});return {dlq:true};}
module.exports={publish,processWithRetry};
