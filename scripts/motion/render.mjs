import { createCanvas, loadImage } from "@napi-rs/canvas"
import { execFileSync, spawn } from "node:child_process"
import { mkdirSync, mkdtempSync, rmSync, statSync } from "node:fs"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { fileURLToPath } from "node:url"
import { pipeline } from "node:stream/promises"
import { once } from "node:events"
import { drawBird } from "./flight.mjs"
import { behind, finish } from "./effects.mjs"
import { frameCount, fps, pose } from "./route.mjs"
import {canopy,overhang} from "./seasons.mjs"
import { foreground } from "./verge.mjs"
import { lakeside } from "./lakeside.mjs"
import { twinkle } from "./firmament.mjs"
import { seasons, phases, feathers, backdrop, poles, sceneryName, air } from "./sky.mjs"

export const width = 1280, height = 320
const here = fileURLToPath(new URL(".",import.meta.url))
const common = ["-nostdin","-hide_banner","-loglevel","error","-y"]

export async function animator(season, phase, scenery) {
  if (!seasons.includes(season) || !phases.includes(phase)) throw new RangeError("Unknown season or light")
  const frames = frameCount(phase)
  const [plate,horizon,land,atlas] = await Promise.all([
    loadImage(join(here,"sky.png")),
    loadImage(join(here,"paint",sceneryName(season,phase)+".webp")),
    phase==="day"?null:loadImage(join(here,"paint",sceneryName(season,"day")+".webp")),
    loadImage(join(here,"paint","canopy.webp")),
  ])
  const branch=canopy(atlas,season,phase)
  const structures=poles(plate,season,phase)
  overhang(structures.getContext("2d"),branch,season)
  const sky=backdrop(horizon,season,phase,land)
  const canvas = createCanvas(width,height)
  const ctx = canvas.getContext("2d")
  const colors = feathers(phase)
  return index => {
    const t=index/frames
    ctx.drawImage(sky,0,0)
    const state=pose(t,phase,season)
    twinkle(ctx,t,season,phase)
    lakeside(ctx,t,season,phase,state.u)
    scenery?.(ctx,t,phase)
    air(ctx,t,season,phase,false,state)
    ctx.drawImage(structures,0,0)
    behind(ctx,t,state)
    drawBird(ctx,state,colors)
    finish(ctx,t,state,structures)
    foreground(ctx,t,season,phase)
    air(ctx,t,season,phase,true,state)
    return canvas
  }
}

function* pixels(draw, frames, stride) {
  for (let i=0; i<frames; i+=stride) {
    const canvas=draw(i)
    const frame=canvas.getContext("2d").getImageData(0,0,canvas.width,canvas.height)
    yield Buffer.from(frame.data.buffer)
  }
}

export async function encode(draw, frames, target, palette) {
  const sample=draw(0)
  const raw=["-f","rawvideo","-pixel_format","rgba","-video_size",sample.width+"x"+sample.height,"-framerate",String(fps),"-i","pipe:0"]
  execFileSync("ffmpeg",[...common,...raw,"-vf","palettegen=stats_mode=full","-frames:v","1","-threads","1",palette],
               {input:Buffer.concat([...pixels(draw,frames,Math.floor(frames/12))]),timeout:30000})
  const ff = spawn("ffmpeg",[...common,...raw,"-i",palette,"-lavfi",
    "paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle","-gifflags","+transdiff+offsetting",
    "-loop","0","-threads","2",target],{stdio:["pipe","ignore","inherit"],timeout:120000})
  const [[code]] = await Promise.all([once(ff,"close"),pipeline(pixels(draw,frames,1),ff.stdin)])
  if (code !== 0) throw new Error("GIF encoder failed for "+target)
  execFileSync("ffmpeg",[...common,"-i",target,"-frames:v","1","-threads","1",target.replace(/\.gif$/, ".png")],{timeout:30000})
}

export function interactiveSky(gif) {
  const target=gif.replace(/\.gif$/, ".mp4")
  execFileSync("ffmpeg",[...common,"-ignore_loop","1","-i",gif,"-an","-c:v","libx264",
    "-pix_fmt","yuv420p","-crf","19","-g","75","-threads","2","-movflags","+faststart",target],{timeout:60000})
}

async function main(options) {
  const out=join(here,"../../assets/sky")
  const names=seasons.flatMap(s=>phases.map(p=>s+"-"+p))
  const wanted=options.length ? options : names
  if (!wanted.every(name=>names.includes(name))) throw new RangeError("Expected season-light, e.g. winter-dawn")
  const tmp=mkdtempSync(join(tmpdir(),"profile-flight-"))
  try {
    mkdirSync(out,{recursive:true})
    for (const name of wanted) {
      const [season, phase] = name.split("-")
      const target=join(out,name+".gif")
      await encode(await animator(season,phase),frameCount(phase),target,join(tmp,"colors.png"))
      interactiveSky(target)
      console.log(name,statSync(target).size)
    }
  } finally {
    rmSync(tmp,{recursive:true,force:true})
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  await main(process.argv.slice(2))
}
