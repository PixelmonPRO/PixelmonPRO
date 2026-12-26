import {blend,trailingRise} from "./route.mjs"

const mix=(a,b,t)=>a.map((v,i)=>blend(v,b[i],t))
const add=(p,x,y)=>[p[0]+x,p[1]+y]
const line=(a,b,t)=>[blend(a[0],b[0],t), blend(a[1],b[1],t)]
const TAU=2*Math.PI

export function paint(ctx, a, b, colors) {
  const g=ctx.createLinearGradient(...a,...b)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}

function plane(m,far) {
  const {fold,settle,roll}=m
  const side=far?1:-1
  const tipStroke=m.stroke(.47)
  const drive=m.stroke(.06)
  const tuck=m.flap*Math.max(0,-Math.sin(m.beat-.31))
  const sweep=(far?.76:1)*(1-.22*tuck)*(1-.08*settle)
  const shoulder=[far?6:11,-6-4*settle]
  const reach=141*sweep
  const bank=side*roll
  const availableUp=m.y/m.size-21
  const availableDown=(320-m.y)/m.size-18
  const clamp=(n)=>Math.min(availableDown,Math.max(-availableUp,n))
  const rise=clamp(-8-(far?98:86)*tipStroke+bank*(far?18:47)-9*m.push)
  const lead=clamp(-16-(far?38:33)*drive-14*tuck+bank*12-6*settle)
  const raised=Math.min(1,Math.max(0,(-rise-18)/60))
  const lowered=Math.min(1,Math.max(0,(rise-12)/48))
  const span=-49+104*raised+66*lowered
  const wrist=[shoulder[0]+(far?(-4+18*raised+22*lowered):-32)*sweep,lead]
  const tip=[shoulder[0]+(far ? span*sweep : -reach),rise]
  const wingFold=far?Math.min(1,fold*1.34):fold
  const end=far?[-35,38]:[-53,46]
  const edge=(t)=>{
    const f=Math.min(1,t/.29)
    const g=Math.max(0,(t-.29)/.71)
    const inner=add(line(shoulder,wrist,f),side*5*f*(1-f),-16*f*(1-f))
    const outer=add(line(wrist,tip,g),0,(far?14:40+20*Math.sin(m.beat)*m.flap)*g*(1-g))
    const tucked=add(line(shoulder,end,t),-54*t*(1-t),-44*t*(1-t))
    return mix(t<.29?inner:outer,tucked,wingFold)
  }
  return (s,d)=>{
    const a=edge(s)
    const w=(Math.sin(Math.PI*s)**.63)*(far?24:40)+14*(1-s)
    const dx=far?-.32:.47*(-tipStroke)-.32
    const chord=far?[-w*d*(.65+.63*(raised+lowered)), w*d*(.45-.16*(raised+lowered))]
      :[dx*w*d, w*d*(1-.21*tuck)]
    const folded=[w*d*.45,w*d*.26]
    const [x,y]=line(chord,folded,wingFold)
    return [a[0]+x,a[1]+y]
  }
}

function strip(ctx,xy,from,to,style) {
  ctx.beginPath()
  for(let i=0;i<=32;i++)ctx.lineTo(...xy(i/32,from))
  for(let i=32;i>=0;i--)ctx.lineTo(...xy(i/32,to))
  ctx.closePath()
  ctx.fillStyle=style
  ctx.fill()
}

export function wing(ctx,m,c,far) {
  const xy=plane(m,far)
  const upper=paint(ctx,xy(.34,0),xy(.34,.99),far?[c.navy,c.deep,c.steel]:[c.deep,c.violet,c.body,c.ice])
  const underside=paint(ctx,xy(.48,.22),xy(.48,1.22),far?[c.deep,c.steel,c.ice]:[c.violet,c.steel,c.ice,c.rim])
  strip(ctx,xy,0,.93,upper)
  const count=far?10:13
  for(let i=0;i<count;i++) {
    const u=i/count
    const e=Math.min(1,u+.15+.16*u)
    const q=Math.min(1,e-.04)
    const last=i===count-1
    const length=last?0:1.06+.19*Math.sin(Math.PI*u)
    const tip=xy(Math.min(.998,last?1:q),length)
    ctx.beginPath()
    ctx.moveTo(...xy(u,.33))
    ctx.quadraticCurveTo(...xy(u,.97),...tip)
    ctx.quadraticCurveTo(...xy(e,.63),...xy(u+.072,.20))
    ctx.closePath()
    ctx.fillStyle=underside
    ctx.fill()
    ctx.strokeStyle=c.deep+"91"
    ctx.lineWidth=.66
    ctx.stroke()
  }
  strip(ctx,xy,0,.54,upper)
  strip(ctx,xy,0,.22,far?c.navy+"8e":c.deep+"aa")
  strip(ctx,xy,.015,.052,c.rim+(far?"93":"d5"))
  strip(ctx,xy,.48,.56,c.ice+"5c")
  if (!far) {
    ctx.fillStyle=c.ice+"73"
    for(let n=1;n<8;n++) {
      const u=n*.075
      ctx.beginPath()
      ctx.moveTo(...xy(u,.37))
      ctx.quadraticCurveTo(...xy(u+.04,.58),...xy(u+.158,.53))
      ctx.quadraticCurveTo(...xy(u+.04,.56),...xy(u,.37))
      ctx.fill()
    }
  }
}

export function ribbon(ctx,m,c) {
  const sections=[]
  const time=m.u*TAU
  for(let j=0;j<=100;j++) {
    const t=j/100
    const wave=time*3-8.4*t
    const bend=16*Math.sin(wave)+8*Math.sin(time*2-6.2*t)
    const drift=t**.72*(.4+.6*Math.sin(Math.PI*t))
    const lag=trailingRise(m,t)+(30+221*t)*Math.sin(m.pitch)
    const inertia=lag*.82*Math.min(1,2.5*t)*(1-m.settle)
    const flight=[-30-t*221,5+24*t+(16+14*t)*Math.sin(7.1*t+time*2)*t+bend*drift+inertia]
    const rest=[-13-102*t-17*Math.sin(6.4*t),24+153*t+8*Math.sin(7*t)+6*t*Math.cos(time*3)]
    const delay=Math.min(1,Math.max(0,(m.settle-.28*t)/(.93-.21*t)))
    const p=line(flight,rest,delay)
    const width=(2+7.3*Math.sin(Math.PI*Math.pow(t,.83))**.58)*(.8+.2*Math.cos(wave+.4))
    sections.push({p,width})
  }
  const band=(s,t,tone)=>{
    ctx.beginPath()
    for(const edge of [s,t])for(let j=0;j<sections.length;j++) {
      const i=edge===s?j:100-j
      const {p,width}=sections[i]
      const a=sections[Math.max(0,i-1)].p, b=sections[Math.min(100,i+1)].p
      const dx=b[0]-a[0],dy=b[1]-a[1]
      const scale=edge*width/Math.hypot(dx,dy)
      ctx.lineTo(p[0]-dy*scale,p[1]+dx*scale)
    }
    ctx.closePath()
    ctx.fillStyle=tone
    ctx.fill()
  }
  const gradient=(colors)=>paint(ctx,sections[0].p,sections.at(-1).p,colors)
  band(-1,1,gradient([c.deep,c.violet,c.steel,c.lilac+"b8",c.lilac+"24"]))
  band(.08,1,gradient([c.violet,c.body,c.lilac,c.ice+"34"]))
  band(.84,1,gradient([c.rim+"55",c.ice+"e0",c.ice+"00"]))
  band(-1,-.84,gradient([c.navy+"af",c.deep+"92",c.ice+"00"]))
}
