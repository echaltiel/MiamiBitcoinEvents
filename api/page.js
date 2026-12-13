// GET / : serves page.html with this month's events rendered in, plus
// schema.org Event data so search engines can list the events.
const fs = require('fs');
const path = require('path');
const { getEvents } = require('../lib/events');
const { MONTH, ticket, ld } = require('../lib/render');

let template;
module.exports = async (req, res) => {
  template ??= fs.readFileSync(path.join(process.cwd(), 'page.html'), 'utf8');
  let html = template;
  const data = await getEvents().catch(() => null);
  if (data) {
    const m = +data.month.split('-')[1];
    html = html
      .replace(/<div class="tix" id="tix">.*?<\/div>/, () => `<div class="tix" id="tix">${data.events.map(ticket).join('')}</div>`)
      .replace('id="mhead">Coming up in Miami<', `id="mhead">${MONTH[m - 1]} in Miami<`)
      .replace('</head>', () => `<script>window.__EVENTS__=${JSON.stringify({ month: data.month, events: data.events }).replace(/</g, '\\u003c')}</script>\n` +
        `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': data.upcoming.map(ld) }).replace(/</g, '\\u003c')}</script>\n</head>`);
  }
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  res.status(200).send(html);
};
