import {glow,noise} from "./firmament.mjs"

const {PI,sin,cos}=Math
const tau=2*PI

function reflection(ctx,t,phase) {
  const moon=phase==="night", day=phase==="day"
  const centre=(day || phase==="sunset")?783:449
  const colour=moon?"#b4f0ff":day?"#fffeef":"#fff6c6"
  ctx.save()
  for(let i=0;i<99;i++){
    const depth=noise(i+342)
    const q=tau*(t*(2+i%3)+noise(i+1144))
    const pulse=(.5+.5*sin(q))**4
    if(pulse<.04)continue
    const x=centre+(noise(i+581)-.5)*(118+187*depth)+3.1*sin(q+depth)
    const y=262+depth*58+.62*cos(q)
    const size=(2+depth*9)*(.4+pulse)*(.4+noise(i))
    ctx.globalAlpha=pulse*(day?.94:.75)
    ctx.fillStyle=colour
    ctx.fillRect(x-size/2,y,size,depth*.79+.62)
    if(i%9===0){
      ctx.fillRect(x-.6,y-2.25,1.2,5)
      glow(ctx,x,y,5.4,colour+"bb")
    }
  }
  ctx.restore()
}

function station(ctx,t,phase) {
  const dark=phase==="night"||phase==="sunset"
  const progress=(t+(phase==="night"?.42:.57))%1
  const front=14+progress*291
  const edge=Math.min(1,progress*12,(1-progress)*12)
  ctx.save()
  ctx.beginPath()
  ctx.rect(28,237,201,41)
  ctx.clip()
  ctx.globalAlpha=edge
  for(let car=0;car<3;car++) {
    const x=front-car*21.2
    const y=251.8+(x-141)**2*.00016
    ctx.save()
    ctx.translate(x,y)
    ctx.rotate((x-141)*.00032)
    ctx.fillStyle=dark?"#292c4f":"#f1e7cf"
    ctx.beginPath()
    ctx.moveTo(-20,-.5)
    ctx.lineTo(-20,-6)
    ctx.lineTo(-3,-6)
    ctx.quadraticCurveTo(0,-6,0,-.5)
    ctx.fill()
    ctx.fillStyle=dark?"#baa8b3":"#60758d"
    ctx.fillRect(-19,-6.4,16.6,.8)
    ctx.fillStyle=dark?"#d25d58":"#a63b33"
    ctx.fillRect(-20,-2,20,1.05)
    ctx.fillStyle=dark?"#ffdf92":"#345570"
    for(let j=0;j<5;j++)ctx.fillRect(-18.7+j*3.41,-4.96,2.26,2.25)
    if(!car){
      glow(ctx,0,-2.3,dark?7:4,"#fff4acab")
      ctx.fillStyle="#fffadb"
      ctx.fillRect(-1.66,-3,2.3,1.2)
    }
    if(dark){
      for(let j=0;j<4;j++){
        ctx.globalAlpha=edge*(.18+.1*cos(j+t*tau*4))
        ctx.fillStyle="#ffcd83"
        ctx.fillRect(-18+j*2+2*sin(j+t*tau),9+3*j,13-2*j,.92)
      }
    }
    ctx.restore()
  }
  ctx.restore()
}

function sail(ctx,t,phase) {
  const swell=t*tau
  const night=phase==="night"
  const x=592+4.1*sin(swell)
  const y=288+1.08*sin(swell*3)+.35*cos(swell*5)
  ctx.save()
  ctx.translate(x,y)
  ctx.fillStyle=night?"#081831":"#314970"
  ctx.beginPath()
  ctx.moveTo(-10,-3)
  ctx.lineTo(12,-3)
  ctx.lineTo(8,0)
  ctx.lineTo(-8,0)
  ctx.fill()
  if(night){
    ctx.fillRect(-7,-7,12,5)
    ctx.fillStyle="#ffc97e"
    ctx.fillRect(-5,-6,3,2)
    ctx.fillRect(0,-6,3,2)
    glow(ctx,2,-5,7,"#ffdba692")
    for(let i=0;i<3;i++)ctx.fillRect(sin(i+t*tau*2)*1.65,i*2.72+1,4-i,.8)
  }else{
    ctx.rotate(.05*sin(t*tau*2))
    ctx.fillStyle="#fff9e9"
    ctx.beginPath()
    ctx.moveTo(-8,-4)
    ctx.quadraticCurveTo(-6,-14,1,-20)
    ctx.lineTo(1,-4)
    ctx.fill()
    ctx.fillStyle=phase==="dawn"?"#dd8978":"#ee744f"
    ctx.beginPath()
    ctx.moveTo(2,-17)
    ctx.lineTo(9,-4)
    ctx.lineTo(2,-4)
    ctx.fill()
    ctx.fillStyle="#fffde080"
    ctx.fillRect(-6,1,11,1)
    ctx.fillRect(-5+2*sin(tau*t*3),4,8,.85)
  }
  ctx.strokeStyle="#e0faff7b"
  ctx.lineWidth=.7
  ctx.beginPath()
  ctx.ellipse(0,1,14+2*cos(swell*2),1.7,0,.12,PI-.15)
  ctx.stroke()
  ctx.restore()
}

