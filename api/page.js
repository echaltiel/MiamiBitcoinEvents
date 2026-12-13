// GET / : serves page.html with this month's events rendered in, plus
// schema.org Event data so search engines can list the events.
const fs = require('fs');
const path = require('path');
const { getEvents, offset } = require('../lib/events');

const LUMA = 'https://luma.com/miamibitcoinevents';
const SITE = 'https://miamibitcoinevents.com/';
const MON = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
const MONTH = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DAY = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fmt = st => {
  const [y, m, d] = st.slice(0, 10).split('-').map(Number), [h, mi] = st.slice(11, 16).split(':').map(Number);
  const wd = DAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], hh = h % 12 || 12;
  return { m: MON[m - 1], d, wd, t: `${hh}${mi ? ':' + String(mi).padStart(2, '0') : ''} ${h < 12 ? 'AM' : 'PM'}` };
};
const ticket = e => {
  const f = fmt(e.start);
  return `<article class="tk px rv"><div class="stub"><span>${f.m}</span><b>${f.d}</b><span>${f.wd}</span></div>` +
    `<div class="body"><h3>${esc(e.title)}</h3><p>${f.t}${e.location ? ' \u00b7 ' + esc(e.location) : ''}</p>` +
    `<a href="${esc(e.url || LUMA)}">RSVP on ${e.source === 'meetup' ? 'Meetup' : 'Luma'} \u2192</a></div></article>`;
};
const ld = e => {
  const name = (e.location || '').split(',')[0] || 'Miami';
  const obj = {
    '@type': 'Event', name: e.title,
    startDate: e.start + ':00' + offset(e.start),
    ...(e.end ? { endDate: e.end + ':00' + offset(e.end) } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: { '@type': 'Place', name, address: { '@type': 'PostalAddress', streetAddress: e.location || 'Miami', addressLocality: /beach/i.test(e.location || '') ? 'Miami Beach' : 'Miami', addressRegion: 'FL', addressCountry: 'US' } },
    organizer: { '@type': 'Organization', name: 'Miami Bitcoin Events', url: SITE },
    url: e.url || LUMA,
    image: [SITE + 'art/main.png'],
    description: `${e.title}, an in-person Bitcoin meetup in Miami hosted by Miami Bitcoin Events. Free to RSVP.`,
  };
  return obj;
};

let template;
module.exports = async (req, res) => {
  template ??= fs.readFileSync(path.join(process.cwd(), 'page.html'), 'utf8');
  let html = template;
  const data = await getEvents().catch(() => null);
  if (data) {
    const m = +data.month.split('-')[1];
    html = html
      .replace('<div class="tix" id="tix"><p>Loading events…</p></div>', `<div class="tix" id="tix">${data.events.map(ticket).join('')}</div>`)
      .replace('<h2 class="dsp pop rv" id="mhead">This month</h2>', `<h2 class="dsp pop rv" id="mhead">${MONTH[m - 1]} in Miami</h2>`)
      .replace('</head>', `<script>window.__EVENTS__=${JSON.stringify({ month: data.month, events: data.events }).replace(/</g, '\\u003c')}</script>\n` +
        `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data.upcoming.map(ld) }).replace(/</g, '\\u003c')}</script>\n</head>`);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  res.status(200).send(html);
};
