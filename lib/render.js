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
const organizer = e => e.organizer || seriesOf(e.title)?.organizer || null;
const ticket = e => {
 const f=fmt(e.start),s=seriesOf(e.title),u=safeURL(e.url),lu=/^https:\/\/(luma\.com|lu\.ma)\//.test(u);
 const title=esc(s?.short||e.title);
 const icon=s?.key==='am'?'coffee':s?.key==='hh'?'cheers':s?.slug==='builder-miami'?'build':s?.key==='dev'?'code':null;return `<article class="ev ${s?.key||''} ${organizer(e)==='Bitcoin Grove'?'org-grove':organizer(e)==='Miami Bitcoin Events'?'org-miami':''}" data-start="${esc(e.start)}" data-end="${esc(e.end||e.start)}"><div class="eh"><span class="event-date"><span class="dn">${f.d}</span><span class="dm"><b>${f.m.toUpperCase()}</b>${f.wd}</span></span>${icon?`<img class="event-sprite" src="/art/event-${icon}.webp" width="48" height="48" alt="" aria-hidden="true">`:'<span aria-hidden="true"></span>'}<span class="er"><time datetime="${e.start+offset(e.start)}">${f.t}</time></span></div><div class="eb"><h3><a class="event-detail-link" href="${e.detailUrl?esc(e.detailUrl):s?'/'+s.slug:esc(u)}">${title}</a></h3><p class="el">${e.location?`<a class="event-place" href="${esc(s?.mapUrl || e.mapUrl || ('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.location)))}" aria-label="Open map: ${esc(e.location)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>${esc(e.location.split(',')[0])}${s?.area?`<small>${esc(s.area)}</small>`:''}</span><svg class="event-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></a>`:'Location soon'}</p><div class="card-links"><span class="event-host">${organizer(e)?`<small>Hosted by</small>${esc(organizer(e))}`:''}</span><a class="btn ${lu?'pink':''}" data-track="rsvp_${s?.slug||'event'}" href="${esc(u)}" aria-label="RSVP for ${title} on ${lu?'Luma':'Meetup'}">RSVP <svg class="event-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></a></div></div></article>`;
};
const ld = e => {
 const s=seriesOf(e.title),org=organizer(e);
 return {'@type':'Event',name:e.title,startDate:e.start+':00'+offset(e.start),...(e.end?{endDate:e.end+':00'+offset(e.end)}:{}),eventStatus:'https://schema.org/EventScheduled',eventAttendanceMode:'https://schema.org/OfflineEventAttendanceMode',location:{'@type':'Place',name:(e.location||'Miami').split(',')[0],address:{'@type':'PostalAddress',streetAddress:e.location||'Miami',addressLocality:/beach/i.test(e.location||'')?'Miami Beach':'Miami',addressRegion:'FL',addressCountry:'US'}},...(org?{organizer:{'@type':'Organization',name:org,...(org==='Bitcoin Grove'?{url:'https://luma.com/bitcoingrove'}:org==='Miami Bitcoin Events'?{url:SITE}:{})}}:{}),url:safeURL(e.url),...(s?{isAccessibleForFree:true}:{}),image:[SITE+(s?.cover?'art/'+s.cover:'art/share.png')],description:s?s.blurb:`${e.title}: an in-person event in Miami.`};
};
module.exports={LUMA,SITE,MONTH,esc,fmt,ticket,ld,organizer,safeURL};
