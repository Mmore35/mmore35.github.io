;(() => {
  const el=id=>document.getElementById(id)
  const world=el('world')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const day=createDay()
  const valley=createValley(el('valley'),day.chance)
  const stars=createStars(el('stars'))
  const actors=[el('ghost'),el('cat')].map((button,i)=>({
    button,side:i?1:-1,x:0,y:0,vx:0,vy:0
  }))
  const laffy=el('cat').querySelector('img')
  const stillSprite=laffy.getAttribute('src')
  const theme=document.querySelector('meta[name=theme-color]'),nightTheme=theme.content
  // The scene follows the shared clock. The characters keep their own time so
  // that they never jump, and head for wherever the hour wants them.
  let scene=day.read(),napping=false
  let running=!reduced.matches,visible=true,frame=0,elapsed=0,last=0,landTime=-1
  let targetX=0,targetY=0,cameraX=0,cameraY=0,w,h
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
  // What each of them does with nobody asking. The ghost lights the factory at
  // dusk and puts it out after sunrise. The cat naps through midday, waits out
  // rain under the water tower and goes after the big shooting stars.
  function routine(i){
    const {minute,rain,round,early}=scene
    const at=(a,b)=>{
      const [x,y]=valley.spot(a,b,cameraX,cameraY)
      return [x*w,y*h]
    }
    if(!i){
      if(round===null && !early)return null
      const [x,y]=at(-113+242*(round??0),-38)
      return {x,y:y+Math.sin(elapsed*3)*5,speed:8,heading:1}
    }
    if(rain>.15){
      const [x,y]=at(88,-43)
      return {x,y,speed:4}
    }
    if(minute>23 && minute<36){
      const [x,y]=at(33,-63)
      return {x,y:y+Math.sin(elapsed*1.5)*.8,speed:3,nap:true}
    }
    const star=valley.star(scene)
    if(star)return {x:limit(star[0]*w,w*.08,w-50)+34,y:Math.max(120,star[1]*h+30),speed:2.4}
    return null
  }
  // Click the sky to file a bug. Whoever is free carries it to their own
  // chimney, and the fix goes up as a firework. Extra bugs wait in line, the
  // way reports do at the real factory.
  const maxBugs=6,arm=30
  const work=[0,0]
  let bugs=[],bugSlot=0
  function file(x,y){
    if(bugs.length>=maxBugs)return
    bugs.push({x,y,cx:x,cy:y,seed:Math.random()*9,at:elapsed,scale:0,held:false,taken:false})
  }
  function chimney(i){
    const [x,y]=valley.chimney(i,cameraX,cameraY)
    return [x*w,y*h]
  }
  function assign(){
    for(const bug of bugs){
      if(bug.taken || elapsed-bug.at<.45)continue
      const free=actors.filter(actor=>!actor.bug && !actor.cooking)
      if(!free.length)return
      // Let the cat sleep unless the ghost already has its hands full.
      const cost=actor=>Math.hypot(actor.x-bug.x,actor.y-bug.y)+(napping && actor.side>0?1e5:0)
      free.sort((a,b)=>cost(a)-cost(b))
      free[0].bug=bug
      bug.taken=true
    }
  }
  // Real merges get lanterns or balloons, a few fireworks and a lap of the roof.
  let party=null
  function celebrate(merges){
    party={at:elapsed,left:limit(merges,1,maxBugs),next:elapsed+.6}
    valley.celebrate(scene.second)
  }
  function above(a,b){
    const [x,y]=valley.spot(-80+150*a,-128,cameraX,cameraY)
    return [limit(x*w,50,w-50),Math.max(90,y*h-h*(.04+.2*b))]
  }
  function festivities(time){
    if(party && elapsed>party.next && party.left){
      party.left--;party.next=elapsed+.9
      stars.burst(...above(Math.random(),Math.random()),time)
    }
    if(party && elapsed-party.at>7)party=null
  }
  // Every night at minute 51, one firework for each merge of the past week.
  let showSecond=0,week=0,heard=0
  const homepage=location.href.replace(/[?#].*/,'').replace(/[^/]*$/,'')
  function show(time){
    const into=(scene.minute-51)*60,from=showSecond
    showSecond=into
    if(into<0 || into>60 || from>into || into-from>2)return
    if(from<0 && week)valley.celebrate(scene.second)
    for(let k=0;k<week;k++){
      const at=1+k*1.15
      if(from<at && into>=at)stars.burst(...above(day.chance(scene.index*64+k),day.chance(scene.index*64+k+32)),time)
    }
  }
  function friends(dt,time,initial) {
    napping=false
    if(!initial){
      assign()
      for(const bug of bugs){
        if(bug.held)continue
        const t=elapsed+bug.seed
        bug.scale=limit((elapsed-bug.at)*4,0,1)
        bug.x=bug.cx+Math.sin(t*2.3)*16+Math.sin(t*5.1)*5
        bug.y=bug.cy+Math.cos(t*3.1)*10
      }
    }
    for(const [i,actor] of actors.entries()){
      const {side}=actor,bug=actor.bug
      let [x,y]=home(i,elapsed),speed=6
      const [cx,cy]=chimney(i)
      const idle=!bug && !actor.cooking,partying=idle && party && elapsed-party.at<6
      const plan=idle && !partying?routine(i):null
      if(plan){
        x=plan.x;y=plan.y;speed=plan.speed
        if(plan.nap && Math.hypot(x-actor.x,y-actor.y)<8)napping=true
      }else if(partying){
        const [a,b]=valley.spot(-20,-92,cameraX,cameraY),turn=(elapsed-party.at)*2.1+i*Math.PI
        x=a*w+Math.cos(turn)*w*(w<680?.2:.085);y=b*h+Math.sin(turn)*34
      }
      if(i)pose(plan?.nap && (napping || initial)?'#nap':running?'#flight':'')
      if(bug && !bug.held){
        x=bug.x;y=bug.y-arm;speed=7
      }else if(bug){
        // Come in from above so the bug drops into the top of the stack.
        x=cx;y=cy-arm-24;speed=5
      }else if(actor.cooking){
        x=cx+side*46;y=cy-14
        const age=elapsed-actor.cooking
        work[i]=limit(age*5,0,1)*limit((1.5-age)*5,0,1)
        if(age>1.5){
          actor.cooking=0;work[i]=0
          stars.burst(cx,Math.max(70,cy-h*.17),time)
        }
      }
      const far=Math.abs(x-actor.x)
      // Keep one heading near the target so idle drift doesn't flip the sprite.
      if(initial || (!bug && !actor.cooking && far<12))actor.facing=plan?.heading||side
      else if(far>12)actor.facing=Math.sign(x-actor.x)
      if(initial){
        actor.x=x;actor.y=y;actor.vx=0;actor.vy=0
      }else{
        move(actor,'x',x,dt,speed)
        move(actor,'y',y,dt,speed)
      }
      if(bug && !initial){
        const near=Math.hypot(x-actor.x,y-actor.y)
        if(!bug.held && near<14)bug.held=true
        else if(bug.held && !bug.falling && near<9)bug.falling=elapsed
        if(bug.falling){
          const f=limit((elapsed-bug.falling)/.32,0,1)
          bug.x=cx;bug.y=cy-24+24*f*f;bug.scale=1-.65*f
          if(f===1){
            bugs=bugs.filter(other=>other!==bug)
            actor.bug=null;actor.cooking=elapsed
          }
        }else if(bug.held){
          bug.x=actor.x;bug.y=actor.y+arm
        }
      }
      actor.button.classList.toggle('flipped',actor.facing!==side)
      const angle=limit(actor.vx*.013,-13,13)
      actor.button.style.transform='translate3d('+actor.x.toFixed(2)+'px,'+actor.y.toFixed(2)+'px,0) translate(-50%,-50%) rotate('+angle.toFixed(2)+'deg)'
    }
    stars.show(bugs)
  }
  function clear(){
    bugs=[];work.fill(0);party=null
    for(const actor of actors)actor.bug=actor.cooking=null
  }
  let laffyPose
  function pose(name){
    if(name===laffyPose)return
    laffyPose=name
    laffy.src=stillSprite+name
  }
  // Tint the page around the canvas to match the hour.
  let dressed=''
  function dress(){
    const shade=scene.shade.map(Math.round).join(' ')
    if(shade===dressed)return
    dressed=shade
    world.style.setProperty('--shade',shade)
    world.style.setProperty('--deep',scene.shade.map(v=>Math.round(v*.55)).join(' '))
    theme.content='rgb('+scene.sky[0].map(Math.round).join(',')+')'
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
    if(valley.poke((event.clientX-bounds.left)/w,(event.clientY-bounds.top)/h))return
    file(limit(event.clientX-bounds.left,40,w-40),limit(event.clientY-bounds.top,110,h-85))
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
    const ease=1-Math.exp(-dt*8)
    cameraX+=(targetX-cameraX)*ease
    cameraY+=(targetY-cameraY)*ease
    const moving=Math.abs(cameraX-targetX)+Math.abs(cameraY-targetY)>.012
    if(moving || elapsed-landTime>.039){
      scene=day.read()
      valley.draw(scene,cameraX,cameraY,work,napping)
      landTime=elapsed
      dress()
    }
    // Now and then a bug shows up by itself, so nobody has to be told to click.
    // It turns up at the same moment and place for everyone.
    const slot=Math.floor(scene.second/20)
    if(bugSlot && slot!==bugSlot && !bugs.length && !party && scene.round===null && Math.abs(scene.minute-51.5)>.6){
      const [x,y]=chimney(1)
      file(limit(x+w*(day.chance(slot)*.24-.06),40,w-40),limit(y-h*(.08+day.chance(slot+99)*.12),110,h-85))
    }
    bugSlot=slot
    listen()
    festivities(time)
    show(time)
    friends(dt,time,false)
    stars.draw(time)
    schedule()
  }
  function fit(){
    if(!world.clientWidth)return
    w=world.clientWidth;h=world.clientHeight
    if(running)scene=day.read()
    valley.resize(scene)
    stars.resize(w,h)
    valley.draw(scene,cameraX,cameraY)
    dress()
    clear()
    friends(0,now(),true)
    schedule()
  }
  function motion(on){
    running=on
    el('ghost').querySelector('img').src='assets/ghost.svg'+(on?'#flight':'')
    last=0
    const button=el('motion')
    button.title=on?'Pause animation':'Resume animation'
    button.setAttribute('aria-label',button.title)
    button.textContent=on?'Ⅱ':'▶'
    world.classList.toggle('still',!on)
    if(!on){
      stars.reset()
      clear()
      friends(0,now(),true)
      valley.draw(scene,cameraX,cameraY)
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
  new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    // The article keeps the original browser bar color.
    if(!visible && world.closest('[hidden]')){theme.content=nightTheme;dressed=''}
    wake()
  }).observe(world)
  document.addEventListener('visibilitychange',wake)

  const log=el('merges'),counter=el('counter')
  let count=Number(el('count').textContent)
  const seenKey='factory-log-count'
  // Reading the page is anonymous. Only remember how many merges this browser saw.
  function fresh(seen){
    counter.dataset.new=count-seen
    counter.setAttribute('aria-label',count+' pull requests merged automatically. '+(count-seen)+' new since your last visit.')
    for(const header of [...log.querySelectorAll('li header')].slice(0,count-seen)){
      const mark=document.createElement('span')
      mark.className='fresh'
      mark.textContent='New'
      header.querySelector('b').after(mark)
    }
  }
  try{
    const seen=Number(localStorage.getItem(seenKey))
    if(seen>0 && seen<count){
      fresh(seen)
      if(running)setTimeout(()=>{if(running)celebrate(count-seen)},2200)
    }
  }catch{}
  function recent(){
    const since=Date.now()-7*864e5
    week=Math.min(24,[...log.querySelectorAll('#receipts time')].filter(time=>Date.parse(time.dateTime)>since).length)
  }
  recent()
  // The factory updates this page when it merges something. Look again every five
  // minutes while someone is watching, and celebrate what turned up.
  heard=Math.floor(scene.second/300)
  async function listen(){
    const slot=Math.floor(scene.second/300)
    if(slot===heard)return
    heard=slot
    if(location.protocol==='file:' || log.open)return
    try{
      const response=await fetch(homepage,{cache:'no-cache'})
      if(!response.ok)return
      const doc=new DOMParser().parseFromString(await response.text(),'text/html')
      const latest=Number(doc.getElementById('count')?.textContent),list=doc.getElementById('receipts')
      if(!(latest>count) || !list || log.open)return
      const before=count-(Number(counter.dataset.new)||0)
      if(running)celebrate(latest-count)
      count=latest
      el('count').textContent=latest
      el('receipts').replaceChildren(...list.children)
      recent()
      fresh(before)
    }catch{}
  }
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
