import { createCanvas } from "@napi-rs/canvas"
import { firmament, luminary, glow } from "./firmament.mjs"
import {terrain,ice} from "./seasons.mjs"
import { infrastructure } from "./poles.mjs"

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

export function poles(plate,season,phase) {
  const canvas=createCanvas(1280,320)
  const ctx=canvas.getContext("2d")
  ctx.imageSmoothingQuality="high"
  ctx.drawImage(plate,0,-26,1280,427)
  grade(ctx,season,phase)
  return infrastructure(canvas,season,phase)
}

const veil={
  winter:["#87a2d3","#def5ff","#b6e3ff"],
  spring:["#e6a8d1","#ffd2db","#feb8ca"],
  summer:["#4867b7","#9ce0f9","#ffb377"],
  autumn:["#a4638a","#ffca92","#f1a559"],
}

export function sceneryName(season,phase) {
  return phase==="day" && season!=="summer"?season:phase
}

export function backdrop(painting,season,phase,land) {
  const sky=createCanvas(1280,320)
  const ctx=sky.getContext("2d")
  ctx.imageSmoothingQuality="high"
  ctx.drawImage(painting,0,-50,1280,1280*painting.height/painting.width)
  if(phase!=="day")terrain(ctx,land,season,phase)
  if(season==="winter")ice(ctx,phase)
  const [cap,haze,shore]=veil[season]
  const night=phase==="night"
  const colour=ctx.createLinearGradient(0,0,0,320)
  colour.addColorStop(0,cap+(night?"24":"28"))
  colour.addColorStop(.55,haze+(night?"09":"0f"))
  colour.addColorStop(.70,haze+(night?"0c":phase==="day"?"41":"21"))
  colour.addColorStop(.8,shore+(night?"0c":"0a"))
  colour.addColorStop(1,cap+"14")
  ctx.fillStyle=colour
  ctx.fillRect(0,0,1280,320)
  if(phase!=="day"){
    const cast={winter:"#76aeee",spring:"#ee89bb",summer:"#ffc878",autumn:"#f68b51"}[season]
    const gradient=ctx.createLinearGradient(0,0,0,320)
    gradient.addColorStop(0,cast+(night?"13":"24"))
    gradient.addColorStop(.44,cast+"00")
    gradient.addColorStop(.68,cast+(night?"0b":"31"))
    gradient.addColorStop(.86,cast+(night?"08":"12"))
    gradient.addColorStop(1,cast+"00")
    ctx.fillStyle=gradient
    ctx.fillRect(0,0,1280,320)
  }
  const shade=ctx.createLinearGradient(0,0,0,320)
  shade.addColorStop(0,night?"#040b270f":"#15316c25")
  shade.addColorStop(.42,"#12173a00")
  shade.addColorStop(.74,"#161a3c00")
  shade.addColorStop(1,night?"#06102a30":"#17133849")
  ctx.fillStyle=shade
  ctx.fillRect(0,0,1280,320)
  luminary(ctx,season,phase)
  firmament(ctx,season,phase)
  return sky
}

const counts = {winter:60,spring:29,summer:28,autumn:22}

export function air(ctx, t, season, phase, inFront, bird) {
  for (let i=1;i<=counts[season];i++) {
    const z = ((i*53)%29)/29
    if((z>.76)!==inFront) continue
    const angle = tau*(t+i*.614)
    const winter = season==="winter", summer=season==="summer"
    const q = (i*.67257+t*(i%8===0 ? 2 : 1))%1
    let x = ((i*284.17 + 1460 - 225*q + 21*sin(angle) + 7*cos(2*angle))%1460)-50
    let y = summer ? 350-390*q+13*cos(2*angle) : 405*q-44+9*sin(angle)
    if (y< -17||y>337) continue
    const dx=x-bird.x,dy=y-bird.y
    const response=inFront?0:Math.max(0,1-(dx*dx+dy*dy)/27000)**2
    y+=response*(13+18*bird.power-8*bird.recovery)
    x+=response*(dx<0?-16:9)
    const opacity=(.35+.57*z)*(.87+.13*sin(3*angle))
    ctx.save()
    ctx.translate(x,y)
    ctx.globalAlpha=opacity*(inFront?.79:.77)*(1-.78*Math.max(0,1-((dx-38)**2+dy*dy)/5900))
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
