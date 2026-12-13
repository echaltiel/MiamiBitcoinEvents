// Vercel serverless function: GET /api/events
// Reads the group's public Meetup iCal feed and returns this month's upcoming events as JSON.
const FEEDS = [
  // Luma is the main calendar; Meetup fills in events not yet moved over.
  { source: 'luma', url: 'https://api.lu.ma/ics/get?entity=calendar&id=cal-Twl5Y8bNHWDMVMo' },
  { source: 'meetup', url: 'https://www.meetup.com/miamibitcoinevents/events/ical/' },
];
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
      else if (name === 'DESCRIPTION') ev.description = unescape(value);
      else if (name === 'STATUS') ev.status = value;
    }
    if (!ev.url && ev.description) {
      const m = ev.description.match(/https:\/\/(?:lu\.ma|luma\.com)\/[\w-]+/);
      if (m) ev.url = m[0];
    }
    delete ev.description;
    if (ev.location) ev.location = ev.location.replace(/, (?:FL|Florida) \d{5}(?:, USA)?$/, '').replace(/, USA$/, '');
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

const key = e => e.start.slice(0, 10) + '|' + e.title.toLowerCase().replace(/[^a-z]/g, '').slice(0, 12);

async function load(feed) {
  const r = await fetch(feed.url, { headers: { 'User-Agent': 'MiamiBitcoinEvents.com calendar' } });
  if (!r.ok) throw new Error(feed.source + ' returned ' + r.status);
  return parse(await r.text()).map(e => ({ ...e, source: feed.source }));
}

async function getEvents() {
  const results = await Promise.allSettled(FEEDS.map(load));
  const ok = results.filter(r => r.status === 'fulfilled');
  if (!ok.length) return null;
  const seen = new Set(), sameDay = new Set(), all = [];
  for (const r of ok) for (const e of r.value) {
    const day = e.start.slice(0, 10), k = key(e);
    if (seen.has(k)) continue;
    if (e.source === 'meetup' && /happy hour/i.test(e.title) && sameDay.has(day + 'hh')) continue;
    seen.add(k); if (/happy hour/i.test(e.title)) sameDay.add(day + 'hh');
    all.push(e);
  }
  all.sort((a, b) => a.start.localeCompare(b.start));
  const now = nowLocal();
  const upcoming = all.filter(e => (e.end || e.start) >= now);
  let month = now.slice(0, 7);
  let list = upcoming.filter(e => e.start.startsWith(month));
  if (!list.length && upcoming.length) {
    month = upcoming[0].start.slice(0, 7);
    list = upcoming.filter(e => e.start.startsWith(month));
  }
  return { month, updated: now, sources: ok.length, events: list, upcoming: upcoming.slice(0, 30) };
}

// Eastern offset (-05:00 or -04:00) for a local "YYYY-MM-DDTHH:MM"
function offset(local) {
  const [d, t] = local.split('T'); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, dd, h + 5, mi);
  const hourThere = +new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date(guess));
  return hourThere === h ? '-05:00' : '-04:00';
}

module.exports = { getEvents, offset };
