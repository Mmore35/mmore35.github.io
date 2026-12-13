// The valley is drawn on a small pixel grid. Cache the distant landscape, then
// reflect the moving foreground into the lake one scanline at a time.
function createValley(canvas) {
  const ctx = canvas.getContext('2d', {alpha:false})
  const layer = document.createElement('canvas')
  const water = document.createElement('canvas')
  const reflection = water.getContext('2d')
  const {max,min,sin,cos,round,abs,floor,PI} = Math
  let g, w, h, shore, center, mobile, seed
  const cached = () => document.createElement('canvas')
  const peaks = cached(), village = cached(), bank = cached(), building = cached()
  const pad = 32
  function paint(surface, draw) {
    surface.width = w+pad*2
    surface.height = h+pad*2
    g=surface.getContext('2d')
    g.translate(pad,pad)
    draw()
  }
  const ink = '#0d102a', rim = '#855677'
  const lamp = '#fff2af', amber = '#ffb455', ember = '#ff6542'
  const rand = n => floor((seed = seed*16807 % 2147483647) / 2147483647 * n)
  const mix = (a,b,t) => 'rgb('+[16,8,0].map(n=>round(((a>>n)&255)*(1-t)+((b>>n)&255)*t)).join(',')+')'
  function box(x,y,width,height,c) {
    g.fillStyle=c
    g.fillRect(round(x),round(y),round(width),round(height))
  }
  function dot(x,y,c) { box(x,y,1,1,c) }
  function line(x,y,x2,y2,c) {
    const n = max(1,round(max(abs(x2-x),abs(y2))))
    g.fillStyle = c
    for (let i=0;i<=n;i++) g.fillRect(round(x+(x2-x)*i/n), round(y+(y2-y)*i/n),1,1)
  }
  function oval(x,y,r,v,c) {
    g.fillStyle=c
    for (let i=-v;i<=v;i++) {
      const length=round(r*Math.sqrt(1-i*i/v/v))
      g.fillRect(round(x)-length, round(y)+i, length*2+1, 1)
    }
  }
  function glow(x,y,r,c) {
    const gradient = g.createRadialGradient(x,y,0,x,y,r)
    gradient.addColorStop(0,c)
    gradient.addColorStop(1,'transparent')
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
  function resize() {
    const {clientWidth:width,clientHeight:height}=canvas
    if (!width || !height) return
    mobile=width<=680
    // Keep the building large enough to read on a narrow phone.
    const pixel=mobile? min(width/242,height/462):min(width/560,height/336)
    w=canvas.width=water.width=round(width/pixel)
    h=canvas.height=water.height=round(height/pixel)
    center=round(w*(mobile?.565:.735))
    shore=round(h*(mobile?.757:.743))
    paint(layer,sky)
    paint(peaks,()=>ridges(0,2))
    paint(village,()=>{ridges(2,4);town()})
    paint(building,()=>{g.translate(center,shore);factory()})
    paint(bank,trees)
    g=ctx
    ctx.imageSmoothingEnabled=false
  }
  function moon(x,y,r) {
    glow(x,y,r*3,'#ffe4cd45')
    glow(x,y,r*1.5,'#ffd89640')
    for(let a=-r;a<=r;a++) for(let b=-r;b<=r;b++) {
      if (a*a+b*b>r*r || (a-r*.42)**2+(b+r*.29)**2<(r*.94)**2) continue
      const spot=(a+r*.55)**2+(b-r*.4)**2<r*r*.032 || (a+r*.17)**2+(b-r*.72)**2<r*r*.015
      dot(x+a,y+b,spot?'#ffce86':b>r*.63?'#ffdd94':'#fff5c6')
    }
  }
  function sky() {
    seed=35287
    const gradient = g.createLinearGradient(0,0,0,shore)
    for (const [y,tone] of [[0,'#090d2c'],[.31,'#1a205a'],[.54,'#3b3983'],[.71,'#975690'],[.82,'#ff9275'],[1,'#f87873']]) {
      gradient.addColorStop(y,tone)
    }
    box(-pad,-pad,w+pad*2,h+pad*2,gradient)
    g.globalAlpha=1
    for(let i=0;i<w*2.4;i++){
      const x=rand(w),y=rand(shore*.72)
      dot(x,y,['#b0abd2','#766caa','#545aa4','#eee8ff','#ada1dd'][rand(5)])
    }
    // Aurora over the mountains.
    for(let x=-pad;x<w+pad;x++){
      const y=round(shore*(.36+.11*sin(x*.013)+.043*cos(x*.039)))
      const grad = g.createLinearGradient(0,y-72,0,y+16)
      grad.addColorStop(0,'#4aead800')
      grad.addColorStop(.8,'#5edeff30')
      grad.addColorStop(1,'#5de3ff00')
      g.globalAlpha=(.36+.5*sin(x*.023)**2+rand(18)/100)
      box(x,y-72,1,88,grad)
    }
    g.globalAlpha=1
    moon(round(w*(mobile?.83:.845)), mobile?shore-146:shore*.265, mobile?15:22)
    // Long banks of clouds with sunlit undersides.
    for(let i=0;i<33;i++){
      let x=rand(w+80)-40,y=round(shore*(.44+rand(32)/100))
      const tone=(y/shore-.44)*2.7
      const color=mix(0x3c377c,0xe88392,tone)
      const edge=mix(0x6358ac,0xffb18b,tone)
      g.globalAlpha=.65
      for(let j=0;j<5;j++){
        const a=x+rand(68), b=y-rand(8), len=12+rand(40)
        box(a,b,len,3,color)
        box(a+4,b-2,len/2,3,color)
        box(a,b+3,len-3,1,edge)
      }
    }
    g.globalAlpha=1
    // Preserve readable space for the intro.
    const shade=mobile?g.createLinearGradient(0,0,0,shore):g.createLinearGradient(0,0,w,0)
    shade.addColorStop(0,'#0c1038b8')
    shade.addColorStop(mobile?.39:.33,'#11143fab')
    shade.addColorStop(mobile?.66:.63,'#19153800')
    box(-pad,-pad,w+pad*2,h+pad*2,shade)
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
      for(let a=0;a<5;a++) if(rand(4))dot(x+rand(7),y+rand(9)+2,rand(3)?'#ec835f':'#ffffc3')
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
      oval(a,b,r+1,r,'#8872b8')
      oval(a-2,b+2,r+2,max(2,r-1),'#625994')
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
        const lit=rand(6)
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
        if(i>3 && i<17)box(x+i,-46-floor(i*.52),1,2+floor(i*.52),i%4 ? amber:'#853b4c')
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
    glow(-19,-49,30,'#ff7c3866')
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

    for(let i=0;i<36;i++)fir(-103+rand(227),5,rand(17)+5,ink)
    box(-113,-3,242,8,ink)
    for(let i=0;i<49;i++)box(-94+rand(195),-5+rand(7),1+rand(4),1,rand(3)?'#ef6244':lamp)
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
    const front=round((t*(mobile?14:9)+end*(mobile?.90:.55)+38)%(end+175)-50)
    g.save()
    g.beginPath();g.rect(-pad,top-22,end+pad,23);g.clip()
    for(let i=0;i<4;i++){
      const x=front-i*37-36
      box(x,top-10,36,10,ink)
      box(x+1,top-9,34,6,'#b14b44')
      box(x+1,top-3,34,1,'#ff9750')
      for(let a=2;a<34;a+=5){
        box(x+a,top-8,4,4,'#4b2c49')
        box(x+a,top-8,3,3,rand(3)?lamp:amber)
      }
      box(x+4,top-11,28,1,'#7b5460')
    }
    glow(front,top-5,15,'#ffe599bd')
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
      box(x-9,y,20,h,ink)
      fir(x,y,rand(39)+max(12,(mobile?58:83)-k),'#0a1027')
    }
    for(let i=0;i<pad;i+=3) {
      for(const x of [-i,w+i]) {
        box(x-3,edge,8,h,ink)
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
  // The depth and movement share one coordinate system with the rooftop mascots.
  function draw(t,x,y) {
    if(!w)return
    const put=(surface,dx,dy)=>g.drawImage(surface,round(dx)-pad,round(dy)-pad)
    const dx=round(-x*8),dy=round(-y*4)
    seed=7535
    put(layer,2*x,y)
    g.save()
    g.translate(round(2*x),round(y))
    for(let j=0;j<56;j++){
      const x=rand(w),y=rand(shore*.55)
      if (y<45 || (mobile ? y<shore*.51 : x<w*.48))continue
      const power=sin(t*2+x+y)
      if(power>.2){
        const size=power>.92?2:1
        box(x-size,y,2*size+1,1,'#93a3dd')
        box(x,y-size,1,2*size+1,'#b2befe')
        dot(x,y,'#fffde7')
      }
    }
    const streak=t%9
    if(streak<1.8){
      const x=w*.73-streak*83,y=h*.055+streak*37
      for(let i=0;i<36;i++){
        g.globalAlpha=(1-i/36)*(1-streak/1.8)
        dot(x+i,y-i*.45,lamp)
      }
    }
    g.globalAlpha=1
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
    put(building,dx,dy)
    g.save()
    g.translate(center+dx,shore+dy)
    beacon(-53,-102,t+1)
    beacon(-22,-118,t)
    beacon(4,-105,t+2)
    beacon(87,-90,t)
    g.restore()
    // Ripple the actual train, building, windows, sparks and skyline.
    const edge=shore+4+dy
    reflection.drawImage(canvas,0,0)
    box(0,edge,w,h-edge,'#151535')
    for(let j=0;j<h-edge;j++){
      const drift=round((1+j*.055)*(sin(j*.52+t*2.1)+sin(j*3+t*.6)+.6*cos(j*7.2-t*2)))
      const sy=max(0,edge-1-floor(j*1.52)-rand(3))
      g.globalAlpha=.82-.53*j/(h-edge)
      g.drawImage(water,0,sy,w,1,drift,edge+j,w,1)
    }
    g.globalAlpha=1
    for(let i=0;i<w;i++){
      const x=rand(w),y=rand(h-edge),lit=abs(x-center)<101 && rand(5)===0
      g.globalAlpha=.32+.26*sin(t*2+x)
      box(x+sin(t+y)*3,edge+y,1+rand(12),1,lit?amber:'#8276bd')
    }
    g.globalAlpha=1
    put(bank,-x*22,-y*11)
    g.save();g.translate(-x*29,-y*13)
    for(let i=0;i<42;i++){
      const x=rand(w)+sin(t*.65+i)*6, y=edge+rand(64)+cos(t*.8+i)*5-14
      g.globalAlpha=.55+.43*sin(t*1.7+i*9)
      glow(x,y,4,'#f9e86866')
      dot(x,y,lamp)
    }
    g.restore()
  }
  function perch(index,x,y) {
    const px=center+(index?32:-73)-round(x*8)
    const py=shore+(index?-71:-67)-round(y*4)
    return [px/w,py/h]
  }
  return {draw,resize,perch}
}
