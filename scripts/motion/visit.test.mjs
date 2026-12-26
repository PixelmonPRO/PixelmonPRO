import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {createCanvas} from "@napi-rs/canvas"
import {selection,skyLayer,upcoming} from "./visit.mjs"
import "./water/trail.js"
import "./water/koi.js"

const {forDate,water}=globalThis.LakeVisits
const {months}=JSON.parse(readFileSync(new URL("../../archive/lake.json",import.meta.url),"utf8"))
const dates=year=>{
  const values=[]
  for(let time=Date.UTC(year,0,1);time<Date.UTC(year+1,0,1);time+=86400000){
    const key=forDate(new Date(time))
    if(key)values.push(key)
  }
  return values
}

test("dates follow midnight in Moscow, including the extra day and the 256th day",()=>{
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

test("all variants loop on both layers and leave the contribution route intact",async()=>{
  const ctx=createCanvas(1280,320).getContext("2d")
  const plan=globalThis.LakeTrail.course(months,"winter","day")
  const original=JSON.stringify(plan)
  function frame(f,t){
    ctx.clearRect(0,0,1280,320)
    f(t)
    return ctx.getImageData(0,0,1280,320).data
  }
  for(const key of dates(2028)){
    for(const phase of ["day","night","sunset","dawn"]){
      const paint=await skyLayer(key,phase)
      const draw=t=>paint(ctx,t)
      const first=frame(draw,0)
      assert.ok(first.some(x=>x>0),key)
      const last=frame(draw,1)
      let error=0
      for(let j=0;j<first.length;j++)error+=Math.abs(first[j]-last[j])
      assert.ok(error<1500,key+" sky wrap "+error)
      assert.ok(!Buffer.from(first).equals(Buffer.from(frame(draw,.271))),key)
    }
    const draw=t=>water(ctx,key,t,630,plan)
    const first=frame(draw,0)
    assert.ok(first.some(x=>x>0),key)
    const last=frame(draw,1)
    let error=0
    for(let j=0;j<first.length;j++)error+=Math.abs(first[j]-last[j])
    assert.ok(error<1500,key+" water wrap "+error)
    assert.equal(JSON.stringify(plan),original)
  }
})
