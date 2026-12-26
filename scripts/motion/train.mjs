import {blend,frameCount,motionAt,world} from "./route.mjs"

const {sin,cos,atan2,PI}=Math
const step=1/100
const links=30
const length=210/links
const cache=new Map()
const clamp=(x,limit)=>Math.max(-limit,Math.min(limit,x))

function advance(m,previous,forces) {
  const [x,y]=world(m,m.rump)
  const root=.055-m.pitch-m.spine+.11*m.power-.07*m.recovery+.13*m.brake
  const chain=[{x,y,angle:root,vx:0,vy:0}]
  const airflow=blend(182,29,m.settle)
  const weight=blend(32,258,m.settle)
  for(let i=1;i<=links;i++){
    const parent=chain[i-1]
    const prev=previous?.[i]
    const f=i/links
    const delay=Math.round(f*210/((128+.22*m.speed)*step))
    const gust=forces[Math.max(0,forces.length-1-delay)]
    const bendAtRest=sin(f*PI*2+.65)+.63*m.turn
    const breeze=-airflow-82*m.settle*(1.24-bendAtRest)+10*m.roll
    const wake=weight+gust*150*(1-m.settle)
    let angle=parent.angle
    if(prev){
      const px=prev.x+step*blend(prev.vx,breeze,.48)
      const py=prev.y+step*blend(prev.vy,wake,.48)
      const target=atan2(py-parent.y,parent.x-px)
      const flow=atan2(wake,-breeze)
      const flex=Math.max(-.88,Math.min(.91+m.settle*.85,target))
      const desired=blend(flex,flow,.17+.09*f)
      const bend=.14*Math.tanh((desired-angle)/.14)
      angle+=bend*(1-.73*Math.exp(-f*10))*.87
    }
    const x=parent.x-length*m.size*cos(angle)
    const y=parent.y+length*m.size*sin(angle)
    chain.push({x,y,angle,vx:prev?clamp((x-prev.x)/step,480):0,vy:prev?clamp((y-prev.y)/step,480):0})
  }
  return chain
}

function simulate(phase,season) {
  const count=frameCount(phase)*4
  const history=[], forces=[]
  let previous
  for(let i=0;i<=count;i++) {
    const state=motionAt(Math.min(i/count,.999999),phase,season)
    const pulse=(state.recovery-state.power)*.9+.39*state.stroke(.14)*state.flap
    forces.push(pulse-.7*Math.sin(state.pitch)+.32*state.bank)
    const chain=advance(state,previous,forces)
    history.push(chain.map(link=>link.angle))
    previous=chain
  }
  return history
}

export function streamers(m) {
  const key=m.phase==="sunset" && m.season==="summer" ? "chase" : m.phase
  if(!cache.has(key))cache.set(key,simulate(m.phase,m.season))
  const history=cache.get(key)
  const sample=m.u*(history.length-1)
  const j=Math.floor(sample)
  let [x,y]=m.rump
  const path=[[x,y]]
  for(let i=1;i<=links;i++){
    const angle=blend(history[j][i],history[j+1][i],sample-j)+m.pitch
    x-=cos(angle)*length
    y+=sin(angle)*length
    path.push([x,y])
  }
  return path
}
