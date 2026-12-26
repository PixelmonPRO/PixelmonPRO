import { Path2D } from "@napi-rs/canvas"
import { pose, rail, blend } from "./route.mjs"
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

function torso(ctx,m,c) {
  const q=m.settle
  ctx.save()
  ctx.rotate(-q*.97)
  fill(ctx,paint(ctx,[0,-15],[0,17],[c.ice,c.body,c.violet,c.deep]),
       "M-39 7Q-26-11-2-15Q18-18 30-7Q38 5 23 14Q6 22-20 12L-34 14L-29 9Z")
  fill(ctx,c.steel,"M-38 6L-24-2Q5-4 18 9Q0 7-6 11L-23 8Z")
  fill(ctx,c.navy+"b0","M-30 12L-12 6L11 10L22 13Q2 21-17 12Z")
  fill(ctx,c.ice+"ab","M-24-6Q-8-17 15-13L0-8L-2-4L-8-6Z")
  fill(ctx,paint(ctx,[6,-13],[20,18],[c.steel,c.ice,c.rim]),
       "M24-13Q31-8 32 1Q31 13 12 17L15 13L4 16L9 11L0 10L9 3Z")
  ctx.restore()
}

export function gaze(m) {
  const q=m.settle
  const angle=blend(-.015-.47*m.pitch+.04*Math.sin(m.beat-.3),-.08+.35*m.turn,q)
  return {x:blend(52,22,q)-m.turn*6, y:blend(-13,-41,q)+4*m.turn, angle:angle-.15*m.charge}
}

function neck(ctx,m,c,head) {
  const q=m.settle
  const {x,y}=head
  const chest=blend(25,20,q), base=blend(12,-9,q)
  const front=x+6, back=x-12
  const bridge=new Path2D()
  bridge.moveTo(base,-12)
  bridge.bezierCurveTo(base+16,-17,back-7,y-6,back,y-8)
  bridge.lineTo(front,y+5)
  bridge.bezierCurveTo(front-13,y+12,chest+9,7,chest-11,14)
  bridge.lineTo(10,9)
  bridge.closePath()
  ctx.fillStyle=paint(ctx,[base,-16],[x,y+15],[c.body,c.body,c.steel,c.ice])
  ctx.fill(bridge)
  const ruff=new Path2D()
  ruff.moveTo(x+6,y+5)
  ruff.quadraticCurveTo(chest+8,12-q*16,chest-11,15)
  ruff.lineTo(chest-7,8)
  ruff.lineTo(chest-15,11)
  ruff.quadraticCurveTo(chest+1,y+13,x-7,y+3)
  ruff.closePath()
  ctx.fillStyle=paint(ctx,[x,y],[chest,14],[c.steel,c.ice,c.rim])
  ctx.fill(ruff)
}

function face(ctx,m,c,head) {
  ctx.save()
  ctx.translate(head.x,head.y)
  ctx.rotate(head.angle)
  const blue=paint(ctx,[-16,-19],[5,10],[c.navy,c.deep,c.steel])
  fill(ctx,blue,"M-2-6Q-19-7-36-18Q-29-8-17-5L-32-6Q-21 2-5 1Z")
  fill(ctx,c.deep,"M6-8Q-13-13-24-27Q-23-14-12-8L-26-15Q-21-7-10-4Z")
  fill(ctx,c.ice+"b8","M-24-27Q-16-16 4-9Q-13-13-18-19Z")
  fill(ctx,paint(ctx,[2,-13],[3,11],[c.ice,c.body,c.steel]),
       "M-18-6Q-9-14 2-13Q12-12 15-4L13 3Q10 10-2 11Q-12 8-15 1L-9 0Z")
  fill(ctx,c.navy,"M-12-4Q0-6 13-3L15 1L8 3L-1 8L1 4L-8 3L-4 1Z")
  fill(ctx,c.deep,"M-14-5Q-4-8 11-4L6-3L3-2L-5-3Z")
  fill(ctx,c.rim,"M2-2L10-1L6 2L3 1Z")
  fill(ctx,"#b34555","M4-1L8-1L6 1L4 1Z")
  fill(ctx,c.navy,"M12-3Q22-3 26 2L21 2L13 5L10 2Z")
  fill(ctx,c.ice,"M13-3Q22-3 25 1L15 0Z")
  ctx.save()
  ctx.translate(12,2)
  ctx.rotate(.37*m.burst)
  fill(ctx,c.deep,"M-3 1L10 0L2 5L-4 4Z")
  ctx.restore()
  fill(ctx,c.ice+"df","M12 6Q6 13-8 11L-5 7L1 8L7 5Z")
  ctx.restore()
}

export function drawBird(ctx,t,c,phase) {
  const m=pose(t,phase)
  const head=gaze(m)
  ctx.save()
  ctx.translate(m.x,m.y)
  ctx.scale(m.size,m.size)
  ctx.rotate(m.pitch)
  ribbon(ctx,m,c)
  wing(ctx,m,c,true)
  feet(ctx,m,c,true)
  feet(ctx,m,c,false)
  torso(ctx,m,c)
  neck(ctx,m,c,head)
  face(ctx,m,c,head)
  wing(ctx,m,c,false)
  ctx.restore()
  return m
}
