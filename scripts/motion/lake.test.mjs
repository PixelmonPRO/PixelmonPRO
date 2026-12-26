import {test} from "node:test"
import assert from "node:assert/strict"
import {createCanvas,loadImage} from "@napi-rs/canvas"
import {animate} from "./lake.mjs"
import {frameCount} from "./route.mjs"
import "./water/trail.js"
import "./water/koi.js"

const {course,width,height,phases,seasons,prepare,render}=globalThis.LakeTrail
const year=Array.from({length:12},(_,i)=>({key:"2024-"+String(i+1).padStart(2,"0"),
  size:new Date(Date.UTC(2024,i+1,0)).getUTCDate(),points:[]}))
const sample=year.map((m,i)=>({...m,points:i===1?[[1,2,1],[14,1,0],[29,7,3]]:[]}))

test("the koi reaches every light in order, including a rare day in February",()=>{
  for(const season of seasons)for(const phase of phases){
    const route=course(sample,season,phase)
    assert.equal(route.days.length,3)
    for(const marker of route.days){
      const path=marker.visit*route.speed-63
      assert.ok(Math.abs((route.dir===1?path:width-path)-marker.x)<.001)
      assert.equal(route.y(marker.x),marker.y)
    }
    const order=[...route.days].sort((a,b)=>a.visit-b.visit).map(d=>d.points[0][0])
    assert.deepEqual(order,["day","dawn"].includes(phase)?[1,14,29]:[29,14,1])
  }
})

test("grouping preserves a leap year of contributions, zoom restores all individual dates",()=>{
  const dense=year.map(m=>({...m,points:Array.from({length:m.size},(_,i)=>[i+1,i+1,1])}))
  const route=course(dense,"winter","night")
  assert.equal(route.days.reduce((s,p)=>s+p.commits,0),366)
  assert.equal(route.days.length,24)
  assert.equal(route.days.reduce((s,p)=>s+p.total,0),dense.reduce((n,m)=>n+m.size*(m.size+1)/2,0))
  assert.equal(course(dense,"spring","day","all","2024-02").days.length,29)
  assert.equal(course(sample,"summer","night","commits").days.length,2)
  assert.deepEqual(course(year,"summer","sunset").days,[])
})

test("each phase returns to its first frame, including the empty route",async()=>{
  for(const season of seasons)for(const phase of phases){
    const draw=await animate(phase==="dawn"?year:sample,season,phase)
    const frames=frameCount(phase)
    const first=draw(0).toBuffer("image/png")
    assert.ok(!draw(frames/3).toBuffer("image/png").equals(first))
    assert.ok(draw(frames).toBuffer("image/png").equals(first))
  }
})

test("new routes move the lights but preserve their month, counts and encounter order",()=>{
  const original=course(sample,"summer","night")
  const shuffled=course(sample,"summer","night","all","",1)
  assert.deepEqual(original.days.map(({key,value,x,visit})=>[key,value,x,visit]),shuffled.days.map(({key,value,x,visit})=>[key,value,x,visit]))
  assert.notDeepEqual(original.days.map(d=>d.y),shuffled.days.map(d=>d.y))
})


test("the surface hides the koi and its wake but leaves calendar markers visible",async()=>{
  const load=name=>loadImage(new URL("./water/"+name,import.meta.url))
  const [water,bank,atlas]=await Promise.all(["day.webp","winter.webp","cover.png"].map(load))
  assert.deepEqual([atlas.width,atlas.height],[width,height*seasons.length])
  const plan=course(year,"winter","day")
  const base=prepare(createCanvas,plan,water,bank,atlas)
  const ctx=createCanvas(width,height).getContext("2d")
  const pixels=canvas=>canvas.getContext("2d").getImageData(0,0,width,height).data
  const surface=pixels(base.surface)
  const bottom=pixels(base.background)
  render(ctx,plan,base,0)
  const painted=pixels(ctx.canvas)
  let covered=0,open=0
  for(let i=0;i<surface.length;i+=4){
    if(surface[i+3]===255){
      assert.equal(painted[i],bottom[i])
      covered++
    }else if(!surface[i+3]&&Math.abs(painted[i]-bottom[i])>45)open++
  }
  assert.ok(covered>12000&&open>600)
  base.surface=base.background
  render(ctx,plan,base,0)
  assert.deepEqual(pixels(ctx.canvas),bottom)
  const live=course(sample,"winter","day")
  render(ctx,live,base,0,true)
  const {x,y}=live.days[0]
  const offset=4*(Math.round(y)*width+Math.round(x))
  assert.ok(pixels(ctx.canvas)[offset]>bottom[offset]+60)
})

test("each season keeps a clear channel and has its own surface objects",async()=>{
  const atlas=await loadImage(new URL("./water/cover.png",import.meta.url))
  const ctx=createCanvas(width,height).getContext("2d")
  const masks=[]
  for(const [i,season] of seasons.entries()){
    ctx.clearRect(0,0,width,height)
    ctx.drawImage(atlas,0,-height*i)
    const alpha=ctx.getImageData(0,0,width,height).data.filter((_,j)=>j%4===3)
    const middle=alpha.slice(96*width,124*width)
    assert.ok(middle.filter(a=>a>128).length<middle.length*.12,season)
    assert.ok(alpha.filter(a=>a>128).length>width*height*.09,season)
    for(const previous of masks)assert.ok(alpha.filter((a,j)=>Math.abs(a-previous[j])>128).length>width*height*.13)
    masks.push(alpha)
  }
})

test("calendar cutoffs preserve all contributions, filter individual commits and retain monthly detail",()=>{
  const daily=year.map(m=>({...m,ends:[15,m.size],
    points:Array.from({length:m.size},(_,i)=>[i+1,100,i%2===0?10:0])}))
  const plan=course(daily,"winter","sunset")
  assert.equal(plan.days.length,24)
  assert.equal(plan.days.reduce((n,d)=>n+d.total,0),36600)
  assert.ok(plan.days.every((d,i)=>!i||d.x-plan.days[i-1].x>2*d.radius+12))
  assert.ok(plan.trailScale<.1)
  assert.ok(plan.days.every(d=>d.points.every(p=>p[0]<=15) || d.points.every(p=>p[0]>15)))
  const commits=course(daily,"winter","sunset","commits")
  assert.deepEqual(commits.days.flatMap(d=>d.points),daily.flatMap(m=>m.points.filter(p=>p[2]>0)))
  assert.ok(commits.days.every(d=>d.value===d.commits))
  const zoom=course(daily,"winter","sunset","all","2024-02")
  assert.equal(zoom.days.length,29)
  assert.ok(zoom.days.every(d=>d.points.length===1))
  assert.equal(course(daily,"winter","sunset","commits","2024-02").days.length,15)
})
