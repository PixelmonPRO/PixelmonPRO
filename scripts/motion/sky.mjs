import { createCanvas } from "@napi-rs/canvas"

const tau = Math.PI * 2
const { sin, cos } = Math
export const seasons = ["winter", "spring", "summer", "autumn"]
export const phases = ["dawn", "day", "sunset", "night"]

export const plumage = {
  dawn: ["#7d75b3","#797ebc","#625ca9","#cf8fbc","#d4dafe","#fff1cd","#484184","#2c2859"],
  day: ["#74a0cf","#527eb3","#5574bc","#88b4e0","#daf5ff","#fff9e8","#355795","#233c73"],
  sunset: ["#996fba","#7875ad","#8456aa","#bb82b5","#c2bce8","#ffdebe","#574089","#30265e"],
  night: ["#79a4d5","#638abf","#6573c9","#97e8ff","#9bdcf5","#e1f4ff","#283982","#121f48"],
}

export function feathers(phase) {
  const [body,steel,violet,lilac,ice,rim,deep,navy] = plumage[phase]
  return {body,steel,violet,lilac,ice,rim,deep,navy}
}

const gradients = {
  dawn: ["#171b44","#333765","#586198","#8e8ec2","#c8b2db","#ffc2ab","#fff2c0","#fffbea"],
  day: ["#172643","#32466c","#446fa4","#4694cd","#77b7e4","#bedff5","#e7f8ff","#fffdf0"],
  sunset: ["#201936","#35254e","#604775","#946797","#c07999","#fb8a79","#ffcf95","#fff4da"],
  night: ["#070c20","#10142f","#171f40","#202c55","#344b80","#38669d","#5b83af","#8cafd6"],
}
const tints = {
  winter: [-16, 6, 18], spring: [11,0,12], summer: [0,0,0], autumn: [25,4,-16],
}

const rgb = hex => [1,3,5].map(i=>Number.parseInt(hex.slice(i,i+2),16))
const ramps = Object.fromEntries(Object.entries(gradients).map(([k,v])=>[k,v.map(rgb)]))

function grade(ctx, season, phase) {
  const frame = ctx.getImageData(0,0,1280,320)
  const pixels = frame.data
  const ramp = ramps[phase]
  const tint = tints[season]
  const original = {sunset:.73, dawn:.13, day:.018, night:0}[phase]
  for (let i=0; i<pixels.length; i+=4) {
    const y = Math.floor(i/5120)
    const x = (i>>2)%1280
    const light = .28*pixels[i]+.58*pixels[i+1]+.14*pixels[i+2]
    const z = Math.min(6.999, light*7/255)
    const a = Math.floor(z), d=z-a
    const haze = Math.max(0, (light-100)/155)
    const falloff = (x/1280-.62)**2 * .20 + (y/320-.78)**2 * .22
    for (let j=0; j<3; j++) {
      const value = ramp[a][j]*(1-d) + ramp[a+1][j]*d
      const scatter = phase==="night" ? -10*falloff : phase==="day" ? 17*haze - 52*falloff : -16*falloff
      pixels[i+j] = value*(1-original)+pixels[i+j]*original+
        tint[j]*Math.max(0,Math.min(1,(light-42)/72))*(1-.62*haze) + scatter
    }
  }
  ctx.putImageData(frame,0,0)
}

function glow(ctx,x,y,r,color) {
  const halo=ctx.createRadialGradient(x,y,0,x,y,r)
  halo.addColorStop(0,color)
  halo.addColorStop(1,color.slice(0,7)+"00")
  ctx.fillStyle=halo
  ctx.fillRect(x-r,y-r,2*r,2*r)
}

function circle(ctx,x,y,r,paint) {
  ctx.beginPath()
  ctx.arc(x,y,r,0,tau)
  ctx.fillStyle=paint
  ctx.fill()
}

function aurora(ctx) {
  ctx.save()
  ctx.globalCompositeOperation="screen"
  for(let x=300;x<980;x+=2){
    const t=(x-300)/680
    const y=55+17*sin(t*7.3)+12*sin(t*12+.7)+3*sin(t*61)
    const fade=ctx.createLinearGradient(x,-25,x,y+8)
    fade.addColorStop(0,"#5f6ad300")
    fade.addColorStop(.69,"#43e1c254")
    fade.addColorStop(.87,"#73ebcb68")
    fade.addColorStop(1,"#9cffed00")
    ctx.fillStyle=fade
    ctx.globalAlpha=(.54+.14*sin(t*183)+.07*cos(t*364))*sin(Math.PI*t)**2
    ctx.fillRect(x,0,2,y+8)
  }
  ctx.restore()
}

