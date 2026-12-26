import {copyFileSync,readFileSync,writeFileSync,mkdtempSync,rmSync} from "node:fs"
import {join,resolve} from "node:path"
import {tmpdir} from "node:os"
import {fileURLToPath} from "node:url"
import "./water/clock.js"
import "./water/motifs.js"
import "./water/visits.js"

const visits=globalThis.LakeVisits
const root=fileURLToPath(new URL("../../",import.meta.url))

export function selection(markdown) {
  const pair=[...markdown.matchAll(/\.\/assets\/(sky|lake)\/(winter|spring|summer|autumn)-(day|dawn|sunset|night)\.(png|gif)/g)]
  if(pair.length!==4||new Set(pair.map(m=>m[1]+m[4])).size!==4||
     !pair.every(m=>m[2]===pair[0][2]&&m[3]===pair[0][3]))throw new Error("Expected one matching seasonal pair")
  const [, ,season,phase]=pair[0]
  for(const [path,layer,,,ext] of pair)markdown=markdown.replace(path,"./assets/"+layer+"/visit-now."+ext)
  return {season,phase,markdown}
}

export async function skyLayer(key,phase) {
  let painting
  if(visits.painted(key)){
    const {loadImage,createCanvas}=await import("@napi-rs/canvas")
    const sheet=await loadImage(new URL("./water/details.webp",import.meta.url))
    painting=visits.material(sheet,createCanvas,key,phase)
  }
  return (ctx,t)=>visits.sky(ctx,key,t,phase,painting)
}

export async function renderVisit(folder,key,season,phase,months) {
  const {animator,encode}=await import("./render.mjs")
  const {frameCount}=await import("./route.mjs")
  const {animate}=await import("./lake.mjs")
  const top=await animator(season,phase,await skyLayer(key,phase))
  const water=await animate(months,season,phase,(c,t,x,plan)=>visits.water(c,key,t,x,plan))
  const palette=join(folder,"palette.png")
  await encode(top,frameCount(phase),join(folder,"sky.gif"),palette)
  await encode(water,frameCount(phase),join(folder,"lake.gif"),palette)
  writeFileSync(join(folder,"lake.png"),water(0,true).toBuffer("image/png"))
}

export function upcoming(instant) {
  const scenes=new Map()
  for(const delta of [0,86400000]){
    const day=new Date(instant.getTime()+delta)
    const key=visits.forDate(day)
    if(!key)continue
    const month=new Date(day.getTime()+3*3600000).getUTCMonth()
    scenes.set(key,["winter","spring","summer","autumn"][Math.floor(((month+1)%12)/3)])
  }
  return scenes
}

async function packageSkies(instant) {
  const scenes=upcoming(instant)
  if(!scenes.size)return
  const {animator,encode,interactiveSky}=await import("./render.mjs")
  const {frameCount}=await import("./route.mjs")
  const {phases}=await import("./sky.mjs")
  const page=join(root,"_site","lake.html")
  const html=readFileSync(page,"utf8")
  const slot='<video id="sky"'
  if(!html.includes(slot))throw new Error("Missing sky in lake page")
  const folder=mkdtempSync(join(tmpdir(),"profile-site-"))
  try{
    for(const [key,season] of scenes)for(const phase of phases){
      const draw=await animator(season,phase,await skyLayer(key,phase))
      const base=join(folder,"scene")
      const out=join(root,"_site","assets","sky","visit-"+key+"-"+phase)
      await encode(draw,frameCount(phase),base+".gif",join(folder,"palette.png"))
      interactiveSky(base+".gif")
      for(const ext of [".png",".mp4"])copyFileSync(base+ext,out+ext)
    }
    writeFileSync(page,html.replace(slot,slot+' data-scenes="'+[...scenes.keys()].join(" ")+'"'))
  }finally{
    rmSync(folder,{recursive:true,force:true})
  }
}

async function apply(key) {
  const path=join(root,"README.md")
  const {season,phase,markdown}=selection(readFileSync(path,"utf8"))
  const {months}=JSON.parse(readFileSync(join(root,"archive/lake.json"),"utf8"))
  if(months.length!==12)throw new RangeError("Expected one rolling year")
  const folder=mkdtempSync(join(tmpdir(),"profile-visit-"))
  try{
    await renderVisit(folder,key,season,phase,months)
    for(const layer of ["sky","lake"])for(const ext of [".gif",".png"]){
      copyFileSync(join(folder,layer+ext),join(root,"assets",layer,"visit-now"+ext))
    }
    writeFileSync(path,markdown)
  }finally{
    rmSync(folder,{recursive:true,force:true})
  }
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const instant=process.env.PROFILE_INSTANT?new Date(process.env.PROFILE_INSTANT):new Date()
  if(!Number.isFinite(instant.getTime()))throw new RangeError("Invalid instant")
  const key=visits.forDate(instant)
  if(process.argv[2]==="--active")console.log(key?"yes":"no")
  else if(process.argv[2]==="--site")await packageSkies(instant)
  else if(key)await apply(key)
}
