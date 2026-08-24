const locks=new Map();
async function acquire(key,owner,timeout=30000){const start=Date.now();while(locks.has(key)&&locks.get(key)!==owner){if(Date.now()-start>=timeout) throw new Error('MUTEX_ACQUIRE_TIMEOUT');await new Promise(r=>setTimeout(r,25));}locks.set(key,owner);return true;}
function release(key,owner){if(locks.get(key)!==owner) throw new Error('MUTEX_NOT_OWNER');locks.delete(key);}
async function withMutex(key,owner,fn){await acquire(key,owner);try{return await fn()}finally{release(key,owner)}}
module.exports={acquire,release,withMutex,locks};
