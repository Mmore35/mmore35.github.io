// The valley is drawn on a small pixel grid. Cache the distant landscape, then
// reflect the moving foreground into the lake one scanline at a time. Colors are
// painted for night. day.js supplies the light, and tones shift them towards day.
function createValley(canvas,chance) {
  const ctx = canvas.getContext('2d', {alpha:false})
  const layer = document.createElement('canvas')
  const water = document.createElement('canvas')
  const reflection = water.getContext('2d')
  const {max,min,sin,cos,round,abs,floor,PI} = Math
  let g, w, h, shore, center, mobile, seed
  const cached = () => document.createElement('canvas')
  const peaks = cached(), village = cached(), bank = cached(), building = cached()
  const unlit = cached(), clouds = cached(), aurora = cached(), rainbow = cached(), moon = cached()
  const pad = 32
  const ink = '#0d102a', rim = '#855677'
  let state, tones={}, lamps=true, painted=0, turn=0, moonNight=null, bodies=[], party=null
  let showers=[], flocks=[], ducked=0
  function paint(surface, draw) {
    surface.width = w+pad*2
    surface.height = h+pad*2
    g=surface.getContext('2d')
    g.translate(pad,pad)
    draw()
  }
  const lamp = '#fff2af', amber = '#ffb455', ember = '#ff6542'
  const rand = n => floor((seed = seed*16807 % 2147483647) / 2147483647 * n)
  const rgb = (c,a=1) => 'rgba('+c.map(round).join(',')+','+a+')'
  const mixed = (a,b,t) => a.map((v,i)=>v+(b[i]-v)*t)
  const hex = c => [1,3,5].map(i=>parseInt(c.slice(i,i+2),16))
  const near='#0d102b', bush='#0d102c'
  // Night color, then the same surface in daylight.
  const daylight = Object.entries({
    [ink]:'#33304a',[near]:'#174a47',[bush]:'#26605a','#0a1027':'#123f40','#10112a':'#3b4a66',
    [rim]:'#d9a294','#67508b':'#93b7d4','#473775':'#6c9bb9','#292854':'#4a8288','#191c43':'#2f6a64',
    '#1b1c41':'#6d8fa0','#121634':'#2b6a5c',
    '#a34e51':'#d8695a','#726482':'#f0e2d3','#67344c':'#a94a4b','#3d3555':'#bfb0b4','#ed7758':'#ff9f7d','#d08c89':'#fffaf0',
    '#472b48':'#9d5049','#312540':'#b9695a','#814059':'#e2a07f','#492d48':'#c97c69','#bf6869':'#ffcfa6',
    '#454062':'#4f86ad','#604869':'#9fd0e6','#572e43':'#6d3c46','#853b4c':'#bd5e4d','#ee816a':'#ffc9a3',
    '#4e283e':'#7d3f49','#211836':'#2f2648','#a14b46':'#c0574b',
    '#482f50':'#a96d58','#7c475e':'#cf9774','#ef8761':'#ffcda1',
    '#b14b44':'#dc5a4c','#4b2c49':'#6d3c4c','#7b5460':'#eac0a6','#905577':'#c9a596'
  }).map(([night,day])=>[night,hex(night),hex(day)])
  function relight() {
    for(const [key,night,day] of daylight){
      let c=mixed(mixed(night,day,state.light),state.warm,state.tint)
      if(state.rain)c=mixed(c,[74,98,116],state.rain*.3)
      tones[key]=rgb(c)
    }
  }
  function box(x,y,width,height,c) {
    g.fillStyle=tones[c]||c
    g.fillRect(round(x),round(y),round(width),round(height))
  }
  function dot(x,y,c) { box(x,y,1,1,c) }
  function line(x,y,x2,y2,c) {
    const n = max(1,round(max(abs(x2-x),abs(y2))))
    g.fillStyle = tones[c]||c
    for (let i=0;i<=n;i++) g.fillRect(round(x+(x2-x)*i/n), round(y+(y2-y)*i/n),1,1)
  }
  function oval(x,y,r,v,c) {
    g.fillStyle=tones[c]||c
    for (let i=-v;i<=v;i++) {
      const length=round(r*Math.sqrt(1-i*i/v/v))
      g.fillRect(round(x)-length, round(y)+i, length*2+1, 1)
    }
  }
  function glow(x,y,r,c) {
    const gradient = g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,c)
    // Fade to the same color. Plain transparent is black and dims a day sky.
    gradient.addColorStop(1,c[0]==='#'?c.slice(0,7)+'00':c.replace(/[^,]*$/,'0)'))
    box(x-r,y-r,2*r,2*r,gradient)
  }
  function fir(x,y,height,c) {
    box(x,y-height,1,height,c)
    for (let i=2;i<height;i++) {
      const radius = floor(i*.23*(1-.33*(1+i%6)/6))
      box(x-radius,y-height+i,radius*2+1,1,c)
      if (i%3===1) {
        dot(x-radius-1,y-height+i+1,c)
        dot(x+radius+1,y-height+i+1,c)
      }
    }
  }
  const place=()=>g.translate(center,shore)
  // Repaint one of these at a time as the light changes, so no frame stalls.
  const surfaces=[
    [clouds,cloudbank],
    [peaks,()=>ridges(0,2)],
    [village,()=>{ridges(2,4);town()}],
    [building,()=>{place();lamps=true;factory()}],
    [unlit,()=>{place();lamps=false;factory()}],
    [bank,trees]
  ]
  function repaint(all) {
    const look=[state.light,state.tint,state.lamps,state.rain,...state.warm,...state.cloud.flat()].map(v=>v.toFixed(2)).join()
    if(!all && state.second-painted<.4 && state.second>=painted)return
    // After a sleep or a jump in time, catch up at once.
    all||=Math.abs(state.second-painted)>8
    painted=state.second
    relight()
    if(moonNight!==state.night)paint(moon,phases)
    for(let i=0;i<(all?surfaces.length:1);i++){
      const item=surfaces[turn=(turn+1)%surfaces.length]
      if(!all && item.look===look)continue
      item.look=look
      paint(...item)
    }
    g=ctx
  }
  function resize(now) {
    state=now
    const {clientWidth:width,clientHeight:height}=canvas
    if (!width || !height) return
    mobile=width<=680
    // Keep the building large enough to read on a narrow phone.
    const pixel=mobile? min(width/242,height/462):min(width/560,height/336)
    w=canvas.width=water.width=round(width/pixel)
    h=canvas.height=water.height=round(height/pixel)
    center=round(w*(mobile?.565:.735))
    shore=round(h*(mobile?.757:.743))
    moonNight=null
    paint(layer,stars)
    paint(aurora,northern)
    paint(rainbow,arch)
    repaint(true)
    ctx.imageSmoothingEnabled=false
  }
  // The first night keeps the crescent. The next five wax to full and back.
  function phases() {
    moonNight=state.night
    const r=mobile?15:22,x=r*3,y=r*3,phase=((moonNight%6)+6)%6
    for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) {
      if(a*a+b*b>r*r)continue
      if(!phase || phase===5){
        const side=phase?-1:1
        if((a*side-r*.42)**2+(b+r*.29)**2<(r*.94)**2)continue
      }else if(phase!==3){
        const side=phase<3?-1:1,u=side*(a*.93-b*.37),v=a*.37+b*.93
        if(u<(phase%3===1?0:-.55)*Math.sqrt(max(0,r*r-v*v)))continue
      }
      const spot=(a+r*.55)**2+(b-r*.4)**2<r*r*.032 || (a+r*.17)**2+(b-r*.72)**2<r*r*.015 ||
        phase>1 && phase<5 && ((a-r*.35)**2+(b+r*.3)**2<r*r*.05 || (a+r*.3)**2+(b+r*.45)**2<r*r*.02)
      dot(x+a,y+b,spot?'#ffce86':b>r*.63?'#ffdd94':'#fff5c6')
    }
  }
  function stars() {
    seed=35287
    for(let i=0;i<w*2.4;i++){
      const x=rand(w),y=rand(shore*.72)
      dot(x,y,['#b0abd2','#766caa','#545aa4','#eee8ff','#ada1dd'][rand(5)])
    }
  }
  // Aurora over the mountains.
  function northern() {
    seed=9041
    for(let x=-pad;x<w+pad;x++){
      const y=round(shore*(.36+.11*sin(x*.013)+.043*cos(x*.039)))
      const grad = g.createLinearGradient(0,y-72,0,y+16)
      grad.addColorStop(0,'#4aead800')
      grad.addColorStop(.8,'#5edeff30')
      grad.addColorStop(1,'#5de3ff00')
      g.globalAlpha=min(1,.36+.5*sin(x*.023)**2+rand(18)/100)
      box(x,y-72,1,88,grad)
    }
    g.globalAlpha=1
  }
  function arch() {
    const x=w*(mobile?.5:.72),r=mobile?w*.44:shore*.6
    const bands=['#ff7b7b','#ffb36b','#ffe88a','#8fe8a4','#7cc4ff','#b59bff']
    for(let i=0;i<bands.length*2;i++)for(let a=0;a<PI;a+=.6/r){
      dot(x+cos(a)*(r-i),shore-sin(a)*(r-i),bands[i>>1])
    }
  }
  // Long banks of clouds with sunlit undersides.
  function cloudbank() {
    seed=7717
    const [high,low,edgeHigh,edgeLow]=state.cloud
    for(let i=0;i<(mobile?15:33);i++){
      const x=rand(w+80)-40,y=round(shore*(.44+rand(32)/100))
      const tone=(y/shore-.44)*2.7
      const color=rgb(mixed(high,low,tone)),edge=rgb(mixed(edgeHigh,edgeLow,tone))
      g.globalAlpha=.65
      for(let j=0;j<5;j++){
        const a=x+rand(68), b=y-rand(8), len=12+rand(40)
        box(a,b,len,3,color)
        box(a+4,b-2,len/2,3,color)
        box(a,b+3,len-3,1,edge)
      }
    }
    g.globalAlpha=1
  }
  // Rise and set on the open side of the sky, clear of the intro.
  function path([f,height]) {
    const low=shore*.92,high=mobile?shore-164:shore*.25
    return [w*(mobile?.08+.84*f:.57+.4*f),low-(low-high)*height]
  }
  const stops=[0,.31,.54,.71,.82,1]
  function skyAt(f) {
    const i=max(1,stops.findIndex(stop=>stop>=min(1,f)))
    return mixed(state.sky[i-1],state.sky[i],max(0,f-stops[i-1])/(stops[i]-stops[i-1]))
  }
  function heavens() {
    const {t}=state,put=(surface,dx=0,dy=0)=>g.drawImage(surface,round(dx)-pad,round(dy)-pad)
    const gradient = g.createLinearGradient(0,0,0,shore)
    state.sky.forEach((c,i)=>gradient.addColorStop(stops[i],rgb(c)))
    box(-pad,-pad,w+pad*2,h+pad*2,gradient)
    g.globalAlpha=state.stars
    if(state.stars)put(layer)
    g.globalAlpha=min(1,state.aurora*(.78+.22*sin(t*.23)))
    if(state.aurora)put(aurora,sin(t*.07)*14,sin(t*.11)*3)
    g.globalAlpha=1
    bodies=[]
    // A shower hides the sun.
    if(state.sun && state.rain<.97){
      g.globalAlpha=1-state.rain
      const [x,y]=path(state.sun),r=mobile?11:15,low=1-min(1,state.sun[1]*1.25)
      const c=mixed([255,247,214],[255,126,84],low)
      glow(x,y,r*(5+low*3),rgb(mixed([255,240,190],[255,150,90],low),.42))
      glow(x,y,r*2,rgb(c,.6))
      oval(x,y,r,r,rgb(c))
      oval(x-1,y-1,r-3,r-3,rgb(mixed(c,[255,255,255],.45)))
      g.globalAlpha=1
      if(state.rain<.5)bodies.push(['sun',x,y,r])
    }
    if(state.moon){
      const [x,y]=path(state.moon),r=mobile?15:22
      glow(x,y,r*3.4,'#ffe4cd4d')
      // The unlit part takes the color of the sky behind it.
      oval(x,y,r,r,rgb(skyAt(y/shore),.6))
      put(moon,x-r*3,y-r*3)
      bodies.push(['moon',x,y,r])
    }
    if(state.comet)comet(state.comet*state.stars)
    // Clouds take about twenty minutes to cross and wrap around.
    const span=w+pad*2,drift=(t*.45)%span
    put(clouds,drift);put(clouds,drift-span)
    if(state.rainbow){
      g.globalAlpha=state.rainbow*.42
      put(rainbow)
      g.globalAlpha=1
    }
    if(state.balloon>0 && state.balloon<1)balloon(state.balloon)
    // Preserve readable space for the intro.
    const shade=mobile?g.createLinearGradient(0,0,0,shore):g.createLinearGradient(0,0,w,0)
    shade.addColorStop(0,rgb(state.shade,state.veil))
    shade.addColorStop(mobile?.39:.33,rgb(state.shade,state.veil*.93))
    shade.addColorStop(mobile?.66:.63,rgb(state.shade,0))
    box(-pad,-pad,w+pad*2,h+pad*2,shade)
  }
  function comet(alpha) {
    const x=w*(mobile?.36:.6)+sin(state.t*.02)*3,y=mobile?shore-150:shore*.2
    for(let i=60;i>0;i--){
      g.globalAlpha=alpha*(1-i/60)*.7
      const spread=1+i*.09
      dot(x+i,y-i*.42+sin(i*2.4)*spread,'#a9e6ff')
      dot(x+i,y-i*.42,'#d8f4ff')
    }
    g.globalAlpha=alpha
    glow(x,y,11,'#bfeaff88')
    box(x-1,y-1,3,3,'#f4fdff')
    g.globalAlpha=1
  }
  function balloon(f) {
    const sway=sin(state.t*.13)*3
    // On a phone it crosses below the intro instead of rising through it.
    const x=w*(mobile?1.08-1.16*f:.95-.31*f)+sway,y=shore*(mobile?.74-.17*sin(f*PI):.86-1.02*f)
    for(let i=-11;i<=11;i++){
      const r=i<4?round(9*Math.sqrt(1-i*i/121)):round(8.4-(i-4)*.86)
      for(let a=-r;a<=r;a++){
        const band=floor((a/(r+.6)+1)*3.5)%2
        dot(x+a,y+i,a>r*.55?(band?'#c94e50':'#e9c9a2'):band?'#f0685e':'#fff0cf')
      }
    }
    line(x-3,y+12,x-2,y+16,'#6d3c46');line(x+3,y+12,x+2,y+16,'#6d3c46')
    box(x-2,y+16,5,3,'#8a5a3c')
  }
  function birds(x,y,count,t,spread=1) {
    for(let i=0;i<count;i++){
      const row=(i+1)>>1,side=i%2?1:-1
      const a=round(x+row*7*spread),b=round(y+side*row*4*spread+sin(t*1.7+i)*1.5)
      const up=sin(t*9+i*1.3)>0,c=rgb(mixed([38,52,82],[255,255,255],.06),.85)
      dot(a,b,c)
      box(a-2,b-(up?1:0),2,1,c);box(a+1,b-(up?1:0),2,1,c)
      if(up){dot(a-3,b-2,c);dot(a+3,b-2,c)}
    }
  }
  function flight() {
    const {t,second,light,rain}=state
    if(light>.45 && rain<.3){
      const slot=floor(second/47),f=(second-slot*47)/26
      if(f<1 && chance(slot)>.3){
        birds(w*1.05-(w*1.2)*f,shore*(.26+chance(slot+9)*.3)-f*12,3+floor(chance(slot+5)*5),t)
      }
    }
    flocks=flocks.filter(f=>second-f.at<7 && second>=f.at)
    for(const f of flocks){
      const age=second-f.at
      birds(f.x-age*34,f.y-age*24+age*age*1.5,f.count,t+f.x,.6+age*.35)
    }
  }
  function streak(x,y,age,life,power=1) {
    const long=power>1?52:36
    for(let i=0;i<long;i++){
      g.globalAlpha=(1-i/long)*min(1,(1-age/life)*2)*state.stars
      dot(x+i,y-i*.45,lamp)
      if(power>1 && i<18)dot(x+i,y-i*.45+1,'#ffe0a0')
    }
    if(power>1)glow(x,y,9,'#fff2afaa')
    g.globalAlpha=1
  }
  // The slow bright one the cat goes after, about every 75 seconds at night.
  function wish(now) {
    const age=now.second%75-20
    if(now.stars<.6 || age<0 || age>3.6)return null
    const f=age/3.6
    return mobile?[w*(1.02-.9*f),shore-176+64*f,age]:[w*(1-.4*f),shore*(.14+.3*f),age]
  }
  function meteors() {
    if(!state.stars)return
    const {second}=state,slot=floor(second/11),age=second-slot*11
    if(age<1.6 && chance(slot)>.4)streak(w*(.55+.42*chance(slot+3))-age*83,h*(.03+.07*chance(slot+7))+age*37,age,1.6)
    const big=wish(state)
    if(big)streak(...big,3.6,2)
    showers=showers.filter(m=>second-m.at<1.5)
    for(const m of showers){
      const age=second-m.at
      if(age>0)streak(m.x-age*110,m.y+age*49,age,1.5)
    }
  }
  function ridges(from,to){
    for(let l=from;l<to;l++){
      let noise=0
      const tone=['#67508b','#473775','#292854','#191c43'][l]
      for(let x=-pad;x<w+pad;x++){
        noise=.94*noise+rand(3)-1
        const peak=15*sin(.041*x+l*8)+6*sin(.099*x)+noise
        const y=round(shore-(.232-l*.047)*min(shore,300)-peak)
        box(x,y,1,shore-y+15,tone)
        if(l===2 && rand(3)===0)fir(x,y+3,rand(10)+4,tone)
      }
    }
  }
  function town(){
    // The town on the far shore.
    for(let x=-pad;x<w+pad;x+=3+rand(7)){
      const y=shore-12-rand(17)
      box(x,y,9,shore-y,'#1b1c41')
      if(rand(3)===0)box(x+2,y-4,3,6,'#1b1c41')
      for(let a=0;a<5;a++) if(rand(4)){
        const at=[x+rand(7),y+rand(9)+2,rand(3)?'#ec835f':'#ffffc3']
        // Each window has its own bedtime.
        if(chance(x*31+a*7)<state.lamps)dot(...at)
      }
    }
    for(let x=-pad;x<w+pad;x+=3)fir(x,shore,rand(15)+8,'#121634')
  }
  function plume(x,y,t,phase){
    // Each puff follows the same expanding curve, drifting into the wind.
    for(let j=20;j>=0;j--){
      const age=(j+(t*.95+phase)%1)/21
      const a=round(x-age*36-age*age*48+sin(t+age*9)*age*3)
      const b=round(y-53*age+age*age*13+sin(phase+age*14+t)*age*5)
      const r=round(3+age*11+sin(19*age+phase*4)*2)
      g.globalAlpha=(1-age**2)*.83
      oval(a,b,r+1,r,rgb(state.smoke[0]))
      oval(a-2,b+2,r+2,max(2,r-1),rgb(state.smoke[1]))
    }
    g.globalAlpha=1
  }
  function stack(x,y,width){
    box(x-1,y,width+2,-y,ink)
    for(let i=y+1;i<0;i++){
      const stripe=(floor((i-y)/10)%2)===0
      box(x,i,width,1,stripe?'#a34e51':'#726482')
      box(x,i,width*.4,1,stripe?'#67344c':'#3d3555')
      box(x+width-3,i,2,1,stripe?'#ed7758':'#d08c89')
      if((i-y)%3===1)dot(x+2,i,ink)
    }
    for(let j=0;j<3;j++){
      box(x-2,y+j*21,width+4,3,ink)
      box(x-2,y+j*21,width+4,1,rim)
    }
    box(x,y-2,width,2,ink)

  }
  function beacon(x,y,t) {
    const on=sin(t*3)>-.3
    box(x,y,2,2,on?'#ff5b43':'#ab3954')
    if(on)glow(x,y,7,'#ff493db5')
  }
  function rail(x,y,len) {
    for(let i=0;i<len;i+=5)box(x+i,y-5,1,5,ink)
    box(x,y-5,len,1,ink)
    box(x,y-3,len,1,ink)
  }
  function hall(x,y,w,h,cols,rows) {
    box(x,y,w,h,ink)
    box(x+1,y+2,w-3,h-2,'#472b48')
    box(x+2,y+3,w-7,h-4,'#312540')
    box(x+w-4,y+1,3,h-1,'#814059')
    for(let j=0;j<80;j++)box(x+rand(w-6),y+rand(h-2),3,1,'#492d48')
    box(x-2,y,w+4,3,ink)
    box(x-2,y,w+4,1,'#bf6869')
    for(let i=0;i<cols;i++) {
      const a=round(x+5+i*(w-6)/cols)
      const size=floor((w-6)/cols)-3
      for(let j=0;j<rows;j++){
        const b=round(y+6+j*(h-7)/rows)
        const length=floor((h-7)/rows)-4
        const lit=rand(6)*lamps
        box(a-1,b-1,size+2,length+2,ink)
        box(a,b,size,length,lit?ember:'#454062')
        box(a,b,size,length*.62,lit?amber:'#604869')
        if(lit>1)box(a,b,size,2,lamp)
        box(a+floor(size/2),b,1,length,'#572e43')
        if(length>6)box(a,b+3,size,1,'#572e43')
        if(lit)glow(a+size/2,b+2,10,'#ff87352c')
      }
    }
  }
  function factory() {
    seed=342
    stack(-62,-99,10)
    stack(-34,-115,13)
    box(4,-104,1,37,ink)
    for(let i=0;i<3;i++)box(0,-101+i*4,9,1,ink)

    rail(-50,-74,62)
    hall(-52,-74,66,75,7,4)
    hall(-83,-51,45,52,5,3)
    for(let x=-2;x<=38;x+=20){
      for(let i=0;i<20;i++){
        box(x+i,-48-floor(i*.52),1,15+floor(i*.52),ink)
        if(i>3 && i<17)box(x+i,-46-floor(i*.52),1,2+floor(i*.52),i%4 ? (lamps?amber:'#604869'):'#853b4c')
      }
      line(x,-48,x+19,-58,'#ee816a')
    }
    hall(-4,-43,65,45,7,3)
    // Illuminated branch sign.
    box(-39,-69,39,39,ink)
    box(-38,-68,37,37,'#ff8050')
    box(-37,-67,35,35,'#4e283e')
    box(-35,-65,31,31,'#211836')
    const light=lamp
    if(lamps)glow(-19,-49,30,'#ff7c3866')
    {
      box(-28,-57,3,17,light)
      box(-13,-56,3,6,light)
      line(-11,-51,-15,-47,light)
      line(-12,-51,-16,-47,light)
      line(-13,-51,-17,-47,light)
      box(-26,-49,12,3,light)
      for(const [x,y] of [[-27,-57],[-27,-41],[-12,-57]]){
        oval(x,y,4,4,light)
        oval(x,y,2,2,'#a14b46')
      }
    }
    rail(-55,-25,61)
    hall(-56,-25,64,27,7,1)
    for(let i=0;i<2;i++){
      const x=66+i*6
      box(x,-29,4,31,ink);box(x,-29,1,31,rim)
      box(58,-29-i*6,13+6*i,4,ink);box(58,-29-i*6,13+6*i,1,rim)
      box(x,-29-i*6,4,9,ink)
    }
    // Water tower, diagonal braces and catwalk.
    for (let x of [77,96])box(x,-57,2,58,ink)
    for(let j=-52;j<-7;j+=20){line(77,j,96,j+20,ink);line(96,j,77,j+20,ink)}
    box(74,-79,27,25,ink);box(76,-78,23,21,'#482f50')
    for(let j=0;j<6;j++)box(78+j*4,-78,1,21,'#7c475e')
    for(let j=0;j<3;j++)box(73,-78+j*10,29,2,ink)
    for(let i=0;i<10;i++)box(87-1.6*i,-89+i,i*3.2+1,1,ink)
    line(87,-89,102,-80,'#ef8761')
    rail(71,-51,34);box(71,-51,34,2,ink)

    for(let i=0;i<36;i++)fir(-103+rand(227),5,rand(17)+5,bush)
    box(-113,-3,242,8,bush)
    if(lamps)for(let i=0;i<49;i++)box(-94+rand(195),-5+rand(7),1+rand(4),1,rand(3)?'#ef6244':lamp)
  }
  function train(t) {
    const top=shore-7, end=center-65
    for(let x=-pad;x<end;x+=26) {
      box(x,top,3,10,ink)
      line(x,top,x+12,top+9,ink)
      line(x+2,top+9,x+14,top,ink)
    }
    box(-pad,top,end+pad+4,2,ink)
    box(-pad,top,end+pad+4,1,'#905577')
    // Every screen sees the train leave and arrive together, whatever its width.
    const trip=(t%72)/60
    if(trip>1)return
    const front=round(trip*(end+175)-50)
    g.save()
    g.beginPath();g.rect(-pad,top-22,end+pad,23);g.clip()
    for(let i=0;i<4;i++){
      const x=front-i*37-36
      box(x,top-10,36,10,ink)
      box(x+1,top-9,34,6,'#b14b44')
      box(x+1,top-3,34,1,'#ff9750')
      for(let a=2;a<34;a+=5){
        box(x+a,top-8,4,4,'#4b2c49')
        box(x+a,top-8,3,3,state.lit[0]||state.lit[1]<1?'#604869':rand(3)?lamp:amber)
      }
      box(x+4,top-11,28,1,'#7b5460')
    }
    if(state.light<.7)glow(front,top-5,15,'#ffe599bd')
    box(front-1,top-6,2,2,lamp)
    g.restore()
  }
  function trees(){
    seed=854
    const edge=shore+4
    // Pine silhouettes and power lines on the near bank.
    for(let i=0;i<51;i++){
      const k=rand(mobile?18:97),x=i%2?w-k:k
      const y=edge+13+floor(k*.72)
      box(x-9,y,20,h,near)
      fir(x,y,rand(39)+max(12,(mobile?58:83)-k),'#0a1027')
    }
    // Narrow screens have no room for the slope above, so slant the bank itself.
    if(mobile)for(let y=edge+13;y<h+pad;y++){
      const reach=20+(y-edge-13)*.3+sin(y*.7)*1.5+rand(3)
      box(-pad,y,pad+reach,1,near);box(w-reach,y,pad+reach,1,near)
    }
    for(let i=0;i<pad;i+=3) {
      for(const x of [-i,w+i]) {
        box(x-3,edge,8,h,near)
        fir(x,edge+12,rand(42)+56,'#0a1027')
      }
    }
    for(let n=0;n<2;n++){
      const start=9,stop=round(w*.23)
      const y=edge-64+n*4
      for(let x=-pad;x<stop;x++){
        const a=(x-start)/(stop-start)
        dot(x,y+a*34+sin(a*PI)*9,'#10112a')
      }
      box(stop-1,edge-36,2,38,ink)
      box(stop-4,edge-30+n*4,9,1,ink)
      box(start-1,edge-70,3,95,ink)
      box(start-6,y,13,2,ink)
    }
  }
  // A shy neighbor, on some nights. It ducks when someone clicks on it.
  const neck=['..oooo....','.ogggoo...','oggeggo...','ogggggo...','.oogggo...','...oggo...','...oggo...','...ogggo..','...oggggo.','..ogggggo.']
  const lair=()=>[center-(mobile?66:146),shore+(mobile?34:27)]
  function swimmer(dy) {
    const {second,t}=state,[x,base]=lair(),y=base+dy
    const gone=second-ducked
    const up=state.swimmer*(gone<0||gone>14?1:gone<9?max(0,1-gone*5):(gone-9)/5)
    if(up<=0)return
    const turned=sin(t*.35)>.3
    g.save()
    g.beginPath();g.rect(x-30,y-30,60,30);g.clip()
    const sink=round((1-up)*13+sin(t*1.6)*.8)
    neck.forEach((row,j)=>[...row].forEach((c,i)=>{
      if(c==='.')return
      const blink=c==='e' && t%5>.18
      dot(x+(turned?i-5:4-i),y-10+j+sink,blink?lamp:c==='o'?'#236a70':'#56c4a4')
    }))
    for(const [a,r] of [[12,5],[21,4]]){
      const side=turned?-a:a
      oval(x+side,y+sink+1,r+1,r,'#236a70');oval(x+side,y+sink+2,r,r-1,'#56c4a4')
    }
    g.restore()
    g.globalAlpha=.5*up
    for(let i=0;i<3;i++)box(x-12-i*5+sin(t*1.2+i)*2,y+i*2,24+i*10,1,rgb(state.glint))
    g.globalAlpha=1
  }
  // Paper lanterns after dark, balloons by day.
  function send(dx,dy) {
    if(party===null)return
    const age=state.second-party
    if(age<0 || age>15){if(age>15)party=null;return}
    g.save();g.translate(center+dx,shore+dy)
    for(let i=0;i<9;i++){
      const t=age-i*.42
      if(t<=0)continue
      const x=-78+chance(i+40)*150+sin(t*.9+i*2)*4-t*1.6,y=-46-t*(9+chance(i+60)*5)
      g.globalAlpha=min(1,t*2,max(0,(13-t)/3))
      if(state.light<.45){
        glow(x,y,12,'#ffa94a66')
        box(x-2,y-3,5,5,'#ffb455');box(x-1,y-1,3,3,lamp);box(x-1,y+2,3,1,'#d8643f')
      }else{
        const c=['#ff7468','#ffd27a','#7fe0b4','#b8a2ff'][i%4]
        oval(x,y,3,4,c);dot(x-1,y-2,'#ffffff')
        for(let j=5;j<11;j++)dot(x+sin(j+t*3)*.8,y+j,'#ffffffb0')
      }
    }
    g.restore();g.globalAlpha=1
  }
  // The depth and movement share one coordinate system with the rooftop mascots.
  // work is [left stack, right stack], each 0 when idle and 1 with a bug in it.
  function draw(now,x,y,work=[0,0],nap=false) {
    if(!w)return
    state=now
    repaint(false)
    const {t}=state
    const put=(surface,dx,dy)=>g.drawImage(surface,round(dx)-pad,round(dy)-pad)
    const dx=round(-x*8),dy=round(-y*4)
    seed=7535
    g.save()
    g.translate(round(2*x),round(y))
    heavens()
    for(let j=0;j<56;j++){
      const x=rand(w),y=rand(shore*.55)
      if (!state.stars || y<45 || (mobile ? y<shore*.51 : x<w*.48))continue
      const power=sin(t*2+x+y)
      if(power>.2){
        const size=power>.92?2:1
        g.globalAlpha=state.stars
        box(x-size,y,2*size+1,1,'#93a3dd')
        box(x,y-size,1,2*size+1,'#b2befe')
        dot(x,y,'#fffde7')
      }
    }
    g.globalAlpha=1
    meteors()
    flight()
    g.restore()
    put(peaks,-x*2,-y)
    put(village,-x*4,-y*2)
    g.save()
    g.translate(dx,dy)
    train(t)
    g.translate(center,shore)
    plume(-28,-116,t,.6)
    plume(-57,-101,t,0)
    g.restore()
    const [from,to]=state.lit
    if(from>0 || to<1)put(unlit,dx,dy)
    if(to>from){
      g.save()
      g.beginPath()
      const a=round(center+dx-113+from*242),b=round(center+dx-113+to*242)
      g.rect(from?a:-pad,0,(to<1?b:w+pad)-(from?a:-pad),h)
      g.clip()
      put(building,dx,dy)
      g.restore()
    }
    g.save()
    g.translate(center+dx,shore+dy)
    beacon(-53,-102,t+1)
    beacon(-22,-118,t)
    beacon(4,-105,t+2)
    beacon(87,-90,t)
    // Lights flare and sparks climb the stack while it works on a bug.
    for(const [i,heat] of work.entries()){
      if(!heat)continue
      const [a,b]=i?[-27.5,-117]:[-57,-101]
      const flicker=.75+.25*sin(t*31+i*2)
      g.globalAlpha=heat*flicker
      glow(a,b,20,'#ffb45599')
      glow(i?28:-28,i?-24:-46,52,'#ff9a4570')
      box(a-3,b-1,7,2,lamp)
      for(let j=0;j<7;j++){
        const age=(t*1.5+j/7)%1
        g.globalAlpha=heat*(1-age)
        box(a+sin(j*5+age*6)*(2+age*5),b-age*26,1,1,j%2?amber:lamp)
      }
      g.globalAlpha=1
    }
    if(nap)for(let i=0;i<3;i++){
      const f=(t*.28+i/3)%1,a=round(45+f*9+sin(f*9)*2),b=round(-73-f*17),n=3+floor(f*3)
      g.globalAlpha=min(1,f*5,(1-f)*3)
      box(a,b,n,1,'#1d3c70');box(a,b+n-1,n,1,'#1d3c70')
      for(let j=1;j<n-1;j++)dot(a+n-1-j,b+j,'#1d3c70')
    }
    g.globalAlpha=1
    g.restore()
    send(dx,dy)
    // Ripple the actual train, building, windows, sparks and skyline.
    const edge=shore+4+dy
    reflection.drawImage(canvas,0,0)
    box(0,edge,w,h-edge,rgb(state.water))
    for(let j=0;j<h-edge;j++){
      const drift=round((1+j*.055)*(sin(j*.52+t*2.1)+sin(j*3+t*.6)+.6*cos(j*7.2-t*2)))
      const sy=max(0,edge-1-floor(j*1.52)-rand(3))
      g.globalAlpha=.82-.53*j/(h-edge)
      g.drawImage(water,0,sy,w,1,drift,edge+j,w,1)
    }
    g.globalAlpha=1
    const glint=rgb(state.glint),shining=to-from>.5
    for(let i=0;i<w;i++){
      const x=rand(w),y=rand(h-edge),lit=abs(x-center)<101 && rand(5)===0 && shining
      g.globalAlpha=.32+.26*sin(t*2+x)
      box(x+sin(t+y)*3,edge+y,1+rand(12),1,lit?amber:glint)
    }
    g.globalAlpha=1
    if(state.swimmer)swimmer(dy)
    if(state.mist)for(let i=0;i<16;i++){
      const speed=.8+chance(i+300)*1.6,len=50+chance(i+320)*90
      const x=(chance(i+340)*w+t*speed)%(w+len*2)-len,y=edge-9+chance(i+360)*30
      g.globalAlpha=state.mist*(.1+.05*sin(t*.3+i))
      box(x,y,len,2,'#fff3ea');box(x+len*.16,y-2,len*.6,2,'#fff3ea');box(x+len*.1,y+2,len*.7,1,'#fff3ea')
    }
    g.globalAlpha=1
    put(bank,-x*22,-y*11)
    if(state.rain){
      const drop=rgb(state.glint)
      for(let i=0;i<w*.4;i++){
        const speed=230+chance(i)*90,fall=(chance(i+700)*h+t*speed)%(h+20)-10
        const a=(chance(i+1400)*(w+60)-fall*.16+60)%(w+60)-10
        g.globalAlpha=state.rain*(.16+.24*chance(i+90))
        for(let j=0;j<6;j++)dot(a-j*.16,fall+j,drop)
      }
      for(let i=0;i<40;i++){
        const k=floor(t*2.2+chance(i)*9),age=t*2.2+chance(i)*9-k
        g.globalAlpha=state.rain*(1-age)*.6
        box(chance(k*41+i)*w-age*4,edge+4+chance(k*17+i)*(h-edge),2+age*8,1,drop)
      }
      g.globalAlpha=1
    }
    if(!state.stars)return
    g.save();g.translate(-x*29,-y*13)
    for(let i=0;i<42;i++){
      const x=rand(w)+sin(t*.65+i)*6, y=edge+rand(64)+cos(t*.8+i)*5-14
      g.globalAlpha=(.55+.43*sin(t*1.7+i*9))*state.stars
      glow(x,y,4,'#f9e86866')
      dot(x,y,lamp)
    }
    g.restore()
  }
  // The sky answers a click on the moon or the sun. Everything else is a bug.
  function poke(fx,fy) {
    const x=fx*w,y=fy*h,{second}=state
    if(state.swimmer>.5){
      const [a,b]=lair()
      if(abs(x-a)<24 && abs(y-b+6)<16){ducked=second;return true}
    }
    for(const [name,a,b,r] of bodies){
      if(Math.hypot(x-a,y-b)>r+4)continue
      if(name==='moon')for(let i=0;i<9;i++)showers.push({at:second+i*.23+chance(i)*.2,x:w*(.6+.45*chance(second+i|0)),y:shore*(.02+.3*chance((second|0)*3+i))})
      else for(let i=0;i<3;i++)flocks.push({at:second+i*.3,x:center+90-i*70,y:shore-30-i*8,count:5+i*2})
      return true
    }
    return false
  }
  // Factory-relative pixels to a fraction of the screen.
  function spot(a,b,x,y) {
    return [(center+a-round(x*8))/w,(shore+b-round(y*4))/h]
  }
  const perch=(index,x,y)=>index?spot(32,-71,x,y):spot(-73,-67,x,y)
  const chimney=(index,x,y)=>index?spot(-27.5,-117,x,y):spot(-57,-101,x,y)
  function star(now) {
    const at=w?wish(now):null
    return at && [at[0]/w,at[1]/h]
  }
  return {draw,resize,perch,chimney,spot,star,poke,celebrate(second){party=second}}
}
