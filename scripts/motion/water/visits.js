"use strict"
{
  const {PI,cos,sin}=Math
  const tau=2*PI
  const {wrap,smooth}=globalThis.ProfileLoop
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
  const art=globalThis.LakeMotifs
  const {noise,circle,glow,stroke,spark,local,haze,shape,oval}=art
  const lamps=[[352,155,.89],[488,98,.58],[851,86,1.11],[891,195,.51]]
  const brightness={night:1,dawn:.77,day:.55,sunset:.91}

  function twin(a,i){
    const side=i?1:-1
    return {x:638+side*(208+53*cos(a+.68)),y:101+side*45*sin(a+.68),
            r:18+side*4.6*cos(a-.8),color:palettes.twins[i],power:.92}
  }

  function sources(key,a,phase){
    const colors=palettes[key]
    switch(key){
      case "twins":return [twin(a,0),twin(a,1)]
      case "bloom":
      case "finale":{
        const willow=key==="finale"
        const points=willow?[[396,100,93],[841,85,110],[612,55,49]]:
          [[375,125,70],[836,98,91],[545,77,61],[903,169,39],[711,61,38]]
        return points.map(([x,y,r],i)=>{
          const offset=willow?[.57,.68,.11]:[.48,.54,.09,.85,.27]
          const u=wrap(2*a/tau+offset[i])-.26
          return {x,y,r,u,color:willow?(i===1?"#ffbd68":"#ffe19a"):colors[i%3],
            power:smooth((u+.052)/.13)*(1-smooth((u-.14)/.60))}
        })
      }
      case "wishes":return lamps.map(([x,y,k],i)=>({
        x:x+16*sin(a+i*1.1),y:y+24*cos(a+i*2.3),k,color:colors[i%2],power:.83+.13*cos(4*a+i)
      }))
      case "islet":return [{x:(phase==="night"?427:855)+6*sin(a),color:"#acf9ff",power:.76}]
      case "orbit":return [{x:phase==="night"?448:856,y:phase==="night"?67:91,color:"#ffedb5",power:.95}]
      case "bits":return Array.from({length:8},(_,i)=>{
        const u=(i+1)/9
        const x=279+723*u
        const power=.17+.83*(.5+.5*cos(a*2-i*PI/4))**2
        return {x,y:91+56*4*u*(1-u),color:colors[i%2],power}
      })
      case "weave":return [468,910].map((x,i)=>({x,power:.75+.24*cos(2*a+i),color:colors[i]}))
      case "letters":return [{x:640-184*cos(a),power:.79,color:"#ffdf9d"}]
      case "pair":return [{x:-210+1700*wrap(a/tau+.39),power:.67,color:colors[1]}]
      case "stream":return [0,1,2].map(i=>({x:818+i*31,power:.61,color:colors[i]}))
      case "leviathan":return [{x:433+27*sin(a),color:"#a0edff",power:.69}]
      case "frost":return [{x:183,color:"#ffd888",power:.81+.12*cos(4*a)}]
      case "spruce":return [{x:193,color:"#ffd397",power:.81+.14*cos(3*a)}]
      case "ember":return [{x:171,color:"#ff9c3c",power:.89+.08*cos(9*a)}]
      default:return []
    }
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

  function wishes(c,a,lights){
    for(const [i,s] of lights.entries()){
      lantern(c,s.x,s.y,s.k,a+i,s.color)
      for(let j=0;j<5;j++){
        const p=wrap(a/tau+noise(11*i+j))
        const x=s.x+(noise(j*7+i)-.5)*76+13*sin(a+j),y=s.y+86*p-18
        spark(c,x,y,3.7*sin(p*PI)**.6,"#fff3b0")
      }
    }
  }

  function pathOfLight(c,x,y,w,length,color,power,a,seed){
    if(power<=.003)return
    c.save()
    haze(c,x,y+length*.38,w*.82,length*.8,color,power*.43)
    const n=length>32?17:10
    for(let i=0;i<n;i++){
      const q=i/n
      const swell=sin(a*3+i*1.21+seed)
      const f=.66+.33*cos(i*7+2*a+seed)
      const px=x+w*((noise(i+seed+2)-.5)*.56+.13*swell)
      const py=y+q*length+1.1*sin(a*2+i)
      const r=w*(.19+.32*noise(i+seed+8))*(1-.57*q)
      c.globalAlpha=power*f*(1-.68*q)
      stroke(c,color,1.2+1.3*(1-q),px-r,py+.9,px-r*.2,py,px+r*.35,py-.6*swell,px+r,py+.2)
      if(i%4===1)stroke(c,"#fff9dd",1,px-.43*r,py-.8,px+.18*r,py-.9)
    }
    c.restore()
  }

  function sky(c,key,t,phase,painting) {
    if(!key||(art.painted(key)&&!painting))return
    const colors=palettes[key],a=tau*wrap(t)
    const lights=sources(key,a,phase)
    c.save()
    for(const [i,{x,color,power}] of lights.entries()){
      const visible=smooth((x-265)/45)*smooth((998-x)/45)
      pathOfLight(c,x,261,28,42,color,visible*power*brightness[phase]*.72,a,17*i)
    }
    switch(key){
      case "bloom":
      case "finale":
        for(const s of lights)art.flare(c,s,phase,key==="finale")
        break
      case "twins":
        for(const [i,s] of lights.entries())art.orb(c,s,p=>twin(p,i),a,s.color)
        break
      case "islet":art.garden(c,a,phase,painting,lights[0].x);break
      case "wishes":wishes(c,a,lights);break
      case "frost":
      case "ember":
      case "spruce":art.shore(c,key,a,phase,painting);break
      case "weave":art.wishesTree(c,a,colors);break
      case "orbit":art.moon(c,lights[0].x,lights[0].y,a,phase);break
      case "leviathan":art.whale(c,a,phase);break
      case "stream":art.windsocks(c,a,colors);break
      case "pair":art.birds(c,a,colors);break
      case "letters":art.letters(c,a,colors);break
      case "bits":art.circuit(c,lights);break
    }
    c.restore()
  }

  function rings(c,x,y,a,color,size){
    c.save()
    for(let j=0;j<3;j++){
      const f=wrap(a/tau*2+j/3)
      c.globalAlpha=.61*smooth(f/.085)*(1-f)**1.32
      c.beginPath()
      c.ellipse(x,y,3+size*f,1+size*f*.31,0,0,tau)
      c.strokeStyle=color
      c.lineWidth=1.55
      c.stroke()
    }
    c.restore()
  }

  function moonGlitter(c,x,a){
    c.save()
    for(let j=0;j<49;j++){
      const f=noise(j+8)
      const angle=a*3+j
      const twinkle=(.5+.5*sin(angle))**4
      const dx=(noise(j+104)-.5)*(66+90*f)+cos(angle)*3
      c.globalAlpha=.7*twinkle
      stroke(c,"#fff0ba",1.6,x+dx,48+130*f,x+dx+3+10*noise(j),47+130*f)
    }
    c.restore()
  }

  function petals(c,a,col){
    for(let j=0;j<14;j++){
      const x=170+831*noise(j+34)+12*sin(a+j)
      const y=(j%2===0?52:175)+14*cos(a+3*j)
      local(c,x,y,.6+noise(j)*.55,a+j,()=>{
        oval(c,0,0,5,2.3,col)
        stroke(c,"#ffeff9b5",1,-4,.1,2,.4)
      })
    }
  }

  function water(c,key,t,head,plan){
    if(!key)return
    const a=tau*wrap(t)
    const lights=sources(key,a,plan.phase)
    const night=plan.phase==="night"
    const colors=palettes[key]
    c.save()
    for(const [i,s] of lights.entries()){
      const x=s.x*.9
      const color=s.color
      const nearby=Math.max(0,1-Math.abs(x-head)/96)
      const power=s.power*(night?1:.82)*(1-.25*nearby)
      const w=key==="bits"?29:key==="wishes"?49*s.k:54
      const offset=key==="frost"||key==="ember"||key==="spruce"?89:0
      pathOfLight(c,x,23+offset,w,58,color,power,a,i*14+1)
      if(key==="wishes"||key==="twins"){
        const y=173+8*cos(a+i*1.75)
        haze(c,x,y,69,24,color,power*.28)
        rings(c,x,y,a+i,color,w*(.84+.33*nearby))
        for(let k=0;k<9;k++){
          const p=k*.671+2*a
          const dx=cos(p)*(7+k*2)
          const py=y+sin(p)*7
          const size=.45+.55*(.5+.5*cos(p*3))
          glow(c,x+dx,py,6,color,.58*size)
          circle(c,x+dx,py,1.8*size,"#ffecd8")
        }
      }
    }
    switch(key){
      case "orbit":moonGlitter(c,lights[0].x*.9,a);break
      case "islet":{
        const x=lights[0].x*.9
        rings(c,x,67,a,"#d3ffff",73)
        haze(c,x,65,35,9,"#86faff",.67)
        for(let i=0;i<21;i++){
          const u=wrap(a/tau*5+noise(i))
          const y=65-(8+14*noise(i+35))*4*u*(1-u)
          circle(c,x+u*(noise(i+13)-.5)*57,y,1.65*(1-u)*smooth(u/.15),"#d8ffff")
        }
        petals(c,a,"#ffa7bfc5")
        break
      }
      case "pair":petals(c,a,"#ffc6bdad");break
      case "stream":
        for(let i=0;i<3;i++)rings(c,738+i*53,169+i*6,a+i,colors[i],43)
        break
      case "weave":
        for(let k=0;k<38;k++){
          const f=noise(71+k),y=163+15*sin(f*8+a)+16*noise(k)
          spark(c,430+371*f,y,.85+1.7*(.5+.5*cos(a*3+k)),colors[k%3])
        }
        break
      case "leviathan":
        for(let i=0;i<24;i++){
          const u=wrap(2*a/tau+noise(i))
          const x=lights[0].x*.9-47+noise(i+19)*95+6*sin(4*a+i)
          c.save()
          c.globalAlpha=smooth(u/.12)*smooth((1-u)/.2)
          c.beginPath()
          c.arc(x,183-129*u,.5+4*u,0,tau)
          c.lineWidth=.85
          c.strokeStyle="#d1fdff97"
          c.stroke()
          c.restore()
        }
        rings(c,lights[0].x*.9+21,50,a,"#afffff",48)
        break
      case "frost":
        for(let i=0;i<18;i++)spark(c,100+912*noise(i+42),53+noise(i)*121,2*(.5+.5*cos(a*2+i))**3,"#e1ffff")
        break
      case "ember":
      case "spruce":
      case "letters":
        for(let i=0;i<14;i++){
          const x=(key==="letters"?lights[0].x*.9:184)+57*cos(a+i)
          const y=164+11*sin(a*2+i*.36)
          spark(c,x,y,1.5+1.2*sin(a*4+i),key==="letters"?"#ffeeae":colors[i%2])
        }
        break
    }
    c.restore()
  }

  globalThis.LakeVisits={forDate,sky,water,material:art.material,painted:art.painted}
}
