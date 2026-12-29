import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {createCanvas} from "@napi-rs/canvas"
import {selection,skyLayer,upcoming} from "./visit.mjs"
import "./water/trail.js"
import "./water/koi.js"

const {forDate,water}=globalThis.LakeVisits
const {frameCount}=globalThis.ProfileLoop
const {months}=JSON.parse(readFileSync(new URL("../../archive/lake.json",import.meta.url),"utf8"))
const dates=year=>{
  const values=[]
  for(let time=Date.UTC(year,0,1);time<Date.UTC(year+1,0,1);time+=86400000){
    const key=forDate(new Date(time))
    if(key)values.push(key)
  }
  return values
}

test("the profile date changes at midnight, including the extra day and the 256th day",()=>{
  const key=iso=>forDate(new Date(iso+"Z"))
  assert.equal(key("2028-02-28T20:59:59"),null)
  assert.equal(key("2028-02-28T21:00:00"),"leviathan")
  assert.equal(key("2028-02-29T21:00:00"),null)
  assert.equal(key("2027-09-13T10:00:00"),"bits")
  assert.equal(key("2028-09-12T10:00:00"),"bits")
  assert.equal(key("2028-09-13T10:00:00"),null)
  assert.equal(key("2026-12-31T21:00:00"),"bloom")
  assert.equal(key("2027-02-27T12:00:00"),"twins")
  assert.equal(new Set(dates(2028)).size,15)
  assert.equal(dates(2027).length,14)
})

test("a pair switches together, including posters, without touching totals or links",()=>{
  const source=readFileSync(new URL("../../README.md",import.meta.url),"utf8")
    .replaceAll("/visit-now.","/winter-day.")
  const {markdown,season,phase}=selection(source)
  assert.equal(markdown.replaceAll("/visit-now.","/"+season+"-"+phase+"."),source)
  assert.equal(markdown.match(/visit-now/g).length,4)
  assert.throws(()=>selection(source.replace("./assets/lake/","./backup/")))
  assert.throws(()=>selection(source+source))
})

test("the site includes both sides of a date boundary without publishing a calendar",()=>{
  assert.equal(upcoming(new Date("2028-04-10T20:59:59Z")).size,0)
  assert.deepEqual([...upcoming(new Date("2028-02-28T17:00:00Z"))],[["leviathan","winter"]])
  assert.deepEqual([...upcoming(new Date("2028-12-31T09:00:00Z"))],
    [["finale","winter"],["bloom","winter"]])
  assert.deepEqual([...upcoming(new Date("2028-12-31T21:00:00Z"))],[["bloom","winter"]])
})

function difference(a,b){
  let delta=0
  for(let i=3;i<a.length;i+=4)delta+=Math.abs(a[i]-b[i])
  return delta
}

test("the last displayed frame flows into the first in every scene and light",async()=>{
  const ctx=createCanvas(640,160).getContext("2d")
  ctx.scale(.5,.5)
  for(const key of dates(2028))for(const phase of globalThis.LakeTrail.phases){
    const paint=await skyLayer(key,phase)
    const plan=globalThis.LakeTrail.course(months,"winter",phase)
    const original=JSON.stringify(plan)
    const count=frameCount(phase)
    for(const [name,draw] of [["sky",t=>paint(ctx,t)],["water",t=>water(ctx,key,t,630,plan)]]){
      const frame=i=>{
        ctx.clearRect(0,0,1280,320)
        draw(i/count)
        return ctx.getImageData(0,0,640,160).data
      }
      const tag=[key,phase,name].join(" ")
      const first=frame(0),last=frame(count-1)
      const next=frame(1),before=frame(count-2)
      const seam=difference(last,first)
      const natural=Math.max(difference(before,last),difference(first,next))
      assert.ok(seam>0&&seam<=natural*1.65+400,tag+" seam "+seam+" neighbors "+natural)
      assert.ok(difference(first,frame(count-.0001))<seam*.05+100,tag+" reset")
      assert.ok(first.some(x=>x>0),tag+" blank")
      assert.ok(Buffer.from(first).equals(Buffer.from(frame(count))),tag+" repeat")
      assert.ok(!Buffer.from(first).equals(Buffer.from(frame(Math.round(count*.271)))),tag+" static")
    }
    assert.equal(JSON.stringify(plan),original)
  }
})

test("rockets ignite before their trail fades and leave no particle at respawn",()=>{
  const ctx=createCanvas(256,256).getContext("2d")
  const intensity=(u,willow)=>{
    ctx.clearRect(0,0,256,256)
    globalThis.LakeMotifs.flare(ctx,{x:128,y:96,r:82,u,color:"#ffb45c"},"night",willow)
    const rgba=ctx.getImageData(0,0,256,256).data
    let alpha=0
    for(let i=3;i<rgba.length;i+=4)alpha+=rgba[i]
    return alpha
  }
  for(const willow of [true,false]){
    for(let tick=-8;tick<=8;tick++)assert.ok(intensity(tick/400,willow)>10000)
    assert.equal(intensity(-.26,willow),0)
    assert.equal(intensity(.74,willow),0)
    assert.ok(intensity(.739,willow)<intensity(.6,willow)*.01)
  }
})
