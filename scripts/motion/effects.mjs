import { Path2D } from "@napi-rs/canvas"
import {beak} from "./flight.mjs"
import {streamers} from "./train.mjs"
import {pose, rail, smooth, tau, world} from "./route.mjs"

const {sin,cos,PI}=Math
const post=new Path2D("M118 0L251 126L248 320H293L290 160L308 177V147L291 131L289 0H251L250 95L152 0Z")

function shine(ctx,x,y,r,alpha) {
  const halo=ctx.createRadialGradient(x,y,0,x,y,r)
  halo.addColorStop(0,"rgba(234,255,255,"+alpha+")")
  halo.addColorStop(.26,"rgba(122,230,255,"+alpha*.62+")")
  halo.addColorStop(1,"rgba(124,168,255,0)")
  ctx.fillStyle=halo
  ctx.fillRect(x-r,y-r,2*r,2*r)
}

function shard(ctx,x,y,r,angle) {
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(angle)
  ctx.scale(r,r)
  ctx.fillStyle="#ceffff"
  ctx.beginPath()
  ctx.moveTo(-.34,0)
  ctx.lineTo(0,-1)
  ctx.lineTo(.45,0)
  ctx.lineTo(0,1.12)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle="#72cdfa"
  ctx.beginPath()
  ctx.moveTo(0,-1)
  ctx.lineTo(.45,0)
  ctx.lineTo(0,1.12)
  ctx.fill()
  ctx.restore()
}

function crystal(ctx,x,y,t) {
  if(t<=0 || t>=1) return
  ctx.save()
  ctx.globalAlpha=(1-smooth(.27,1,t))
  ctx.translate(x,y)
  ctx.rotate(.29*t)
  const radius=15+34*(1-(1-t)**3)
  shine(ctx,0,0,1.65*radius,.82)
  ctx.lineCap="round"
  for(let i=0;i<6;i++){
    ctx.rotate(PI/3)
    ctx.strokeStyle="#c5faff"
    ctx.lineWidth=1.7
    ctx.beginPath()
    ctx.moveTo(0,0)
    ctx.lineTo(0,-radius)
    ctx.moveTo(-radius*.17,-radius*.77)
    ctx.lineTo(0,-radius*.56)
    ctx.lineTo(radius*.17,-radius*.77)
    ctx.stroke()
    shard(ctx,0,-radius*.29,8,-.03)
    shard(ctx,.11*radius,-radius*(1.15+t*.37),3.8,.36+i)
  }
  ctx.restore()
}

function ice(ctx,m) {
  const {u}=m
  if(u<.357 || u>.676)return
  const [x,y]=beak(m)
  const target=[871,74]
  const angle=Math.atan2(target[1]-y,target[0]-x)
  const length=Math.hypot(target[0]-x,target[1]-y)
  const charge=smooth(.363,.478,u)*(1-smooth(.485,.539,u))
  const light=smooth(.468,.522,u)*(1-smooth(.538,.635,u))
  if(light>0) {
    ctx.save()
    ctx.globalCompositeOperation="screen"
    ctx.globalAlpha=.37*light
    ctx.translate(811,99)
    ctx.rotate(-.18)
    ctx.scale(1,.43)
    shine(ctx,0,0,123,.86)
    ctx.restore()
  }
  if(charge>0) {
    ctx.save()
    ctx.globalAlpha=charge
    const ox=x+13*cos(angle), oy=y+13*sin(angle)
    shine(ctx,ox,oy,42*charge,.96)
    for(let i=0;i<9;i++){
      const theta=i*tau/9+u*13
      const r=9+40*(1-charge)+4*sin(i+u*64)
      shard(ctx,ox+cos(theta)*r,oy+sin(theta)*r,2+charge*2,theta)
    }
    ctx.fillStyle="#f7ffff"
    ctx.beginPath()
    ctx.arc(ox,oy,8*charge,0,tau)
    ctx.fill()
    ctx.restore()
  }
  if(u>.478 && u<.572) {
    const tip=smooth(.478,.521,u)*length
    const start=smooth(.528,.572,u)*length
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate(angle)
    ctx.lineCap="round"
    for(const [w,color] of [[22,"#5d96ff33"],[13,"#6cdcff70"],[7,"#adf7ff"],[3,"#ffffff"]]){
      ctx.lineWidth=w
      ctx.strokeStyle=color
      ctx.beginPath()
      ctx.moveTo(start,0)
      ctx.lineTo(tip,0)
      ctx.stroke()
    }
    for(const side of [-1,1]){
      ctx.beginPath()
      for(let i=0;i<=56;i++){
        const p=i/56
        const k=(tip-start)*p
        ctx.lineTo(start+k,side*10*sin(k*.062-u*93)*sin(PI*p))
      }
      ctx.lineWidth=1.7
      ctx.strokeStyle="#a3efff"
      ctx.stroke()
    }
    shine(ctx,tip,0,23,.96)
    ctx.restore()
  }
  crystal(ctx,...target,(u-.52)/.156)
}

