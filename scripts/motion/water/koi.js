"use strict"
{
  const {cos,sin,atan2,sqrt,PI}=Math
  const tau=2*PI
  const {glow,dot}=globalThis.LakeTrail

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
    const trailing=(3.6*caught+1.35*charge)*plan.trailScale
    const tone=charge?"#ffe093":plan.pearl
    for(let i=0;i<trailing;i+=4.75){
      const [u,v]=head(138+i,sin(i*.12+a)*1.8)
      const size=(1-i/100)*3.7
      glow(ctx,u,v,size*2.3,tone,.49)
      dot(ctx,u,v,size*.68,tone)
    }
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
  }

  function eddies(ctx,plan,x,t,depth) {
    const pulse=t*tau
    ctx.save()
    ctx.strokeStyle=plan.phase==="sunset"?"#ffe0ba":"#c2f6ff"
    const speed=plan.speed*plan.dir
    for(let i=0;i<4;i++){
      const u=(t*4+i*.25)%1
      const anchor=x-speed*(.025+u*.0625)
      const y=plan.y(anchor)
      const angle=atan2(plan.y(anchor+4)-plan.y(anchor-4),8)
      const radius=13+u*32
      ctx.save()
      ctx.translate(anchor,y)
      ctx.rotate(angle)
      ctx.scale(plan.dir,1)
      for(const side of [1,-1]){
        ctx.scale(1,side)
        ctx.globalAlpha=(.41-.22*depth)*sin(PI*u)
        ctx.lineWidth=1.45
        ctx.beginPath()
        ctx.ellipse(0,0,radius*1.16,radius*.77,0,.12,2.23)
        ctx.stroke()
        ctx.globalAlpha*=.58
        ctx.beginPath()
        ctx.ellipse(-3,0,radius*1.10,radius*.7,0,.67,2.04)
        ctx.stroke()
      }
      ctx.restore()
    }
    for(let i=0;i<8;i++){
      const age=(t*3+i*.381)%1
      const at=x-speed*(.04+age*.09)
      const y=plan.y(at)+(i%2?1:-1)*(9+9*age)+5*sin(i+3*pulse)-age*12
      const r=1.1+2.2*age
      ctx.globalAlpha=.68*sin(PI*age)
      ctx.lineWidth=.82
      ctx.beginPath()
      ctx.arc(at,y,r,0,tau)
      ctx.stroke()
      dot(ctx,at-.28*r,y-.51*r,.8,"#efffff")
    }
    ctx.restore()
  }

  function dive(ctx,fish,plan,x,t,caught,charge) {
    const {dir,phase,season}=plan
    const water={winter:"#1768a1",spring:"#1e79a3",summer:"#007e87",autumn:"#146576"}[season]
    const pulse=t*tau
    const depth=.5+.30*cos(2*pulse+plan.seed)+.19*sin(x*.018+plan.seed)
    const left=Math.floor(x)-(dir===1?266:54)
    const sub=fish.getContext("2d")
    sub.clearRect(0,0,fish.width,fish.height)
    sub.save()
    sub.translate(x-left,plan.y(x))
    const scale=1-.14*depth
    sub.scale(scale,scale)
    sub.translate(-x,-plan.y(x))
    swim(sub,plan,x,t,caught,charge)
    sub.restore()
    sub.save()
    sub.globalCompositeOperation="source-atop"
    sub.globalAlpha=.13+.15*depth
    sub.fillStyle=phase==="night"?"#16497e":water
    sub.fillRect(0,0,fish.width,fish.height)
    sub.globalAlpha=.36+.15*(1-depth)
    sub.strokeStyle=phase==="sunset"?"#ffddba":"#c4ffff"
    for(let i=0;i<10;i++){
      const y=33+i*17+4*sin(pulse*2+i)
      const start=32*Math.floor(left/32)
      sub.beginPath()
      for(let n=start;n<=left+fish.width+32;n+=8){
        const h=4*sin(n*.041+pulse*2+i*17)+1.6*cos(n*.097-pulse*3)
        sub.lineTo(n-left,y+h)
      }
      sub.lineWidth=1.6+1.3*sin(i*2+pulse*2)
      sub.stroke()
    }
    sub.restore()
    ctx.save()
    ctx.globalAlpha=.90-.18*depth
    for(let row=0;row<fish.height;row+=4){
      const shift=(.8+depth)*sin(row*.22+pulse*4)+.7*sin(row*.091-pulse*3)
      ctx.drawImage(fish,0,row,fish.width,4,left+shift,row,fish.width,4)
    }
    ctx.restore()
    eddies(ctx,plan,x,t,depth)
  }

  globalThis.LakeKoi={dive}
}
