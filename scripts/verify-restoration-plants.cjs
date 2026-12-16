const {chromium}=require('C:/Users/ASUS/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/playwright');
const plants=require('../data/restoration-plants.json');
const base=process.env.QA_BASE_URL||'http://localhost:3100';
(async()=>{
 const browser=await chromium.launch({headless:true});
 const page=await browser.newPage({viewport:{width:1440,height:1000}});
 if(base.includes('localhost'))await page.route('**/_vercel/insights/script.js',r=>r.fulfill({status:200,contentType:'application/javascript',body:''}));
 await page.goto(base+'/trees-restoration-plants');
 await page.getByRole('heading',{name:'Trees & Restoration Plants',exact:true}).waitFor();
 const cards=page.locator('.restoration-card');
 if(await cards.count()!==12)throw Error('Initial page must show 12');
 for(const [layer,count] of [['Shrub Layer',40],['Sub-Tree Layer',50],['Tree Layer',43],['Canopy Tree Layer',17]]){
  await page.locator('.restoration-tabs').getByRole('button',{name:layer,exact:true}).click();
  await page.getByRole('status').filter({hasText:`${count} matching entries`}).waitFor();
 }
 await page.getByRole('button',{name:'All layers',exact:true}).click();
 while(await page.getByRole('button',{name:'Load 12 more plants',exact:true}).count())await page.getByRole('button',{name:'Load 12 more plants',exact:true}).click();
 if(await cards.count()!==150)throw Error('Missing restoration entries');
 for(let i=0;i<150;i++){
  if(await cards.nth(i).locator('img').getAttribute('src')!==plants[i].imageUrl)throw Error('Wrong image mapping '+plants[i].sku);
 }
 await cards.locator('img').evaluateAll(imgs=>Promise.all(imgs.map(img=>{img.loading='eager';return img.decode()})));
 const search=page.getByRole('textbox',{name:'Search trees and restoration plants'});
 await search.fill('Adhatoda beddomei');if(await cards.count()!==1)throw Error('Search failed');
 await cards.first().getByRole('button',{name:'Add to cart',exact:true}).click();
 await page.goto(base+'/cart');
 if(!(await page.locator('.cart-item').innerText()).includes('Adhatoda beddomei'))throw Error('Missing tree in cart');
 if(!(await page.locator('.cart-item').innerText()).includes('Price confirmed on quotation'))throw Error('Tree must be quotation-only');
 await page.goto(base+'/assessment');
 await page.waitForFunction(()=>document.querySelector('textarea')?.value.includes('Adhatoda beddomei'));
 for(const width of [1440,390]){
  await page.setViewportSize({width,height:900});
  for(const plant of [plants[0],plants[1],plants[39],plants[40],plants[89],plants[90],plants[122],plants[133],plants[149]]){
   await page.goto(`${base}/restoration-plants/${plant.id}`);
   const image=page.locator('.restoration-detail-image');await image.evaluate(img=>img.decode());
   if(await image.getAttribute('src')!==plant.imageUrl)throw Error('Wrong detail photo '+plant.sku);
   if(await page.locator('.plant-photo-note').count()!==1)throw Error('Missing credit');
   if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Overflow '+plant.sku+' at '+width);
  }
  await page.goto(base+'/trees-restoration-plants');
  if(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2))throw Error('Collection overflow');
  await page.waitForTimeout(1000);
  await page.screenshot({path:`qa/restoration-sourcing/catalogue-${width}.png`,fullPage:false});
 }
 const response=await page.request.get(base+'/api/restoration-catalog');const payload=await response.json();
 if(payload.plants.length!==150)throw Error('API count mismatch');
 if(await (await page.request.get(base+'/api/admin/content?resource=restoration')).status()!==403)throw Error('Admin endpoint not protected');
 console.log('PASS: 150 entries, four layer counts, fixed decoded images, search, pagination, cart, enquiry attachment, detail credits, mobile/desktop overflow, API and admin protection');
 await browser.close();
})().catch(error=>{console.error(error);process.exit(1)});
