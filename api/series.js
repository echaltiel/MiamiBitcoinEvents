// GET /<series-slug> (rewritten to /api/series?s=<slug>): one page per regular meetup,
// with its upcoming dates and schema.org Event data, so each can rank on its own.
const { getEvents } = require('../lib/events');
const { SERIES } = require('../lib/series');
const { LUMA, SITE, esc, fmt, ticket, ld } = require('../lib/render');

const utm = c => `${LUMA}?utm_source=miamibitcoinevents.com&amp;utm_content=${c}`;
const tagUrl = (u, c) => /^https:\/\/(lu\.ma|luma\.com)\//.test(u) ? `${u}${u.includes('?') ? '&amp;' : '?'}utm_source=miamibitcoinevents.com&amp;utm_content=${c}` : esc(u);

function page(s, dates, ok) {
  const url = SITE + s.slug;
  const next = dates[0];
  const title = `${s.name}: ${s.seo} | Miami Bitcoin Events`;
  const desc = `${s.blurb} ${s.when} at ${s.where}. Free to attend, RSVP on Luma.`;
  const graph = [
    { '@type': 'BreadcrumbList', itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Miami Bitcoin Events', item: SITE },
      { '@type': 'ListItem', position: 2, name: s.name, item: url } ] },
    ...dates.map(ld),
  ];
  const others = SERIES.filter(o => o !== s)
    .map(o => `<li><a href="/${o.slug}">${esc(o.name)}</a></li>`).join('');
  const list = dates.length
    ? dates.map(ticket).join('')
    : `<p class="empty">${ok ? 'The next date will be posted soon.' : "We couldn't load the calendar just now."} <a href="${utm(s.slug)}">See every event on Luma</a>.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
<meta name="theme-color" content="#1b1446">
<link rel="canonical" href="${url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Miami Bitcoin Events">
<meta property="og:url" content="${url}">
<meta property="og:title" content="${esc(s.name)} | Miami Bitcoin Events">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:image" content="${SITE}art/${s.key === 'hh' ? 'happy-hour.webp' : 'share.png'}">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/art/icon.png">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Righteous&family=Rubik:wght@400;500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=9541c586">
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }).replace(/</g, '\\u003c')}</script>
<script defer src="/_vercel/insights/script.js"></script>
</head>
<body>
<header class="top">
 <nav>
  <button class="burger" type="button" aria-label="Menu" aria-expanded="false" aria-controls="navlinks"><span></span><span></span><span></span></button>
  <div class="links" id="navlinks"><a href="/#events"><span class="lg">Upcoming events</span><span class="sm">Events</span></a><a href="/#summit">Conference</a></div>
  <a class="btn pink px" href="${utm('nav')}">Follow on Luma</a>
 </nav>
</header>
<main>
<section class="ch series">
 <div class="wrap sh">
  <div>
   <p class="crumb"><a href="/">Miami Bitcoin Events</a> / ${esc(s.short)}</p>
   <h1 class="dsp">${esc(s.name)}</h1>
   <p class="lead">${esc(s.blurb)}</p>
   <ul class="facts">
    <li><b>When</b> ${esc(s.when)}</li>
    <li><b>Where</b> ${esc(s.where)}</li>
    <li><b>Cost</b> Free</li>
   </ul>
   <div class="acts">
    <a class="btn pink px big" href="${next ? tagUrl(next.url || LUMA, s.slug) : utm(s.slug)}">${next ? `RSVP for ${fmt(next.start).m} ${fmt(next.start).d}` : 'Follow on Luma'}</a>
    ${next ? `<a class="btn px big" href="${utm(s.slug + '-follow')}">Follow on Luma</a>` : ''}
   </div>
  </div>
  <div class="slot pic px" data-art="${esc(s.art)}"></div>
 </div>
</section>
<div class="stripes" aria-hidden="true"></div>
<section class="ch events">
 <div class="wrap">
  <div class="head"><div><h2 class="dsp pop">Upcoming dates</h2><p>Times are Eastern.</p></div></div>
  <div class="tix">${list}</div>
  <div class="never px">
   <p><b>Never miss one</b>Follow Miami Bitcoin Events on Luma and new dates land in your inbox.</p>
   <a class="btn pink px" href="${utm(s.slug + '-never')}">Follow on Luma</a>
   <a class="btn px" href="webcal://api.lu.ma/ics/get?entity=calendar&amp;id=cal-Twl5Y8bNHWDMVMo">Add to my calendar</a>
  </div>
 </div>
</section>
<section class="ch first">
 <div class="wrap prose">
  <h2 class="dsp" style="color:var(--pink)">What to expect</h2>
  ${s.about.map(p => `<p>${esc(p)}</p>`).join('')}
  <p>First time? You don't need to know anyone. Come once and you can join our private Telegram, where the regulars plan the next meetup.</p>
  <p><a class="tl" href="/#first-time">New here? Start with our first-timer tips</a></p>
 </div>
</section>
</main>
<footer>
 <div class="stripes" aria-hidden="true"></div>
 <p class="dsp pop bye">See you there</p>
 <p class="fcta"><a class="btn pink px" href="${utm(s.slug + '-footer')}">Follow on Luma</a></p>
 <ul class="fl"><li><a href="/">All Bitcoin events in Miami</a></li>${others}</ul>
 <div class="meta">
  <p>© ${new Date().getFullYear()} Miami Bitcoin Events · Bitcoin meetups in Miami, FL</p>
  <p>Want to host or speak? <a href="${LUMA}">Message us on Luma</a></p>
 </div>
</footer>
<script>
{const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date()).map(x=>[x.type,x.value])),now=p.year+'-'+p.month+'-'+p.day+'T'+p.hour+':'+p.minute;
document.querySelectorAll('[data-end]').forEach(a=>{if(a.dataset.end<now)a.remove()})}
{const d=new Date(),m=d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0');
document.querySelectorAll('.slot[data-art]').forEach(s=>{const n=s.dataset.art.replace('{month}',m).split('|');const i=new Image();i.alt='';
i.onload=()=>{s.classList.add('has');s.prepend(i)};i.onerror=()=>{n.shift();if(n.length)i.src='/art/'+n[0]};i.src='/art/'+n[0]})}
</script>
<script>
{const b=document.querySelector('.burger'),l=document.getElementById('navlinks');
const set=o=>{b.setAttribute('aria-expanded',o);l.classList.toggle('open',o)};
b.addEventListener('click',()=>set(b.getAttribute('aria-expanded')!=='true'));
l.addEventListener('click',e=>{if(e.target.closest('a'))set(false)});
document.addEventListener('keydown',e=>{if(e.key==='Escape')set(false)});
document.addEventListener('click',e=>{if(!e.target.closest('nav'))set(false)})}
</script>
</body>
</html>`;
}

module.exports = async (req, res) => {
  const slug = (req.query && req.query.s) || new URL(req.url, SITE).searchParams.get('s');
  const s = SERIES.find(x => x.slug === slug);
  if (!s) { res.status(404).send('Not found'); return; }
  const data = await getEvents().catch(() => null);
  const dates = data ? data.upcoming.filter(e => s.match.test(e.title)).slice(0, 8) : [];
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  res.status(200).send(page(s, dates, !!data));
};
module.exports.page = page;
