"use strict"
{
  const { PI, sin, cos, sqrt }=Math
  const tau=2*PI
  const width=1152, height=224, frames=240
  const themes={
    dawn:   ["#f9d4cc","#e1958c","#ffebcd","#6f4764",1],
    day:    ["#fff6d9","#d94d2f","#ffab44","#4d3047",1],
    sunset: ["#fff1ba","#ec613f","#ffb743","#553048",-1],
    night:  ["#c0fcff","#357abc","#8ecaff","#202753",-1],
  }
  const seasons=["winter","spring","summer","autumn"]
  const phases=Object.keys(themes)
  const clamp=(x,a,b)=>Math.min(b,Math.max(a,x))
  const noise=i=>{const v=sin(i*78.233+36.12)*43758.5453;return v-Math.floor(v)}

  function course(months,season,phase,metric="all",focus="",variation=0) {
    const [pearl,ink,accent,shade,dir]=themes[phase]
    const source=months.filter(m=>!focus||m.key===focus)
    const days=[]
    const step=width*.96/source.length
    let seed=seasons.indexOf(season)*.81+phases.indexOf(phase)*1.37+variation*2.39996323
    for(const [monthIndex,month] of source.entries()){
      const visible=month.points.filter(p=>metric==="all"||p[2]>0)
      const buckets=new Map()
      for(const [day,count,commits] of visible){
        const slot=!focus&&visible.length>5?Math.floor((day-1)/7):day
        if(!buckets.has(slot))buckets.set(slot,[])
        buckets.get(slot).push([day,count,commits])
        seed+=day*.019+count*.0087+commits*.07
      }
      for(const [i,points] of Array.from(buckets.values()).entries()){
        const total=points.reduce((n,p)=>n+p[1],0)
        const commits=points.reduce((n,p)=>n+p[2],0)
        const x=focus?42+(width-84)*(points[0][0]-1)/(month.size-1)
          :width*.02+(monthIndex+.5+(i-(buckets.size-1)/2)*.188)*step
        days.push({x,points,total,commits,key:month.key,spacing:focus?32:buckets.size>1?18:65})
      }
    }
    const frequency=2.4+.19*phases.indexOf(phase)+.12*seasons.indexOf(season)
    const y=x=>114+36*sin(x*tau*frequency/width+seed)+13*sin(x*.029-seed*1.42)
    const speed=width+350
    const distance=x=>dir>0?x:width-x
    for(const day of days){
      day.y=y(day.x)
      day.value=metric==="all"?day.total:day.commits
      day.radius=Math.min(day.spacing*.42,5+1.24*Math.log2(day.value+1))
      day.visit=(distance(day.x)+63)/speed
    }
    return {days,dir,seed,season,phase,metric,y,speed,pearl,ink,accent,shade,focus,source}
  }

  function ripple(ctx,x,y,r,alpha,color) {
    if(alpha<=0)return
    ctx.save()
    ctx.strokeStyle=color
    ctx.globalAlpha*=alpha
    ctx.lineWidth=1.25
    ctx.beginPath()
    ctx.ellipse(x,y,r,r*.42,0,0,tau)
    ctx.stroke()
    ctx.restore()
  }

  function glow(ctx,x,y,r,color,power) {
    const g=ctx.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color+"00")
    ctx.save()
    ctx.fillStyle=g
    ctx.globalAlpha*=power
    ctx.fillRect(x-r,y-r,r*2,r*2)
    ctx.restore()
  }

  function dot(ctx,x,y,r,tint) {
    ctx.fillStyle=tint
    ctx.beginPath()
    ctx.arc(x,y,r,0,tau)
    ctx.fill()
  }

  function beacon(ctx,plan,point,time,pulse) {
    const {x,y,radius:r,commits}=point
    const color=commits?"#ffb442":"#85f5ff"
    const elapsed=time-point.visit
    if(elapsed>=0&&elapsed<.135) {
      const f=elapsed/.135
      ripple(ctx,x,y,r+32*f,.84*(1-f),color)
      ripple(ctx,x,y,r+18*f,.70*(1-f),"#fff9dc")
      glow(ctx,x,y,r*2.9,color,.85*(1-f)**3)
    }
    ctx.save()
    const reset=clamp((time-.90)/.08,0,1)
    ctx.globalAlpha=elapsed<0?1:.27+.73*reset
    ctx.translate(x,y)
    const intensity=.73+.27*sin(pulse*2+x*.12)
    glow(ctx,0,0,r*2.4,color,.61*intensity)
    ripple(ctx,0,r*.4,r*1.28,.5*intensity,color)
    if(commits){
      ctx.beginPath()
      ctx.arc(0,0,r+.9,0,tau)
      ctx.strokeStyle="#ffbd49"
      ctx.lineWidth=1.65
      ctx.stroke()
    }
    ctx.scale(r,r)
    ctx.fillStyle=commits?"#ffdd72":"#bcfaff"
    ctx.beginPath()
    if(plan.phase==="dawn"){
      for(let k=0;k<5;k++){
        ctx.rotate(tau/5)
        ctx.moveTo(0,0)
        ctx.bezierCurveTo(-.68,-.7,0,-1.32,.21,-.71)
        ctx.quadraticCurveTo(.43,-.26,0,0)
      }
    }else if(plan.phase==="day"){
      ctx.moveTo(0,-1.11)
      ctx.lineTo(.78,0)
      ctx.lineTo(0,1.11)
      ctx.lineTo(-.78,0)
    }else if(plan.phase==="sunset"){
      ctx.roundRect(-.76,-.93,1.52,1.77,.43)
    }else{
      ctx.moveTo(0,-1.3)
      ctx.quadraticCurveTo(.1,-.1,1,0)
      ctx.quadraticCurveTo(.1,.1,0,1.3)
      ctx.quadraticCurveTo(-.1,.1,-1,0)
      ctx.quadraticCurveTo(-.1,-.1,0,-1.3)
    }
    ctx.closePath()
    ctx.fill()
    dot(ctx,0,-.07,.37,"#ffffee")
    ctx.restore()
  }

  function atmosphere(ctx,plan,t) {
    const a=tau*t
    for(let i=0;i<33;i++){
      const k=(.5+.5*sin(a*(i%3+1)+i*2.5))**4
      if(k<.02)continue
      const x=width*noise(i+21), y=13+noise(i)*33
      ctx.fillStyle=plan.phase==="sunset"?"#ffdbad":"#e1ffff"
      ctx.globalAlpha=k*.7
      ctx.fillRect(x+sin(a+i)*4,y,4+noise(i+15)*15,1.3)
    }
    ctx.globalAlpha=1
    const color={winter:"#e3faff",spring:"#ffc4db",summer:"#8dfbfd",autumn:"#ff9f56"}[plan.season]
    for(let i=0;i<11;i++) {
      const x=width*noise(i+47)+sin(a+i*5)*8, y=183+noise(i+94)*33+cos(a+i)*4
      ctx.save()
      ctx.translate(x,y)
      ctx.rotate(sin(a+i)*.5+i)
      ctx.globalAlpha=.6
      if(plan.season==="summer") {
        ripple(ctx,0,0,2.5+1.3*sin(a+i),.86,color)
      }else{
        const count=plan.season==="winter"?6:plan.season==="spring"?5:3
        for(let j=0;j<count;j++){
          ctx.rotate(tau/count)
          ctx.fillStyle=color
          ctx.beginPath()
          ctx.ellipse(0,3,count===6?.79:2.5,3.6,0,0,tau)
          ctx.fill()
        }
      }
      ctx.restore()
    }
  }

  function render(ctx,plan,image,t,still=false) {
    const progress=(t+.46)%1
    const head=plan.dir>0?progress*plan.speed-63:width+63-progress*plan.speed
    const pulse=tau*t
    ctx.save()
    ctx.drawImage(image,0,0,width,height)
    ctx.fillStyle={winter:"#3175ca21",spring:"#f6569b11",summer:"#03a19d10",autumn:"#f99a421b"}[plan.season]
    ctx.fillRect(0,0,width,height)
    atmosphere(ctx,plan,t)
    if(!plan.focus)for(let m=0;m<12;m++){
      const x=width*(.02+(m+.5)*.08)
      const row=plan.source[m].points
      const active=row.some(p=>plan.metric==="all"||p[2]>0)
      if(active){
        const tone=row.some(p=>p[2])?"#ffd582":"#acfaff"
        glow(ctx,x,7,16,tone,.57)
        for(let k=0;k<5;k++){
          ctx.fillStyle=tone
          ctx.globalAlpha=.64-.095*k
          ctx.fillRect(x-9+sin(pulse+k+m)*3,4+k*3,18-2*k,1.4)
        }
        ctx.globalAlpha=1
      }
    }
    if(plan.phase==="night"){
      ctx.save()
      ctx.lineWidth=1.2
      ctx.setLineDash([2,5])
      for(let i=1;i<plan.days.length;i++){
        const a=plan.days[i-1],b=plan.days[i]
        ctx.strokeStyle=a.key===b.key?"#a6fafaab":"#b5e6ff50"
        ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke()
      }
      ctx.restore()
    }
    let caught=0, charge=0
    for(const day of plan.days) {
      if(progress>=day.visit){caught+=day.points.length;charge+=day.commits}
      beacon(ctx,plan,day,still?0:progress,pulse)
    }
    globalThis.LakeKoi.swim(ctx,plan,head,t,caught,charge)
    ctx.restore()
    return {caught,charge,head}
  }
  globalThis.LakeTrail={course,render,frames,width,height,themes,phases,seasons,ripple,glow,dot}
}
