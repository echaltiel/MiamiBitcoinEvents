const { offset } = require('./events');
const { seriesOf } = require('./series');
const LUMA = 'https://luma.com/miamibitcoinevents';
const SITE = 'https://miamibitcoinevents.com/';
const MONTH = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const MON = MONTH.map(m=>m.slice(0,3));
const esc = s => String(s ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const safeURL = u => {try {const v=new URL(u);return v.protocol==='https:'?v.href:LUMA;}catch{return LUMA;}};
const fmt = st => {
 const [y,m,d]=st.slice(0,10).split('-').map(Number),[h,mi]=st.slice(11,16).split(':').map(Number);
 return {m:MON[m-1],d,wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(Date.UTC(y,m-1,d)).getUTCDay()],t:`${h%12||12}${mi?':'+String(mi).padStart(2,'0'):''} ${h<12?'AM':'PM'}`};
};
const organizer = e => /bitdevs|socratic|uilder miami/i.test(e.title)?'Bitcoin Grove':'Miami Bitcoin Events';
const ticket = e => {
 const f=fmt(e.start),s=seriesOf(e.title),u=safeURL(e.url),lu=/^https:\/\/(luma\.com|lu\.ma)\//.test(u);
 const icon=s?.key==='am'?'coffee':s?.key==='hh'?'cheers':s?.slug==='builder-miami'?'build':s?.key==='dev'?'code':null;return `<article class="ev ${s?.key||''} ${s?(s.key==='dev'?'org-grove':'org-miami'):''}" data-start="${esc(e.start)}" data-end="${esc(e.end||e.start)}"><div class="eh"><span class="event-date"><span class="dn">${f.d}</span><span class="dm"><b>${f.m.toUpperCase()}</b>${f.wd}</span></span>${icon?`<img class="event-sprite" src="/art/event-${icon}.webp" width="48" height="48" alt="" aria-hidden="true">`:'<span aria-hidden="true"></span>'}<span class="er"><time datetime="${e.start+offset(e.start)}">${f.t}</time></span></div><div class="eb"><div class="event-meta"><span>${esc(s?.area||'Miami')}</span><span>${esc(organizer(e))}</span></div><h3>${s?`<a href="/${s.slug}">${esc(e.title.replace(/\s+-\s+/,': '))}</a>`:esc(e.title)}</h3><p class="el">${esc(e.location||'See event page for location')}</p><div class="card-links"><a class="btn ${lu?'pink':''}" data-track="rsvp_${s?.slug||'event'}" href="${esc(u)}">RSVP on ${lu?'Luma':'Meetup'}</a>${e.location?`<a class="map-link" href="https://www.google.com/maps/search/?api=1&amp;query=${encodeURIComponent(e.location)}" aria-label="Map for ${esc(e.title)}">Map</a>`:''}</div></div></article>`;
};
const ld = e => {
 const s=seriesOf(e.title),org=organizer(e);
 return {'@type':'Event',name:e.title,startDate:e.start+':00'+offset(e.start),...(e.end?{endDate:e.end+':00'+offset(e.end)}:{}),eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',location:{'@type':'Place',name:(e.location||'Miami').split(',')[0],address:{'@type':'PostalAddress',streetAddress:e.location||'Miami',addressLocality:/beach/i.test(e.location||'')?'Miami Beach':'Miami',addressRegion:'FL',addressCountry:'US'}},organizer:{'@type':'Organization',name:org,url:org==='Bitcoin Grove'?'https://luma.com/bitcoingrove':SITE},url:safeURL(e.url),...(s?{isAccessibleForFree:true}:{}),image:[SITE+(s?.key==='hh'?'art/happy-hour.webp':'art/share.png')],description:s?s.blurb:`${e.title}: an in-person event in Miami.`};
};
module.exports={LUMA,SITE,MONTH,esc,fmt,ticket,ld,organizer,safeURL};
