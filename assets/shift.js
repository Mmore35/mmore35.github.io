;(() => {
  const el=id=>document.getElementById(id)
  const world=el('world')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const valley=createValley(el('valley'))
  const stars=createStars(el('stars'))
  const actors=[el('ghost'),el('cat')].map((button,i)=>({
    button,side:i?1:-1,x:0,y:0,vx:0,vy:0
  }))
  const laffy=el('cat').querySelector('img')
  const stillSprite=laffy.getAttribute('src')
  let running=!reduced.matches,visible=true,frame=0,elapsed=0,last=0,landTime=-1
  let targetX=0,targetY=0,cameraX=0,cameraY=0,w,h,visit=null
  const now=()=>performance.now()/1000
  const limit=(value,min,max)=>Math.min(max,Math.max(min,value))
  function home(i,t){
    const [x,y]=valley.perch(i,cameraX,cameraY)
    return [x*w+Math.sin(t*1.3+i)*4, y*h+Math.cos(t*2.2+i*2.8)*4]
  }
  // Solve a damped spring from the current position AND velocity, including
  // when a second click redirects both characters midway through a visit.
  function move(actor,axis,to,dt,speed) {
    const delta=actor[axis]-to,velocity='v'+axis
    const slope=actor[velocity]+speed*delta
    const falloff=Math.exp(-speed*dt)
    actor[axis]=to+(delta+slope*dt)*falloff
    actor[velocity]=(actor[velocity]-speed*slope*dt)*falloff
  }
  function friends(dt,time,initial) {
    // Use the same clock as the springs so a slow frame cannot skip the flight.
    const age=visit ? elapsed-visit.at : 0
    if(age>1.92)visit=null
    for(const [i,actor] of actors.entries()){
      const {side}=actor
      let [x,y]=home(i,elapsed)
      // Keep one heading through the hop. Letting the spring or idle drift
      // choose the direction every frame makes the sprites twitch at rest.
      let facing=initial || Math.abs(x-actor.x)<12 ? side : Math.sign(x-actor.x)
      if(visit){
        facing=age<.58 ? visit.headings[i] : -side
        const hop=Math.sin(Math.PI*limit(age/.63,0,1))
        x=visit.x+side*(27+hop*20)
        y=visit.y-16+side*hop*38+Math.sin(age*7+side)*3
      }
      if(initial){
        actor.x=x; actor.y=y;actor.vx=0;actor.vy=0
      } else {
        // Equal horizontal speeds keep phantab from overtaking Laffy on long trips.
        move(actor,'x',x,dt,visit?11:6)
        move(actor,'y',y,dt,visit?13-i*2:6)
      }
      actor.button.classList.toggle('flipped',facing!==side)
      const angle=limit(actor.vx*.013,-13,13)
      actor.button.style.transform='translate3d('+actor.x.toFixed(2)+'px,'+actor.y.toFixed(2)+'px,0) translate(-50%,-50%) rotate('+angle.toFixed(2)+'deg)'
    }
    if(visit && !visit.met && age>.78){
      visit.met=true
      stars.love(visit.x,visit.y-54,time)
    }
  }
  world.addEventListener('pointermove',event=>{
    if(!running || event.pointerType==='touch')return
    const bounds=world.getBoundingClientRect()
    const packets=event.getCoalescedEvents?.()||[]
    const time=now()
    for(const e of packets)stars.add(e.clientX-bounds.left,e.clientY-bounds.top,time)
    const x=event.clientX-bounds.left,y=event.clientY-bounds.top
    targetX=2*x/w-1;targetY=2*y/h-1
    stars.add(x,y,time)
  },{passive:true})
  world.addEventListener('pointerleave',()=>{
    targetX=targetY=0
    stars.leave()
  })
  world.addEventListener('click',event=>{
    if(!running || event.target.closest('button,a') || window.getSelection()?.toString())return
    const bounds=world.getBoundingClientRect()
    const x=event.clientX-bounds.left,y=event.clientY-bounds.top,time=now()
    stars.burst(x,y,time)
    const headings=actors.map(actor=>Math.sign(x-actor.x) || -actor.side)
    visit={x:limit(x,56,w-82),y:limit(y,85,h-85),at:elapsed,met:false,headings}
  })
  function schedule(){
    if(running && !frame && visible && !document.hidden)frame=requestAnimationFrame(tick)
  }
  function tick(){
    frame=0
    if(!running || !visible || document.hidden)return
    const time=now()
    const dt=last?limit(time-last,0,.064):0
    last=time;elapsed+=dt
    stars.draw(time)
    const ease=1-Math.exp(-dt*8)
    cameraX+=(targetX-cameraX)*ease
    cameraY+=(targetY-cameraY)*ease
    const moving=Math.abs(cameraX-targetX)+Math.abs(cameraY-targetY)>.012
    if(moving || elapsed-landTime>.039){
      valley.draw(elapsed,cameraX,cameraY)
      landTime=elapsed
    }
    friends(dt,time,false)
    schedule()
  }
  function fit(){
    if(!world.clientWidth)return
    w=world.clientWidth;h=world.clientHeight
    valley.resize()
    stars.resize(w,h)
    valley.draw(elapsed,cameraX,cameraY)
    visit=null
    friends(0,now(),true)
    schedule()
  }
  function motion(on){
    running=on
    laffy.src=stillSprite+(on?'#flight':'')
    el('ghost').querySelector('img').src='assets/ghost.svg'+(on?'#flight':'')
    last=0
    const button=el('motion')
    button.title=on?'Pause animation':'Resume animation'
    button.setAttribute('aria-label',button.title)
    button.textContent=on?'Ⅱ':'▶'
    world.classList.toggle('still',!on)
    if(!on){
      stars.reset()
      visit=null
      friends(0,now(),true)
    }
    schedule()
  }
  new ResizeObserver(fit).observe(world)
  fit()
  motion(running)
  el('motion').onclick=()=>motion(!running)
  reduced.onchange=()=>motion(!reduced.matches)
  function wake(){
    last=0
    schedule()
  }
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()}).observe(world)
  document.addEventListener('visibilitychange',wake)

  const log=el('merges'),counter=el('counter')
  const count=Number(el('count').textContent)
  const seenKey='factory-log-count'
  // Reading the page is anonymous. Only remember how many merges this browser saw.
  try{
    const seen=Number(localStorage.getItem(seenKey))
    if(seen>0 && seen<count){
      counter.dataset.new=count-seen
      counter.setAttribute('aria-label',count+' PRs merged without me. '+(count-seen)+' new since your last visit.')
      for(const header of [...log.querySelectorAll('li header')].slice(0,count-seen)){
        const mark=document.createElement('span')
        mark.className='fresh'
        mark.textContent='New'
        header.querySelector('b').after(mark)
      }
    }
  }catch{}
  function openedLog(){
    delete counter.dataset.new
    counter.removeAttribute('aria-label')
    try{
      if(count>Number(localStorage.getItem(seenKey)))localStorage.setItem(seenKey,count)
    }catch{}
  }
  log.addEventListener('close',()=>{
    log.querySelectorAll('.fresh').forEach(node=>node.remove())
    if(location.protocol!=='file:' && location.hash==='#merges')history.replaceState(history.state,'',location.pathname+location.search)
  })
  function open(id,project) {
    const dialog=el(id)
    for(const row of el('projects').querySelectorAll('.row'))row.classList.toggle('selected',row.id===project)
    dialog.showModal()
    dialog.scrollTop=0
    if(dialog===log)openedLog()
    if(project)el(project).focus()
  }
  for(const link of world.querySelectorAll('nav a[href^="#"]')){
    link.onclick=event=>{event.preventDefault();open(link.hash.slice(1))}
  }
  counter.onclick=()=>{
    open('merges')
    if(location.protocol!=='file:')history.replaceState(history.state,'','#merges')
  }
  // Leave the valley in a mint iris. Modified clicks still open a normal new tab.
  let departing=false
  for(const link of [el('ghost'),el('phantab')]){
    if(location.protocol!=='file:')link.href='phantab/'
    link.addEventListener('click',event=>{
      if(event.button || event.ctrlKey || event.shiftKey || event.altKey || event.metaKey)return
      try{sessionStorage.setItem('phantab-motion',running?'on':'off')}catch{}
      if(!running || reduced.matches || !link.animate)return
      event.preventDefault()
      if(departing)return
      departing=true
      const box=link.querySelector('img').getBoundingClientRect()
      const iris=document.createElement('div')
      iris.className='to-phantab'
      iris.setAttribute('aria-hidden','true')
      document.querySelector('dialog[open]')?.close()
      document.body.append(iris)
      window.dispatchEvent(new Event('leavevalley'))
      const origin=(box.left+box.width/2)+'px '+(box.top+box.height/2)+'px'
      const sweep=iris.animate([
        {clipPath:'circle(0px at '+origin+')',background:'#8deca7'},
        {clipPath:'circle(150vmax at '+origin+')',background:'#062d28'}
      ],{duration:520,easing:'cubic-bezier(.65,0,.3,1)',fill:'forwards'})
      sweep.finished.then(()=>location.assign(link.href))
    })
  }
  window.addEventListener('pageshow',()=>{
    departing=false
    document.querySelector('.to-phantab')?.remove()
  })
  el('cat').onclick=()=>open('projects','hotpl8')
  for(const dialog of document.querySelectorAll('dialog'))dialog.addEventListener('click',event=>{
    if(event.target!==dialog)return
    const b=dialog.getBoundingClientRect()
    if(event.clientX<b.left || event.clientX>b.right || event.clientY<b.top || event.clientY>b.bottom)dialog.close()
  })
  function panel(){
    if(['#projects','#about','#writing','#merges'].includes(location.hash))open(location.hash.slice(1))
  }
  window.addEventListener('showhome',panel)
  panel()
})()
