import sharp from 'sharp'
import fs from 'node:fs'
let file=JSON.parse(fs.readFileSync('docs/sources.json'))[24][1],strips=[]
for(let page=0;page<520;page+=20) {
 const {data,info}=await sharp(file,{page,pages:20}).resize({width:50}).raw().toBuffer({resolveWithObject:true})
 let h=info.height/20
 for(let j=0;j<20;j++)strips.push({input:data.subarray(info.width*h*info.channels*j,info.width*h*info.channels*(j+1)),raw:{width:info.width,height:h,channels:info.channels},left:j*50,top:Math.floor(page/20)*h})
}
await sharp({create:{width:1000,height:26*strips[0].raw.height,channels:3,background:'white'}}).composite(strips).jpeg().toFile('docs/star-frames.jpg')