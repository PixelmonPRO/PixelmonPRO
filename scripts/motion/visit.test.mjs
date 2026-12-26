import {test} from "node:test"
import assert from "node:assert/strict"
import {readFileSync} from "node:fs"
import {createCanvas} from "@napi-rs/canvas"
import {selection} from "./visit.mjs"
import "./water/trail.js"
import "./water/koi.js"

const {forDate,sky,water}=globalThis.LakeVisits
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

test("all variants loop on both layers and leave the contribution route intact",()=>{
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
      const draw=t=>sky(ctx,key,t,phase)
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
