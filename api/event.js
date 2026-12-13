const fs=require('node:fs'),path=require('node:path');
const {getCatalog,offset}=require('../lib/events');
const {ended,active}=require('../lib/archive');
const {seriesOf}=require('../lib/series');
const {esc,ld,SITE,safeURL}=require('../lib/render');
function shell(title,description,url,body,graph=[],image=SITE+'art/share.png'){
 const template=fs.readFileSync(path.join(__dirname,'../page.html'),'utf8');
 const header=template.match(/<header class="top">[\s\S]*?<\/header>/)[0].replace(/href="#/g,'href="/#');
 const footer=template.match(/<footer class="footer">[\s\S]*?<\/footer>/)[0];
 const head=template.slice(template.indexOf('<head>')+6,template.indexOf('</head>')).replace(/<title>[\s\S]*?<\/title>/,'').replace(/<meta (?:name="(?:description|twitter:[^"]+)"|property="og:[^"]+")[^>]*>/g,'').replace(/<link rel="canonical"[^>]*>/,'').replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g,'');
 return `<!doctype html><html lang="en"><head>${head}<title>${esc(title)}</title><meta name="description" content="${esc(description)}"><link rel="canonical" href="${esc(url)}"><meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:url" content="${esc(url)}"><meta property="og:image" content="${esc(image)}"><meta name="twitter:card" content="summary_large_image"><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':graph}).replace(/</g,'\\u003c')}</script></head><body><a class="skip" href="#main">Skip to content</a>${header}<main id="main">${body}</main>${footer}</body></html>`;
}
function renderEvent(e,records,now){
 const s=seriesOf(e.title),past=ended(e,now),cancelled=e.status==='CANCELLED';
 const date=new Date(e.start+offset(e.start));
 const day=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',weekday:'long',month:'long',day:'numeric',year:'numeric'}).format(date);
 const time=new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'numeric',minute:'2-digit'}).format(date);
 const image=SITE+'art/'+(s?.cover||'share.png'),url=SITE+'events/'+e.slug;
 const next=records.find(x=>x.slug!==e.slug&&!x.unconfirmed&&active(x,now)&&s&&seriesOf(x.title)?.slug===s.slug);
 const status=cancelled?'Cancelled':past?'Past event':e.unconfirmed?'Check with organizer':e.previousStart?'Rescheduled':'Upcoming';
 const title=`${e.title} · ${day}`;
 const schema={...ld(e),url,'@id':url+'#event',eventStatus:'https://schema.org/'+(cancelled?'EventCancelled':e.previousStart?'EventRescheduled':'EventScheduled'),...(e.previousStart?{previousStartDate:e.previousStart+':00'+offset(e.previousStart)}:{})};
 const action=past||cancelled?`<a class="btn pink large" href="${next?'/events/'+esc(next.slug):s?'/'+s.slug:'/#events'}">${next?'See the next meetup':'See upcoming meetups'} →</a>`:`<a class="btn pink large" data-track="rsvp_event_detail" href="${esc(safeURL(e.url))}">RSVP on ${/luma\.com|lu\.ma/.test(e.url||'')?'Luma':'Meetup'} ↗</a>`;
 const map=s?.mapUrl||e.mapUrl||'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.location||'Miami');
 return shell(title,`${e.title} in Miami on ${day}. ${e.location||'Venue to be announced'}. ${status}.`,url,`<section class="series-hero wrap series-detail"><a class="series-back" href="${past?'/past-events':'/#events'}">← ${past?'Past events':'All events'}</a><div class="series-intro"><figure class="series-cover"><img src="${image}" width="960" height="540" alt="${esc(e.title)} event artwork" fetchpriority="high"></figure><div class="series-summary"><p class="eyebrow">${status}${e.organizer?' · '+esc(e.organizer):''}</p><h1>${esc(e.title)}</h1><dl class="series-facts"><div><dt>When</dt><dd>${esc(day)}<small>${time} Eastern</small></dd></div><div><dt>Where</dt><dd>${e.location?`<a href="${esc(map)}">${esc(e.location.split(',')[0])} ↗</a><small>${esc(e.location.split(',').slice(1).join(',').trim())}</small>`:'Venue to be announced'}</dd></div></dl>${e.previousStart?`<p>Moved from ${esc(e.previousStart.slice(0,10))}. Check the organizer’s listing for updates.</p>`:''}<div class="series-actions">${action}</div>${!past&&!cancelled?'<p class="series-welcome">Check the organizer’s listing for the latest details.</p>':''}${s?`<p class="series-welcome"><a href="/${s.slug}">About ${esc(s.name)} →</a></p>`:''}</div></div></section>${s?`<section class="series-about"><div class="wrap"><p>${esc(s.blurb)}</p></div></section>`:''}`,[...(!e.unconfirmed?[schema]:[]),{'@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'Miami Bitcoin Events',item:SITE},{'@type':'ListItem',position:2,name:e.title,item:url}]}],image);
}
module.exports=async(req,res)=>{
 const slug=req.query?.slug;
 const {records,now}=await getCatalog();
 const e=records.find(e=>e.slug===slug);
 if(!e)return res.status(404).send('Event not found');
 res.setHeader('Content-Type','text/html; charset=utf-8');res.setHeader('Cache-Control','s-maxage=300, stale-while-revalidate=600');
 res.status(200).send(renderEvent(e,records,now));
};
module.exports.renderEvent=renderEvent;module.exports.shell=shell;
