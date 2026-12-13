(() => {
 'use strict';
 const menu=document.querySelector('.burger'),links=document.getElementById('navlinks');
 if(menu&&links){
  const setMenu=open=>{menu.setAttribute('aria-expanded',String(open));menu.setAttribute('aria-label',open?'Close menu':'Open menu');links.classList.toggle('open',open);};
  menu.addEventListener('click',()=>setMenu(menu.getAttribute('aria-expanded')!=='true'));
  links.addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false);});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'){setMenu(false);if(links.contains(document.activeElement))menu.focus();}});
  document.addEventListener('click',e=>{if(!e.target.closest('nav'))setMenu(false);});
 }
 const year=document.getElementById('yr');if(year)year.textContent=new Date().getFullYear();
 document.addEventListener('click',e=>{const a=e.target.closest('a[data-track]');if(a&&window.va)window.va('event',{name:a.dataset.track,data:{destination:new URL(a.href).hostname}});});
 document.addEventListener('click',e=>{
  if(e.defaultPrevented||e.target.closest('a,button,input,summary')||window.getSelection()?.toString())return;
  const card=e.target.closest('.ev'),link=card?.querySelector('.event-detail-link');
  if(link){if(e.ctrlKey||e.metaKey)window.open(link.href,'_blank','noopener');else window.location.assign(link.href);}
 });
 const tix=document.getElementById('tix');if(!tix)return;
 const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const url=u=>{try{const v=new URL(u);return v.protocol==='https:'?v.href:'https://luma.com/miamibitcoinevents';}catch{return 'https://luma.com/miamibitcoinevents';}};
 const series=t=>/south beach.*(?:happy hour|bitcoin)|happy hour.*south beach/i.test(t)?{key:'hh',slug:'south-beach-bitcoin-happy-hour',area:'South Beach',name:'South Beach Happy Hour'}:/timechain tuesday/i.test(t)?{key:'am',slug:'timechain-tuesdays',area:'Wynwood',name:'Timechain Tuesdays'}:/bitdevs|socratic/i.test(t)?{key:'dev',slug:'miami-bitdevs',area:'Wynwood',name:'Miami BitDevs'}:/uilder miami/i.test(t)?{key:'dev',slug:'builder-miami',area:'Wynwood',name:'₿uilder Miami'}:null;
 const fmt=st=>{const[y,m,d]=st.slice(0,10).split('-').map(Number),[h,mi]=st.slice(11,16).split(':').map(Number);return{d,m:['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'][m-1],wd:['Sun','Mon','Tue','Wed','Thu','Fri','Sat'][new Date(Date.UTC(y,m-1,d)).getUTCDay()],t:`${h%12||12}${mi?':'+String(mi).padStart(2,'0'):''} ${h<12?'AM':'PM'}`};};
 const now=()=>{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value]));return`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;};
 const card=e=>{const f=fmt(e.start),s=series(e.title),u=url(e.url),lu=/^https:\/\/(luma\.com|lu\.ma)\//.test(u),title=esc(s?.name||e.title);const icon=s?.key==='am'?'coffee':s?.key==='hh'?'cheers':s?.slug==='builder-miami'?'build':s?.key==='dev'?'code':null;return`<article class="ev ${s?.key||''} ${e.organizer==='Bitcoin Grove'?'org-grove':e.organizer==='Miami Bitcoin Events'?'org-miami':''}"><div class="eh"><span class="event-date"><span class="dn">${f.d}</span><span class="dm"><b>${f.m.toUpperCase()}</b>${f.wd}</span></span>${icon?`<img class="event-sprite" src="/art/event-${icon}.webp" width="48" height="48" alt="" aria-hidden="true">`:'<span aria-hidden="true"></span>'}<span class="er">${f.t}</span></div><div class="eb"><h3><a class="event-detail-link" href="${e.detailUrl?esc(e.detailUrl):s?'/'+s.slug:esc(u)}">${title}</a></h3><p class="el">${e.location?`<a class="event-place" href="${esc(e.mapUrl || ('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(e.location)))}" aria-label="Open map: ${esc(e.location)}"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z" fill="none" stroke="currentColor" stroke-width="2"/><circle cx="12" cy="10" r="2.5" fill="none" stroke="currentColor" stroke-width="2"/></svg><span>${esc(e.location.split(',')[0])}${s?.area?`<small>${esc(s.area)}</small>`:''}</span><svg class="event-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></a>`:'Location soon'}</p><div class="card-links"><span class="event-host">${e.organizer?`<small>Hosted by</small>${esc(e.organizer)}`:''}</span><a class="btn ${lu?'pink':''}" data-track="rsvp_${s?.slug||'event'}" href="${esc(u)}" aria-label="RSVP for ${title} on ${lu?'Luma':'Meetup'}">RSVP <svg class="event-arrow" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M5 19 19 5M5 5h14v14" fill="none" stroke="currentColor" stroke-width="2.5"/></svg></a></div></div></article>`;};
 let all=[],filter='month',limit=6;
 const more=document.getElementById('more-events');
 const render=()=>{
  const current=now(),month=current.slice(0,7),[y,m]=month.split('-').map(Number),next=new Date(Date.UTC(y,m,1)).toISOString().slice(0,7);
  const live=all.filter(e=>(e.end||e.start)>=current);
  const selected=live.filter(e=>e.start.startsWith(filter==='month'?month:next));
  tix.innerHTML=selected.length?selected.slice(0,limit).map(card).join(''):'<p class="empty">No dates announced for this selection yet. Check the other month or follow our Luma calendar for announcements.</p>';
  more.hidden=selected.length<=limit;
  document.getElementById('event-count').textContent=selected.length?`${Math.min(limit,selected.length)} of ${selected.length} upcoming events`:'No announced dates';
  const first=live[0],box=document.getElementById('next-events');
  box.innerHTML=first?live.filter(e=>e.start.slice(0,10)===first.start.slice(0,10)).slice(0,2).map(e=>{const f=fmt(e.start);return`<a href="${esc(e.detailUrl||url(e.url))}" data-track="rsvp_next"><span>${f.m} ${f.d} · ${f.t}</span><b>${esc(series(e.title)?.name||e.title)}</b></a>`;}).join(''):'<a href="#events">New dates coming soon</a>';
 };
 more.addEventListener('click',()=>{limit+=6;render();});
 document.querySelectorAll('[data-filter]').forEach(b=>b.addEventListener('click',()=>{filter=b.dataset.filter;limit=6;document.querySelectorAll('[data-filter]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',String(x===b));});render();}));
 const start=data=>{all=data.events||[];document.getElementById('event-toolbar').hidden=false;render();};
 if(window.__EVENTS__)start(window.__EVENTS__);
 else fetch('/api/events').then(r=>{if(!r.ok)throw Error('Feed unavailable');return r.json();}).then(start).catch(()=>{});
})();
