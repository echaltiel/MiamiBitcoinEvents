const crypto = require('node:crypto');
const saved = require('../data/events.json');
const key = e => (e.identities || [e.uid || e.url || `${e.title}:${e.start}`]).filter(Boolean);
const same = (a,b) => key(a).some(k=>key(b).includes(k));
const slugFor = e => `${e.title.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,65)}-${e.start.slice(0,10)}-${crypto.createHash('sha256').update(key(e)[0]).digest('hex').slice(0,10)}`;
function merge(records, incoming, now) {
 const out=records.map(e=>({...e}));
 for(const event of incoming){
  const at=out.findIndex(e=>same(e,event));
  const old=at<0?null:out[at];
  const next={...old,...event,identities:[...new Set([...key(old||event),...key(event)])],slug:old?.slug||slugFor(event),firstSeen:old?.firstSeen||now,lastSeen:now};
  if(old&&old.start!==event.start)next.previousStart=old.previousStart||old.start;
  if(at<0)out.push(next);else out[at]=next;
 }
 return out.sort((a,b)=>a.start.localeCompare(b.start));
}
const ended=(e,now)=>(e.end||`${e.start.slice(0,10)}T23:59`)<now;
const active=(e,now)=>e.status!=='CANCELLED'&&!ended(e,now);
module.exports={merge,ended,active,slugFor,saved};
