"use strict"
{
  const { PI, sin, cos }=Math
  const tau=2*PI
  const width=1152, height=224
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
    const packed=months.some(m=>m.ends)
    const crowded=!packed&&months.reduce((n,m)=>n+m.points.length,0)>24
    const step=width*.96/source.length
    let seed=seasons.indexOf(season)*.81+phases.indexOf(phase)*1.37+variation*2.39996323
    for(const [monthIndex,month] of source.entries()){
      const visible=month.points.filter(p=>metric==="all"||p[2]>0)
      const buckets=new Map()
      for(const [index,[day,count,commits]] of visible.entries()){
        let slot=day
        if(!focus){
          if(month.ends)slot=month.ends.find(end=>day<=end)
          else if(crowded||visible.length>5)slot=Math.floor(index*(crowded?2:3)/visible.length)
        }
        if(!buckets.has(slot))buckets.set(slot,[])
        buckets.get(slot).push([day,count,commits])
        seed+=day*.019+count*.0087+commits*.07
      }
      for(const [i,points] of Array.from(buckets.values()).entries()){
        const total=points.reduce((n,p)=>n+p[1],0)
        const commits=points.reduce((n,p)=>n+p[2],0)
        const x=focus?42+(width-84)*(points[0][0]-1)/(month.size-1)
          :width*.02+(monthIndex+(i+.5)/buckets.size)*step
        days.push({x,points,total,commits,key:month.key,spacing:focus?32:step/buckets.size})
      }
    }
    const frequency=2.4+.19*phases.indexOf(phase)+.12*seasons.indexOf(season)
    function y(x){
      const edge=clamp(Math.min(x,width-x)/194,0,1)
      const clearance=.52+.48*edge*edge*(3-2*edge)
      const wave=31*sin(x*tau*frequency/width+seed)+10*sin(x*.029-seed*1.42)
      const floe=season==="winter"?Math.exp(-(((x-47)/68)**2)):0
      return 111-17*floe+clearance*wave*(1-.76*floe)
    }
    const speed=width+350
    const distance=x=>dir>0?x:width-x
    for(const day of days){
      day.y=y(day.x)
      day.value=metric==="all"?day.total:day.commits
      const mass=Math.log1p(day.value)/Math.log(1501)
      day.radius=Math.min(day.spacing*.31,11.4,5.1+6.3*Math.sqrt(mass))
      day.visit=(distance(day.x)+63)/speed
    }
    const energy=days.reduce((n,p)=>n+3.6*p.points.length+1.35*p.commits,0)
    const trailScale=84/Math.max(84,energy)
    return {days,dir,seed,season,phase,metric,y,speed,pearl,ink,accent,shade,focus,source,trailScale}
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

  function beacon(ctx,plan,point,time,pulse,head) {
    const {x,y,radius:r,commits}=point
    const color=commits?"#ffb442":"#85f5ff"
    const elapsed=time-point.visit
    const behind=(head-x)*plan.dir
    const fade=clamp((behind+3)/16,0,1)*clamp((151-behind)/50,0,1)
    if(elapsed>=0&&elapsed<.095) {
      const f=elapsed/.095
      ripple(ctx,x,y,r+34*f,.72*(1-f),color)
      ripple(ctx,x,y,r+21*f,.47*(1-f),"#fff9dc")
      glow(ctx,x,y,r*2.3,color,.45*(1-f)**3)
    }
    ctx.save()
    const reset=clamp((time-.90)/.08,0,1)
    ctx.globalAlpha=(elapsed<0?1:.22+.78*reset)*(1-.84*fade)
    ctx.translate(x,y)
    const intensity=.73+.27*sin(pulse*2+x*.12)
    const cluster=point.points.length>1
    const reach=Math.min(point.spacing*.52,r*(cluster?2.3:2.05))
    glow(ctx,0,0,reach,color,(cluster?.59:.46)*intensity)
    ripple(ctx,0,r*.42,r*1.21,.38*intensity,color)
    if(commits){
      ctx.beginPath()
      ctx.arc(0,0,r+.9,0,tau)
      ctx.strokeStyle="#ffbd49"
      ctx.lineWidth=cluster?1.65:1.32
      ctx.stroke()
    }
    if(cluster){
      const flare=(.7+.3*sin(3*pulse+x))*(1+Math.min(1,point.points.length/12))
      for(const sign of [-1,1])dot(ctx,0,sign*(r+4),1.1*flare,commits?"#ffe6a2":"#d2fcff")
    }
    ctx.scale(r,r)
    ctx.fillStyle=commits?"#ffe3a1":"#bcfaff"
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
      ctx.roundRect(-.58,-.73,1.16,1.46,.45)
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

  function prepare(createCanvas,plan,water,bank,cover) {
    const {season,phase}=plan
    const background=createCanvas(width,height)
    const ctx=background.getContext("2d")
    const night=phase==="night"
    ctx.imageSmoothingQuality="high"
    ctx.drawImage(bank,0,0,width,height)
    ctx.globalCompositeOperation="multiply"
    ctx.fillStyle={day:"#fffaff",dawn:"#ffd0da",sunset:"#ff9d9e",night:"#7197cb"}[phase]
    ctx.fillRect(0,0,width,height)
    ctx.globalCompositeOperation="source-over"
    ctx.globalAlpha={day:.09,dawn:.34,sunset:.39,night:.35}[phase]
    ctx.drawImage(water,0,0,width,height)
    ctx.globalAlpha=1
    const reflection=ctx.createLinearGradient(0,0,0,height)
    const sky={day:"#b1faff",dawn:"#ffcbaf",sunset:"#ff8b6a",night:"#658bff"}[phase]
    reflection.addColorStop(0,sky+"35")
    reflection.addColorStop(.25,sky+"0b")
    reflection.addColorStop(.48,night?"#02173540":"#01264236")
    reflection.addColorStop(.78,"#0325540d")
    reflection.addColorStop(1,"#02132f25")
    ctx.fillStyle=reflection
    ctx.fillRect(0,0,width,height)
    const surface=createCanvas(width,height)
    const front=surface.getContext("2d")
    front.drawImage(background,0,0)
    front.globalCompositeOperation="destination-in"
    front.drawImage(cover,0,height*seasons.indexOf(season),width,height,0,0,width,height)
    return {background,surface,fish:createCanvas(320,height)}
  }

  function shimmer(ctx,plan,a) {
    const highlight={day:"#d9ffff",night:"#a3d8ff",dawn:"#ffe9cb",sunset:"#ffdcab"}[plan.phase]
    ctx.save()
    ctx.fillStyle=highlight
    for(let i=0;i<72;i++){
      const wave=a*(1+i%3)+i*2.5
      const intensity=(.5+.5*sin(wave))**3
      if(intensity<.035)continue
      const x=width*noise(i+21)+sin(a+i)*6
      const y=18+noise(i)*171+2*cos(wave)
      const size=6+noise(i+15)*29
      ctx.globalAlpha=intensity*(.18+.22*noise(i+77))
      ctx.beginPath()
      ctx.moveTo(x,y)
      ctx.quadraticCurveTo(x+size*.45,y-3,x+size,y+.8)
      ctx.quadraticCurveTo(x+size*.48,y-.26,x,y)
      ctx.fill()
    }
    ctx.restore()
  }

  function current(ctx,plan,t) {
    const a=tau*t
    const spring=plan.season==="spring",autumn=plan.season==="autumn"
    ctx.save()
    for(let i=0;i<(plan.season==="summer"?7:12);i++){
      const u=(t+noise(i+159))%1
      const x=(i+.4+noise(i+14)*.5)*width/(plan.season==="summer"?7:12)+sin(a+i*2)*13
      const y=(i%2?155:47)+noise(i+28)*22+cos(a+i*3)*4
      if(spring||autumn){
        ctx.save()
        ctx.translate(x,y)
        ctx.rotate(i+.32*sin(a+i))
        ctx.globalAlpha=plan.phase==="night"?.55:.87
        ctx.fillStyle=spring?"#ffcfdf":i%3?"#ff9a45":"#dd4526"
        ctx.beginPath()
        if(spring){
          ctx.moveTo(-5,0)
          ctx.bezierCurveTo(-1,-6,7,-3,4,-.4)
          ctx.quadraticCurveTo(7,3,-5,0)
        }else{
          ctx.moveTo(-8,1)
          for(const [dx,dy] of [[-2,-2],[-3,-5],[2,-3],[6,-4],[5,-1],[10,1],[4,2],[4,5],[-2,2]])ctx.lineTo(dx,dy)
        }
        ctx.fill()
        ctx.restore()
      }else if(plan.season==="winter"){
        const pulse=(.5+.5*cos(a*2+i))**5
        glow(ctx,x,y,6,"#b3e9ff",.45*pulse)
        dot(ctx,x,y,.5+1.6*pulse,"#dbfbff88")
      }else{
        ripple(ctx,x,y,5+u*28,.38*sin(PI*u),"#b5ffff")
        ripple(ctx,x,y,2+u*22,.21*sin(PI*u),"#fefbe1")
      }
    }
    ctx.restore()
  }

  function render(ctx,plan,image,t,still=false) {
    const progress=(t+.46)%1
    const head=plan.dir>0?progress*plan.speed-63:width+63-progress*plan.speed
    const pulse=tau*t
    ctx.save()
    ctx.drawImage(image.background,0,0)
    let caught=0,charge=0
    for(const day of plan.days)if(progress>=day.visit){
      caught+=day.points.length
      charge+=day.commits
    }
    globalThis.LakeKoi.dive(ctx,image.fish,plan,head,t,caught,charge)
    shimmer(ctx,plan,pulse)
    current(ctx,plan,t)
    plan.scenery?.(ctx,t,head,plan)
    ctx.drawImage(image.surface,0,0)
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
    for(const day of plan.days)beacon(ctx,plan,day,still?0:progress,pulse,head)
    ctx.restore()
    return {caught,charge,head}
  }
  globalThis.LakeTrail={course,prepare,render,width,height,themes,phases,seasons,ripple,glow,dot}
}
