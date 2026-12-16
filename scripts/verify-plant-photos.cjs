const {chromium}=require('C:/Users/ASUS/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const plants=require('../data/plant-catalogue.json');
const base=process.env.QA_BASE_URL||'http://localhost:3100';
(async()=>{
 const browser=await chromium.launch({headless:true});const page=await browser.newPage({viewport:{width:1440,height:1000}});
 if(base.includes('localhost'))await page.route('**/_vercel/insights/script.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
 await page.goto(base+'/nursery');
 while(await page.getByRole('button',{name:'Load 12 more plants'}).count())await page.getByRole('button',{name:'Load 12 more plants'}).click();
 const cards=page.locator('.plant-card');if(await cards.count()!==55)throw Error('Missing plant cards');
 for(let i=0;i<55;i++){
  const card=cards.nth(i);const href=await card.getByRole('link',{name:'View details'}).getAttribute('href');
  const plant=plants.find(p=>`/plants/${p.id}`===href);
  if(!plant || await card.locator('img').getAttribute('src')!==plant.imageUrl)throw Error('Incorrect photo '+href);
 }
 await cards.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  for(const plant of [plants[0],plants[12],plants[28],plants[44],plants[46],plants[48],plants[50],plants[54]]){
   await page.goto(`${base}/plants/${plant.id}`);
   const image=page.locator('.gallery>.image-panel img');await image.evaluate(img=>img.decode());
   if(await image.getAttribute('src')!==plant.imageUrl)throw Error('Wrong detail photo '+plant.sku);
   if(await page.locator('.plant-photo-note').count()!==1)throw Error('Missing attribution');
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Overflow '+plant.sku);
  }
 }
 await page.goto(base+'/plant-photo-credits');
 if(await page.locator('.photo-credits-grid>article').count()!==205)throw Error('Missing photo credits');
 const r=await page.request.get(base+'/api/plant-image?name='+encodeURIComponent(plants[0].botanicalName),{maxRedirects:0});
 if(!r.headers()['location'].endsWith(plants[0].imageUrl))throw Error('Pinned image endpoint mismatch');
 console.log('PASS: all 55 card/SKU/photo mappings and image decoding; representative details, cultivars, credits, desktop/mobile layout and pinned endpoint');
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
