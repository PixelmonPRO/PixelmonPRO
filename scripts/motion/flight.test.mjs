import { test } from "node:test"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { buildLakes, preview } from "./lake.mjs"
import { execFileSync } from "node:child_process"
import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"
import { createCanvas } from "@napi-rs/canvas"
import { skeleton } from "./plumage.mjs"
import { streamers } from "./train.mjs"
import { drawBird, gaze, beak } from "./flight.mjs"
import { finish } from "./effects.mjs"
import { feathers, phases, seasons } from "./sky.mjs"
import { twinkle } from "./firmament.mjs"
import { lakeside } from "./lakeside.mjs"
import { foreground } from "./verge.mjs"
import { animator, height, width } from "./render.mjs"
import { fps, frameCount, pose, rail, world } from "./route.mjs"

function inkCount(frame) {
  let count=0
  for(let i=3;i<frame.data.length;i+=4) if(frame.data[i]>16)count++
  return count
}

test("the flight crosses the landscape with head up, no vertical clipping and a brief return",()=>{
  const ctx=createCanvas(width,height+40).getContext("2d")
  ctx.translate(0,20)
  for(const phase of phases){
    let outside=0
    const xs=[]
    for(let i=0;i<frameCount(phase);i++){
      ctx.clearRect(0,-20,width,height+40)
      const state=drawBird(ctx,pose(i/frameCount(phase),phase),feathers(phase))
      assert.equal(inkCount(ctx.getImageData(0,0,width,20)),0,phase+" top "+i)
      assert.equal(inkCount(ctx.getImageData(0,height+20,width,20)),0,phase+" bottom "+i)
      if(state.x<25 || state.x>width) {
        if(!inkCount(ctx.getImageData(0,20,width,height))) outside++
      } else {
        xs.push(state.x)
        const head=gaze(state)
        assert.ok(head.y<0,phase+" head "+i)
        if(!state.settle)assert.ok(head.x>40)
      }
    }
    assert.ok(Math.max(...xs)-Math.min(...xs)>1200)
    assert.ok(outside<=8,phase+" empty sky "+outside)
  }
})

test("the dawn landing holds both feet on the crossbar while the wings fold and open again",()=>{
  const ctx=createCanvas(width,height).getContext("2d")
  let frames=0
  const spans=[]
  for(let i=0;i<frameCount("dawn");i++){
    ctx.clearRect(0,0,width,height)
    const m=drawBird(ctx,pose(i/frameCount("dawn"),"dawn"),feathers("dawn"))
    if(!m.contact)continue
    frames++
    for(const x of [1084,1096]){
      assert.ok(inkCount(ctx.getImageData(x-2,135,5,3))>0,"missing rail contact "+i)
    }
    spans.push(inkCount(ctx.getImageData(985,20,58,82)))
  }
  assert.ok(frames>=45)
  assert.ok(spans[0]>150&&spans.at(-1)>150)
  assert.equal(Math.min(...spans),0)
})

test("the daylight dive recovers and the night ice bursts in open sky",()=>{
  const day=Array.from({length:192},(_,i)=>pose(i/192,"day"))
  const lowest=day.reduce((a,b)=>a.y>b.y?a:b)
  assert.ok(lowest.y>200)
  assert.ok(day.some(p=>p.u>lowest.u&&p.y<110))
  const canvas=createCanvas(width,height)
  const ctx=canvas.getContext("2d")
  const ice=[]
  for(let i=0;i<240;i++){
    ctx.clearRect(0,0,width,height)
    const m=pose(i/240,"night")
    if(m.u<.35 || m.u>.69)continue
    finish(ctx,i/240,m,canvas)
    ice.push([m.u,inkCount(ctx.getImageData(708,75,85,80)),inkCount(ctx.getImageData(832,34,80,80))])
  }
  assert.equal(ice[0][1]+ice[0][2],0)
  assert.ok(ice.some(([u,path])=>u<.54&&path>500))
  assert.ok(ice.some(([u,,star])=>u>.58&&star>100))
  assert.equal(ice.at(-1)[1]+ice.at(-1)[2],0)
})

test("the full scene returns to its opening pose and weather in every season",async()=>{
  for(const s of seasons)for(const p of phases){
    const draw=await animator(s,p)
    const a=draw(0).getContext("2d").getImageData(0,0,width,height).data
    const b=draw(frameCount(p)).getContext("2d").getImageData(0,0,width,height).data
    let error=0
    for(let i=0;i<a.length;i++)error+=Math.abs(a[i]-b[i])
    assert.ok(error<255,s+" "+p+" wrap error "+error)
  }
})

