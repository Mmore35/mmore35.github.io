// Screen coordinates keep the tip directly under the pointer while the camera moves.
function createStars(canvas) {
  const ctx = canvas.getContext('2d')
  const {sin,cos,PI,exp,round} = Math
  let trail=[], bursts=[], bugs=[], lastPoint=null, spacing=0, dirty=false
  let w=0,h=0
  function resize(width,height) {
    const dpr=Math.min(1.5,window.devicePixelRatio||1)
    w=width; h=height
    canvas.width=round(w*dpr)
    canvas.height=round(h*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    reset()
  }
  function reset(){
    trail=[]; bursts=[]; bugs=[]; lastPoint=null
    ctx.clearRect(0,0,w,h)
    dirty=false
  }
  // Sample by distance. The extra endpoint is always the raw pointer location.
  function add(x,y,time) {
    if(!lastPoint || time-lastPoint.time>.48){
      trail.push({x,y,time,start:true,star:true})
      spacing=0
    } else {
      const dx=x-lastPoint.x,dy=y-lastPoint.y,len=Math.hypot(dx,dy)
      for(let d=14-spacing;d<=len;d+=14){
        const k=d/len
        trail.push({x:lastPoint.x+dx*k,y:lastPoint.y+dy*k,
          time:lastPoint.time+(time-lastPoint.time)*k,star:true})
      }
      spacing=(spacing+len)%14
      if(len>2)trail.push({x,y,time})
    }
    lastPoint={x,y,time}
    if(trail.length>480)trail.splice(0,trail.length-480)
  }
  function point(x,y,r,color) {
    const a=round(x),b=round(y)
    ctx.fillStyle=color
    ctx.fillRect(a-r,b-1,r*2,2)
    ctx.fillRect(a-1,b-r,2,r*2)
    ctx.fillStyle='#fffde9'
    ctx.fillRect(a-1,b-1,2,2)
  }
  function line(x1,y1,x2,y2,color,width){
    ctx.strokeStyle=color
    ctx.lineWidth=width
    ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke()
  }
  function burst(x,y,time) {
    const colors=['#a4f8d1','#94ffdd','#ffe39a','#a4f8d1','#afa7ff']
    const count=bursts.length
    const sparks=Array.from({length:38},(_,i)=>({
      delay:i%3*.055,
      angle:2*PI*(i%19)/19+count*.93+(i>=19 ? .15 : 0),
      radius:(i<19?83:41)*(1+sin(i*4)*.22),
      turn:(i<19?1:-1)*.56, life:1.03+.25*cos(i*3.2),
      color:colors[(i+count)%colors.length]
    }))
    bursts.push({x,y,time,sparks})
    if(bursts.length>6)bursts.shift()
  }
  function drawFirework({x,y,time,sparks},now) {
    const age=Math.max(0,now-time)
    if(age<.22){
      ctx.globalAlpha=.6*(1-age/.22)
      ctx.strokeStyle='#ffdfaf';ctx.lineWidth=1.6
      ctx.beginPath();ctx.arc(x,y,age*135,0,PI*2);ctx.stroke()
      point(x,y,7,'#fff2b2')
    }
    for(const p of sparks){
      const t=age-p.delay
      if(t<0 || t>p.life)continue
      const f=t/p.life
      const radius=p.radius*(1-exp(-t*4))
      const angle=p.angle+p.turn*(1-exp(-t*3.5))
      const a=x+radius*cos(angle),b=y+radius*sin(angle)+55*t*t
      const previous=Math.max(0,t-.047)
      const oldR=p.radius*(1-exp(-previous*4))
      const oldA=p.angle+p.turn*(1-exp(-previous*3.5))
      ctx.globalAlpha=(1-f*f)*.68
      line(x+oldR*cos(oldA),y+oldR*sin(oldA)+55*previous*previous,a,b,p.color,1.55)
      ctx.globalAlpha=(1-f*f)*(.8+.2*cos(t*17+p.angle))
      if(f<.78) point(a,b,f<.48?3:2,p.color)
      else {ctx.fillStyle=p.color;ctx.fillRect(round(a),round(b),2,2)}
    }
  }
  // A beetle on a 3px grid. The two frames differ in the legs and wings.
  const beetle=[
    ['..a...a..','...aaa...','.w.bbb.w.','wwrrdrrww','l.rrdrr.l','.lrkdkrl.','l.rrdrr.l','.l.rdr.l.','....d....'],
    ['.a.....a.','..aaaaa..','...bbb...','l.rrdrr.l','.wrrdrrw.','lwrkdkrwl','.lrrdrrl.','l..rdr..l','....d....']
  ]
  const shades={a:'#e9c9d9',b:'#3b2440',r:'#ff6f61',d:'#7c2b45',k:'#3b1a35',l:'#e9c9d9',w:'#d9ecffb0'}
  function drawBug({x,y,scale=1,held},now) {
    const size=3*scale
    ctx.globalAlpha=1
    beetle[held?0:Math.floor(now*14)%2].forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c==='.')return
      ctx.fillStyle=shades[c]
      ctx.fillRect(round(x+(i-4.5)*size),round(y+(j-4.5)*size),Math.ceil(size),Math.ceil(size))
    }))
  }
  function draw(now) {
    if(!dirty && !trail.length && !bursts.length && !bugs.length)return
    ctx.clearRect(0,0,w,h)
    while(trail.length && now-trail[0].time>.46)trail.shift()
    if(trail.length){
      // Linked strokes never depend on the distance between browser events.
      ctx.lineCap='round'
      const nodes=lastPoint ? trail.concat(lastPoint) : trail
      for(let i=0;i<nodes.length;i++){
        const p=nodes[i],prev=nodes[i-1]
        const brightness=Math.max(0,1-(now-p.time)/.46)
        if(prev && !p.start){
          ctx.globalAlpha=brightness*.72
          line(prev.x,prev.y,p.x,p.y,'#8af8ed',1.35)
        }
        if(p.star){
          ctx.globalAlpha=brightness
          point(p.x,p.y,brightness>.55?3:2,'#7affe2')
        }
      }
      if(lastPoint) {
        ctx.globalAlpha=Math.max(0,1-(now-lastPoint.time)/.46)
        point(lastPoint.x,lastPoint.y,4,'#bfffee')
      }
    }
    bursts=bursts.filter(item=>now-item.time<1.43)
    for(const firework of bursts)drawFirework(firework,now)
    for(const bug of bugs)drawBug(bug,now)
    ctx.globalAlpha=1
    dirty=Boolean(trail.length||bursts.length||bugs.length)
  }
  return {resize,draw,add,burst,reset,leave(){lastPoint=null},show(list){bugs=list}}
}
