"use strict"
{
  const {PI,cos,sin,sqrt}=Math
  const tau=2*PI
  const visits={
    "01-01":"bloom","01-07":"frost","02-14":"pair","02-27":"twins","02-29":"leviathan",
    "03-30":"islet","04-20":"wishes","05-05":"stream","07-07":"weave","07-20":"orbit",
    "09-30":"letters","10-31":"ember","12-25":"spruce","12-31":"finale",
  }

  function forDate(instant) {
    const day=new Date(instant.getTime()+3*3600000)
    const ordinal=1+Math.floor((day-Date.UTC(day.getUTCFullYear(),0,1))/86400000)
    return ordinal===256?"bits":visits[day.toISOString().slice(5,10)]||null
  }

  const palettes={
    bloom:["#ffbd64","#89fff1","#ffa5c9"],finale:["#ff8771","#ffdb87","#a4caff"],
    frost:["#b1eeff","#81c8ff","#fff4c4"],spruce:["#ffbd66","#ff776d","#a9f1cf"],
    pair:["#ff928a","#ffccce","#fff1d3"],twins:["#ff505d","#59f2a1","#f2faff"],
    leviathan:["#8fe6fd","#c8c1ff","#ecfbff"],islet:["#68e6bb","#ffca78","#68deff"],
    wishes:["#ff9253","#ffd373","#fff1af"],stream:["#e45755","#559fea","#fbc465"],
    weave:["#f29ce2","#66edfd","#ffa97a"],orbit:["#fde6a2","#bfe9ff","#f5fbff"],
    letters:["#b5f4ff","#ffc67a","#fcf7e2"],bits:["#7affdc","#66b5ff","#d1ffea"],
    ember:["#ff8535","#ffbf53","#bfa2ff"],
  }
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
  function lantern(c,x,y,size,a,color) {
    local(c,x,y,size,.08*sin(a),()=>{
      glow(c,0,2,58,color,.57)
      const lamp=c.createLinearGradient(0,-22,0,24)
      lamp.addColorStop(0,"#b74745")
      lamp.addColorStop(.4,color)
      lamp.addColorStop(.84,"#fff8bd")
      lamp.addColorStop(1,"#f68b30")
      c.fillStyle=lamp
      c.beginPath()
      c.moveTo(-13,19)
      c.quadraticCurveTo(-23,-11,-15,-20)
      c.quadraticCurveTo(0,-26,15,-20)
      c.quadraticCurveTo(23,-11,13,19)
      c.quadraticCurveTo(0,24,-13,19)
      c.fill()
      for(const i of [-1,1])stroke(c,"#9e444493",1.2,i*9,-21,i*11,-4,i*8,20)
      for(let k=-2;k<3;k++)stroke(c,"#fffbdc4d",1,-16,k*6,0,k*6+2,16,k*6)
      stroke(c,"#823932",3,-12,19,0,21,12,19)
      shape(c,"#fbc46e",0,21,4,31+sin(a)*3,0,30,-3,34)
      glow(c,0,12,19,"#ffffbc",.94)
      circle(c,0,14,3,"#fffde0")
    })
  }
  function wishes(c,a,colors) {
    const boats=[[359,144,.81],[475,93,.49],[842,85,1.13],[939,181,.58]]
    for(const [i,[x,y,k]] of boats.entries()){
      lantern(c,x+14*cos(a+i*2),y+27*sin(a+i*1.73),k,a+i,colors[i%2])
    }
    for(let i=0;i<20;i++){
      const f=a+i*2.4
      spark(c,338+noise(i+172)*622+9*cos(f),44+noise(i)*173+11*sin(f),1.8+1.3*sin(f),colors[i%3])
    }
  }

  function comet(c,x,y,r,a,color,mirror) {
    c.save()
    c.translate(x,y)
    c.scale(mirror,1)
    c.rotate(-.25+.35*sin(a))
    for(let k=0;k<3;k++)for(let j=0;j<28;j++){
      const w=j/28,h=(k-1)*r*1.15
      const bend=v=>v*(h+22*sin(v*5+a))
      stroke(c,color+(k===1?"cf":"80"),(1-w)*r*(k===1?.51:.15),-w*r*5,bend(w),-(w+.04)*r*5,bend(w+.04))
    }
    glow(c,0,0,r*2.6,color,.85)
    c.rotate(.3+.4*sin(a))
    circle(c,0,0,r,"#17334b")
    circle(c,0,0,r*.91,"#eafaff")
    c.beginPath()
    c.arc(0,0,r*.91,PI,tau)
    c.fillStyle=color
    c.fill()
    stroke(c,"#17334b",r*.2,-r*.92,0,r*.92,0)
    circle(c,0,0,r*.35,"#17334b")
    circle(c,0,0,r*.21,"#fffee9")
    circle(c,-r*.38,-r*.46,r*.14,"#ffffffbb")
    c.restore()
  }

  function twins(c,a,colors) {
    for(let i=0;i<2;i++){
      const side=i===0?1:-1
      const x=630-side*(196+70*cos(a)),y=91+side*47*sin(a)
      for(let n=0;n<13;n++)spark(c,x+side*(noise(n)*100-60),y+36*sin(a+n*7),1.2+noise(n+2)*2.6,colors[i])
      comet(c,x,y,21+5*side*sin(a+.5),a+i*PI,colors[i],side)
    }
  }

  function cube(c,x,y,s,top,left,right) {
    shape(c,left,x-s,y,x,y+.46*s,x,y+1.51*s,x-s,y+1.03*s)
    shape(c,right,x+s,y,x,y+.46*s,x,y+1.51*s,x+s,y+1.03*s)
    shape(c,top,x-s,y,x,y-.46*s,x+s,y,x,y+.46*s)
    stroke(c,"#ffffff66",.8,x-s,y,x,y+.46*s,x+s,y)
  }
  function islet(c,a,phase) {
    const night=phase==="night"
    local(c,836+6*cos(a),119+8*sin(a),.92,0,()=>{
      glow(c,0,8,121,"#73efff",.33)
      for(let row=4;row>=0;row--)for(let i=0;i<=4-row;i++){
        const x=(2*i-4+row)*13
        cube(c,x,29+row*11,13.3,"#7492a7",i%2?"#5d677c":"#454e77","#2c375c")
      }
      for(let row=0;row<=6;row++)for(let i=0;i<4;i++){
        const j=row-i
        if(j<0||j>3)continue
        const x=(i-j)*22,y=(row-3)*10
        const green=night?"#47a59a":(i+j)%2?"#81da87":"#9fe494"
        cube(c,x,y,22.25,green,"#6b7565","#37465d")
        stroke(c,"#458060",4,x-20,y+3,x,y+12,x+20,y+3)
        if(i===3||j===3)for(let n=0;n<3;n++)circle(c,x+9*(n-1),y-3+noise(i+n)*5,1.7,n%2?"#ff9279":"#fff7b2")
      }
      c.fillStyle="#5d3e48"
      c.fillRect(-37,-45,11,48)
      for(const [x,y,s] of [[-45,-45,19],[-20,-52,22],[-34,-69,21]])
        cube(c,x,y,s,"#acf097","#4aaf79","#246a68")
      cube(c,21,-23,24,"#ffe7b2","#ffe2a0","#b37957")
      for(let i=0;i<4;i++){
        const x=21,y=-25-7*i,w=29-6*i
        shape(c,"#9f3947",x-w,y,x,y+.46*w,x+w,y,x+w,y+5,x,y+.46*w+5,x-w,y+5)
        shape(c,"#ef7459",x-w,y,x,y-.46*w,x+w,y,x,y+.46*w)
        stroke(c,"#ffb881",1,x-w,y,x,y+.46*w,x+w,y)
      }
      c.fillStyle="#533953"
      c.fillRect(6,-4,8,13)
      c.fillRect(28,-7,10,9)
      c.fillStyle="#fff1ab"
      c.fillRect(30,-6,6,6)
      if(night)glow(c,33,-4,19,"#ffae52",.91)
      shape(c,"#a2faff",-9,22,6,26,23,19,12,16)
      for(let i=0;i<12;i++){
        const x=-9+1.25*i
        const g=c.createLinearGradient(0,23,0,124)
        g.addColorStop(0,i%3?"#76eaff":"#e6ffff")
        g.addColorStop(1,"#8dfbff00")
        stroke(c,g,1.65,x,23+(i%4),x+3,76,x+5*sin(a)+1,120)
        const f=(a/tau*3+noise(i))%1
        circle(c,x+3,30+f*88,1.3*(1-f),"#ecffff")
      }
      for(let i=0;i<4;i++)cube(c,-90+i*61,46+14*sin(a+i*4),5+2*cos(a+i),"#a4fbea","#4ba99e","#305a83")
    })
  }
  function burst(c,x,y,r,u,color) {
    const spread=r*(1-(1-u)**3)
    c.save()
    c.globalAlpha*=sin(PI*u)**.62
    glow(c,x,y,(.42+u)*r,color,.45*(1-u))
    for(let j=0;j<39;j++){
      const angle=j*2.4
      const dx=cos(angle)*(j%3===1?.56:1),dy=sin(angle)*(j%3===1?.56:1)
      const offset=spread*(.85+.15*noise(j))
      const drop=u*u*r*.4
      stroke(c,color,1.7, x+dx*offset*.69,y+dy*offset*.69+drop*.38,
        x+dx*offset*.87,y+dy*offset*.87+drop*.68,x+dx*offset,y+dy*offset+drop)
      circle(c,x+dx*offset,y+dy*offset+drop,j%5?1.7:3,"#fffadb")
    }
    c.restore()
  }

  function pine(c,a,colors) {
    local(c,843,175,1,0,()=>{
      glow(c,0,-28,99,colors[0],.42)
      c.fillStyle="#4e4656"
      c.fillRect(-8,54,16,28)
      for(let j=3;j>=0;j--){
        const w=30+12*j,y=-103+31*j
        shape(c,"#254454",0,y,-w,y+67,-w*.33,y+70,0,y+77,w*.82,y+72,w,y+66)
        shape(c,"#337471",0,y,-w,y+67,-w*.33,y+59,0,y+68)
        shape(c,"#c1e7fa",0,y,-w*.73,y+47,-w*.24,y+36,0,y+46,w*.35,y+41,w*.67,y+47)
        for(let k=0;k<9;k++){
          const x=(k-4)*w/5,z=y+60-14*(x/w)**2
          const color=colors[(k+j)%3]
          glow(c,x,z,10,color,.65)
          circle(c,x,z,2+.9*cos(a*3+k+j),color)
        }
      }
      spark(c,0,-105,14+2*sin(a*2),"#fff3ac")
    })
  }

  function streamer(c,x,y,size,a,color) {
    local(c,x,y,size,.05*sin(a),()=>{
      const bend=d=>10*d*sin(a*3-d*5)
      const edge=d=>17*(1-.57*d)
      const top=[],bottom=[]
      for(let i=0;i<=16;i++){
        const d=i/16
        top.push(122*d,bend(d)-edge(d))
        bottom.unshift(122*d,bend(d)+edge(d))
      }
      shape(c,color,...top,147,bend(1)-17,138,bend(1),147,bend(1)+17,...bottom)
      stroke(c,"#ffffffaa",2,...bottom)
      stroke(c,"#22385e",3,1,-16,1,16)
      circle(c,16,-2,9,"#fffbe4")
      circle(c,15,-2,6,"#23334d")
      circle(c,16,-4,2,"#ffffff")
      for(let i=0;i<9;i++){
        const d=.27+i*.078
        for(let j=-1;j<=1;j++){
          c.beginPath()
          c.arc(122*d+(j===0?4:0),bend(d)+j*edge(d)*.59,edge(d)*.32,-1.17,1.17)
          c.lineWidth=1.6
          c.strokeStyle="#ffffdfba"
          c.stroke()
        }
      }
    })
  }

  function paper(c,x,y,size,a,color,side,folded) {
    local(c,x,y,size,.14*sin(a),()=>{
      c.scale(side,1)
      const wing=29+12*sin(3*a)
      shape(c,color,-30,-wing+4,8,3,-1,16)
      shape(c,"#ffffed",-45,-6,43,0,3,12)
      shape(c,color,-45,-6,3,12,-12,21)
      shape(c,"#786184",-12,21,3,12,14,9)
      if(folded){
        shape(c,"#fff3da",6,12,24,-20,31,-23,16,10)
        shape(c,color,24,-20,31,-23,43,-17)
        shape(c,"#fbead7",-6,12,-46,-29,-23,6)
      }
      shape(c,color,-48,wing*.72,7,10,26,5)
      stroke(c,"#fffcf1",1.3,-48,wing*.72,26,5)
    })
  }

  function weave(c,a,colors){
    for(let i=0;i<90;i++){
      const d=noise(i+223),x=315+645*d
      const y=111-59*sin(d*PI)+(noise(i)-.5)*52
      spark(c,x,y,1.8+1.2*cos(a*2+i),colors[i%3])
    }
    for(let i=0;i<2;i++){
      const x=i?882:386,y=i?86:104
      spark(c,x,y,14+2*sin(a+i),i?"#ffcae4":"#c6faff")
      for(let j=0;j<3;j++){
        const dx=x+(j-1)*18
        stroke(c,"#eefcfeaa",1.3,x,y,dx,y+23)
        local(c,dx,y+23,1,.23*sin(a*2+j+i),()=>{
          const h=24+j*7
          shape(c,colors[(i+j)%3],-6,0,6,0,6,h,-6,h)
          circle(c,0,4,1.5,"#f6f6f6")
          stroke(c,"#fffae298",1.1,-3,8,-3,h-3)
        })
      }
    }
  }

  function moon(c,a,colors,phase){
    const x=phase==="night"?448:841,y=phase==="night"?65:97
    glow(c,x,y,110,colors[0],.5)
    circle(c,x,y,52,"#fff9df")
    circle(c,x+3,y,48,"#f4d8a5")
    for(let i=0;i<13;i++){
      const angle=i*2.4,d=12+25*noise(i)
      circle(c,x+cos(angle)*d,y+sin(angle)*d,2+6*noise(i+7),"#c887763e")
    }
    local(c,x,y,1,-.44,()=>{
      c.beginPath()
      c.ellipse(0,0,93,30,0,0,tau)
      c.lineWidth=1.3
      c.strokeStyle="#fdffebbb"
      c.stroke()
      local(c,93*cos(a),30*sin(a),1,a,()=>{
        c.fillStyle="#40508b"
        c.fillRect(-17,-4,34,8)
        stroke(c,"#cbedff",1.1,-16,0,16,0)
        c.fillStyle="#fff7ca"
        c.fillRect(-5,-6,10,12)
        spark(c,3,-7,4,"#fffef6")
      })
    })
  }
  function whale(c,a,colors) {
    local(c,851+19*sin(a),92+12*cos(a),.91,.11*sin(a),()=>{
      const tail=-3+17*sin(a*2)
      const v=[-117,tail-15,-76,tail,-41,11,-10,-11,32,-22,74,-23,101,-11,110,14,93,33,63,44,17,38,-27,19,-76,tail+4,-107,tail+14,-96,tail]
      shape(c,"#4c7bbba6",...v)
      stroke(c,colors[0],2.3,...v,-117,tail-15)
      shape(c,"#abf4ff8c",-30,15,39,27,75,21,109,14,92,33,63,44,17,38)
      stroke(c,"#d4f4ff",1.6,101,24,80,37,56,38,29,31)
      stroke(c,"#acf4ff",2,37,25,8,53,-12,51,10,24)
      for(let i=0;i<v.length;i+=2)spark(c,v[i],v[i+1],3+cos(a+i),colors[(i/2)%3])
      for(let i=0;i<9;i++){
        const u=(a/tau*2+i/9)%1
        spark(c,63+(i-4)*9*u,-22-43*u,3*sin(PI*u),colors[2])
      }
      circle(c,73,9,4,"#ffffff")
    })
  }
  function harvest(c,a,colors) {
    for(let i=0;i<7;i++){
      const x=330+noise(i+12)*530+32*cos(a+i),y=83+32*sin(a*2+i)
      const f=10*sin(a*6+i)
      shape(c,"#39254d",x,y,x-17,y-f,x-8,y+2,x-5,y+1,x,y+7,x+6,y+1,x+9,y+3,x+17,y-f)
    }
    for(const [i,[x,y,k]] of [[375,172,.67],[845,129,1.02],[927,201,.49]].entries()){
      local(c,x,y+9*sin(a+i),k,.11*sin(a+i),()=>{
        stroke(c,"#704448",4,0,-30,0,-39,8,-42)
        glow(c,0,0,82,colors[0],.66)
        for(let j=-2;j<=2;j++){
          c.beginPath()
          c.ellipse(j*11,0,17,35-j*j*1.6,0,0,tau)
          c.fillStyle=["#a83f33","#dc5526","#ec7923","#dc5526","#b43e29"][j+2]
          c.fill()
        }
        for(const s of [-1,1])shape(c,"#ffed88",s*5,-3,s*23,-15,s*21,-1)
        shape(c,"#ffdf70",-24,7,-6,13,-1,8,7,13,24,7,12,20,1,18,-8,22,-18,16)
        glow(c,0,2,30,"#ffcb43",.27+.14*cos(4*a))
      })
    }
  }

  function sky(c,key,t,phase) {
    if(!key)return
    const colors=palettes[key],a=tau*t
    c.save()
    if(key==="twins")twins(c,a,colors)
    if(key==="islet")islet(c,a,phase)
    if(key==="wishes")wishes(c,a,colors)
    if(key==="frost"||key==="spruce")pine(c,a,colors)
    if(key==="weave")weave(c,a,colors)
    if(key==="orbit")moon(c,a,colors,phase)
    if(key==="leviathan")whale(c,a,colors)
    if(key==="ember")harvest(c,a,colors)
    if(key==="bloom"||key==="finale"){
      for(let j=0;j<5;j++){
        const x=[390,828,544,936,704][j],y=[135,97,74,190,64][j]
        burst(c,x,y,j<2?92:51,(t*2+j*.386+.34)%1,colors[j%3])
      }
    }
    if(key==="stream"){
      stroke(c,"#4b3d5a",3,785,-6,785,171)
      for(let i=0;i<3;i++){
        const y=54+47*i
        stroke(c,"#f1eff6",1.1,785,y,802,y-11,802,y+11,785,y)
        streamer(c,802,y,1.07-.15*i,a+i*.63,colors[i])
      }
    }
    if(key==="pair"||key==="letters"){
      const folded=key==="pair"
      for(let j=0;j<2;j++){
        const side=j===0?1:-1
        const x=640-side*(162+96*cos(a)),y=81+side*21*sin(a)
        paper(c,x,y,1.01,a+j,colors[j],side,folded)
        for(let n=0;n<12;n++){
          const u=n/12
          const py=folded?y+34*sin(u*PI):y+17*sin(5*u+a)
          spark(c,x-side*(33+u*89),py,2*(1-u)+1,colors[j])
        }
      }
      spark(c,640+154*sin(a),83-19*cos(a),8,colors[2])
    }
    if(key==="bits"){
      for(let i=0;i<8;i++){
        const x=334+i*76+(i>3?89:0),y=81-27*sin(i*.85+a)
        const size=10+4*sin(a*2+i)
        glow(c,x,y,33,colors[0],.39)
        cube(c,x,y,size,colors[2],colors[0],"#4171a0")
        if(i%2===0)cube(c,x+16,y+31,4,colors[2],colors[1],"#496ab6")
      }
    }
    for(let j=0;j<10;j++){
      const x=(key==="islet"||key==="spruce"||key==="frost"?836:335)+(key==="islet"||key==="spruce"||key==="frost"?74*(noise(j+79)-.5):noise(j+79)*615)
      const q=a*2+j*5
      c.fillStyle=colors[j%3]
      c.globalAlpha=.19+.39*(.5+.5*cos(q))
      for(let n=0;n<4;n++)c.fillRect(x+sin(q+n)*3,264+3*n+j*.8,11-2*n,1.4)
    }
    c.restore()
  }

  function water(c,key,t,head,plan) {
    if(!key)return
    const colors=palettes[key],a=tau*t
    const night=plan.phase==="night"
    c.save()
    const count=key==="wishes"?4:key==="twins"?2:key==="bits"?8:3
    for(let i=0;i<count;i++){
      const x=182+(i+.5)*799/count+18*cos(a+i)
      const y=i%2?186:36
      const color=colors[i%3]
      c.save()
      c.translate(x,y+4*sin(a*2+i))
      c.scale(1,.4)
      glow(c,0,0,78,color,night?.42:.27)
      c.restore()
      for(let j=0;j<10;j++){
        const f=a*(1+j%3)+i+2.37*j
        c.globalAlpha=.14+.4*(.5+.5*sin(f))
        c.fillStyle=color
        const w=12+18*noise(j+i*71)
        c.fillRect(x-w/2+5*cos(f),y-15+j*3.1+sin(f),w,1.35)
      }
      c.globalAlpha=1
      if(key==="twins")comet(c,x,y,10,a+i,color,i===0?1:-1)
      if(key==="wishes")lantern(c,x,y,.5,a+i,color)
      if(key==="islet"||key==="bits")cube(c,x,y-6,key==="bits"?6:10,"#ceffdc",color,"#35628a")
      if(key==="pair"||key==="letters")paper(c,x,y,.44,a+i,color,i%2?1:-1,key==="pair")
      if(key==="stream")streamer(c,x-26,y,.38,a+i,color)
      if(key==="bloom"||key==="finale")burst(c,x,y,23,(t*2+i*.38+.2)%1,color)
      if(key==="orbit"||key==="weave"||key==="spruce"||key==="frost")spark(c,x,y,6+2*sin(a+i),color)
      if(key==="ember"||key==="leviathan"){
        for(let j=0;j<6;j++){
          const p=a*2+j
          const dx=x+cos(p)*31,dy=y+sin(p)*9
          glow(c,dx,dy,9,color,.6)
          circle(c,dx,dy,1.8,color)
        }
      }
    }
    for(let i=0;i<13;i++){
      const x=155+72*i
      const intensity=Math.max(0,1-Math.abs(x-head)/143)
      if(intensity===0)continue
      const y=plan.y(x)+(i%2?1:-1)*36
      c.globalAlpha=intensity*.76
      spark(c,x,y,3+cos(a*2+i),colors[i%3])
    }
    c.restore()
  }
  globalThis.LakeVisits={forDate,sky,water}
}
