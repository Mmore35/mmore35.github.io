// One day in the valley lasts an hour and is read from UTC, so everyone looking
// at the page sees the same light, weather, train and visitors at the same time.
// Add ?minute=41 to the address to start from another part of the day. The
// weather and visitors change by the hour: 101 and 161 show the next two.
function createDay() {
  const {floor,max,min,PI,sin} = Math
  const rgb=hex=>[16,8,0].map(n=>(parseInt(hex.slice(1),16)>>n)&255)
  const colors=list=>list.split(' ').map(rgb)
  // sky runs from the zenith to the horizon. cloud is [high, low, high edge, low
  // edge]. light lifts the painted colors from night to day, warm tints them.
  const looks={
    night:{
      sky:'#060a24 #111a4c #243074 #41478c #6a6aa6 #7c76ac',cloud:'#272a62 #4b4f8c #3d4388 #7b7fbb',
      water:'#101431',glint:'#7f8ad0',smoke:'#7a72b2 #524f8c',shade:'#0b1035',warm:'#5060c0',
      tint:.04,light:0,stars:1,aurora:1,lamps:.6,mist:0,veil:.7
    },
    // The valley's original palette.
    dusk:{
      sky:'#090d2c #1a205a #3b3983 #975690 #ff9275 #f87873',cloud:'#3c377c #e88392 #6358ac #ffb18b',
      water:'#151535',glint:'#8276bd',smoke:'#8872b8 #625994',shade:'#0c1038',warm:'#ff7a70',
      tint:0,light:0,stars:.95,aurora:.8,lamps:1,mist:0,veil:.7
    },
    dawn:{
      sky:'#141a4c #2f3680 #6756a0 #b975a6 #f4a596 #ffc7a0',cloud:'#4d4a92 #e893a4 #7f70bb #ffc4a8',
      water:'#23264f',glint:'#c79acb',smoke:'#a58dc4 #7a6ba6',shade:'#10173f',warm:'#ff8f8a',
      tint:.12,light:.16,stars:.45,aurora:.2,lamps:.6,mist:.7,veil:.66
    },
    sunrise:{
      sky:'#2c4a8c #5169ae #9287c2 #e8a5ad #ffcd9a #ffe6b0',cloud:'#a18fc6 #ffc0a8 #d3b2d6 #ffe7bf',
      water:'#4d5c8e',glint:'#ffe0bd',smoke:'#f0c3c2 #b99bbd',shade:'#152650',warm:'#ff9d7c',
      tint:.2,light:.55,stars:0,aurora:0,lamps:.2,mist:1,veil:.6
    },
    morning:{
      sky:'#2767ae #3f82c4 #69a5d8 #a0cbe4 #d5e4de #f6ebcd',cloud:'#e6eff5 #fff3e0 #ffffff #d5dfe8',
      water:'#3a7fa3',glint:'#e3f8ff',smoke:'#f6f1f0 #c8d2e0',shade:'#123560',warm:'#ffd9a0',
      tint:.08,light:.93,stars:0,aurora:0,lamps:0,mist:.25,veil:.66
    },
    noon:{
      sky:'#1d61b3 #3480cb #5aa3dd #8bc4ea #b9dfee #d9f0ee',cloud:'#eef6fa #ffffff #ffffff #c3d9e8',
      water:'#2f82ab',glint:'#e6fbff',smoke:'#f7f7f8 #c9d6e4',shade:'#0f3866',warm:'#ffffff',
      tint:0,light:1,stars:0,aurora:0,lamps:0,mist:0,veil:.67
    },
    golden:{
      sky:'#2a5c9e #4a7bb2 #8a9fc0 #d9b59f #ffc57d #ffb768',cloud:'#c9b9c6 #ffd19a #f4d9c0 #ffb273',
      water:'#4a6f92',glint:'#ffe2a6',smoke:'#f7d9bd #bfa3ad',shade:'#16305c',warm:'#ff9a45',
      tint:.2,light:.86,stars:0,aurora:0,lamps:.1,mist:0,veil:.64
    },
    sunset:{
      sky:'#1d2461 #443886 #914d94 #e4627f #ff8a58 #ffb65b',cloud:'#6c4a92 #ff7f78 #a866a4 #ffc27a',
      water:'#33305f',glint:'#ff9f7a',smoke:'#c987a8 #83629a',shade:'#121646',warm:'#f0586a',
      tint:.18,light:.42,stars:.2,aurora:0,lamps:.55,mist:0,veil:.66
    }
  }
  for(const look of Object.values(looks)){
    for(const key of ['sky','cloud','smoke'])look[key]=colors(look[key])
    for(const key of ['water','glint','shade','warm'])look[key]=rgb(look[key])
  }
  const plan=[[1,'night'],[12.5,'night'],[16,'dawn'],[18.5,'sunrise'],[22,'morning'],[27,'noon'],
    [34,'noon'],[38.5,'golden'],[41.5,'sunset'],[44.5,'dusk'],[50,'dusk'],[54,'night'],[61,'night']]
  const storm={sky:colors('#3d5878 #4c6985 #63809a #829bad #a0b4bf #b2c2c8'),cloud:colors('#71859a #92a5b4 #8fa2b3 #67798d'),
    water:rgb('#3c6079'),glint:rgb('#c2d6e0')}
  const blend=(a,b,t)=>typeof a==='number'?a+(b-a)*t:a.map((v,i)=>blend(v,b[i],t))
  const ease=t=>t*t*(3-2*t)
  const ramp=(x,a,b)=>max(0,min(1,(x-a)/(b-a)))
  const swell=(x,a,b,edge)=>ease(ramp(x,a,a+edge))*ease(ramp(x,b,b-edge))
  // Integer arithmetic gives every browser the same answer.
  function chance(n){
    n=Math.imul(n^n>>>16,0x45d9f3b);n=Math.imul(n^n>>>16,0x45d9f3b)
    return ((n^n>>>16)>>>0)/4294967296
  }
  function look(minute){
    if(minute<1)minute+=60
    const i=plan.findIndex(([at])=>at>minute)
    const [from,a]=plan[i-1],[to,b]=plan[i],t=ease((minute-from)/(to-from)),result={}
    for(const key in looks[a])result[key]=a===b?looks[a][key]:blend(looks[a][key],looks[b][key],t)
    return result
  }
  const wanted=new URLSearchParams(location.search).get('minute')
  const cycle=24*3600000
  let skip=wanted!==null && Number.isFinite(+wanted)?((+wanted*60000-Date.now())%cycle+cycle)%cycle:0
  // The lights take a quarter of a minute to cross the factory.
  const dusk=43.4,dawn=19.4,sweep=.25
  function read(){
    const ms=Date.now()+skip,total=ms/60000
    const minute=total%60,index=floor(total/60)
    const visitor=(index+floor(index/24))%3
    // A night keeps one number even though midnight falls inside it.
    const night=floor((total-30)/60),guest=(night+floor(night/24)+1)%3
    const state={t:ms/1000%86400,second:ms/1000,minute,index,night,...look(minute)}
    // Every third day brings a short shower, then a rainbow.
    state.rain=visitor===1?swell(minute,26,29.6,.7):0
    state.rainbow=visitor===1?swell(minute,28.9,33.5,.8):0
    state.balloon=visitor===0?ramp(minute,20.5,36.5):0
    state.comet=guest===0?swell(minute<30?minute+60:minute,52,72,2):0
    state.swimmer=guest===1?swell(minute,55,56.6,.12):0
    if(guest===2 && state.aurora>.8)state.aurora=1.35
    for(const key in storm)if(state.rain)state[key]=blend(state[key],storm[key],state.rain*.85)
    // Lights sweep on at dusk and off after sunrise. The ghost flies the round.
    const evening=ramp(minute,dusk,dusk+sweep),morning=ramp(minute,dawn,dawn+sweep)
    state.lit=minute>30?[0,evening]:[morning,1]
    state.round=evening>0&&evening<1?evening:morning>0&&morning<1?morning:null
    state.early=(minute>dusk-.06&&minute<=dusk)||(minute>dawn-.06&&minute<=dawn)
    // Sun and moon arcs, as [progress, height].
    const arc=f=>f>0&&f<1?[f,sin(f*PI)**.62]:null
    state.sun=arc((minute-16.6)/(43-16.6))
    state.moon=arc(((minute<30?minute+60:minute)-41.2)/(77-41.2))
    return state
  }
  return {read,chance,shift(minute){skip=((minute*60000-Date.now())%cycle+cycle)%cycle}}
}
