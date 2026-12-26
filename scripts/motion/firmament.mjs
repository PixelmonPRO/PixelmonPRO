const {sin,cos,PI,sqrt} = Math
const tau = 2*PI

export function noise(index) {
  const n=sin(index*78.233+36.12)*43758.5453
  return n-Math.floor(n)
}

export function glow(ctx,x,y,r,color) {
  const fade=ctx.createRadialGradient(x,y,0,x,y,r)
  fade.addColorStop(0,color)
  fade.addColorStop(1,color.slice(0,7)+"00")
  ctx.fillStyle=fade
  ctx.fillRect(x-r,y-r,r*2,r*2)
}

function disk(ctx,x,y,r,color) {
  ctx.fillStyle=color
  ctx.beginPath()
  ctx.arc(x,y,r,0,tau)
  ctx.fill()
}

function moon(ctx,season) {
  const {angle,r}=({
    winter:{angle:2.04,r:22}, spring:{angle:1.23,r:20},
    summer:{angle:.26,r:23}, autumn:{angle:-1.71,r:22},
  })[season]
  const x=448,y=65
  glow(ctx,x,y,104,"#83b3ff42")
  glow(ctx,x,y,50,"#b6e9ff60")
  disk(ctx,x,y,r+.45,"#bddbee68")
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(.31)
  ctx.beginPath()
  ctx.arc(0,0,r,0,tau)
  ctx.clip()
  for(let v=-r;v<=r;v++){
    for(let u=-r;u<=r;u++){
      const z=sqrt(Math.max(0,r*r-u*u-v*v))
      const lit=(z*cos(angle)-u*sin(angle)-v*.12)/r
      const a=Math.min(1,Math.max(0,(lit+.04)*14))
      const light=.82+.18*Math.max(0,lit)
      const red=68+Math.round((255*light-68)*a)
      const green=109+Math.round((251*light-109)*a)
      const blue=164+Math.round((224*light-164)*a)
      ctx.fillStyle="rgb("+red+","+green+","+blue+")"
      ctx.fillRect(u,v,1.4,1.4)
    }
  }
  for(let i=0;i<48;i++){
    const x=(noise(i)-.5)*r*1.93, y=(noise(i+54)-.5)*r*1.93
    disk(ctx,x,y,.49+noise(i+17)**3*3.2,i%3?"#46649413":"#fffff611")
  }
  ctx.restore()
}

function aurora(ctx) {
  ctx.save()
  ctx.globalCompositeOperation="screen"
  for(let x=318;x<1008;x++) {
    const t=(x-318)/690
    const y=40+28*sin(8.3*t)+18*sin(15*t+1)+7*sin(28*t)
    const fade=ctx.createLinearGradient(x,-37,x,y+15)
    fade.addColorStop(0,"#6854fd24")
    fade.addColorStop(.54,"#28c3eb51")
    fade.addColorStop(.80,"#58e3b279")
    fade.addColorStop(.87,"#81ffc575")
    fade.addColorStop(1,"#91e0ff00")
    ctx.fillStyle=fade
    ctx.globalAlpha=(.53+.13*sin(t*140)+.11*sin(t*477)+.13*noise(x))*sin(PI*t)**1.8
    ctx.fillRect(x,0,1,y+16)
  }
  ctx.restore()
}

export function luminary(ctx,season,phase) {
  if(phase==="night"){
    if(season==="winter")aurora(ctx)
    moon(ctx,season)
  }
  if(phase==="dawn"){
    const x=430,y=140
    glow(ctx,x,y,142,"#ffaf6982")
    glow(ctx,x,y,66,"#ffe59cac")
    const light=ctx.createLinearGradient(0,y-19,0,y+19)
    light.addColorStop(0,"#fffef0")
    light.addColorStop(.72,"#fff7c5")
    light.addColorStop(1,"#ffdda8")
    disk(ctx,x,y,20,light)
    for(const [length,v] of [[57,6],[84,12],[39,13],[53,16]]){
      ctx.fillStyle="#f8be9880"
      ctx.beginPath()
      ctx.ellipse(x+4*sin(v),y+v,length,.86,0,0,tau)
      ctx.fill()
    }
  }
}

