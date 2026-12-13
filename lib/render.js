// Shared HTML helpers for the server-rendered pages.
const { offset } = require('./events');
const { seriesOf } = require('./series');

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
const WDAY = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
const ticket = e => {
  const f = fmt(e.start), s = seriesOf(e.title);
  const [y, m, d] = e.start.slice(0, 10).split('-').map(Number);
  const wd = WDAY[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
  const luma = e.source !== 'meetup';
  return `<article data-end="${esc(e.end || e.start)}" class="ev px ${s ? s.key : ''}"><div class="eh"><span class="dn">${f.d}</span><span class="dm"><b>${f.m}</b>${wd}</span><span class="er"><span class="tm">${f.t}</span></span></div>` +
    `<div class="eb"><h3>${esc(e.title.replace(/\s+-\s+/, ': '))}</h3>${e.location ? `<p class="el">${esc(e.location)}</p>` : ''}` +
    `<a class="btn px ${luma ? 'pink' : ''} sm" href="${esc(e.url || LUMA)}">RSVP on ${luma ? 'Luma' : 'Meetup'}</a></div></article>`;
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
    offers: { '@type': 'Offer', price: 0, priceCurrency: 'USD', availability: 'https://schema.org/InStock', url: e.url || LUMA },
    image: [SITE + (seriesOf(e.title)?.key === 'hh' ? 'art/happy-hour.webp' : 'art/main.png')],
    description: `${e.title}, an in-person Bitcoin meetup in Miami hosted by Miami Bitcoin Events. Free to RSVP.`,
  };
  return obj;
};

module.exports = { LUMA, SITE, MONTH, esc, fmt, ticket, ld };
