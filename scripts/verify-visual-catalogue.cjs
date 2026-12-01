const {chromium}=require('C:/Users/ASUS/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const fs=require('node:fs');
(async()=>{
const browser=await chromium.launch({headless:true});
const page=await browser.newPage({viewport:{width:1440,height:1000}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
page.on('response',r=>{if(r.request().resourceType()==='script' && (r.headers()['content-type']||'').includes('text/html'))console.log('HTML_SCRIPT',r.url());});
const base=process.env.QA_BASE_URL||'http://localhost:3100';
if(base.includes('localhost'))await page.route('**/_vercel/insights/script.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
await page.goto(base+'/nursery');await page.getByRole('heading',{name:'55 plants selected for Mumbai balconies.'}).waitFor();
if(await page.locator('.catalogue-price').count()!==12)throw Error('Missing visible nursery prices');
await page.getByRole('button',{name:'Load 12 more plants'}).click();
if(await page.locator('.plant-card').count()!==24)throw Error('Load more failed');
await page.locator('.plant-card').first().getByRole('button',{name:'Add to cart'}).click();
await page.goto(base+'/cart');await page.getByText('₹349 each · ₹349 total').waitFor();
await page.goto(base+'/balcony-catalogue');
if(await page.locator('.combo-card').count()!==8)throw Error('Missing combos');
for(const route of ['/','/balcony-gardens']){
 await page.goto(base+route);
 if(await page.locator('.combo-preview-card').count()!==8)throw Error('Missing visible combo previews '+route);
}
for(const route of ['/combo-packs','/packages']){
 await page.goto(base+route);
 await page.getByRole('heading',{name:'Vastu Combo Packages',exact:true}).waitFor();
 if(await page.locator('.combo-card').count()!==8)throw Error('Wrong packages route '+route);
}
await page.goto(base+'/combo-packs');
await page.locator('.combo-card').first().getByRole('button',{name:'Add to enquiry'}).click();
await page.goto(base+'/cart');if(await page.locator('.cart-item').count()!==2)throw Error('Combo cart failed');
await page.goto(base+'/balcony-catalogue');
for(const name of ['Vastu placement','Native & Ayurvedic','Nursery directory','Pot guide & tips']){
 await page.getByRole('button',{name,exact:true}).click();
 if(await page.locator('.guide-record,.pillar-card').count()===0)throw Error('Empty guide '+name);
}
for(const width of [1440,390]){
 await page.setViewportSize({width,height:900});
 for(const route of ['/','/nursery','/plants/spider-plant','/combo-packs','/packages','/balcony-catalogue']){
  await page.goto(base+route);await page.waitForTimeout(700);
  const overflow=await page.evaluate(()=>document.documentElement.scrollWidth>window.innerWidth+2);
  if(overflow)throw Error('Horizontal overflow '+width+' '+route);
  await page.screenshot({path:`qa/visual-${width}-${route.replaceAll('/','-')}.png`,fullPage:false});
 }
}
const visuals=page.locator('.combo-card .combo-plant-visuals img');
if(await visuals.count()<16)throw Error('Missing included-plant visuals');
for(const image of await visuals.all()){await image.scrollIntoViewIfNeeded();await image.evaluate(i=>i.decode());}
const photos=await visuals.evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0));
if(!photos)throw Error('Photo missing');
const res=await page.request.get(base+'/api/admin/workbook');if(res.status()!==403)throw Error('Workbook unprotected');
if(errors.length)throw Error(errors.join('\n'));
console.log('PASS: prices, load more, plant/combo cart, five guide categories, desktop/mobile overflow, photos and protected workbook endpoint');
await browser.close();
})().catch(e=>{console.error(e);process.exit(1)});
