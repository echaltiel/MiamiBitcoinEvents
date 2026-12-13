const {getCatalog}=require('../lib/events');
const {ended}=require('../lib/archive');
const {shell}=require('./event');
const {esc,SITE}=require('../lib/render');
module.exports=async(req,res)=>{
 const {records,now}=await getCatalog();
 const past=records.filter(e=>ended(e,now)).reverse();
 const page=Math.max(1,Math.floor(Number(req.query?.page)||1)),pages=Math.max(1,Math.ceil(past.length/20));
 if(page>pages)return res.status(404).send('Archive page not found');
 const items=past.slice((page-1)*20,page*20);
 const body=`<section class="section wrap"><a href="/#events">← Upcoming events</a><h1>Past events</h1>${items.length?`<ul class="archive-list">${items.map(e=>`<li><a href="/events/${esc(e.slug)}"><time>${esc(e.start.slice(0,10))}</time><strong>${esc(e.title)}</strong><span>${esc(e.organizer||'')}${e.status==='CANCELLED'?' · Cancelled':''} →</span></a></li>`).join('')}</ul>`:'<p>Our event history starts here. Completed meetups will appear automatically.</p>'}<nav aria-label="Archive pages">${page>1?`<a href="/past-events${page>2?'?page='+(page-1):''}">← Newer</a>`:''}${page<pages?`<a href="/past-events?page=${page+1}">Older →</a>`:''}</nav></section>`;
 res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','s-maxage=300');res.status(200).send(shell('Past Bitcoin Events in Miami', 'Explore past Miami Bitcoin meetups and find the next gathering.',SITE+'past-events'+(page>1?'?page='+page:''),body));
};
