// Render the real Vercel page handlers to a separate, noindex review snapshot.
const fs=require('fs'),path=require('path');
const {getEvents}=require('../lib/events');
const {renderPage}=require('../api/page');
const {page}=require('../api/series');
const {SERIES}=require('../lib/series');
(async()=>{
 const out=path.resolve(process.argv[2]||'dist');
 const data=await getEvents();if(!data)throw Error('Cannot build preview without live event data');
 fs.mkdirSync(out,{recursive:true});
 const notice=`<div class="preview-note">Design preview · Event snapshot: ${data.updated.slice(0,10)} · Your live website is unchanged</div>`;
 const prepare=html=>html.replace('</head>','<meta name="robots" content="noindex, nofollow"></head>').replace('<body>','<body>'+notice).replace('<script defer src="/_vercel/insights/script.js"></script>','');
 fs.writeFileSync(path.join(out,'index.html'),prepare(renderPage(data)));
 for(const s of SERIES){fs.mkdirSync(path.join(out,s.slug),{recursive:true});fs.writeFileSync(path.join(out,s.slug,'index.html'),prepare(page(s,data.upcoming.filter(e=>s.match.test(e.title)).slice(0,8),true)));}
 for(const file of ['style.css','site.js'])fs.copyFileSync(path.join(__dirname,'..',file),path.join(out,file));
 fs.cpSync(path.join(__dirname,'../art'),path.join(out,'art'),{recursive:true});
 fs.writeFileSync(path.join(out,'robots.txt'),'User-agent: *\nDisallow: /\n');
 console.log(JSON.stringify({output:out,events:data.upcoming.length,updated:data.updated}));
})().catch(e=>{console.error(e);process.exitCode=1;});
