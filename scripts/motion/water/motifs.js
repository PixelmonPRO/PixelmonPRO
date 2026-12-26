"use strict"
{
  const {PI,cos,sin,sqrt}=Math
  const tau=2*PI
  const {wrap,smooth}=globalThis.ProfileLoop
  const noise=i=>{const n=sin(i*77.63+2.17)*42564.41;return n-Math.floor(n)}
  function circle(c,x,y,r,color) {
    c.beginPath()
    c.arc(x,y,r,0,tau)
    c.fillStyle=color
    c.fill()
  }
  function glow(c,x,y,r,color,alpha) {
    const g=c.createRadialGradient(x,y,0,x,y,r)
    g.addColorStop(0,color)
    g.addColorStop(1,color+"00")
    c.save()
    c.globalAlpha*=alpha
    c.fillStyle=g
    c.fillRect(x-r,y-r,r*2,r*2)
    c.restore()
  }
  function shape(c,fill,...v) {
    c.beginPath()
    for(let j=0;j<v.length;j+=2)c.lineTo(v[j],v[j+1])
    c.closePath()
    c.fillStyle=fill
    c.fill()
  }
  function stroke(c,color,w,...v) {
    c.beginPath()
    for(let j=0;j<v.length;j+=2)c.lineTo(v[j],v[j+1])
    c.strokeStyle=color
    c.lineWidth=w
    c.lineCap="round"
    c.lineJoin="round"
    c.stroke()
  }
  function spark(c,x,y,r,color) {
    glow(c,x,y,r*2.5,color,.56)
    shape(c,color,x-r,y,x-r*.18,y-r*.22,x,y-r*1.35,x+r*.18,y-r*.22,
          x+r,y,x+r*.18,y+r*.22,x,y+r*1.35,x-r*.18,y+r*.22)
    circle(c,x,y,r*.16,"#fffdf2")
  }
  function local(c,x,y,size,angle,draw) {
    c.save()
    c.translate(x,y)
    c.rotate(angle)
    c.scale(size,size)
    draw()
    c.restore()
  }

  function oval(c,x,y,w,h,col) {
    c.beginPath()
    c.ellipse(x,y,w,h,0,0,tau)
    c.fillStyle=col
    c.fill()
  }

  function haze(c,x,y,w,h,color,alpha) {
    c.save()
    c.translate(x,y)
    c.scale(1,h/w)
    glow(c,0,0,w,color,alpha)
    c.restore()
  }

  const tiles={
    islet:[0,0,620,622],frost:[636,0,611,618],
    spruce:[0,627,622,625],ember:[629,635,623,615],
  }
  function material(sheet,makeCanvas,key,phase) {
    if(!tiles[key])return null
    const art=makeCanvas(330,330)
    const ctx=art.getContext("2d")
    ctx.imageSmoothingQuality="high"
    ctx.drawImage(sheet,...tiles[key],0,0,330,330)
    ctx.globalCompositeOperation="source-atop"
    const filters={
      night:["#182b62a2","#0b1a39bf"],sunset:["#ffb29547","#38214b86"],
      dawn:["#fcd0bd45","#53569666"],day:["#deefff0c","#193c651d"],
    }
    const g=ctx.createLinearGradient(125,0,198,310)
    g.addColorStop(0,filters[phase][0])
    g.addColorStop(1,filters[phase][1])
    ctx.fillStyle=g
    ctx.fillRect(0,0,330,330)
    return art
  }

  function spray(c,x,y,a) {
    for(let j=0;j<28;j++){
      const u=wrap(a*3/tau+noise(j))
      const px=x+(noise(j+174)-.5)*(7+16*u)+2.9*u*sin(a)
      const py=y+u*u*97
      c.save()
      c.globalAlpha=.81*sin(PI*u)
      stroke(c,j%3?"#f3ffff":"#88e5ff",1,px,py,px+.6*sin(a),py+1+u*7)
      c.restore()
    }
  }
  function garden(c,a,phase,art,streamX) {
    const scale=phase==="night"?.81:1
    const x=streamX-14*scale,y=(phase==="night"?163:119)+5*cos(a)
    c.save()
    c.translate(x,y)
    c.scale(scale,scale)
    c.translate(-x,-y)
    const light=phase==="day"?.35:1
    haze(c,x,y+60,110,20,"#d4f4ff",.34)
    if(art)c.drawImage(art,x-84,y-84,168,168)
    const windowX=x+36,windowY=y-36
    glow(c,windowX,windowY,19,"#ffb05d",.67*light)
    c.save()
    c.globalAlpha=light*.88
    for(let n=0;n<5;n++){
      c.fillStyle="#fff2ac"
      c.fillRect(windowX-5+2.45*n,windowY-2,1.5,5)
    }
    c.restore()
    spray(c,x+14,y+8,a)
    for(let j=0;j<17;j++){
      const u=wrap(a/tau+noise(j+2))
      c.save()
      c.globalAlpha=.9*sin(PI*u)
      local(c,x-47-81*u+9*cos(a*3+j),y-51+u*101+9*sin(a*3+j),1,3*a+j,()=>{
        oval(c,0,0,2+noise(j)*1.6,1.3,"#ffc4d8")
      })
      c.restore()
    }
    for(let i=0;i<4;i++){
      const px=x+(i%2?-1:1)*(45+i*7),py=y+35+4*cos(a*2+i)+4*i
      const s=3+noise(i)*3
      shape(c,"#515e7f",px-s,py,px+s,py,px+s,py+s,px,py+s*1.5,px-s,py+s)
      shape(c,"#97d6ad",px-s,py,px,py-s*.5,px+s,py,px,py+s*.5)
      shape(c,"#354665",px,py+s*.5,px+s,py,px+s,py+s,px,py+s*1.5)
    }
    c.restore()
  }

  function bats(c,a,phase) {
    c.save()
    for(let i=0;i<11;i++){
      const q=wrap(a/tau+noise(i+136))
      const x=108+985*q,y=211-110*sin(PI*q)+27*sin(4*a+2.1*i)
      c.globalAlpha=Math.min(1,q*8,(1-q)*8)*.91
      local(c,x,y,.43+.67*noise(i),.22*cos(a*4+i),()=>{
        const spread=12*sin(a*18+i)
        const col=phase==="night"?"#191430":"#412840"
        for(const side of [1,-1]){
          c.save()
          c.scale(side,1)
          c.beginPath()
          c.moveTo(0,1)
          c.quadraticCurveTo(8,-7,17,spread-4)
          c.quadraticCurveTo(12,spread*.7,10,spread*.46+4)
          c.quadraticCurveTo(7,1,5,6)
          c.lineTo(0,4)
          c.fillStyle=col
          c.fill()
          c.restore()
        }
        shape(c,col,-3,-4,0,-2,3,-4,2,5,0,8,-2,4)
      })
    }
    c.restore()
  }

  function shore(c,key,a,phase,art){
    const strength={night:1,dawn:.72,day:.34,sunset:.86}[phase]
    if(key==="ember")bats(c,a,phase)
    const [x,y,size]=key==="frost"?[-16,153,174]:key==="spruce"?[-19,95,238]:[-18,161,190]
    if(art)c.drawImage(art,x,y,size,size)
    if(key==="spruce"){
      spark(c,x+size*.49,y+size*.054,8+2*sin(a*2),"#fff7bd")
      const cords=[[.37,.26,.57,.21],[.26,.38,.68,.31],[.23,.49,.71,.45],[.26,.61,.77,.57],[.19,.72,.76,.69],[.14,.81,.84,.76]]
      for(const [j,[u,v,w,z]] of cords.entries())for(let k=0;k<=j+5;k++){
        const t=k/(j+5)
        const px=x+size*(u+(w-u)*t),py=y+size*(v+(z-v)*t+.044*sin(PI*t))
        const col=(k+j)%4?"#ffe497":"#ff8b61"
        const lit=(.65+.32*cos(a*2+k*.74+j))*strength
        glow(c,px,py,9,col,lit*.68)
        circle(c,px,py,1.23+lit*.78,col)
      }
    }else if(key==="frost"){
      local(c,x+size*.51,y+size*.34,size/611,0,()=>{
        const pulse=.89+.08*cos(a*4)+.03*sin(a*13)
        glow(c,16,0,203,"#ffb148",pulse*.76*strength)
        c.save()
        c.globalAlpha=pulse*(.58+.42*strength)
        for(let j=0;j<2;j++)for(let k=0;k<2;k++){
          const dx=-21+26*k,dy=-23+28*j
          shape(c,"#fff4a8",dx,dy,dx+22,dy-2,dx+22,dy+22,dx,dy+24)
        }
        c.restore()
      })
      for(let i=0;i<25;i++){
        const u=wrap(noise(i)+a/tau)
        const px=260*noise(56+i)+17*cos(a*2+i),py=70+250*u
        const r=noise(i+4)*2.4
        glow(c,px,py,3+r,"#faffff",.37*sin(PI*u))
        circle(c,px,py,r*.86*smooth(u/.11)*smooth((1-u)/.08),"#f1fcffd2")
      }
    }else{
      const flicker=.9+.05*sin(a*13)+.05*cos(a*9)
      local(c,x,y,size/623,0,()=>{
        glow(c,314,341,240,"#ff7c15",.73*strength*flicker)
        c.save()
        c.globalAlpha=(.37+.62*strength)*flicker
        shape(c,"#ffed8c",234,313,263,267,292,309)
        shape(c,"#ffed8c",364,310,391,267,419,301)
        shape(c,"#ffdd62",299,332,316,303,334,331)
        c.beginPath()
        c.moveTo(230,355)
        c.quadraticCurveTo(255,413,323,406)
        c.quadraticCurveTo(392,398,421,339)
        c.lineTo(357,363);c.lineTo(357,379);c.lineTo(334,381);c.lineTo(334,367)
        c.lineTo(283,367);c.lineTo(283,380);c.lineTo(264,378);c.lineTo(263,364)
        c.fill()
        c.restore()
        glow(c,176,369,84,"#ffab5c",flicker)
        glow(c,176,367,25,"#fff0c1",flicker)
      })
    }
  }
  function koiFlag(c,x,y,size,a,color,shade){
    local(c,x,y,size,-.14+.08*cos(a*2),()=>{
      const point=(u,v)=>{
        const ripple=sin(a*3-u*6.8)
        const h=21*(1-.67*u)*(1-.09*u*cos(a*3-6*u))
        return [133*u, u*(16*ripple+4*sin(a*5-9*u))+h*v]
      }
      const edge=[]
      for(let i=0;i<23;i++)edge.push(...point(i/22,-1))
      edge.push(...point(1.18,-2.75),...point(1.1,0),...point(1.18,2.75))
      for(let i=22;i>=0;i--)edge.push(...point(i/22,1))
      const fabric=c.createLinearGradient(0,-20,0,20)
      fabric.addColorStop(0,shade);fabric.addColorStop(.38,color)
      fabric.addColorStop(.7,color);fabric.addColorStop(1,shade)
      shape(c,fabric,...edge)
      c.save()
      c.clip()
      for(let row=-2;row<=2;row++)for(let i=0;i<10;i++){
        const u=.26+i*.077+Math.abs(row%2)*.038,v=row*.42
        c.beginPath()
        c.moveTo(...point(u,v-.25))
        c.quadraticCurveTo(...point(u+.064,v),...point(u,v+.25))
        c.strokeStyle=row<0?"#fffce0aa":"#fff5d7cb"
        c.lineWidth=1.5
        c.stroke()
      }
      for(const v of [-.94,.86,.97]){
        const line=[]
        for(let j=0;j<=22;j++)line.push(...point(j/22,v))
        stroke(c,"#fff2cbcb",1.8,...line)
      }
      for(let j=0;j<14;j++){
        const u=.23+j*.056
        const f=.5+.5*cos(a*3-u*6.8)
        c.globalAlpha=.15*f
        shape(c,"#1d163c",...point(u,-1),...point(u+.045,-1),...point(u+.06,1),...point(u+.01,1))
      }
      c.restore()
      oval(c,1,0,3,21,"#e5cba8")
      oval(c,1,0,1.5,18,"#41395b")
      const [px,py]=point(.125,-.09)
      for(const [r,col] of [[11,"#faf3cf"],[8,shade],[5,"#202844"]])circle(c,px,py,r,col)
      circle(c,px+2,py-2,1.7,"#fffef3")
      stroke(c,"#fff6d8",1.5,...point(.19,-.86),...point(.24,-.15),...point(.21,.8))
      shape(c,shade,...point(.26,.08),...point(.41,.34),...point(.29,.43))
    })
  }

  function windsocks(c,a,colors){
    const x=801
    stroke(c,"#443954",4,x,60,x,255)
    stroke(c,"#efcd92",1,x-1.4,60,x-1.4,255)
    circle(c,x,56,6,"#d68740")
    circle(c,x-1,54,3.5,"#ffeda9")
    for(let i=0;i<4;i++){
      const v=[]
      for(let j=0;j<=20;j++)v.push(x+j*4.8,64+j*.64+(j*.42)*sin(4*a-j*.37+i*.62))
      stroke(c,["#ffc476","#d35b50","#5eb6cc","#faf2c4"][i],2.5,...v)
    }
    for(let i=0;i<3;i++){
      const y=103+44*i,k=.89-.125*i
      stroke(c,"#fff4d7",1.15,x,y,x+15,y-18*k,x+15,y+18*k,x,y)
      koiFlag(c,x+15,y,k,a+.46*i,colors[i],["#982f4d","#284f8d","#b97938"][i])
    }
  }

  function fold(c,x,y,k,a,side,color,crane){
    local(c,x,y,k,.12*cos(a),()=>{
      c.scale(side,1)
      if(crane){
        const lift=27+14*sin(2*a)
        shape(c,"#976f90",-24,-lift*.85,8,2,-8,13)
        shape(c,color,-41,-27,-8,1,16,10,-12,12)
        shape(c,"#c97c8e",-40,-26,-11,8,-9,13)
        shape(c,"#fff4dd",0,9,22,-26,28,-27,12,11)
        shape(c,"#9e5d77",22,-26,28,-27,40,-19)
        shape(c,"#ffdfa9",28,-27,40,-19,27,-22)
        shape(c,"#fff9e8",-24,-lift,13,7,-14,15)
        shape(c,color,-24,-lift,-14,15,-26,-5)
        shape(c,"#da8391",-14,15,13,7,0,17)
        stroke(c,"#fff6cc",1.2,-25,-lift,-14,15,13,7)
      }else{
        const bank=14*sin(a*2)
        shape(c,color,-39,-14+bank,41,-4,-10,13)
        shape(c,"#f9f8e8",-41,14-bank,41,-4,-7,1)
        shape(c,"#6f7698",-6,1,41,-4,-11,17)
        shape(c,"#c4d9ee",-10,11,41,-4,-18,19-bank*.32)
        stroke(c,"#fffdf6",1.3,-39,-14+bank,41,-4,-41,14-bank)
      }
    })
  }

  function birds(c,a,colors){
    const x=-210+1700*wrap(a/tau+.39)
    const y=87+23*cos(a*2)
    for(let i=0;i<2;i++){
      const dx=i===0?-91:50
      const py=y+(i===0?14:-19)
      const angle=a+i*.77
      const px=x+dx+12*cos(angle*2)
      haze(c,px,py,54,24,colors[i],.25)
      for(let j=0;j<10;j++){
        const f=(j+.5)/10
        circle(c,px-29-65*f,py+9*sin(3*a-f*4+i),1.9-f*1.4,"#ffeed2bf")
      }
      fold(c,px,py,i?.92:.75,angle,1,colors[i],true)
    }
  }

  function letters(c,a,colors){
    const x=390+30*sin(a),y=96+13*cos(a*2)
    const end=850-48*sin(a),h=90-17*cos(a*2)
    const at=u=>[x+(end-x)*u,y+(h-y)*u-37*sin(PI*u)+8*sin(u*tau)]
    for(let i=0;i<28;i++){
      const u=i/28
      stroke(c,"#fff1bbad",1.6,...at(u),...at(u+.018))
    }
    const u=.5-.45*cos(a)
    for(let i=1;i<14;i++)circle(c,...at(.5-.45*cos(a-.026*i)),3-i*.19,"#fff3c6bb")
    spark(c,...at(u),7,"#fff6af")
    fold(c,x-12,y,.93,a,1,colors[0],false)
    fold(c,end+12,h,.8,a+1,-1,colors[1],false)
  }

  function ribbon(c,x,y,size,a,color){
    local(c,x,y,size,.22*sin(a*2+x),()=>{
      const shift=9*sin(3*a+x)
      stroke(c,"#ecd4ab",1,0,0,0,15)
      shape(c,color,-6,13,6,13,7+shift*.35,35,shift+7,53,shift-6,51,-5+shift*.35,35)
      shape(c,"#ffffff45",-6,13,-2,13,shift*.35-1,35,shift-1,51,shift-6,51,-5+shift*.35,35)
      circle(c,0,16,1.3,"#7b5f6e")
      stroke(c,"#fff4d4a2",1,shift-2,46,shift+4,47)
    })
  }
  function wishesTree(c,a,colors){
    const line=t=>[51+t*344,17+65*t+16*sin(PI*t)+5*t*sin(a*2)]
    const v=[]
    for(let i=0;i<=24;i++)v.push(...line(i/24))
    stroke(c,"#34595a",4,...v)
    stroke(c,"#92ad70",1.2,...v)
    for(let i=2;i<=20;i++){
      const [x,y]=line(i/20)
      const wind=7*sin(2*a+i)
      for(const side of [-1,1]){
        const dx=side*(22+27*noise(i+26))+wind,dy=(i%3===0?-1:1)*(16+31*noise(i+3))
        c.beginPath()
        c.moveTo(x,y)
        c.quadraticCurveTo(x+dx*.74,y+dy*.16,x+dx,y+dy)
        c.quadraticCurveTo(x+dx*.45,y+dy*.25+8,x,y)
        c.fillStyle=side>0?"#397367":"#245658"
        c.fill()
      }
    }
    for(const [i,t] of [.14,.27,.39,.69,.84,.98].entries()){
      ribbon(c,...line(t),.68+.43*noise(13+i),a+i,colors[i%3])
    }
    const w=u=>48+63*(1-u)**2+11*sin(6*u+a)
    for(let i=0;i<114;i++){
      const u=noise(i+45)
      const x=468+442*u,y=w(u)+(noise(i)-.5)*25
      spark(c,x,y,.9+1.2*noise(i+4)+.7*sin(2*a+i),colors[i%3])
    }
    for(const u of [0,1])spark(c,468+442*u,w(u),9+2*cos(a*2+u),u?"#fff2cd":"#e1ffff")
  }
  function whale(c,a,phase){
    const night=phase==="night"
    const accent=night?"#c3f7ff":"#e3ffff"
    const tilt=-.08+.07*cos(a)
    local(c,433+27*sin(a),(phase==="dawn"?84:137)+10*sin(2*a),.81,tilt,()=>{
      const swing=13*sin(a*2)
      const tip=-105,tail=-17+swing
      c.beginPath()
      c.moveTo(tip,tail)
      c.bezierCurveTo(-36,30,-25,-29,35,-29)
      c.bezierCurveTo(67,-33,104,-18,107,5)
      c.bezierCurveTo(109,22,79,37,45,38)
      c.bezierCurveTo(-23,43,-38,11,tip,tail+5)
      c.quadraticCurveTo(-124,tail+17,-146,tail+5)
      c.quadraticCurveTo(-127,tail-6,-111,tail)
      c.quadraticCurveTo(-129,tail-13,-128,tail-30)
      c.quadraticCurveTo(-110,tail-20,tip,tail)
      const skin=c.createLinearGradient(0,-28,0,41)
      skin.addColorStop(0,night?"#7edbf2a6":"#7793c9af")
      skin.addColorStop(.5,"#629cd499")
      skin.addColorStop(1,"#d3f8ffcc")
      c.fillStyle=skin
      c.fill()
      c.strokeStyle=accent
      c.lineWidth=1.25
      c.stroke()
      c.save()
      c.clip()
      for(let j=0;j<70;j++){
        circle(c,212*noise(47+j)-111,68*noise(51+j)-34,noise(j)*1.5,"#c6ebff9d")
      }
      for(let i=0;i<5;i++){
        c.beginPath()
        c.moveTo(6+i*10,45)
        c.quadraticCurveTo(64+i*4,29+i*2,107,7)
        c.stroke()
      }
      c.restore()
      c.beginPath()
      c.moveTo(19,15)
      c.quadraticCurveTo(-1,35,-30,39+swing*.3)
      c.quadraticCurveTo(-16,51,32,24)
      c.fillStyle="#86b7dfa8"
      c.fill()
      c.stroke()
      const points=[[-113,tail],[-56,5+swing*.26],[-10,-15],[25,-27],[74,-22],[96,-10],[75,7],[24,14],[-10,-15]]
      stroke(c,"#d5feff9f",1,...points.flat())
      points.slice(0,-1).forEach(([x,y],i)=>spark(c,x,y,2.5+.9*sin(2*a+i),accent))
      circle(c,76,7,3.2,"#172c5a")
      circle(c,77,6,1.4,"#fffcda")
      for(let n=0;n<14;n++){
        const f=wrap(2*a/tau+n/14)
        const dx=(n%2?1:-1)*(10+21*noise(n))*f*f
        spark(c,45+dx,-26-(27+16*noise(n+34))*f*(2-f)-2*sin(a),2.3*sin(PI*f),accent)
      }
    })
  }

  function moon(c,x,y,a,phase){
    const night=phase==="night"
    const r=night?45:38
    glow(c,x,y,r*2.22,"#fff2c8",.51)
    local(c,x,y,r/46,-.38,()=>{
      const u=a+.49
      function orbit(front){
        c.strokeStyle=front?"#fff9d8a4":"#fffdf385"
        c.lineWidth=1.2
        c.beginPath()
        c.ellipse(0,0,83,25,0,front?0:PI,front?PI:tau)
        c.stroke()
        if((sin(u)>=0)!==front)return
        local(c,83*cos(u),25*sin(u),.87,.29+u,()=>{
          stroke(c,"#954739",1.5,-19,0,19,0)
          for(const offset of [-19,7]){
            c.fillStyle="#25518a"
            c.fillRect(offset,-4,12,8)
            for(let i=1;i<4;i++)stroke(c,"#7bb4df",.7,offset+3*i,-4,offset+3*i,4)
            stroke(c,"#dfecf8",.9,offset,-4,offset+12,-4)
          }
          shape(c,"#ebba74",-5,-6,2,-6,5,-3,5,5,-5,5)
          stroke(c,"#fffcdb",1.4,0,-5,0,-12)
          spark(c,0,-12,2.7+1.8*cos(3*a),"#fff9cf")
        })
      }
      orbit(false)
      const g=c.createRadialGradient(-21,-22,6,4,2,54)
      g.addColorStop(0,"#fffced")
      g.addColorStop(.61,night?"#fff0c9":"#ffefca")
      g.addColorStop(1,night?"#a0abcb":"#eda999")
      c.save()
      c.globalAlpha=night?1:phase==="day"?.76:.88
      circle(c,0,0,46,g)
      c.clip()
      for(let i=0;i<62;i++){
        const d=43*sqrt(noise(22+i))
        const px=d*cos(i*2.4),py=d*sin(i*2.4),size=.55+6*noise(i)**5
        circle(c,px+.5,py+.9,size,"#ffffeb66")
        circle(c,px,py,size,"#65558624")
      }
      c.restore()
      orbit(true)
    })
  }

  function flare(c,s,phase,willow){
    const {x,y,r,u,color}=s
    const day=phase==="day"
    c.save()
    if(u<.082){
      const height=elapsed=>y+(251-y)*(Math.min(0,elapsed)/.26)**2
      const flame=smooth((u+.26)/.04)*(1-smooth(u/.082))
      for(let j=0;j<22;j++){
        const l=j/22,stamp=u-.062*l
        if(stamp<-.26||stamp>0)continue
        c.globalAlpha=(1-l)*smooth((stamp+.26)/.024)*smooth(-stamp/.042)
        circle(c,x+2*sin(l*9),height(stamp),1.55-l,day?"#ffcd77":"#ffeda8")
      }
      c.globalAlpha=flame
      const flash=smooth((u+.044)/.044)
      glow(c,x,height(u),12+18*flash,color,.6)
      spark(c,x,height(u),4+5*flash,color)
    }
    if(u>0){
      const age=u/.74
      const power=smooth(age/.088)*(1-smooth((age-.23)/.77))
      c.globalAlpha=power
      glow(c,x,y,r*.76,color,.22+.49*(1-age)**8)
      const count=willow?48:35
      for(let n=0;n<count;n++){
        const theta=n*2.39996323
        const w=.69+.31*noise(n+84)
        const dx=cos(theta)*w,dy=sin(theta)*w*(willow?.59:.9)
        const tint=n%6?color:"#fff7d3"
        let last
        for(let j=0;j<7;j++){
          const p=Math.max(0,age-j*(willow?.066:.048))
          const reach=r*(1-(1-p)**4)
          const offset=(willow?1.46:.48)*p*p*r
          const tip=[x+dx*reach+offset*.1,y+dy*reach+offset]
          if(last){
            c.globalAlpha=power*(1-j/8)*(.86+.12*cos(n+age*19))
            if((day||phase==="sunset")&&j<=4){
              stroke(c,day?"#ba525596":"#dd5b648d",3-j*.21,...last,...tip)
            }
            stroke(c,tint,(day?1.6:1.65)-j*.19,...last,...tip)
          }else{
            c.globalAlpha=power
            circle(c,...tip,1.15+noise(n)*1.15,"#fff5ce")
            if(n%5===0)glow(c,...tip,7,tint,.86)
          }
          last=tip
        }
      }
      c.globalAlpha=power
      for(let j=0;j<16;j++){
        const dist=r*.36*sin(PI*age)
        circle(c,x+cos(j*PI/8)*dist,y+sin(j*PI/8)*dist+age**2*r*.36,1.5,"#fff3b9")
      }
    }
    c.restore()
  }

  function orb(c,point,path,a,color){
    const {x,y,r}=point
    const R=r*.9
    for(let j=18;j>0;j--){
      const p=path(a-.075*j),q=path(a-.075*(j-1))
      const size=1-j/19
      c.save()
      c.globalAlpha=size*.71
      stroke(c,color,10*size,p.x,p.y,q.x,q.y)
      stroke(c,"#fff7e1",2.1*size,p.x,p.y,q.x,q.y)
      if(j%2)circle(c,p.x+cos(j*3+a)*11,p.y+sin(j*12+a)*9,2.1*size,"#fffdec")
      c.restore()
    }
    local(c,x,y,1,.36*sin(a*2),()=>{
      glow(c,0,0,2.8*r,color,.73)
      circle(c,0,0,r,"#193450")
      const g=c.createLinearGradient(0,0,0,R)
      g.addColorStop(0,"#fcffff")
      g.addColorStop(1,"#a4c6dc")
      circle(c,0,0,R,g)
      const top=c.createRadialGradient(-R*.4,-R*.6,1,0,0,R)
      top.addColorStop(0,"#fffee2")
      top.addColorStop(.54,color)
      top.addColorStop(1,color==="#ff505d"?"#a82750":"#128679")
      c.beginPath()
      c.arc(0,0,R,PI,tau)
      c.fillStyle=top
      c.fill()
      stroke(c,"#17334b",r*.2,-R,0,R,0)
      circle(c,0,0,r*.37,"#162e4d")
      circle(c,0,0,r*.23,"#fffdeb")
      circle(c,-r*.46,-r*.47,r*.13,"#ffffffbe")
    })
  }

  function circuit(c,lights){
    const line=[]
    for(let j=0;j<=56;j++){
      const u=j/56
      line.push(279+723*u,70+56*4*u*(1-u))
    }
    stroke(c,"#152542bd",2.3,...line)
    stroke(c,"#f5d8ad7a",.8,...line)
    for(const {x,y,power,color} of lights){
      const w=7.4
      stroke(c,"#192a46",1.8,x,y-21,x,y-9)
      stroke(c,"#39485e",4,x-3,y-10,x+3,y-10)
      glow(c,x,y,33,color,power*.58)
      shape(c,"#255678",x-w,y-6,x+w,y-6,x+w,y+5,x,y+10,x-w,y+5)
      c.save()
      c.globalAlpha=.22+.78*power
      c.fillStyle=color
      c.fillRect(x-w,y-6,2*w,11)
      shape(c,color,x-w,y+5,x+w,y+5,x,y+10)
      c.restore()
      shape(c,"#f0ffee82",x-w,y-6,x,y-8,x+w,y-6,x,y-4)
      stroke(c,"#eaffffaf",1.1,x-w+1,y-5,x-w+1,y+4,x,y+9)
      if(power>.35)spark(c,x,y,2.5*power*smooth((power-.35)/.35),"#fffbea")
    }
  }

  globalThis.LakeMotifs={
    noise,circle,glow,shape,stroke,spark,local,oval,haze,material,
    painted:key=>Object.hasOwn(tiles,key),
    garden,shore,windsocks,birds,letters,wishesTree,whale,moon,flare,orb,circuit,
  }
}
