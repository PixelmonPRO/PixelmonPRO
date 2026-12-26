import {test} from "node:test"
import assert from "node:assert/strict"
import {createCanvas} from "@napi-rs/canvas"
import {drawBird} from "./flight.mjs"
import {feathers,phases,seasons} from "./sky.mjs"
import {animator,frames,height,width} from "./render.mjs"

function delta(a,b) {
  let total=0
  for(let i=0;i<a.length;i+=4) total+=Math.abs(a[i+3]-b[i+3])
  return total
}

test("the silhouette keeps moving through the loop boundary without a held or broken frame",()=>{
  const ink=createCanvas(width,height).getContext("2d")
  function alpha(i) {
    ink.clearRect(0,0,width,height)
    drawBird(ink,i/frames,feathers("sunset"))
    return ink.getImageData(430,0,530,height).data
  }
  const first=alpha(0), motion=[]
  let last=first
  for (let i=1;i<=frames;i++) {
    const pixels=alpha(i)
    motion.push(delta(last,pixels))
    last=pixels
  }
  assert.ok(Math.min(...motion)>0)
  assert.ok(delta(first,last)<Math.min(...motion)*.01)
  assert.ok(motion.at(-1)<Math.max(...motion.slice(0,-1))*1.1)
})

test("wingtip, far wing and ribbon change position independently of the body",()=>{
  const ink=createCanvas(width,height).getContext("2d")
  const parts=[[590,20,110,77],[830,70,80,78],[515,182,95,90]]
  const sums=parts.map(()=>[])
  for(let i=0;i<frames;i+=3){
    ink.clearRect(0,0,width,height)
    drawBird(ink,i/frames,feathers("day"))
    for(const [k,area] of parts.entries()){
      const rgba=ink.getImageData(...area).data
      let areaSum=0
      for(let j=3;j<rgba.length;j+=4) areaSum+=rgba[j]/255
      sums[k].push(areaSum)
    }
  }
  for(const samples of sums)assert.ok(Math.max(...samples)-Math.min(...samples)>150)
})

test("the weather and the bird return to the same pose in every scene",async()=>{
  for(const s of seasons)for(const p of phases){
    const draw=await animator(s,p)
    const a=draw(0).getContext("2d").getImageData(0,0,width,height).data
    const b=draw(frames).getContext("2d").getImageData(0,0,width,height).data
    let error=0
    for(let i=0;i<a.length;i++)error+=Math.abs(a[i]-b[i])
    assert.ok(error<255,s+" "+p+" wrap error "+error)
  }
})
