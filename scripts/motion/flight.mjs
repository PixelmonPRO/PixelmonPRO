import { Path2D } from "@napi-rs/canvas"
import { rail, blend, world, smooth } from "./route.mjs"
import { paint, ribbon, wing } from "./plumage.mjs"

function fill(ctx, color, shape) {
  ctx.fillStyle=color
  ctx.fill(new Path2D(shape))
}

function feet(ctx,m,c,far) {
  const q=m.settle, shift=far?7:-7
  if (q===0) return
  ctx.save()
  ctx.globalAlpha=Math.min(1,q*4)
  const hipX=blend(-16,-6,q)+shift*.45
  const hipY=blend(5,16,q)
  const tipX=blend(-24,shift,q)
  const tipY=blend(9,(rail.y-m.y)/m.size,q)
  const heelX=blend(-20,shift-6,q)
  const heelY=blend(9,tipY-9,q)
  ctx.lineJoin="round"
  ctx.lineCap="round"
  ctx.strokeStyle=far?c.navy:c.deep
  ctx.lineWidth=3.4
  ctx.beginPath()
  ctx.moveTo(hipX,hipY)
  ctx.lineTo(heelX,heelY)
  ctx.lineTo(tipX,tipY)
  ctx.stroke()
  ctx.save()
  ctx.translate(tipX,tipY)
  ctx.rotate((1-q)*2.84)
  fill(ctx,c.navy,"M-5 2Q-6-1 0-2L6-1L10 0L9 4L7 1L3 1L4 4L1 1L-3 0Z")
  fill(ctx,c.steel,"M-3-1L1-2L8 0L3-0.4Z")
  ctx.restore()
  ctx.restore()
}

function torso(ctx,m,c,h) {
  const {spine,chest,shoulder,rump}=m
  const {sin,cos}=Math
  const axis=(x,y)=>[cos(spine)*x-sin(spine)*y,sin(spine)*x+cos(spine)*y]
  const n=(x,y)=>[h.x+x,h.y+y]
  const draw=(color,outline)=>{
    ctx.beginPath()
    outline()
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }
  const keel=axis(13,17+chest)
  const mantle=paint(ctx,axis(2,-18),keel,[c.ice,c.steel,c.body,c.violet,c.deep])
  draw(mantle,()=>{
    ctx.moveTo(...axis(-51,3))
    ctx.bezierCurveTo(...axis(-36,-3),...axis(-18,-15),...axis(1,-15))
    ctx.bezierCurveTo(...axis(12,-18),...n(-23,-6),...n(-7,-10))
    ctx.lineTo(...n(9,5))
    ctx.bezierCurveTo(...n(0,11),...axis(31,16),...keel)
    ctx.bezierCurveTo(...axis(-1,19+chest),...axis(-27,6),...axis(-48,7))
    ctx.lineTo(...rump)
  })
  draw(c.navy+"85",()=>{
    ctx.moveTo(...axis(-46,6))
    ctx.bezierCurveTo(...axis(-31,2),...axis(-6,2),...axis(12,10))
    ctx.lineTo(...keel)
    ctx.bezierCurveTo(...axis(-9,17),...axis(-22,7),...axis(-46,6))
  })
  draw(paint(ctx,n(-3,-11),axis(14,11),[c.steel,c.body,c.steel]),()=>{
    ctx.moveTo(...n(-8,-10))
    ctx.quadraticCurveTo(...n(-22,-3),...axis(-3,-8))
    ctx.lineTo(...axis(10,10))
    ctx.quadraticCurveTo(...n(-5,6),...n(11,2))
  })
  draw(paint(ctx,n(-6,0),keel,[c.steel,c.ice,c.rim]),()=>{
    ctx.moveTo(...n(11,4))
    ctx.bezierCurveTo(...n(4,10),...axis(36,18),...axis(12,19+chest))
    ctx.lineTo(...axis(16,15+chest))
    ctx.quadraticCurveTo(...axis(7,19+chest),...axis(-3,17+chest))
    ctx.lineTo(...axis(3,12))
    ctx.lineTo(...axis(-9,11))
    ctx.bezierCurveTo(...axis(25,6),...n(-14,6),...n(-9,2))
  })
  draw(c.ice+"ad",()=>{
    ctx.moveTo(...n(-6,5))
    ctx.quadraticCurveTo(...n(-13,13),...axis(16,14))
    ctx.quadraticCurveTo(...n(-11,7),...n(-14,1))
  })
  draw(paint(ctx,shoulder,axis(0,11),[c.body,c.violet,c.deep]),()=>{
    ctx.moveTo(...axis(-47,6))
    ctx.quadraticCurveTo(...axis(-24,3),...axis(-12,-9))
    ctx.quadraticCurveTo(shoulder[0]+12,shoulder[1]-4,...axis(20,1))
    ctx.quadraticCurveTo(...axis(8,14),...axis(-18,9))
    ctx.lineTo(...axis(-12,6))
    ctx.lineTo(...axis(-32,8))
    ctx.lineTo(...axis(-27,5))
  })
  for(let i=0;i<3;i++){
    draw(c.ice+"70",()=>{
      ctx.moveTo(...axis(-38+9*i,5))
      ctx.quadraticCurveTo(...axis(-23+9*i,2),...axis(-15+9*i,-6))
      ctx.quadraticCurveTo(...axis(-21+9*i,3),...axis(-38+9*i,5))
    })
  }
}

