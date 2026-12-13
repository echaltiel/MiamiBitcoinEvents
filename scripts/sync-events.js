const fs=require('node:fs');
const {fetchEvents,nowLocal}=require('../lib/events');
const {saved,merge}=require('../lib/archive');
(async()=>{
 const result=await fetchEvents({includePast:true});
 if(!result)throw Error('All feeds failed; preserved saved events');
 const records=merge(saved,result.upcoming,nowLocal());
 fs.writeFileSync('data/events.json',JSON.stringify(records,null,2)+'\n');
 console.log(`Saved ${records.length} event occurrences; ${result.sources} feeds available`);
})().catch(e=>{console.error(e);process.exitCode=1});