function skyLight(ctx, phase, season) {
  if (phase==="night") {
    if(season==="winter")aurora(ctx)
    const x=season==="winter" ? 432 : 448
    glow(ctx,x,69,108,"#8abffc62")
    glow(ctx,x,69,55,"#bcefff60")
    circle(ctx,x,69,21,"#a1c9ed78")
    ctx.fillStyle="#fff9db"
    ctx.beginPath()
    ctx.arc(x,69,21,.78,4.66)
    ctx.arc(x+8,64,18,4.14,1.28,true)
    ctx.fill()
    for(let i=1;i<=103;i++) {
      const sx=(i*317.49)%1280,sy=(i*19.82+i*i*.54)%207
      if ((sx>249&&sx<295) || (sx>902&&sy>96) || (sx<255&&Math.abs(sy-sx+123)<22)) continue
      circle(ctx,sx,sy,.4+(i%9)*.076,"#d2ebff9e")
    }
  }
  if (phase==="dawn") {
    glow(ctx,426,238,160,"#ffb78286")
    glow(ctx,426,238,70,"#ffe9ba8c")
    circle(ctx,426,238,22,"#fff6d9bb")
    ctx.fillStyle="#fcd7ba9c"
    ctx.fillRect(392,246,82,2)
    ctx.fillRect(382,250,62,1)
  }
  if (phase==="day") glow(ctx,496,12,195,"#efffff3c")
}

export function backdrop(plate,season,phase) {
  const sky=createCanvas(1280,320)
  const ctx=sky.getContext("2d")
  ctx.imageSmoothingQuality="high"
  ctx.drawImage(plate,0,-26,1280,427)
  grade(ctx,season,phase)
  skyLight(ctx,phase,season)
  return sky
}

const counts = {winter:60,spring:29,summer:28,autumn:22}

export function air(ctx, t, season, phase) {
  for (let i=1;i<=counts[season];i++) {
    const z = ((i*53)%29)/29
    const angle = tau*(t+i*.614)
    const winter = season==="winter", summer=season==="summer"
    const q = (i*.67257+t*(i%8===0 ? 2 : 1))%1
    const x = ((i*284.17 + 1460 - 225*q + 21*sin(angle) + 7*cos(2*angle))%1460)-50
    const y = summer ? 350-390*q+13*cos(2*angle) : 405*q-44+9*sin(angle)
    if (y< -17||y>337) continue
    const opacity=(.35+.57*z)*(.87+.13*sin(3*angle))
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha=opacity * (z<.7 ? Math.min(1,Math.max(0, (Math.abs(x-270)-18)/6)) : 1)
    ctx.rotate(.55+.55*sin(angle))
    if (winter||summer) {
      const size=.66+z*z*2.9
      const color = winter ? "#f5feff" : "#ffe7ab"
      glow(ctx,0,0,size*(winter?2.6:3.7),color+(winter?"62":"ad"))
      ctx.beginPath()
      ctx.ellipse(0,0,size*.59,size*(winter?1.18:.86),0,0,tau)
      ctx.fillStyle=color
      ctx.fill()
    } else {
      ctx.rotate(angle*2)
      const autumn=season==="autumn"
      ctx.scale(.47+z*.86,(.48+z*.86)*(.16+.84*Math.abs(sin(2*angle))))
      ctx.fillStyle=autumn ? (i%3 ? "#ed9b47" : "#c55c39") : (phase==="day" ? "#ffd5ea" : "#ffdfed")
      ctx.beginPath()
      ctx.moveTo(-8,0)
      if (autumn) {
        ctx.lineTo(-3,-2); ctx.lineTo(-4,-5); ctx.lineTo(1,-3)
        ctx.lineTo(1,-5); ctx.lineTo(8,0); ctx.lineTo(1,5)
        ctx.lineTo(1,3); ctx.lineTo(-4,5); ctx.lineTo(-3,2)
      } else {
        ctx.bezierCurveTo(-2,-6,5,-7,7,-2)
        ctx.lineTo(4,0); ctx.lineTo(7,2)
        ctx.bezierCurveTo(5,7,-2,6,-8,0)
      }
      ctx.fill()
      ctx.strokeStyle=autumn?"#ffe1a0":"#ff94c3"
      ctx.lineWidth=1
      ctx.beginPath()
      ctx.moveTo(-7,0)
      ctx.quadraticCurveTo(0,1,5,0)
      ctx.stroke()
    }
    ctx.restore()
  }
}