export function gaze(m) {
  const q=m.settle
  const x=blend(56-3*m.brake-2*m.burst,20,q)-m.turn*4
  const y=blend(-12-.52*m.heave/m.size-1.8*m.power,-43,q)+5*m.turn
  const [hx,hy]=world(m,[x,y])
  const idle=blend(.49*m.look-.04,-.11+.38*m.turn,q)
  const watching=m.firefly?blend(idle,Math.atan2(m.firefly.y-hy,m.firefly.x-hx),m.firefly.strength*.62):idle
  const locked=Math.atan2(74-hy,871-hx)
  const aim=m.phase==="night"?smooth(.35,.447,m.u)*(1-smooth(.536,.60,m.u)):0
  return {x,y,angle:blend(watching,locked,aim)-m.pitch}
}

export function beak(m) {
  const h=gaze(m)
  return world(m,[h.x+27*Math.cos(h.angle),h.y+27*Math.sin(h.angle)+1])
}

function face(ctx,m,c,h) {
  ctx.save()
  ctx.translate(h.x,h.y)
  ctx.rotate(h.angle)
  ctx.save()
  ctx.translate(-1,-7)
  ctx.rotate(-.07*m.power+.11*m.recovery+.14*m.brake+.075*m.turn)
  const crest=paint(ctx,[-10,-21],[-20,12],[c.ice,c.deep,c.navy])
  fill(ctx,crest,"M7-2C-4-8-18-7-39-21Q-32-7-18-3L-45-9Q-32 3-15 4Q-22 6-32 5Q-18 14 0 10Z")
  fill(ctx,c.deep,"M8-3Q-11-9-22-28Q-23-13-10-3L-20-7Q-12 1 2 3Z")
  fill(ctx,c.ice+"cc","M-22-28Q-16-16 5-5Q-12-10-16-16Z")
  fill(ctx,c.steel,"M-39-21Q-26-11-13-7Q-31-10-39-21M-45-9Q-26-4-14 1Q-35-2-45-9")
  ctx.restore()
  fill(ctx,paint(ctx,[0,-15],[0,11],[c.ice,c.body,c.steel]),
    "M-25-3C-16-9-12-15 1-15Q13-15 17-5L16 4Q8 14-5 13L-20 15L-14 10L-27 10Q-18 6-16 0Z")
  fill(ctx,c.deep,"M-26-5Q-11-12 2-9Q12-7 15-4L10 4L-17 7L-11 3Z")
  fill(ctx,c.navy,"M-19-4Q-10-6 2-3L14-4L17 0L11 4L-2 8L1 4L-13 6L-9 2Z")
  fill(ctx,c.ice+"a8","M-17-9Q-4-20 9-13Q1-15-7-11L-2-11Z")
  fill(ctx,c.ice,"M-9 9L3 8L12 5L8 10Q1 14-14 15L-9 12L-18 12Z")
  const blink=1-smooth(.001,.009,Math.abs(m.u-.644))
  ctx.save()
  ctx.translate(6,0)
  ctx.scale(1,1-.94*blink)
  fill(ctx,"#fff7e6","M-6-3Q-2-3 5-2L2 2Q-3 4-6-3")
  fill(ctx,"#c9415c","M-3-2L3-2Q3 2 0 2Q-3 2-3-2")
  fill(ctx,c.navy,"M0-2L2-2L1 1L0 1Z")
  fill(ctx,"#fff","M-2-2L0-2L0 0L-2 0Z")
  ctx.restore()
  ctx.save()
  ctx.translate(13,1)
  ctx.rotate(.43*m.burst)
  fill(ctx,c.navy,"M-4 3L13 0Q11 6 1 7L-5 6Z")
  fill(ctx,c.steel,"M-1 4L10 1L3 5Z")
  ctx.restore()
  fill(ctx,c.navy,"M11-2Q22-7 28 1L27 6L24 3L11 4Z")
  fill(ctx,c.ice,"M12-2Q20-6 26 0Q18-1 12 3Z")
  fill(ctx,c.steel,"M12 3Q20-2 26 0L17 2Z")
  ctx.restore()
}
export function drawBird(ctx,m,c) {
  const head=gaze(m)
  ctx.save()
  ctx.translate(m.x,m.y)
  ctx.scale(m.size,m.size)
  ctx.rotate(m.pitch)
  ribbon(ctx,m,c)
  wing(ctx,m,c,true)
  feet(ctx,m,c,true)
  feet(ctx,m,c,false)
  torso(ctx,m,c,head)
  face(ctx,m,c,head)
  wing(ctx,m,c,false)
  ctx.restore()
  return m
}
