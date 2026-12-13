const fs=require('fs');
const path=require('path');
const {getEvents}=require('../lib/events');
const {ticket,ld}=require('../lib/render');
function renderPage(data){
 let html=fs.readFileSync(path.join(__dirname,'../page.html'),'utf8');
 if(data){
  const visible=data.upcoming.filter(e=>e.start.startsWith(data.month)).slice(0,6);
  html=html.replace(/<!--EVENTS_START-->[\s\S]*?<!--EVENTS_END-->/,()=>`<!--EVENTS_START--><div class="tix" id="tix">${visible.length?visible.map(ticket).join(''):'<p class="empty">New dates are on the way. Follow us on Luma for announcements.</p>'}</div><!--EVENTS_END-->`);
  const payload=JSON.stringify({month:data.month,updated:data.updated,events:data.upcoming}).replace(/</g,'\\u003c');
  html=html.replace('</head>',()=>`<script>window.__EVENTS__=${payload}</script><script type="application/ld+json">${JSON.stringify({'@context':'https://schema.org','@graph':visible.map(ld)}).replace(/</g,'\\u003c')}</script></head>`);
 }
 return html;
}
module.exports=async(req,res)=>{
 const data=await getEvents().catch(()=>null);
 res.setHeader('Content-Type','text/html; charset=utf-8');
 res.setHeader('Cache-Control','s-maxage=300, stale-while-revalidate=600');
 res.status(200).send(renderPage(data));
};
module.exports.renderPage=renderPage;
