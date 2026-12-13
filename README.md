# Miami Bitcoin Events

Production website: https://miamibitcoinevents.com

## Architecture

Buildless Vercel site. `/api/page.js` renders `page.html` with live events. `/api/series.js` renders four recurring meetup pages; `vercel.json` supplies the public routes. `style.css` and `site.js` provide the shared responsive design and accessible interactions.

Meetup's public iCalendar feed is the source of the event list, including Grove events. Miami Bitcoin Events and Bitcoin Grove Luma feeds supply matching RSVP URLs. If Meetup is unavailable, both Luma sources are combined and deduplicated. Requests have a 12-second timeout and Vercel caches responses for five minutes. Past and cancelled feed events are excluded. Event times are displayed in America/New_York.

## Goals

- Search discovery through descriptive HTML, canonical URLs, distinct event-series pages, internal links, sitemap, and event/organization metadata.
- Luma follows as the primary conversion, with separately tracked RSVP and Summit links.
- Meetup, Club Orange, and personal-calendar options as secondary channels.
- Clear organizer attribution and a distinct Sovereign Summit feature.

## Validation

Requires Node 20+:

```
node --test tests/*.test.js
node scripts/build-preview.js /absolute/path/to/preview/dist
```

The preview is an explicitly dated snapshot from live feeds. It is marked noindex and does not replace the Vercel application or live domain. Never deploy the static snapshot as the production calendar.

## Analytics

The existing Vercel Web Analytics integration remains. Outbound links carry `data-track` names. When the Vercel client is available, follow, RSVP, and conference actions emit custom events. Custom-event availability depends on the site's Vercel plan/configuration. These are click counts, not completed Luma follows. Luma and Summit links also use UTM parameters.

## Editorial / operational notes

The Luma calendar currently has a narrower set of events than Meetup. Copy accurately describes this; ensure all wanted listings are added to Luma before promising a complete calendar. Personal calendar links subscribe to the Luma feed only.

Club Orange links to its public discovery site because no verified Miami-specific profile URL is configured. Replace with the group's direct link when available.

No changes to Luma, Meetup, or Club Orange accounts are made by this code. Live dates and third-party platform availability depend on their public feeds.
