const test=require('node:test'),assert=require('node:assert/strict');
const {parse,toLocal,offset,getEvents}=require('../lib/events');
const {ticket,ld}=require('../lib/render');
const feed=(title,date='20991215T130000Z',url='https://luma.com/example')=>`BEGIN:VCALENDAR\nBEGIN:VEVENT\nDTSTART:${date}\nSUMMARY:${title}\nURL:${url}\nEND:VEVENT\nEND:VCALENDAR`;
test('UTC, daylight saving, and explicit foreign timezones normalize to Miami',()=>{
 assert.equal(toLocal('', '20261215T130000Z'),'2026-12-15T08:00');
 assert.equal(toLocal('', '20260715T120000Z'),'2026-07-15T08:00');
 assert.equal(toLocal('DTSTART;TZID=America/Los_Angeles','20261215T080000'),'2026-12-15T11:00');
 assert.equal(offset('2026-12-15T08:00'),'-05:00');assert.equal(offset('2026-07-15T08:00'),'-04:00');
});
test('unfolding, escaped titles, and cancellations',()=>{
 const input=feed('Coffee\\, Bitcoin\n and friends')+feed('Cancelled').replace('END:VEVENT','STATUS:CANCELLED\nEND:VEVENT');
 const events=parse(input);assert.equal(events.length,1);assert.equal(events[0].title,'Coffee, Bitcoinand friends');
});
test('Meetup determines the list; matching Luma links are preferred',async()=>{
 const old=global.fetch;global.fetch=async u=>({ok:true,text:async()=>u.includes('meetup')?feed('Timechain Tuesdays','20991215T130000Z','https://www.meetup.com/example'):u.includes('Twl5')?feed('Timechain Tuesdays'):feed('Unrelated event')});
 try{const data=await getEvents();assert.equal(data.events.length,1);assert.equal(data.events[0].url,'https://luma.com/example');}finally{global.fetch=old;}
});
test('Grove remains available when both primary feeds fail',async()=>{
 const old=global.fetch;global.fetch=async u=>{if(!u.includes('2DvN'))throw Error('offline');return{ok:true,text:async()=>feed('₿uilder Miami')};};
 try{const data=await getEvents();assert.equal(data.events[0].title,'₿uilder Miami');assert.equal(data.sources,1);}finally{global.fetch=old;}
});
test('HTML escapes untrusted feed data and rejects executable links',()=>{
 const e={title:'<script>alert(1)</script>',start:'2026-12-15T08:00',url:'javascript:alert(1)',location:'<b>Miami</b>'};
 const html=ticket(e);assert.ok(!html.includes('<script>'));assert.ok(!html.includes('javascript:'));assert.ok(html.includes('&lt;b&gt;'));
});
test('Grove metadata uses Grove as organizer and does not invent offers',()=>{
 const data=ld({title:'₿uilder Miami',start:'2026-12-16T18:30',url:'https://luma.com/example',location:'400 NW 26th St, Miami'});
 assert.equal(data.organizer.name,'Bitcoin Grove');assert.equal(data.offers,undefined);
});
test('cross-listed Timechain events retain Grove host in feed, card and structured data',async()=>{
 const old=global.fetch;global.fetch=async u=>({ok:true,text:async()=>u.includes('meetup')?feed('Timechain Tuesdays - Coffee & Bitcoin','20991215T130000Z','https://www.meetup.com/example'):'BEGIN:VCALENDAR\nEND:VCALENDAR'});
 try{const e=(await getEvents()).events[0];assert.equal(e.organizer,'Bitcoin Grove');assert.equal(e.location,'Raposa Coffee Wynwood, 400 NW 26th St, Miami');assert.equal(e.mapUrl,'https://maps.app.goo.gl/AvzxZa7RnayVnaFX8?g_st=ic');assert.match(ticket(e),/org-grove/);assert.match(ticket(e),/Hosted by<\/small>Bitcoin Grove/);assert.equal(ld(e).organizer.name,'Bitcoin Grove');}finally{global.fetch=old;}
});
test('unrelated simultaneous events cannot replace the RSVP link',async()=>{
 const old=global.fetch;global.fetch=async u=>({ok:true,text:async()=>u.includes('meetup')?feed('Community gathering','20991215T130000Z','https://www.meetup.com/original'):u.includes('2DvN')?feed('Different gathering'):'BEGIN:VCALENDAR\nEND:VCALENDAR'});
 try{const e=(await getEvents()).events[0];assert.equal(e.url,'https://www.meetup.com/original');assert.equal(e.organizer,null);assert.equal(ld(e).organizer,undefined);assert.ok(!ticket(e).includes('Hosted by'));}finally{global.fetch=old;}
});
test('generic coffee and happy-hour events are not assigned to known series',()=>{
 const {seriesOf}=require('../lib/series');assert.equal(seriesOf('Coffee with a new group'),undefined);assert.equal(seriesOf('Unrelated happy hour'),undefined);
 assert.equal(seriesOf('South Beach Miami Bitcoin Happy Hour').organizer,'Miami Bitcoin Events');
});
test('Timechain cards use the supplied map pin without changing the feed venue or RSVP',()=>{
 const e={title:'Timechain Tuesdays',start:'2026-12-15T08:00',location:'Original venue',url:'https://www.meetup.com/original'};
 const html=ticket(e);assert.ok(html.includes('href="https://maps.app.goo.gl/AvzxZa7RnayVnaFX8?g_st=ic"'));assert.ok(html.includes('Original venue'));assert.ok(html.includes('href="https://www.meetup.com/original"'));
});
