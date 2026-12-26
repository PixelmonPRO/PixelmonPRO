import { blend } from "./route.mjs"
import { streamers } from "./train.mjs"

export function paint(ctx, a, b, colors) {
  const g=ctx.createLinearGradient(...a,...b)
  colors.forEach((color,i)=>g.addColorStop(i/(colors.length-1),color))
  return g
}

function section(a,b,t) {
  return [blend(a[0],b[0],t),blend(a[1],b[1],t)]
}

export function skeleton(m,far) {
  const side=far?1:-1
  const {shoulder,roll,recovery,brake,fold}=m
  const yaw=.76+.07*m.bank-.08*brake
  const shoulderPoint=[shoulder[0]+side*2,shoulder[1]+side*roll*6]
  const chain=[shoulderPoint]
  const reach=(1-.145*brake-.12*m.push)
  function segment(length,sweep,elevation) {
    const angle=elevation-side*roll*.68
    const depth=length*Math.cos(angle)
    const dx=depth*(side*Math.cos(sweep)*Math.sin(yaw)-Math.sin(sweep)*Math.cos(yaw))
    const prev=chain.at(-1)
    chain.push([prev[0]+dx*reach,prev[1]-length*Math.sin(angle)*reach])
  }
  segment(36,.83+.46*recovery,.61*m.stroke(0)+.16+.13*recovery)
  segment(41,-.12-.34*recovery,.52*m.stroke(.2)+.06-.16*recovery)
  segment(98,.54+.61*recovery-.11*brake,.59*m.stroke(.54)-.09-.13*recovery)
  const folded=[shoulderPoint,[-14,-22],[-30,-13],[-48,38]]
  const hinge=far?Math.min(1,fold*1.23):fold
  const up=m.y/m.size-21, down=(320-m.y)/m.size-24
  return chain.map(([x,y],i)=>{
    const projected=x*Math.sin(m.pitch)+y*Math.cos(m.pitch)
    const screen=Math.min(down,Math.max(-up,projected))
    const safe=[x,y+(screen-projected)/Math.cos(m.pitch)]
    return section(safe,folded[i],hinge)
  })
}

function plane(m,far) {
  const [base,elbow,wrist,tip]=skeleton(m,far)
  const bend=1-m.fold
  const radius=far?35:46
  const drive=m.stroke(.35)
  return (s,d)=>{
    let edge
    if(s<=.42) {
      const u=s/.42
      edge=section(section(base,elbow,u),section(elbow,wrist,u),u)
    } else {
      const u=(s-.42)/.58
      edge=section(wrist,tip,u)
      edge[1]+=u*(1-u)*blend(13,(far?23:37)*drive+16*m.power,bend)
    }
    const chord=(radius*Math.sin(Math.PI*s)**.73+16*(1-s))*(1-.33*m.recovery-.14*m.bank)
    const aero=far?[-.81,.24-.10*drive]:[-.47-.42*drive,.94-.14*m.recovery]
    const [dx,dy]=section([.46,.29],aero,bend)
    return [edge[0]+dx*chord*d,edge[1]+dy*chord*d]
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
  strip(ctx,xy,0,.87,upper)
  const count=far?10:12
  for(let i=0;i<count;i++) {
    const u=i/count
    const e=Math.min(1,u+.096+.07*(1-u))
    const last=i===count-1
    const length=last?0:1.05+.18*Math.sin(Math.PI*u)+.1*m.recovery
    const tip=xy(e-.017,length)
    if (!last)tip[0]-=6*(1-u)+4*m.recovery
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
    const [x,y]=m.shoulder
    ctx.beginPath()
    ctx.moveTo(...xy(.32,.04))
    ctx.bezierCurveTo(...xy(.14,.09),x+7,y-4,x+10,y+7)
    ctx.quadraticCurveTo(x+4,y+16,...xy(.24,.87))
    ctx.quadraticCurveTo(...xy(.2,.53),...xy(.32,.04))
    ctx.fillStyle=paint(ctx,[x+10,y+8],xy(.31,.5),[c.body,c.violet+"b7",c.steel+"00"])
    ctx.fill()
    ctx.beginPath()
    ctx.moveTo(...xy(.26,.04))
    ctx.quadraticCurveTo(x+2,y-2,x+9,y+6)
    ctx.strokeStyle=c.ice+"ad"
    ctx.lineWidth=.94
    ctx.stroke()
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
  const points=streamers(m)
  const sections=points.map((p,i)=>{
    const t=i/(points.length-1)
    const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)]
    const tangent=Math.atan2(after[1]-before[1],before[0]-after[0])
    const twist=Math.cos(1.25*tangent+3.7*t+m.roll)
    const width=(4.5*(1-t)+8.8*Math.sin(Math.PI*t)**.62)*(.63+.37*twist*twist)
    return {p,width}
  })
  const end=sections.length-1
  const band=(s,t,tone)=>{
    ctx.beginPath()
    for(const edge of [s,t])for(let j=0;j<sections.length;j++) {
      const i=edge===s?j:end-j
      const {p,width}=sections[i]
      const a=sections[Math.max(0,i-1)].p, b=sections[Math.min(end,i+1)].p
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
  band(.79,1,gradient([c.rim+"55",c.ice+"e0",c.ice+"00"]))
  band(-1,-.84,gradient([c.navy+"af",c.deep+"92",c.ice+"00"]))
}
