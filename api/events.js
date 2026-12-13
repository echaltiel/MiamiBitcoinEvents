// GET /api/events: this month's events (Luma first, Meetup fills gaps).
const { getEvents } = require('../lib/events');

module.exports = async (req, res) => {
  const data = await getEvents();
  if (!data) {
    res.setHeader('Cache-Control', 's-maxage=60');
    return res.status(502).json({ error: 'Could not load events' });
  }
  res.setHeader('Cache-Control', 's-maxage=1800, stale-while-revalidate=86400');
  res.status(200).json({ month: data.month, updated: data.updated, sources: data.sources, events: data.events });
};