const groups={
  winter:[[76,32,1.95],[115,39,1.56],[91,63,1.04],[100,60,1.23],[109,56,1.11],[85,93,1.48],[124,88,2.08]],
  spring:[[36,37,1.95],[58,41,1.43],[76,56,1.52],[101,61,1.62],[139,64,1.91],[132,89,1.31],[98,82,1.55]],
  summer:[[58,28,2.06],[128,43,1.62],[90,112,1.79]],
  autumn:[[32,43,1.47],[55,73,1.89],[79,52,1.43],[105,69,1.62],[125,28,1.92]],
}

function ray(ctx,x,y,size,tint) {
  const r=3.35*size
  ctx.fillStyle=tint
  ctx.beginPath()
  ctx.moveTo(x,y-r)
  ctx.quadraticCurveTo(x+.05,y-.08,x+r*.72,y)
  ctx.quadraticCurveTo(x+.05,y+.08,x,y+r)
  ctx.quadraticCurveTo(x-.05,y+.08,x-r*.72,y)
  ctx.quadraticCurveTo(x-.05,y-.08,x,y-r)
  ctx.fill()
  disk(ctx,x,y,.59*size,"#fffcec")
}

export function firmament(ctx,season,phase) {
  if(phase==="day")return
  const night=phase==="night"
  if(night) {
    for(let i=0;i<290;i++){
      const x=noise(i+171)*1280, y=148*noise(i+823)**1.26
      if(Math.hypot(x-448,y-65)<26||y>109&&x<307)continue
      const r=.32+noise(i+501)**5*.69
      disk(ctx,x,y,r,i%5?"#badbff78":"#ffedd4af")
    }
    for(const [i,[x,y,r]] of groups[season].entries()){
      const tone=i===0&&season==="winter"?"#ffac7b":"#b7dcff"
      glow(ctx,x,y,6*r,tone+"77")
      ray(ctx,x,y,r,tone)
    }
  } else {
    ctx.save()
    ctx.globalAlpha=phase==="sunset"?.84:.58
    for(let i=0;i<17;i++)disk(ctx,noise(i+410)*1240,noise(i+770)*47,.5+noise(i)*.4,"#fff6dcbe")
    ray(ctx,371,39,1.38,"#fff8d5")
    ctx.restore()
  }
}

function meteor(ctx,t,season) {
  const start={winter:.18,spring:.24,summer:.11,autumn:.42}[season]
  const age=(t-start)/.134
  if(age<0||age>=1)return
  const x=903-221*age,y=7+103*age
  const len=112*Math.sin(PI*age)
  ctx.save()
  ctx.translate(x,y)
  ctx.rotate(-.44)
  ctx.globalAlpha=Math.sin(PI*age)**1.2
  const tail=ctx.createLinearGradient(0,0,len+.2,0)
  tail.addColorStop(0,"#fcfdff")
  tail.addColorStop(.31,"#8fdcffb6")
  tail.addColorStop(1,"#629cf600")
  ctx.fillStyle=tail
  ctx.beginPath()
  ctx.moveTo(0,-1.12)
  ctx.lineTo(len,0)
  ctx.lineTo(0,1.12)
  ctx.fill()
  glow(ctx,0,0,9,"#94daffbd")
  disk(ctx,0,0,1.55,"#fffbe9")
  ctx.restore()
}

export function twinkle(ctx,t,season,phase) {
  if(phase!=="night")return
  ctx.save()
  for(const [i,[x,y,r]] of groups[season].entries()) {
    const level=.5+.5*sin(tau*(t*(i%3+1)+i*.39))
    ctx.globalAlpha=.15+.65*level**3
    ray(ctx,x,y,r*(1+.56*level),"#fffaea")
  }
  for(let i=0;i<21;i++){
    const x=316+noise(i*7+15)*935,y=9+noise(i*2+8)*96
    if(Math.hypot(x-448,y-65)<42)continue
    const k=(1+sin(tau*(t*(1+i%3)+noise(i))))*.5
    ctx.globalAlpha=.16+.84*k**3
    ray(ctx,x,y,.59+k*.83,"#cbeaff")
  }
  ctx.restore()
  meteor(ctx,t,season)
}
