const {getCatalog}=require('../lib/events');
const {SERIES}=require('../lib/series');
const {esc,SITE}=require('../lib/render');
module.exports=async(req,res)=>{
 const {records}=await getCatalog();
 const urls=['','past-events',...SERIES.map(s=>s.slug),...records.map(e=>'events/'+e.slug)];
 res.setHeader('Content-Type','application/xml; charset=utf-8');res.setHeader('Cache-Control','s-maxage=300');
 res.status(200).send('<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+urls.map(p=>`<url><loc>${esc(SITE+p)}</loc></url>`).join('')+'</urlset>');
};
