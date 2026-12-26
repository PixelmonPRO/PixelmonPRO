"use strict"
{
  const fps=25
  const frames={dawn:240,day:192,sunset:216,night:240}
  const frameCount=phase=>frames[phase]
  const wrap=value=>value-Math.floor(value)
  const smooth=value=>{
    const x=Math.min(1,Math.max(0,value))
    return x*x*(3-2*x)
  }
  globalThis.ProfileLoop={fps,frameCount,wrap,smooth}
}
