const sharp = require('sharp');
const fs = require('fs');
(async () => {
  const entries = JSON.parse(fs.readFileSync('data/restoration-photo-sources.json', 'utf8'));
  fs.mkdirSync('public/images/restoration-plants', {recursive:true});
  for (const entry of entries) {
    await sharp(`qa/restoration-sourcing/downloads/${entry.sku.toLowerCase()}.jpg`).rotate()
      .resize({width:1100,height:1100,fit:'inside',withoutEnlargement:true})
      .webp({quality:84}).toFile(`public${entry.imageUrl}`);
  }
  for (let start = 0; start < entries.length; start += 15) {
    const group = entries.slice(start, start + 15), tiles = [];
    for (let i = 0; i < group.length; i++) {
      const entry = group[i];
      const input = await sharp(`public${entry.imageUrl}`).resize(250,185,{fit:'contain',background:'#fff'}).toBuffer();
      const label = Buffer.from(`<svg width="250" height="45"><rect width="250" height="45" fill="white"/><text x="8" y="17" font-size="13">${entry.sku}</text><text x="8" y="35" font-size="11">${entry.botanicalName}</text></svg>`);
      const left=(i%5)*250, top=Math.floor(i/5)*230;
      tiles.push({input,left,top},{input:label,left,top:top+185});
    }
    await sharp({create:{width:1250,height:Math.ceil(group.length/5)*230,channels:3,background:'#ddd'}})
      .composite(tiles).jpeg().toFile(`qa/restoration-sourcing/review-${start+1}.jpg`);
  }
  console.log(`Optimized ${entries.length} photos and generated visual review sheets`);
})().catch(error=>{console.error(error);process.exit(1)});
