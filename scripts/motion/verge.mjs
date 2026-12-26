import {Path2D} from "@napi-rs/canvas"
import {noise} from "./firmament.mjs"

const tau=2*Math.PI
const {sin,cos}=Math

const leaves={
  winter:["#284366","#96c7ed","#edf9ff"],
  spring:["#8b526d","#f9afcb","#fff3ed"],
  summer:["#1e4b51","#488958","#c4e686"],
  autumn:["#843526","#e37529","#ffd369"],
}

function flower(ctx,i,tone) {
  const blush=["#bb6d8c",tone[1],"#dd89af",tone[2],"#f4c8d2"][i%5]
  ctx.fillStyle=blush
  for(let j=0;j<5;j++){
    ctx.rotate(tau/5)
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.bezierCurveTo(-2.6,-1,-3.4,-5.4,-.8,-6.1)
    ctx.lineTo(0,-5)
    ctx.lineTo(.8,-6.1)
    ctx.quadraticCurveTo(4,-3,0,0)
    ctx.fill()
    if((j+i)%3===0){
      ctx.fillStyle=tone[2]
      ctx.fillRect(-1,-5,1.7,1.4)
      ctx.fillStyle=blush
    }
  }
  ctx.fillStyle="#ffe3a3"
  ctx.fillRect(-.85,-.85,1.8,1.8)
}

const maple=new Path2D("M0 0L-8 -3L-5 -4L-8 -9L-3 -7L0 -14L3 -7L8 -9L5 -4L8 -3Z")
const leaf=new Path2D("M0 0Q-8 -8 0 -15Q8 -10 0 0")
const branch=new Path2D("M1300 273Q1265 272 1241 287L1221 283L1208 284L1222 285L1239 290Q1227 299 1202 303L1186 311Q1212 304 1229 300Q1257 295 1300 278Z")
const sprig=new Path2D("M1248 289L1251 271L1263 262L1254 272L1252 290M1222 299L1210 291L1200 291L1210 289L1228 299M1278 279L1262 301L1255 305L1273 278Z")
const nodes=[[1254,270],[1261,265],[1241,289],[1212,291],[1201,304],[1220,284],[1260,300],[1274,279],[1281,271]]

function bough(ctx,t,season,phase) {
  const winter=season==="winter"
  const tone=leaves[season]
  ctx.save()
  ctx.translate(1280,277)
  ctx.rotate(.014*sin(t*tau-.16))
  ctx.translate(-1280,-277)
  ctx.fillStyle=phase==="night"?"#0b1831":"#32293e"
  ctx.fill(branch)
  ctx.fill(sprig)
  if(winter) {
    ctx.strokeStyle=phase==="night"?"#88aac5":"#effaff"
    ctx.lineWidth=2.4
    ctx.lineCap="round"
    ctx.stroke(new Path2D("M1280 273Q1265 273 1241 286L1222 282M1222 298L1206 301"))
  }
  for(const [i,[x,y]] of nodes.entries())for(let j=0;j<(winter?2:5);j++) {
    const seed=i*9+j,spin=noise(seed)*tau
    ctx.save()
    const radius=j===0?0:3+j*1.34
    ctx.translate(x+radius*cos(spin),y+radius*sin(spin))
    ctx.rotate(spin+.17*sin(tau*t+spin+2*i))
    const size=.54+.68*noise(seed+101)
    ctx.scale(size,size)
    ctx.globalAlpha=phase==="night"?.32:.86
    if(winter){
      ctx.fillStyle=tone[2]
      ctx.beginPath()
      ctx.arc(0,0,1.8,0,tau)
      ctx.fill()
    }else if(season==="spring")flower(ctx,i+j,tone)
    else{
      ctx.fillStyle=tone[j===4?2:j%2]
      ctx.fill(season==="summer"?leaf:maple)
      ctx.strokeStyle=tone[0]+"bc"
      ctx.lineWidth=.8
      ctx.stroke(new Path2D("M0 1L0 -11"))
    }
    ctx.restore()
  }
  ctx.restore()
}

export function foreground(ctx,t,season,phase) {
  bough(ctx,t,season,phase)
  ctx.save()
  ctx.fillStyle=({night:"#070f25",day:"#253856",dawn:"#503c59",sunset:"#37273f"})[phase]+"cf"
  for(let i=0;i<19;i++){
    const x=noise(i+70)*102
    const height=(10+36*noise(i))*(1-.66*x/102)
    const dx=18*cos(i*2.35)+4*sin(tau*t+x*.032)
    ctx.beginPath()
    ctx.moveTo(x-2.8,323)
    ctx.quadraticCurveTo(x-1,319-height*.66,x+dx,319-height)
    ctx.quadraticCurveTo(x+2,320-height*.60,x+1,323)
    ctx.fill()
  }
  ctx.restore()
}
