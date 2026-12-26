import {createCanvas,Path2D} from "@napi-rs/canvas"
import {rail} from "./route.mjs"

export const post = new Path2D("M118 0L251 126L248 320H293L290 160L308 177V147L291 131L289 0H251L250 95L152 0Z")

const tones = {
  dawn: ["#525581","#2f3459","#ffc9af"],
  day: ["#45688c","#213a61","#d8efff"],
  sunset: ["#473659","#261e44","#ffa077"],
  night: ["#162948","#070e21","#6b98c6"],
}

function line(ctx,color,width,shape) {
  ctx.strokeStyle=color
  ctx.lineWidth=width
  ctx.stroke(new Path2D(shape))
}

function insulator(ctx,x,shade,light) {
  ctx.save()
  ctx.translate(x,0)
  ctx.fillStyle=shade
  ctx.fillRect(-1.4,140,2.8,55)
  for(let i=0;i<10;i++){
    const y=149+4.25*i
    ctx.fillRect(-4.8,y,9.6,2.6)
    ctx.fillStyle=light+"80"
    ctx.fillRect(-4.6,y,3.2,.8)
    ctx.fillStyle=shade
  }
  ctx.fillRect(-7,192,14,3.6)
  ctx.restore()
}

function pylon(ctx,phase,season) {
  const [top,base,rim]=tones[phase]
  const fill=ctx.createLinearGradient(0,53,0,320)
  fill.addColorStop(0,top)
  fill.addColorStop(1,base)
  ctx.lineJoin="round"
  ctx.lineCap="round"
  line(ctx,base+"c7",.95,"M929 193Q950 219 998 152M929 193L1034 69M929 194L872 320M932 194L895 320M1257 195L1197 320M1257 194L1305 159")
  line(ctx,base+"80",.9,"M1002 69H1034L1002 89")
  line(ctx,fill,7.6,"M993 205L1113 324M1194 205L1076 323")
  for(const x of [1002,1185]){
    line(ctx,fill,8,"M"+x+" 57l1.8 270")
    ctx.fillStyle=base+"8c"
    ctx.fillRect(x+1,56,2.4,264)
    ctx.fillStyle=rim+"85"
    ctx.fillRect(x-3.9,58,1.05,262)
  }
  ctx.save()
  ctx.translate(0,rail.y)
  ctx.fillStyle=fill
  ctx.fillRect(929,0,329,7.4)
  ctx.fillStyle=rim+"b2"
  ctx.fillRect(930,0,327,1.05)
  ctx.fillStyle=base
  ctx.fillRect(929,5.9,329,1.5)
  if(season==="winter") {
    ctx.fillStyle=phase==="night"?"#7eabd2":"#f1f8ff"
    ctx.fill(new Path2D("M933 0Q953 -3 974 -1L1010 -2Q1037 -2 1060 0H1123Q1156 -3 1183 -1Q1227 -3 1255 0L1254 1H933Z"))
  }
  ctx.restore()
  for(const x of [930,1257])insulator(ctx,x,base,rim)
  for(const x of [1003,1186]){
    ctx.fillStyle=base
    ctx.fillRect(x-6,133,12,12)
    ctx.fillStyle=rim+"a3"
    ctx.fillRect(x-4,136,2,2)
    ctx.fillRect(x+2,140,2,2)
  }
}

export function infrastructure(source,season,phase) {
  const layer=createCanvas(1280,320)
  const ctx=layer.getContext("2d")
  pylon(ctx,phase,season)
  ctx.save()
  ctx.clip(post)
  ctx.drawImage(source,0,0)
  const edge=ctx.createLinearGradient(247,0,294,0)
  edge.addColorStop(0,"#1518301a")
  edge.addColorStop(.89,"#11153024")
  edge.addColorStop(1,tones[phase][2]+"73")
  ctx.fillStyle=edge
  ctx.fillRect(247,0,49,320)
  ctx.restore()
  return layer
}
