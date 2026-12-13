const { seriesOf } = require('./series');
// Shared event feed code for the server-rendered pages and /api/events.
// Reads the public Meetup iCal feed (plus Luma for RSVP links) and returns the next upcoming events.
const FEEDS = [
  // Meetup is the source of the list; Luma supplies RSVP links for meetups that are on both.
  { source: 'meetup', url: 'https://www.meetup.com/miamibitcoinevents/events/ical/' },
  { source: 'luma', url: 'https://api.lu.ma/ics/get?entity=calendar&id=cal-Twl5Y8bNHWDMVMo' },
  // Bitcoin Grove's Luma calendar (luma.com/bitcoingrove): RSVP links for BitDevs, Builder and other Grove nights.
  { source: 'luma', url: 'https://api.lu.ma/ics/get?entity=calendar&id=cal-2DvN6gxqfwipSVc' },
];
const TZ = 'America/New_York';
// Meetup's feed has no venue field, so known series get their usual venue here.
const VENUES = [
  [/timechain tuesday/i, "The Dock's coffee shop, 400 NW 26th St, Wynwood"],
  [/south beach.*(?:happy hour|bitcoin)|happy hour.*south beach/i, "Monty's, 300 Alton Rd, Miami Beach"],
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
  if (!z) {
    const zone = /TZID=([^;:]+)/.exec(prop)?.[1];
    if (!zone || zone === TZ) return `${y}-${mo}-${d}T${h}:${mi}`;
    // Resolve a feed's explicitly named timezone before formatting in Miami time.
    let utc = Date.UTC(+y, +mo - 1, +d, +h, +mi);
    const target = utc;
    try {
      for (let i = 0; i < 3; i++) {
        const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {timeZone: zone, year:'numeric', month:'2-digit', day:'2-digit', hour:'2-digit', minute:'2-digit', hourCycle:'h23'}).formatToParts(new Date(utc)).map(x=>[x.type,x.value]));
        const delta = target - Date.UTC(+p.year,+p.month-1,+p.day,+p.hour,+p.minute);
        utc += delta; if (!delta) break;
      }
      return toLocal('', new Date(utc).toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''));
    } catch { return null; }
  }
  const date = new Date(Date.UTC(+y, +mo - 1, +d, +h, +mi));
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(date).map(x => [x.type, x.value]));
  return `${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}`;
}
function parse(ics, includeCancelled = false) {
  const events = [];
  for (const block of unfold(ics).split('BEGIN:VEVENT').slice(1)) {
    const body = block.split('END:VEVENT')[0];
    const ev = {};
    for (const line of body.split('\n')) {
      const i = line.indexOf(':');
      if (i < 1) continue;
      const prop = line.slice(0, i);
      const [name] = prop.split(';');
      const value = line.slice(i + 1).trim();
      if (name === 'UID') ev.uid = value;
      else if (name === 'RECURRENCE-ID') ev.recurrenceId = value;
      else if (name === 'SUMMARY') ev.title = unescape(value);
      else if (name === 'DTSTART') ev.start = toLocal(prop, value);
      else if (name === 'DTEND') ev.end = toLocal(prop, value);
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
    if (ev.title && ev.start && (includeCancelled || ev.status !== 'CANCELLED')) events.push(ev);
  }
  return events.sort((a, b) => a.start.localeCompare(b.start));
}
function nowLocal() {
  return toLocal('', new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''));
}


async function load(feed, includePast = false) {
  const r = await fetch(feed.url, { signal: AbortSignal.timeout(12000), headers: { 'User-Agent': 'MiamiBitcoinEvents.com calendar' } });
  if (!r.ok) throw new Error(feed.source + ' returned ' + r.status);
  return parse(await r.text(), includePast).map(e => ({ ...e, source: feed.source, identities: [feed.url + '#' + (e.uid || e.url || e.title + e.start) + (e.recurrenceId ? ':' + e.recurrenceId : '')] }));
}

