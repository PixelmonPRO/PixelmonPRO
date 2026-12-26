const {sin, cos, PI} = Math
export const tau = 2*PI
export const rail = {x:1090, y:135.5}

const routes = {
  dawn: {
    frames:240, cover:.323, beats:7,
    keys:[
      [0,-70,190,.67,-.07], [.14,206,126,.80,-.12], [.245,464,151,.94,.11],
      [.323,666,157,1.04,-.04], [.410,878,112,.95,-.21], [.485,1031,88,.83,-.06],
      [.54,1090,102,.79,0], [.57,1090,106,.79,0], [.615,1090,100,.79,0],
      [.706,1090,100,.79,0], [.735,1090,108,.79,0], [.748,1090,99,.79,0],
      [.79,1129,72,.76,-.24], [.88,1328,99,.73,.17], [1,1462,172,.69,.12],
    ],
  },
  day: {
    frames:192, cover:.448, beats:5,
    keys:[
      [0,-70,94,.62,-.04], [.17,174,82,.66,.03], [.31,416,92,.79,.22],
      [.448,660,158,1.05,.14], [.535,852,214,1.05,.10], [.626,1020,173,.89,-.35],
      [.748,1180,94,.77,-.26], [.86,1364,99,.70,.13], [1,1436,170,.63,.10],
    ],
  },
  sunset: {
    frames:216, cover:.48, beats:5,
    keys:[
      [0,-70,196,.72,-.04], [.18,172,171,.81,-.20], [.32,420,104,.88,-.1],
      [.48,675,149,1.06,.015], [.59,863,154,1.02,-.08], [.70,1044,88,.83,-.22],
      [.817,1258,84,.72,.13], [1,1459,198,.7,.1],
    ],
  },
  night: {
    frames:240, cover:.68, beats:7,
    keys:[
      [0,-70,109,.66,.08], [.19,199,186,.82,.15], [.32,404,167,.94,-.22],
      [.412,524,135,1.01,-.17], [.483,561,139,1.02,-.12], [.51,542,151,1.01,-.12],
      [.57,580,162,1.01,-.07], [.68,732,149,1.04,-.08], [.79,986,88,.84,-.19],
      [.9,1306,110,.74,.16], [1,1465,178,.70,.08],
    ],
  },
}

export function smooth(a,b,t) {
  const f = Math.min(1,Math.max(0,(t-a)/(b-a)))
  return f*f*(3-2*f)
}

export const blend = (a,b,w) => a+(b-a)*w
export const frameCount = phase => routes[phase].frames

function slope(keys,i,field) {
  const current = keys[i], left=keys[i-1], right=keys[i+1]
  const incoming = left && (current[field]-left[field])/(current[0]-left[0])
  const outgoing = right && (right[field]-current[field])/(right[0]-current[0])
  if (!left) return outgoing
  if (!right) return incoming
  if (incoming*outgoing <= 0) return 0
  return 2*incoming*outgoing/(incoming+outgoing)
}

function sample(keys,u) {
  const i=keys.findIndex(k=>k[0]>u)-1
  const a=keys[i], b=keys[i+1], duration=b[0]-a[0]
  const t=(u-a[0])/duration
  return [1,2,3,4].map(j =>
    blend(a[j],b[j],t*t*(3-2*t)) +
    duration*t*(1-t)*((1-t)*slope(keys,i,j)-t*slope(keys,i+1,j)))
}

export function pose(t, phase, season) {
  const route=routes[phase]
  return motionAt(((t+route.cover)%1+1)%1,phase,season)
}

export function motionAt(u,phase,season) {
  const route=routes[phase]
  const [x,y,size,incline]=sample(route.keys,u)
  const before=sample(route.keys,Math.max(u-.004,0))
  const after=sample(route.keys,Math.min(u+.004,.999999))
  const look=sample(route.keys,Math.min(u+.024,.999999))
  const seconds=(Math.min(u+.004,.999999)-Math.max(u-.004,0))*route.frames/25
  const vx=(after[0]-before[0])/seconds, vy=(after[1]-before[1])/seconds
  const gate=(a,b,c,d)=>smooth(a,b,u)*(1-smooth(c,d,u))
  const landed=phase==="dawn"
  const contact=landed && u>=.54 && u<=.748
  const settle=landed?gate(.43,.54,.748,.823):0
  const fold=landed?gate(.558,.611,.703,.748):0
  const brake=landed?gate(.42,.515,.575,.63):0
  const push=landed?gate(.7,.748,.778,.82):0
  const glide=phase==="sunset"?gate(.49,.54,.624,.71):phase==="day"?gate(.453,.491,.527,.56):0
  const bank=phase==="day"?gate(.456,.52,.554,.667):phase==="sunset"?gate(.48,.57,.65,.755):0
  const charge=phase==="night"?gate(.361,.476,.496,.57):0
  const burst=phase==="night"?gate(.479,.498,.532,.565):0
  const chase=phase==="sunset"&&season==="summer" ? gate(.225,.31,.594,.686) : 0
  const flutter=tau*(u-.286)*4.2
  const pursuit=chase*16*sin(flutter-.92)
  const firefly=chase?{
    x:x+size*(128+29*cos(flutter*.78)),y:y-24+29*sin(flutter),strength:chase,
  }:null
  const raw=tau*route.beats*(u-route.cover)+.35*sin(tau*3*(u-route.cover))
  const beat=raw+.18*(1-cos(raw))
  const flare=Math.max(brake,push)
  const flap=(1-glide)*(1-flare*.9)*(1-fold)
  const recovery=Math.max(0,-sin(beat-.19))**1.6*flap
  const power=Math.max(0,sin(beat))*flap
  const stroke=(lag=0)=>blend(blend(cos(beat-lag),.29,glide),.68,flare)
  const force=(1-settle)*(1-fold)
  const heave=force*flap*(6.4*cos(beat-.56)-1.4*power)
  const tangent=Math.atan2(vy,Math.max(vx,122))
  const heading=blend(incline,Math.max(-.42,Math.min(.34,tangent)),.49)
  const pitch=force*(heading+chase*.105*cos(flutter-.92)+.047*flap*sin(beat-.67)-.035*power)
  const roll=(.08*sin(tau*u*2)+.33*bank-.08*charge)*(1-fold)
  const shoulderLift=3.8*stroke(.04)*(1-fold)+1.5*recovery
  const chest=(1-fold)*(1.7*power-.9*recovery)+fold*.83*cos(11*PI*u)
  const spine=-settle*.95+.027*flap*sin(beat-.49)
  const shoulder=[9+2.4*power-4.3*recovery-9*settle,-7-shoulderLift-6*settle]
  const rump=[-41*cos(spine)-2*sin(spine),-41*sin(spine)+2*cos(spine)+1.3*power]
  const turn=landed?gate(.598,.636,.66,.708):0
  return {x:x+force*flap*2.1*sin(beat-.5),y:y+heave+pursuit,size,pitch,beat,u,phase,season,firefly,contact,
    settle,fold,brake,push,glide,bank,charge,burst,flap,stroke,roll,turn,
    speed:Math.hypot(vx,vy),heave,power,recovery,shoulder,chest,spine,rump,
    look:Math.atan2(look[1]-y,Math.max(18,look[0]-x))}
}

export function world(m,[x,y]) {
  return [m.x+m.size*(x*cos(m.pitch)-y*sin(m.pitch)),m.y+m.size*(x*sin(m.pitch)+y*cos(m.pitch))]
}
