const test=require('node:test'),assert=require('node:assert/strict');
const {merge,active,ended}=require('../lib/archive');
const {parse}=require('../lib/events');
const {renderEvent}=require('../api/event');
const {ticket}=require('../lib/render');
const event={title:'Timechain Tuesdays',start:'2026-12-15T08:00',end:'2026-12-15T10:00',url:'https://www.meetup.com/events/123',identities:['meetup:123'],organizer:'Bitcoin Grove',location:'Raposa Coffee, Miami'};
test('saved events survive disappearing feeds and move to past at Eastern end time',()=>{
 const first=merge([], [event], '2026-12-13T10:00');
 const records=merge(first,[], '2026-12-16T10:00');
 assert.equal(records.length,1);assert.equal(records[0].slug,first[0].slug);
 assert.ok(active(records[0],'2026-12-15T09:59'));assert.ok(ended(records[0],'2026-12-15T10:01'));
});
test('rescheduling preserves permalink and original date without duplicating occurrence',()=>{
 const first=merge([], [event], '2026-12-13T10:00');
 const changed=merge(first,[{...event,start:'2026-12-16T08:00',end:'2026-12-16T10:00'}],'2026-12-14T10:00');
 assert.equal(changed.length,1);assert.equal(changed[0].slug,first[0].slug);assert.equal(changed[0].previousStart,event.start);
 const html=renderEvent(changed[0],changed,'2026-12-14T10:00');assert.match(html,/EventRescheduled/);assert.match(html,/Wednesday, December 16, 2026/);
});
test('cross-list RSVP changes and fallback source retain the same event page',()=>{
 const first=merge([], [{...event,identities:['meetup:123','luma:456']}], '2026-12-13T10:00');
 const second=merge(first,[{...event,identities:['luma:456'],url:'https://luma.com/test'}],'2026-12-14T10:00');
 assert.equal(second.length,1);assert.equal(second[0].slug,first[0].slug);assert.equal(second[0].url,'https://luma.com/test');
});
test('explicit cancellations persist, have correct schema and no RSVP button',()=>{
 const [e]=merge([], [{...event,status:'CANCELLED'}],'2026-12-13T10:00');
 assert.equal(active(e,'2026-12-13T10:00'),false);
 const html=renderEvent(e,[e],'2026-12-13T10:00');assert.match(html,/EventCancelled/);assert.ok(!html.includes('data-track="rsvp_event_detail"'));
 const input='BEGIN:VCALENDAR\nBEGIN:VEVENT\nUID:abc\nDTSTART:20261215T130000Z\nSUMMARY:Test\nSTATUS:CANCELLED\nEND:VEVENT\nEND:VCALENDAR';
 assert.equal(parse(input).length,0);assert.equal(parse(input,true)[0].uid,'abc');
});
test('past event has one Event schema, permanent canonical and next occurrence CTA',()=>{
 const records=merge([], [event,{...event,identities:['meetup:124'],start:'2026-12-22T08:00',end:'2026-12-22T10:00'}],'2026-12-13T10:00');
 const html=renderEvent(records[0],records,'2026-12-16T10:00');
 assert.match(html,/Past event/);assert.match(html,/See the next meetup/);assert.ok(html.includes('/events/'+records[1].slug));
 const graph=JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/s)[1])['@graph'];
 assert.equal(graph.filter(x=>x['@type']==='Event').length,1);assert.ok(graph[0].url.endsWith(records[0].slug));
});
test('card title points to detail page while RSVP still links directly to organizer',()=>{
 const html=ticket({...event,detailUrl:'/events/example'});assert.match(html,/class="event-detail-link" href="\/events\/example"/);assert.ok(html.includes('href="https://www.meetup.com/events/123" aria-label="RSVP'));
});
test('unconfirmed listing is not advertised as scheduled structured data',()=>{
 const [e]=merge([], [event],'2026-12-13T10:00');const html=renderEvent({...e,unconfirmed:true},[e],'2026-12-13T10:00');assert.match(html,/Check with organizer/);assert.ok(!html.includes('EventScheduled'));
});
