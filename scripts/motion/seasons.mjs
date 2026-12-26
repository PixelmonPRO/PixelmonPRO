import {createCanvas} from "@napi-rs/canvas"
import {noise} from "./firmament.mjs"

const light={
  day:[1,1,1,0,0,0],
  dawn:[.94,.74,.79,18,9,28],
  sunset:[.93,.57,.58,22,9,30],
  night:[.29,.42,.61,3,9,29],
}

export function canopy(atlas,season,phase) {
  const canvas=createCanvas(312,174)
  const ctx=canvas.getContext("2d")
  const index=["winter","spring","summer","autumn"].indexOf(season)
  const w=atlas.width/2,h=atlas.height/2
  ctx.imageSmoothingQuality="high"
  ctx.drawImage(atlas,index%2*w,Math.floor(index/2)*h,w,h,0,0,canvas.width,canvas.height)
  const frame=ctx.getImageData(0,0,canvas.width,canvas.height)
  const pixels=frame.data
  const tint=season==="winter"&&phase!=="day"
    ?{dawn:[.86,.83,.98,19,12,15],sunset:[.87,.72,.85,20,13,26],night:[.42,.66,.88,3,11,29]}[phase]
    :light[phase]
  for(let i=0;i<pixels.length;i+=4){
    if(pixels[i+3]<12)pixels[i+3]=0
    for(let j=0;j<3;j++)pixels[i+j]=tint[j]*pixels[i+j]+tint[j+3]
  }
  ctx.putImageData(frame,0,0)
  return canvas
}

export function overhang(ctx,branch,season) {
  for(const side of [1,-1]){
    const flip=side<0
    ctx.save()
    const snow=season==="winter"
    ctx.translate(flip?1318:-61,(flip?-18:-28)+(snow?12:0))
    ctx.scale(side,1)
    ctx.rotate(flip?-.26:-.24)
    ctx.drawImage(branch,0,0,flip?234:333,flip?155:185)
    ctx.restore()
  }
}

export function terrain(ctx,land,season,phase) {
  const hills=createCanvas(1280,320).getContext("2d")
  hills.imageSmoothingQuality="high"
  hills.drawImage(land,0,-50,1280,1280*land.height/land.width)
  const day=hills.getImageData(0,0,1280,320).data
  const frame=ctx.getImageData(0,0,1280,320)
  const sky=frame.data
  const tint=light[phase]
  const fade=x=>Math.min(1,Math.max(0,x))
  for(let y=165;y<320;y++)for(let x=0;x<1280;x++){
    const i=(y*1280+x)*4
    const ridge=fade((y-180-37*Math.sin(Math.PI*x/1280))/25)*fade((271-y)/16)
    const near=fade((y-248)/31)*fade((168-Math.min(x,1280-x))/62)
    const weight=Math.max(ridge,near)
    if(weight===0)continue
    const white=fade((Math.min(day[i],day[i+1],day[i+2])-120)/100)
    const snow=season==="winter"?white:0
    if(phase==="night"&&sky[i]>99&&sky[i+1]>78&&sky[i+2]<sky[i])continue
    const mix=weight*(.58+.27*snow+.08*near)
    for(let j=0;j<3;j++){
      const value=day[i+j]*tint[j]+tint[3+j]
      sky[i+j]+=mix*(value-sky[i+j])
    }
  }
  ctx.putImageData(frame,0,0)
}

export function ice(ctx,phase){
  const night=phase==="night"
  const pale={night:"#74a6d6",dawn:"#ffe6e5",sunset:"#ffd2be",day:"#f2fbff"}[phase]
  ctx.save()
  for(let i=0;i<36;i++){
    const depth=noise(i+109)
    const x=21+noise(i+901)*1210,y=261+63*depth
    const w=(11+noise(28+i)*74)*(.34+depth)
    ctx.save()
    ctx.translate(x,y)
    ctx.scale(w,1.3+depth*5)
    ctx.fillStyle=night?"#295295":"#558bba"
    ctx.beginPath()
    ctx.moveTo(-1,0)
    ctx.lineTo(.95,-.1)
    ctx.lineTo(.7,.51)
    ctx.lineTo(-.66,.73)
    ctx.fill()
    ctx.fillStyle=pale
    ctx.globalAlpha=.51+noise(i+82)*.48
    ctx.beginPath()
    ctx.moveTo(-1,0)
    ctx.lineTo(-.68,-.4*noise(i+14))
    ctx.lineTo(.01,-.32-noise(i+1)*.47)
    ctx.lineTo(.42,-.31*noise(i+61))
    ctx.lineTo(.95,-.1)
    ctx.lineTo(.62,.22)
    ctx.lineTo(.29,.05+.24*noise(i+889))
    ctx.lineTo(.02,.45*noise(i+88))
    ctx.lineTo(-.5,.32)
    ctx.fill()
    ctx.restore()
  }
  ctx.restore()
}
