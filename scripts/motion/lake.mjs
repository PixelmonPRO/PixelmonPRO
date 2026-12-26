import { createCanvas,loadImage } from "@napi-rs/canvas"
import { mkdirSync,mkdtempSync,readFileSync,writeFileSync,rmSync,copyFileSync,existsSync } from "node:fs"
import { createHash } from "node:crypto"
import { fileURLToPath } from "node:url"
import { join,resolve } from "node:path"
import { tmpdir } from "node:os"
import { frameCount } from "./route.mjs"
import { encode } from "./render.mjs"
import "./water/trail.js"
import "./water/koi.js"

const {seasons,phases,course,render,width,height}=globalThis.LakeTrail
const here=fileURLToPath(new URL(".",import.meta.url))
const file=join(here,"../../archive/lake.json")
const published=join(here,"../../assets/lake")
export const preview=join(here,"../../.cache/lake")
const namesFor=season=>phases.map(phase=>season+"-"+phase)
function digest(path) {
  const bytes=readFileSync(path)
  const data=/\.(?:m?js|json)$/.test(path)?bytes.toString("utf8").replaceAll("\r\n","\n"):bytes
  return createHash("sha256").update(data).digest("hex")
}

export async function animate(months,season,phase,scenery) {
  const frames=frameCount(phase)
  const plan=course(months,season,phase)
  plan.scenery=scenery
  const canvas=createCanvas(width,height)
  const ctx=canvas.getContext("2d")
  const [water,bank,cover]=await Promise.all([phase+".webp",season+".webp","cover.png"].map(name=>
    loadImage(join(here,"water",name))))
  const background=globalThis.LakeTrail.prepare(createCanvas,plan,water,bank,cover)
  const gif=createCanvas(936,182)
  const dest=gif.getContext("2d")
  dest.imageSmoothingQuality="high"
  return (index,still=false)=>{
    ctx.clearRect(0,0,width,height)
    dest.clearRect(0,0,gif.width,gif.height)
    render(ctx,plan,background,(index%frames)/frames,still)
    dest.drawImage(canvas,0,0,gif.width,gif.height)
    return gif
  }
}

export async function buildLakes(output,selected) {
  if(!selected.length||!selected.every(season=>seasons.includes(season)))throw new RangeError("Unknown season")
  const assets=selected.flatMap(namesFor)
  const dest=join(output,"manifest.json")
  const sources=[file, ...["lake.mjs","render.mjs","water/clock.js","package-lock.json","water/koi.js","water/trail.js","water/cover.png",
    ...[...phases,...seasons].map(p=>"water/"+p+".webp")].map(name=>join(here,name))]
  const input=createHash("sha256").update(sources.map(digest).join("/")).digest("hex")
  const names=assets.flatMap(key=>[key+".gif",key+".png"])
  const cache=existsSync(dest)?JSON.parse(readFileSync(dest,"utf8")):null
  if(cache?.input===input&&Object.keys(cache.files).length===names.length){
    if(names.every(name=>existsSync(join(output,name))&&cache.files[name]===digest(join(output,name)))){
      console.log("Lake artwork matches the calendar.")
      return
    }
  }
  const {months}=JSON.parse(readFileSync(file,"utf8"))
  if(months.length!==12)throw new RangeError("Expected one rolling year")
  const tmp=mkdtempSync(join(tmpdir(),"lake-trail-"))
  try {
    for(const name of assets){
      const [season,phase]=name.split("-")
      const draw=await animate(months,season,phase)
      await encode(draw,frameCount(phase),join(tmp,name+".gif"),join(tmp,"palette.png"))
      writeFileSync(join(tmp,name+".png"),draw(0,true).toBuffer("image/png"))
      console.log(name)
    }
    const files=Object.fromEntries(names.map(name=>[name,digest(join(tmp,name))]))
    mkdirSync(output,{recursive:true})
    for(const name of names)copyFileSync(join(tmp,name),join(output,name))
    writeFileSync(dest,JSON.stringify({input,files},null,2)+"\n")
  } finally {
    rmSync(tmp,{recursive:true,force:true})
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const season=process.argv[2]
  if(!season||season==="--all")await buildLakes(preview,seasons)
  else await buildLakes(process.argv[3]||published,[season])
}
