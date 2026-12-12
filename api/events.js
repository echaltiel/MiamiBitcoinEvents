// Vercel serverless function: GET /api/events
// Reads the group's public Meetup iCal feed and returns this month's upcoming events as JSON.
const FEED = 'https://www.meetup.com/miamibitcoinevents/events/ical/';
const TZ = 'America/New_York';
// Meetup's feed has no venue field, so known series get their usual venue here.
const VENUES = [
  [/timechain tuesday|coffee/i, "The Dock's coffee shop, 400 NW 26th St, Wynwood"],
  [/happy hour|south beach/i, "Monty's, 300 Alton Rd, Miami Beach"],
  [/uilder miami/i, 'The DOCK, 400 NW 26th St, Wynwood'],
  [/socratic|bitdevs/i, '400 NW 26th St, Wynwood'],
];

function unfold(text) {
  return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
}
function unescape(v) {
  return v.replace(/\\n/gi, '\n').replace(/\\([,;\\])/g, '$1');
}
// Returns Eastern wall-clock time as "YYYY-MM-DDTHH:MM"
function toLocal(prop, value) {
  const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00', , z] = m;
  if (!z) return `${y}-${mo}-${d}T${h}:${mi}`;
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
function parse(ics) {
  const events = [];
  for (const block of unfold(ics).split('BEGIN:VEVENT').slice(1)) {
    const body = block.split('END:VEVENT')[0];
    const ev = {};
    for (const line of body.split('\n')) {
      const i = line.indexOf(':');
      if (i < 1) continue;
      const [name] = line.slice(0, i).split(';');
      const value = line.slice(i + 1).trim();
      if (name === 'SUMMARY') ev.title = unescape(value);
      else if (name === 'DTSTART') ev.start = toLocal(name, value);
      else if (name === 'DTEND') ev.end = toLocal(name, value);
      else if (name === 'LOCATION') ev.location = unescape(value);
      else if (name === 'URL') ev.url = value;
      else if (name === 'STATUS') ev.status = value;
    }
    if (!ev.location && ev.title) {
      const v = VENUES.find(([re]) => re.test(ev.title));
      if (v) ev.location = v[1];
    }
    if (ev.title && ev.start && ev.status !== 'CANCELLED') events.push(ev);
  }
  return events.sort((a, b) => a.start.localeCompare(b.start));
}
function nowLocal() {
  return toLocal('', new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''));
}

module.exports = async (req, res) => {
  try {
    const r = await fetch(FEED, { headers: { 'User-Agent': 'MiamiBitcoinEvents.com calendar' } });
    if (!r.ok) throw new Error('Feed returned ' + r.status);
    const all = parse(await r.text());
    const now = nowLocal();
    const upcoming = all.filter(e => (e.end || e.start) >= now);
    let month = now.slice(0, 7);
    let list = upcoming.filter(e => e.start.startsWith(month));
    if (!list.length && upcoming.length) {
      month = upcoming[0].start.slice(0, 7);
      list = upcoming.filter(e => e.start.startsWith(month));
    }
    res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
    res.status(200).json({ month, updated: now, events: list });
  } catch (err) {
    res.setHeader('Cache-Control', 's-maxage=60');
    res.status(502).json({ error: 'Could not load events from Meetup', detail: String(err.message || err) });
  }
};