function wake(ctx,t,m) {
  const dive=m.phase==="day"
  const strength=dive ? smooth(.424,.536,m.u)*(1-smooth(.61,.795,m.u))
    : smooth(.245,.448,m.u)*(1-smooth(.67,.818,m.u))
  if(!strength)return
  ctx.save()
  for(let i=0;i<21;i++){
    const age=(m.u*6.3+i*.61803)%1
    const p=pose(t-age*.105+1,m.phase,m.season)
    const tail=streamers(p)
    const [tx,ty]=world(p,tail.at(-1-i%8))
    const x=tx-12*age
    const y=ty+age*(7+18*sin(i*7.31)+8*sin(m.u*28+i))
    const radius=strength*sin(PI*age)*(1.3+3.7*(.5+.5*cos(i*31)))
    ctx.globalAlpha=Math.min(1,radius*.52)
    if(dive)shard(ctx,x,y,radius*1.5,age*3.2+i)
    else {
      shine(ctx,x,y,3.1*radius,.85)
      ctx.fillStyle="#fff5d7"
      ctx.beginPath()
      ctx.moveTo(x-radius,y)
      ctx.lineTo(x-.18*radius,y-.26*radius)
      ctx.lineTo(x,y-1.45*radius)
      ctx.lineTo(x+.18*radius,y-.26*radius)
      ctx.lineTo(x+radius,y)
      ctx.lineTo(x+.16*radius,y+.28*radius)
      ctx.lineTo(x,y+1.45*radius)
      ctx.lineTo(x-.16*radius,y+.28*radius)
      ctx.fill()
    }
  }
  ctx.restore()
}

function powder(ctx,m) {
  const progress=(m.u-.748)/.108
  if(progress<=0||progress>=1)return
  ctx.save()
  ctx.globalAlpha=1-smooth(.12,1,progress)
  for(let i=0;i<15;i++){
    const x=rail.x+progress*(i-7)*9-31*progress
    const y=rail.y-progress*(38+41*Math.abs(sin(i*3.8)))+70*progress*progress
    shard(ctx,x,y,1.3+2*Math.abs(cos(i)),progress*5+i)
  }
  ctx.restore()
}

function frost(ctx,m) {
  const growth=smooth(.538,.614,m.u)
  const ice=growth*(1-smooth(.774,.951,m.u))
  if(ice<=0)return
  ctx.save()
  ctx.translate(rail.x,rail.y)
  ctx.scale(ice,1)
  ctx.globalAlpha=Math.min(1,2*ice)
  ctx.strokeStyle="#b5faff"
  ctx.lineWidth=2.4
  ctx.beginPath()
  ctx.moveTo(-43,.8)
  ctx.lineTo(43,0)
  ctx.stroke()
  for(let n=0;n<13;n++){
    const x=6.5*(n-6)
    const y=(3+n*3%8)*ice
    shard(ctx,x,y*.31,y*.73,.04)
    if(n%3===0)shine(ctx,x,0,8,.62)
  }
  ctx.restore()
}

function firefly(ctx,m) {
  if(!m.firefly)return
  const {x,y,strength}=m.firefly
  ctx.save()
  ctx.translate(x,y)
  ctx.globalAlpha=strength
  const pulse=.5+.5*cos(tau*16*m.u)
  shine(ctx,0,0,17+pulse*7,.78)
  ctx.fillStyle="#fff2b6"
  ctx.beginPath()
  ctx.arc(0,0,2.3+pulse,0,tau)
  ctx.fill()
  for(const side of [-1,1]){
    ctx.beginPath()
    ctx.ellipse(side*3,-3,4.6,1.3,side*(-.4-.64*pulse),0,tau)
    ctx.fill()
  }
  ctx.restore()
}

export function behind(ctx,t,m) {
  if(m.phase==="day" || m.phase==="sunset")wake(ctx,t,m)
  if(m.phase==="dawn")frost(ctx,m)
}

export function finish(ctx,t,m,sky) {
  switch(m.phase) {
    case "dawn": powder(ctx,m);break
    case "night": ice(ctx,m);break
    case "sunset": firefly(ctx,m);break
  }
  if(m.x>-100&&m.x<680){
    ctx.save()
    ctx.clip(post)
    ctx.drawImage(sky,0,0)
    ctx.restore()
  }
}
