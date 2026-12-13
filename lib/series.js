// The group's regular meetups. Used for the home page cards, ticket colors and the
// series pages (/timechain-tuesdays etc.). `match` picks a feed event's series by title.
const SERIES = [
  {
    slug: 'south-beach-bitcoin-happy-hour',
    key: 'hh',
    name: 'South Beach Bitcoin Happy Hour',
    short: 'South Beach Happy Hour',
    match: /happy hour|south beach/i,
    time: '5 PM',
    when: 'Third Tuesday of the month, 5–8 PM',
    where: "Monty's Sunset, 300 Alton Rd, Miami Beach",
    area: 'South Beach',
    blurb: "Sunset drinks by the water at Monty's. The easiest way to meet the community for the first time.",
    about: [
      "Once a month the whole community meets for sunset drinks on the water at Monty's in South Beach. No talks, no agenda: just Bitcoiners hanging out as the sun goes down.",
      "It's our biggest and most relaxed event, so it's the best one to start with if you're new.",
    ],
    seo: 'Bitcoin Happy Hour in South Beach, Miami Beach',
    art: 'happy-hour-{month}.webp|happy-hour.webp',
    first: true,
  },
  {
    slug: 'timechain-tuesdays',
    key: 'am',
    name: 'Timechain Tuesdays',
    short: 'Timechain Tuesdays',
    match: /timechain tuesday|coffee/i,
    time: '8 AM',
    when: 'Every Tuesday, 8 AM',
    where: "The Dock's coffee shop, 400 NW 26th St, Wynwood",
    area: 'Wynwood',
    blurb: 'Coffee and Bitcoin talk before work. Grab a cup, pull up a chair, ask anything.',
    about: [
      "Every Tuesday morning we meet for coffee at The Dock in Wynwood before work. It's a small, easygoing table: bring your questions, your news, or just your coffee.",
      'Come for ten minutes or stay for an hour.',
    ],
    seo: 'Weekly Bitcoin coffee meetup in Wynwood, Miami',
    art: 'morning.webp|morning.png',
  },
  {
    slug: 'miami-bitdevs',
    key: 'dev',
    name: 'Miami BitDevs',
    short: 'Miami BitDevs',
    match: /bitdevs|socratic/i,
    time: '7 PM',
    when: 'Monthly, evenings',
    where: '400 NW 26th St, Wynwood',
    area: 'Wynwood',
    blurb: 'A Socratic seminar on Bitcoin development. Bring questions, leave with more. Hosted by Bitcoin Grove.',
    about: [
      'Miami BitDevs is a monthly Socratic seminar on Bitcoin development, hosted by Bitcoin Grove in Wynwood. We go through recent research, pull requests and news, and everyone gets to ask questions.',
      "You don't need to write code to come, just curiosity about how Bitcoin works.",
    ],
    seo: 'Bitcoin developer meetup (Socratic seminar) in Miami',
    art: 'bitdevs.webp|bitdevs.png|night.png',
  },
  {
    slug: 'builder-miami',
    key: 'dev',
    name: '₿uilder Miami',
    short: '₿uilder Miami',
    match: /uilder miami/i,
    time: '6:30 PM',
    when: 'Monthly, 6:30 PM',
    where: 'The DOCK, 400 NW 26th St, Wynwood',
    area: 'Wynwood',
    blurb: 'Product, design and AI night for people building on Bitcoin. Hosted by Bitcoin Grove.',
    about: [
      '₿uilder Miami is a monthly night for people building products on Bitcoin: founders, designers, engineers and anyone working with AI and Bitcoin. Hosted by Bitcoin Grove in Wynwood.',
      'Demos, feedback and good conversations with people shipping things.',
    ],
    seo: 'Bitcoin builders and startup meetup in Wynwood, Miami',
    art: 'builder.webp|builder.png',
  },
];

const seriesOf = title => SERIES.find(s => s.match.test(title || ''));

module.exports = { SERIES, seriesOf };
