"use strict"
{
  const $=id=>document.getElementById(id)
  const {months}=JSON.parse($("data").textContent)
  const lake=globalThis.LakeTrail
  const ctx=$("water").getContext("2d")
  const sky=$("sky")
  const {wrap,frameCount}=globalThis.ProfileLoop
  const visits=globalThis.LakeVisits
  const veil=$("veil").getContext("2d")
  const state={focus:"",metric:"all",playing:!matchMedia("(prefers-reduced-motion: reduce)").matches,
               position:.46,variation:0,selected:null,plan:null,texture:null,token:0}
  const localTime=()=>new Date(Date.now()+3*3600000)
  const seasonAt=clock=>lake.seasons[Math.floor(((clock.getUTCMonth()+1)%12)/3)]
  const clock=localTime()
  const hour=clock.getUTCHours()
  $("season").value=seasonAt(clock)
  $("phase").value=hour<5||hour>=21?"night":hour<9?"dawn":hour<17?"day":"sunset"
  const locale=new Intl.DateTimeFormat("en",{month:"short",timeZone:"UTC"})
  const monthName=key=>locale.format(new Date(key+"-01T00:00:00Z"))
  const dateLabel=key=>monthName(key)+" "+key.slice(0,4)
  const count=(n,name)=>n.toLocaleString("en")+" "+name+(n===1?"":"s")
  const composite=new Set(($("sky").dataset.scenes||"").split(" ").filter(Boolean))
  const createCanvas=(width,height)=>Object.assign(document.createElement("canvas"),{width,height})
  let details
  function url(){
    const {season,phase,visit}=state.plan
    const name=composite.has(visit)?"visit-"+visit:season
    return "assets/sky/"+name+"-"+phase
  }
  const dayKey=(key,day)=>key+"-"+String(day).padStart(2,"0")
  let handle=0
  const sceneTime=()=>wrap(state.position-.46)

  function tick(){
    if(!state.playing||document.hidden||!state.texture)return
    if(!sky.seeking&&sky.readyState>=2&&sky.duration>0){
      const count=frameCount(state.plan.phase)
      const frame=Math.min(count-1,Math.floor(sky.currentTime/sky.duration*count))
      if(frame!==Math.floor(sceneTime()*count+1e-7)){
        state.position=wrap(frame/count+.46)
        display()
      }
    }
    handle=requestAnimationFrame(tick)
  }

  function playback(){
    cancelAnimationFrame(handle)
    $("play").textContent=state.playing?"Pause":"Play"
    display()
    if(!state.texture)return
    const base=url()
    if(sky.getAttribute("src")!==base+".mp4"||sky.error){
      sky.setAttribute("aria-label","Flight · "+state.plan.season+" · "+state.plan.phase)
      sky.poster=base+".png"
      sky.src=base+".mp4"
      return
    }
    if(!sky.readyState)return
    const target=sceneTime()*sky.duration
    if(Math.abs(sky.currentTime-target)>.001)sky.currentTime=target
    sky.playbackRate=Number($("speed").value)
    if(!state.playing||document.hidden){
      sky.pause()
      return
    }
    sky.play().catch(error=>{
      if(error.name!=="AbortError"&&sky.getAttribute("src")===base+".mp4"){
        state.playing=false
        $("play").textContent="Play"
      }
    })
    handle=requestAnimationFrame(tick)
  }

  sky.onloadedmetadata=playback
  $("speed").onchange=()=>{sky.playbackRate=Number($("speed").value)}

  function display(){
    if(!state.texture)return
    const {position,plan,texture,selected}=state
    const t=sceneTime()
    const stats=lake.render(ctx,plan,texture,t)
    if(plan.visit&&!composite.has(plan.visit)){
      veil.clearRect(0,0,1280,320)
      visits.sky(veil,plan.visit,t,plan.phase,plan.painting)
    }
    if(selected)lake.ripple(ctx,selected.x,selected.y,selected.radius+12,1,"#ffedc9")
    $("time").value=Math.round(position*1000)
    $("status").textContent=stats.caught+" / "+state.numDays+" days"
  }

  function clearSelection(){
    state.selected=null
    $("selection").replaceChildren()
    for(const button of $("entries").children)button.setAttribute("aria-pressed","false")
  }

  function visit(point,row){
    if(point.points.length>1){
      state.focus=point.key
      refresh()
      if(!row)return
      point=state.plan.days.find(d=>d.points[0][0]===row[0])
    }
    const [day,all,publicCount]=point.points[0]
    const key=dayKey(point.key,day)
    clearSelection()
    state.playing=false
    state.position=point.visit+.001
    state.selected=point
    const info=document.createElement("span")
    info.textContent=key+" · "+count(all,"contribution")+" · "+count(publicCount,"public commit")
    const link=document.createElement("a")
    link.href="https://github.com/PixelmonPRO?tab=overview&from="+key+"&to="+key
    link.textContent="View day on GitHub ↗"
    $("selection").replaceChildren(info,link)
    $("entries").querySelector('[data-day="'+key+'"]').setAttribute("aria-pressed","true")
    playback()
  }

  function syncVisit(){
    const key=state.plan.season===seasonAt(localTime())?visits.forDate(new Date()):null
    if(state.plan.visit===key)return false
    state.plan.visit=key
    $("veil").hidden=!key||composite.has(key)
    state.plan.painting=null
    if(!$("veil").hidden&&visits.painted(key)){
      const plan=state.plan
      if(!details){
        details=new Image()
        details.src="scripts/motion/water/details.webp"
      }
      const sheet=details
      sheet.decode().then(()=>{
        if(state.plan!==plan||plan.visit!==key)return
        plan.painting=visits.material(sheet,createCanvas,key,plan.phase)
        display()
      }).catch(()=>{
        if(details===sheet)details=null
      })
    }
    state.plan.scenery=key?(c,t,x,plan)=>visits.water(c,key,t,x,plan):undefined
    return true
  }

  function refresh(){
    state.plan=lake.course(months,$("season").value,$("phase").value,state.metric,state.focus,state.variation)
    syncVisit()
    const {days}=state.plan
    clearSelection()
    $("entries").replaceChildren()
    const commits=state.metric==="commits"
    for(const point of days)for(const row of point.points){
      const [day,all,n]=row
      const b=document.createElement("button")
      const units=document.createElement("b")
      units.textContent=(n?"✦ ":"")+(commits?n:all).toLocaleString("en")
      b.dataset.day=dayKey(point.key,day)
      b.classList.toggle("gold",n>0)
      b.setAttribute("aria-pressed","false")
      b.setAttribute("aria-label",b.dataset.day+", "+count(all,"contribution")+", "+count(n,"public commit"))
      b.append(monthName(point.key)+" "+day,units)
      b.onclick=()=>visit(point,row)
      $("entries").append(b)
    }
    const n=days.reduce((sum,d)=>sum+d.value,0)
    state.numDays=days.reduce((sum,d)=>sum+d.points.length,0)
    $("scope").textContent=state.focus?dateLabel(state.focus):"Twelve months"
    $("reset").hidden=!state.focus
    $("totals").textContent=count(n,commits?"public commit":"contribution")+" · "+count(state.numDays,"active day")
    const grouped=days.some(d=>d.points.length>1)
    const hint=grouped?"Choose a grouped light to open its month, or a date to stop the koi there.":
      "Choose a light or date to stop the koi there. Gold marks days with public commits."
    $("instructions").textContent=n?hint:
      (commits?"No public commits here. Show all activity or choose a different month.":"No active days here. The koi has open water.")
    for(const b of $("months").children)b.setAttribute("aria-pressed",String(b.dataset.month===state.focus))
    for(const mode of ["all","commits"])$(mode).setAttribute("aria-pressed",String(mode===state.metric))
    display()
  }

  async function load(){
    const token=++state.token
    cancelAnimationFrame(handle)
    sky.pause()
    state.texture=null
    $("play").disabled=true
    $("error").hidden=true
    const [water,bank,cover]=[$("phase").value+".webp",$("season").value+".webp","cover.png"].map(name=>{
      const image=new Image()
      image.src="scripts/motion/water/"+name
      return image
    })
    refresh()
    try{
      await Promise.all([water.decode(),bank.decode(),cover.decode()])
      if(token!==state.token)return
      state.texture=lake.prepare(createCanvas,state.plan,water,bank,cover)
      $("play").disabled=false
      playback()
    }catch(error){
      if(token===state.token)$("error").hidden=false
      console.error(error)
    }
  }

  $("period").textContent=dateLabel(months[0].key)+" – "+dateLabel(months.at(-1).key)
  for(const month of months){
    const b=document.createElement("button")
    const img=document.createElement("img")
    img.src="archive/"+month.key.replace("-","/")+"-ball.svg"
    img.alt=""
    b.dataset.month=month.key
    b.setAttribute("aria-label",dateLabel(month.key))
    b.append(img,monthName(month.key))
    b.onclick=()=>{
      state.focus=state.focus===month.key?"":month.key
      refresh()
    }
    $("months").append(b)
  }
  for(const mode of ["all","commits"])$(mode).onclick=()=>{
    state.metric=mode
    refresh()
  }
  $("shuffle").onclick=()=>{
    state.variation++
    refresh()
  }
  $("reset").onclick=()=>{state.focus="";refresh()}
  $("play").onclick=()=>{clearSelection();state.playing=!state.playing;playback()}
  $("time").oninput=()=>{
    clearSelection()
    state.position=Math.min(.9999,Number($("time").value)/1000)
    state.playing=false
    playback()
  }
  $("water").onclick=event=>{
    if(!state.texture)return
    const box=$("water").getBoundingClientRect()
    const sx=box.width/lake.width, sy=box.height/lake.height
    let selected=null, gap=Math.max(22,26*sx)
    for(const point of state.plan.days){
      const distance=Math.hypot(event.clientX-box.left-point.x*sx,event.clientY-box.top-point.y*sy)
      if(distance<gap){selected=point;gap=distance}
    }
    if(selected)visit(selected)
  }
  sky.onerror=()=>{
    if(composite.delete(state.plan.visit)){
      state.plan.visit=undefined
      syncVisit()
      playback()
    }else{
      cancelAnimationFrame(handle)
      $("play").disabled=true
      $("error").hidden=false
    }
  }
  $("phase").onchange=load
  $("season").onchange=load
  $("retry").onclick=load
  let midnight
  function watchDate(){
    clearTimeout(midnight)
    if(document.hidden)return
    if(syncVisit())playback()
    midnight=setTimeout(watchDate,86400000-localTime().getTime()%86400000+50)
  }
  document.addEventListener("visibilitychange",()=>{
    watchDate()
    if(document.hidden){
      cancelAnimationFrame(handle)
      sky.pause()
    }else playback()
  })
  load()
  watchDate()
}