// The list comes from Meetup (it carries Bitcoin Grove's events too). When the same meetup
// is also on Luma that day, the RSVP link points to Luma, since the group is moving there.
// If Meetup is down, Luma's feed is used instead.
const NEXT = 30;
async function fetchEvents({includePast=false}={}) {
  const [meetup, luma, grove] = await Promise.allSettled(FEEDS.map(f=>load(f,includePast))).then(rs => rs.map(r => r.status === 'fulfilled' ? r.value : null));
  if (!meetup && !luma && !grove) return null;
  const now = nowLocal();
  const live = list => (list || []).filter(e => includePast || (e.end || e.start) >= now);
  const lumaUp = live(luma), groveUp = live(grove);
  const seriesKey = t => seriesOf(t)?.slug || t.toLowerCase().replace(/[^a-z0-9]/g, '');
  let upcoming;
  if (meetup) {
    upcoming = live(meetup).map(e => {
      const day = l => l.start === e.start;
      const twin = lumaUp.find(l => day(l) && seriesKey(l.title) === seriesKey(e.title))
        || groveUp.find(l => day(l) && seriesKey(l.title) === seriesKey(e.title));
      return twin ? { ...e, identities: [...e.identities,...twin.identities], status: e.status === 'CANCELLED' || twin.status === 'CANCELLED' ? 'CANCELLED' : e.status || twin.status, url: twin.url || e.url, source: 'luma', location: twin.location || e.location } : e;
    });
  } else {
    // Preserve Grove events when Meetup is unavailable; deduplicate matching listings.
    const combined = [...lumaUp, ...groveUp];
    upcoming = combined.filter((e, i) => !combined.slice(0, i).some(p => p.start === e.start && seriesKey(p.title) === seriesKey(e.title)));
  }
  upcoming = upcoming.map(e => ({...e, organizer: seriesOf(e.title)?.organizer || null, mapUrl: seriesOf(e.title)?.mapUrl || null, location: seriesOf(e.title)?.locationOverride || e.location}));
  upcoming.sort((a, b) => a.start.localeCompare(b.start));
  return { month: now.slice(0, 7), updated: now, sources: (meetup ? 1 : 0) + (luma ? 1 : 0) + (grove ? 1 : 0), events: includePast ? upcoming : upcoming.slice(0, NEXT), upcoming: includePast ? upcoming : upcoming.slice(0, 30) };
}

// Eastern offset (-05:00 or -04:00) for a local "YYYY-MM-DDTHH:MM"
function offset(local) {
  const [d, t] = local.split('T'); const [y, m, dd] = d.split('-').map(Number); const [h, mi] = t.split(':').map(Number);
  const guess = Date.UTC(y, m - 1, dd, h + 5, mi);
  const hourThere = +new Intl.DateTimeFormat('en-US', { timeZone: TZ, hour: 'numeric', hourCycle: 'h23' }).format(new Date(guess));
  return hourThere === h ? '-05:00' : '-04:00';
}

async function getCatalog() {
 const {saved,merge}=require('./archive');
 const live=await fetchEvents({includePast:true}).catch(()=>null);
 const now=nowLocal();
 return {records:merge(saved,live?.upcoming||[],now).map(e=>({...e,unconfirmed:!!live&&!live.upcoming.some(x=>x.identities.some(id=>e.identities.includes(id)))})),now,live};
}
async function getEvents() {
 const {active}=require('./archive');
 const {records,now,live}=await getCatalog();
 if(!live&&!records.length)return null;
 const upcoming=records.filter(e=>active(e,now)&&(!live||live.upcoming.some(x=>x.identities.some(id=>e.identities.includes(id))))).map(e=>({...e,detailUrl:'/events/'+e.slug}));
 return {month:now.slice(0,7),updated:live?.updated||now,sources:live?.sources||0,events:upcoming,upcoming};
}
module.exports = { getEvents, fetchEvents, getCatalog, nowLocal, offset, parse, toLocal };