function lights(ctx,t,phase) {
  if(phase==="day")return
  ctx.save()
  const darkness=phase==="night"?1:.65
  for(let i=0;i<22;i++){
    const x=324+noise(i+2063)*872
    const k=.5+.5*sin(tau*(t*(1+i%2)+noise(21+i)))
    ctx.globalAlpha=darkness*(.35+.65*k)
    ctx.fillStyle=i%4?"#ffdb92":"#fff1ce"
    const y=254-noise(i+21)*8
    ctx.fillRect(x,y,1.9,1.4)
    if(i%4===0)glow(ctx,x,y,5,"#ffad538a")
    for(let j=0;j<3;j++){
      const p=tau*(t*(2+j)+noise(i+j))
      ctx.globalAlpha=k*darkness*(.23+.17*cos(p))
      ctx.fillRect(x+sin(p)*1.45,262+j*4.4+sin(p),2+noise(i)*2,.8)
    }
  }
  ctx.globalAlpha=darkness*(.5+.5*cos(tau*2*t))**3
  glow(ctx,333,210,7,"#ff7964d5")
  ctx.fillStyle="#ffe0a6"
  ctx.fillRect(332,209,2,2)
  ctx.restore()
}

function flock(ctx,t,phase,season){
  const migratory=season==="autumn"||season==="spring"
  if(!migratory||!(phase==="day"||phase==="dawn"))return
  const u=(t+.36)%1
  const dx=season==="spring"?1:-1
  ctx.save()
  ctx.globalAlpha=Math.min(.68,u*4,(1-u)*4)
  ctx.translate(537+dx*(u-.5)*424,38+12*cos(PI*u))
  ctx.scale(dx,1)
  for(const [i,[x,y]] of [[0,0],[-14,-6],[-28,-9],[-11,8],[-27,13],[-45,15]].entries()){
    const flap=2.6*sin(tau*(t*9+i*.14))
    ctx.lineWidth=i===0?1.5:1.1
    ctx.strokeStyle=phase==="day"?"#224468":"#4b4266"
    ctx.beginPath()
    ctx.moveTo(x-5,y-1.25+flap)
    ctx.quadraticCurveTo(x-3,y-3+flap*.5,x,y)
    ctx.quadraticCurveTo(x+1,y-3+flap*.5,x+4,y-1+flap)
    ctx.stroke()
  }
  ctx.restore()
}

function mist(ctx,t) {
  ctx.save()
  for(let i=0;i<6;i++){
    const a=t*tau+i*2.37
    ctx.save()
    ctx.translate(152+i*188+18*sin(a),212+6*cos(i*5)+1.3*sin(a))
    ctx.scale(1,.083)
    glow(ctx,0,0,112,"#ffefe441")
    ctx.restore()
  }
  ctx.restore()
}

function iceReflection(ctx,u) {
  if(u<.49||u>=.676)return
  const age=(u-.49)/.186
  const light=Math.min(1,age*5)*(1-age)**1.42
  ctx.save()
  ctx.globalAlpha=light
  ctx.translate(871,272)
  ctx.scale(1,.38)
  glow(ctx,0,0,65,"#a1eefe99")
  ctx.restore()
  ctx.save()
  ctx.fillStyle="#a5e6ff"
  for(let i=0;i<27;i++){
    ctx.globalAlpha=light*(.42+.43*noise(i))
    const offset=sin(tau*(age+noise(i*7)))*29
    ctx.fillRect(866+offset,261+noise(i)*51,3+noise(104+i)*13,1.05)
  }
  ctx.restore()
}

export function lakeside(ctx,t,season,phase,u) {
  if(phase==="dawn")mist(ctx,t)
  reflection(ctx,t,phase)
  if(phase==="night")iceReflection(ctx,u)
  station(ctx,t,phase)
  lights(ctx,t,phase)
  if(season!=="winter"&&(phase==="night"||season==="summer"||season==="spring"))sail(ctx,t,phase)
  flock(ctx,t,phase,season)
}
