"use strict"
{
  const {cos,sin,atan2,sqrt,PI}=Math
  const tau=2*PI
  const {glow,ripple,dot}=globalThis.LakeTrail

  function spine(plan,x,t) {
    const points=[]
    let y=plan.y(x)
    for(let i=0;i<=242;i++) {
      const slope=(plan.y(x+.5)-plan.y(x-.5))
      const lateral=Math.min(i/155,1)**1.7*14*sin(t*tau*12-i*.062)
      const scale=1/sqrt(1+slope*slope)
      points.push([x-lateral*scale*slope,y+lateral*scale])
      x-=plan.dir*scale
      y=plan.y(x)
    }
    return (i,v=0)=>{
      const index=Math.max(0,Math.min(241,Math.round(i)))
      const [x,y]=points[index]
      const [nx,ny]=points[index+1]
      const angle=atan2(y-ny,x-nx)
      return [x-sin(angle)*v,y+cos(angle)*v]
    }
  }

  function ribbon(ctx,p,start,end,a,b,color) {
    ctx.beginPath()
    for(let i=start;i<=end;i++)ctx.lineTo(...p(i,a(i)))
    for(let i=end;i>=start;i--)ctx.lineTo(...p(i,b(i)))
    ctx.closePath()
    ctx.fillStyle=color
    ctx.fill()
  }

  function fin(ctx,p,side,root,tip,span,plan) {
    const paint=ctx.createLinearGradient(...p(root),...p(tip,span*side))
    paint.addColorStop(0,plan.ink)
    paint.addColorStop(.44,plan.pearl+"e6")
    paint.addColorStop(.95,plan.pearl+"74")
    ctx.fillStyle=paint
    ctx.strokeStyle=plan.pearl+"a8"
    ctx.lineWidth=.9
    ctx.beginPath()
    ctx.moveTo(...p(root,side*4))
    ctx.bezierCurveTo(...p(root+8,side*span),...p(tip-13,side*(span+3)),...p(tip,side*span))
    ctx.quadraticCurveTo(...p(tip-16,side*span*.6),...p(tip-13,side*span*.46))
    ctx.quadraticCurveTo(...p(tip-1,side*span*.1),...p(root+9,side*2))
    ctx.fill()
    ctx.stroke()
    for(let j=1;j<5;j++){
      const k=j*.2
      ctx.beginPath()
      ctx.moveTo(...p(root+7,side*6))
      ctx.quadraticCurveTo(...p(root+13,side*span*k),...p(tip-15+10*k,side*span*k))
      ctx.strokeStyle=plan.shade+"52"
      ctx.lineWidth=.72
      ctx.stroke()
    }
  }

  function scales(ctx,p,plan) {
    ctx.fillStyle=plan.ink
    for(const [root,tail,side] of [[32,51,1],[53,78,-1],[73,96,1]]){
      ctx.beginPath()
      ctx.moveTo(...p(root,2))
      ctx.quadraticCurveTo(...p(root+1,11*side),...p(root+8,13*side))
      ctx.quadraticCurveTo(...p(root+14,7*side),...p(tail-1,7*side))
      ctx.bezierCurveTo(...p(tail+6,-2*side),...p(tail-10,4*side),...p(tail-6,-3*side))
      ctx.quadraticCurveTo(...p(root+3,-8*side),...p(root,2))
      ctx.fill()
    }
    for(let i=38;i<86;i+=7){
      for(const v of [-5,0,5]){
        ctx.strokeStyle=plan.shade+"52"
        ctx.lineWidth=.7
        ctx.beginPath()
        ctx.moveTo(...p(i,v-2.4))
        ctx.quadraticCurveTo(...p(i+6,v),...p(i,v+2.4))
        ctx.stroke()
      }
    }
    ribbon(ctx,p,32,91,i=>-.08*(i-30),i=>2*Math.sin((i-32)*PI/59),plan.pearl+"bd")
  }

  function swim(ctx,plan,x,t,caught,charge) {
    const head=spine(plan,x,t)
    const a=t*tau*12
    const radius=i=>Math.max(0,(19-11*i/108)*sqrt(Math.max(0,1-((i-39)/78)**2))*Math.min(1,sqrt(i/12)))
    const trailing=Math.min(84,3.6*caught+1.35*charge)
    const night=plan.phase==="night"
    const tone=charge?"#ffe093":plan.pearl
    const [tx,ty]=head(82)
    glow(ctx,tx,ty,60,tone,night?.18:.08)
    for(let i=0;i<trailing;i+=4.75){
      const [u,v]=head(138+i,sin(i*.12+a)*1.8)
      const size=(1-i/100)*3.7
      glow(ctx,u,v,size*2.3,tone,.49)
      dot(ctx,u,v,size*.68,tone)
    }
    ctx.save()
    ctx.translate(2,7)
    ribbon(ctx,head,0,145,i=>radius(i)*1.08,i=>-radius(i)*1.08,"#04173363")
    ctx.restore()
    for(const side of [-1,1]){
      fin(ctx,head,side,30,69,31+4*sin(a+side),plan)
      fin(ctx,head,side,72,98,17+2*sin(a+.7),plan)
      fin(ctx,head,side,99,153+side*6,20+5*sin(a-.5+side),plan)
    }
    const paint=ctx.createLinearGradient(...head(30,-19),...head(30,19))
    for(const [at,color] of [[0,plan.shade],[.21,plan.pearl],[.48,"#fffffa"],[.77,plan.pearl],[1,plan.ink]])paint.addColorStop(at,color)
    ribbon(ctx,head,0,115,radius,i=>-radius(i),paint)
    ctx.save()
    ctx.clip()
    scales(ctx,head,plan)
    ctx.restore()
    const [hx,hy]=head(18)
    dot(ctx,hx,hy,10.4,plan.ink)
    dot(ctx,...head(17,-1),7,plan.accent)
    dot(ctx,...head(14,1),2.3,"#fffce7")
    for(const side of [-1,1]){
      const pos=head(12,side*12)
      dot(ctx,...pos,3.35,plan.shade)
      dot(ctx,...head(11,side*12),1.32,"#f9fdff")
      ctx.beginPath()
      ctx.moveTo(...head(5,side*9))
      ctx.quadraticCurveTo(...head(13,side*22),...head(39,side*(19+sin(a)*3)))
      ctx.strokeStyle=plan.pearl+"c5"
      ctx.lineWidth=1.1
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(...head(3,side*9))
      ctx.quadraticCurveTo(...head(13,side*25),...head(65,side*(24+3*cos(a))))
      ctx.strokeStyle="#e9fdff66"
      ctx.stroke()
    }
    for(let i=0;i<7;i++){
      const age=(t*7+i/7)%1
      const at=head(85+96*age,(i%2?1:-1)*(12+15*age))
      ripple(ctx,...at,1+2*age,(1-age)*.7,plan.pearl)
    }
  }

  globalThis.LakeKoi={swim}
}