test("sky and lake GIFs use the same frame clock and repeat without a cut",async()=>{
  await buildLakes(preview,seasons)
  const {files}=JSON.parse(readFileSync(new URL("../../assets/lake/manifest.json",import.meta.url),"utf8"))
  for(const season of seasons)for(const phase of phases)for(const layer of ["sky","lake"]){
    const scene=layer+"/"+season+"-"+phase
    const name=season+"-"+phase+".gif"
    const file=layer==="lake"&&!(name in files)?join(preview,name):fileURLToPath(new URL("../../assets/"+scene+".gif",import.meta.url))
    const frames=frameCount(phase)
    const [w,h]=layer==="sky"?[320,80]:[288,56]
    const stride=w*h*3
    assert.ok(readFileSync(file).includes(Buffer.from("NETSCAPE2.0\x03\x01\0\0\0")),scene+" infinite loop")
    const timing=JSON.parse(execFileSync("ffprobe",["-v","error","-show_entries","frame=duration_time",
      "-of","json",file],{timeout:20000}))
    assert.equal(timing.frames.length,frames,scene)
    assert.ok(timing.frames.every(f=>Number(f.duration_time)===1/fps),scene+" frame delay")
    const rgb=execFileSync("ffmpeg",["-v","error","-ignore_loop","1","-i",file,"-vf","scale="+w+":"+h+":flags=area",
      "-pix_fmt","rgb24","-f","rawvideo","-"],{maxBuffer:stride*(frames+1),timeout:20000})
    assert.equal(rgb.length,frames*stride,scene)
    const difference=(a,b)=>{
      let sum=0
      for(let i=0;i<stride;i++)sum+=Math.abs(rgb[a*stride+i]-rgb[b*stride+i])
      return sum
    }
    const seam=difference(frames-1,0)
    const neighbor=Math.max(difference(frames-2,frames-1),difference(0,1))
    assert.ok(seam>0&&seam<neighbor*1.5,scene+" boundary "+seam+" vs "+neighbor)
  }
})


test("the airframe keeps both wings on the shoulder and the ribbon on the moving rump",()=>{
  for(const p of phases){
    const frames=frameCount(p)
    let travel=0
    let previous
    for(let i=0;i<frames;i++){
      const m=pose(i/frames,p,"summer")
      for(const far of [true,false]){
        const [x,y]=skeleton(m,far)[0]
        assert.ok(Math.hypot(x-m.shoulder[0],y-m.shoulder[1])<4)
      }
      const segments=streamers(m)
      assert.deepEqual(segments[0],m.rump)
      let length=0
      for(let j=1;j<segments.length;j++){
        const [x,y]=segments[j], [ax,ay]=segments[j-1]
        length+=Math.hypot(x-ax,y-ay)
      }
      assert.ok(Math.abs(length-210)<.001,p+" frame "+i+" stretched tail")
      const tip=world(m,segments.at(-1))
      if(previous&&Math.abs(m.x-previous.m.x)<100){
        const delta=Math.hypot(tip[0]-previous.tip[0],tip[1]-previous.tip[1])
        travel=Math.max(travel,delta)
      }
      previous={tip,m}
    }
    assert.ok(travel<40,p+" tail jumped by "+travel)
  }
})

test("the beak tracks the ice crystal during recoil and the summer pursuit changes the glide",()=>{
  const head=pose(.48,"sunset","summer")
  const flight=Array.from({length:216},(_,i)=>pose(i/216,"sunset","summer"))
  assert.equal(head.firefly,null)
  const chase=flight.filter(p=>p.firefly?.strength>.8)
  assert.ok(chase.length>35)
  assert.ok(chase.every(m=>m.firefly.x>beak(m)[0]))
  assert.ok(flight.some((m,i)=>Math.abs(m.y-pose(i/216,"sunset","spring").y)>12))
  for(let i=195;i<=204;i++){
    const m=pose(i/240,"night","winter")
    const h=gaze(m)
    const [x,y]=world(m,[h.x,h.y])
    const direction=Math.atan2(74-y,871-x)
    assert.ok(Math.abs(h.angle+m.pitch-direction)<.01)
  }
})


test("the meteor crosses the night sky while the daylight layer stays clear",()=>{
  const ctx=createCanvas(width,height).getContext("2d")
  twinkle(ctx,.246,"winter","day")
  assert.equal(inkCount(ctx.getImageData(0,0,width,height)),0)
  twinkle(ctx,.246,"winter","night")
  assert.ok(inkCount(ctx.getImageData(778,16,125,66))>75)
  assert.ok(inkCount(ctx.getImageData(35,18,110,100))>0)
})

test("the ice burst reflects in the water below the crystal and then disappears",()=>{
  const lights=u=>{
    const ctx=createCanvas(width,height).getContext("2d")
    lakeside(ctx,.2,"winter","night",u)
    return ctx.getImageData(817,259,105,54).data
  }
  const before=lights(.42)
  assert.deepEqual(lights(.75),before)
  assert.notDeepEqual(lights(.535),before)
})

test("the moving branches frame the corners without covering the landing rail",()=>{
  const ctx=createCanvas(width,height).getContext("2d")
  for(const season of seasons){
    for(const t of [0,.25,.5,.75]){
      ctx.clearRect(0,0,width,height)
      foreground(ctx,t,season,"day")
      assert.equal(inkCount(ctx.getImageData(0,0,width,235)),0)
      assert.equal(inkCount(ctx.getImageData(160,0,990,height)),0)
      assert.ok(inkCount(ctx.getImageData(1180,241,100,79))>100)
    }
  }
})
