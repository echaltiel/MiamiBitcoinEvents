const test=require('node:test'),assert=require('node:assert/strict');
const {renderPage}=require('../api/page');
const {page}=require('../api/series');
const {SERIES}=require('../lib/series');
const e={title:'₿uilder Miami',start:'2026-12-16T18:30',url:'https://luma.com/example',location:'Miami'};
test('homepage server-renders discoverable events and safe JSON without requiring JS',()=>{
 const html=renderPage({month:'2026-12',updated:'2026-12-13T06:00',upcoming:[e]});
 assert.ok(html.includes('href="/builder-miami"'));assert.ok(html.includes('href="https://luma.com/example" aria-label="RSVP for ₿uilder Miami on Luma"'));
 const scripts=[...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(m=>JSON.parse(m[1]));
 assert.equal(scripts[1]['@graph'][0].organizer.name,'Bitcoin Grove');assert.ok(!html.includes('noindex'));
});
test('all series pages render with unique canonicals and safe empty states',()=>{
 for(const s of SERIES){const html=page(s,[],true);assert.ok(html.includes(`href="https://miamibitcoinevents.com/${s.slug}"`));assert.ok(html.includes('next date will be announced'));assert.equal((html.match(/<h1>/g)||[]).length,1);}
});
test('series covers and follow links match the event organizer',()=>{
 for(const s of SERIES){
  const html=page(s,[],true),calendar=s.organizer==='Bitcoin Grove'?'https://luma.com/bitcoingrove':'https://luma.com/miamibitcoinevents';
  assert.ok(html.includes(`src="/art/${s.cover}"`));assert.ok(html.includes(`property="og:image" content="https://miamibitcoinevents.com/art/${s.cover}"`));assert.ok(html.includes(`data-track="follow_series" href="${calendar}"`));
 }
});
