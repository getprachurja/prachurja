const sharp=require('sharp');const fs=require('fs');
(async()=>{
const manifest=JSON.parse(fs.readFileSync('data/plant-photo-sources.json','utf8'));
fs.mkdirSync('public/images/plant-photos',{recursive:true});
for(const entry of manifest){
 await sharp(`qa/photo-sourcing/downloads/${entry.sku.toLowerCase()}.jpg`).rotate().resize({width:1200,height:1200,fit:'inside',withoutEnlargement:true}).webp({quality:86}).toFile(`public${entry.imageUrl}`);
}
for(let start=0;start<manifest.length;start+=12){
const entries=manifest.slice(start,start+12);const tiles=[];
for(let i=0;i<entries.length;i++){
 const e=entries[i];const image=await sharp(`public${e.imageUrl}`).resize(250,185,{fit:'contain',background:'#fff'}).toBuffer();
 const text=Buffer.from(`<svg width="250" height="45"><rect width="250" height="45" fill="white"/><text x="8" y="17" font-size="13">${e.sku}</text><text x="8" y="35" font-size="11">${e.commonName.replace(/[&<>]/g,'').slice(0,38)}</text></svg>`);
 const left=(i%4)*250,top=Math.floor(i/4)*230;tiles.push({input:image,left,top},{input:text,left,top:top+185});
}
await sharp({create:{width:1000,height:Math.ceil(entries.length/4)*230,channels:3,background:'#ddd'}}).composite(tiles).jpeg().toFile(`qa/photo-sourcing/review-${start+1}.jpg`);
}
console.log('Optimized 55 photos and generated review sheets');
})();
