import {createCanvas,loadImage} from "@napi-rs/canvas"
import {writeFileSync} from "node:fs"
import "./water/trail.js"

const {width,height,seasons}=globalThis.LakeTrail
const atlas=createCanvas(width,height*seasons.length)
const ctx=atlas.getContext("2d")
const ramp=(low,high,n)=>Math.max(0,Math.min(1,(n-low)/(high-low)))

const surface={
  winter:(r,g,b)=>ramp(23,87,r)*ramp(93,154,g),
  spring:(r,g,b)=>Math.max(ramp(-52,-3,r-b),ramp(120,167,r)),
  summer:(r,g,b,x,y)=>{
    const pads=(x<465&&y>115)||(x>625&&y<78)||(x>883&&y>164)
    const willow=x<480&&y<95
    return pads||willow?ramp(10,46,g-b)*ramp(-81,-30,r-b):0
  },
  autumn:(r,g,b)=>ramp(-22,32,r-g)*ramp(54,95,r),
}

for(const [index,season] of seasons.entries()){
  const bank=await loadImage(new URL("./water/"+season+".webp",import.meta.url))
  const top=index*height
  ctx.drawImage(bank,0,top,width,height)
  const pixels=ctx.getImageData(0,top,width,height)
  const data=pixels.data
  for(let i=0;i<data.length;i+=4){
    const x=(i/4)%width,y=Math.floor(i/4/width)
    const amount=surface[season](data[i],data[i+1],data[i+2],x,y)
    data[i]=data[i+1]=data[i+2]=255
    data[i+3]=Math.round(amount*15)*17
  }
  ctx.putImageData(pixels,0,top)
}
writeFileSync(new URL("./water/cover.png",import.meta.url),atlas.toBuffer("image/png"))
