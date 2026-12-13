// An original 16-bar lullaby in 6/8. The tiny pauses between phrases matter.
function createLullaby(button) {
  const bars = [
    // bass, fifth, inner voice, then [eighth note, melody pitch] pairs
    [48,55,64, [0,76],[2,79],[3,81],[5,79]],
    [47,55,62, [0,74],[3,71]],
    [45,52,60, [0,72],[2,74],[3,76],[5,79]],
    [43,55,64, [0,76]],
    [41,48,57, [0,69],[2,72],[3,76],[5,74]],
    [40,48,55, [0,72],[3,67]],
    [41,48,57, [0,69],[2,72],[3,74],[4,76]],
    [43,50,59, [0,74],[4,67]],
    [48,55,64, [0,76],[2,79],[3,84],[5,83]],
    [47,55,62, [0,79],[3,74]],
    [45,52,60, [0,76],[2,79],[3,81],[4,84]],
    [43,52,59, [0,79]],
    [41,48,57, [0,77],[2,76],[3,72],[5,69]],
    [43,50,59, [0,74],[3,71],[5,67]],
    [48,55,64, [0,72],[3,67]],
    [48,55,64, [0,72]]
  ]
  const beat=.388
  let audio, master, room, timer, nextBar=0, index=0, enabled=false, visible=true
  function init() {
    audio=new AudioContext()
    master=audio.createGain()
    master.gain.value=0
    master.connect(audio.destination)
    // Low, diffuse stereo reflections, with no external sound samples.
    room=audio.createConvolver()
    const tail=audio.createBuffer(2,Math.floor(audio.sampleRate*2.7),audio.sampleRate)
    let seed=57
    for(let c=0;c<2;c++){
      const data=tail.getChannelData(c)
      let low=0
      for(let i=0;i<data.length;i++) {
        seed=seed*16807%2147483647
        low=low*.71+(.5-seed/2147483647)*.29
        data[i]=low*(1-i/data.length)**3
      }
    }
    room.buffer=tail
    const amount=audio.createGain()
    amount.gain.value=.19
    room.connect(amount).connect(master)
  }
  function key(pitch,time,level,duration,soft=false) {
    const frequency=440*2**((pitch-69)/12)
    const pan=audio.createStereoPanner()
    pan.pan.value=(pitch-63)/98
    pan.connect(master)
    pan.connect(room)
    for (const [partial,volume,length] of [[1,1,1],[2,.15,.6],[3.01,.04,.26]]) {
      const tone=audio.createOscillator(), envelope=audio.createGain()
      tone.frequency.value=frequency*partial
      const attack=soft ? .11 : .038
      envelope.gain.setValueAtTime(0,time)
      envelope.gain.linearRampToValueAtTime(level*volume,time+attack)
      envelope.gain.exponentialRampToValueAtTime(.00001,time+duration*length)
      tone.connect(envelope).connect(pan)
      tone.start(time)
      tone.stop(time+duration*length+.03)
    }
  }
  function schedule(){
    if(nextBar<audio.currentTime)nextBar=audio.currentTime+.05
    if(nextBar>audio.currentTime+.32)return
    const [bass,fifth,third,...phrase]=bars[index]
    key(bass,nextBar,.067,5.1,true)
    key(fifth,nextBar+beat*1.08,.033,3.3,true)
    key(third,nextBar+beat*2.04,.032,3.4,true)
    if(index!==15)key(fifth,nextBar+beat*4,.023,3.4,true)
    for(const [n,pitch] of phrase) {
      key(pitch,nextBar+n*beat+.024+(n%3)*.012,n===0?.065:.049,3.7)
    }
    nextBar+=beat*(index===15?7.5:6)
    index=(index+1)%bars.length
  }
  function sync() {
    if(!audio)return
    clearInterval(timer)
    const on=enabled && visible
    if(on)audio.resume()
    const time=audio.currentTime
    master.gain.cancelScheduledValues(time)
    master.gain.setTargetAtTime(on ? .78 : 0,time,on ? .12 : .045)
    if(on) {
      schedule()
      timer=setInterval(schedule,110)
    } else {
      timer=setTimeout(()=>audio.suspend(),270)
    }
  }
  if(!window.AudioContext)button.hidden=true
  button.onclick=()=>{
    if(!audio)init()
    enabled=!enabled
    button.setAttribute('aria-pressed',String(enabled))
    button.title=enabled?'Mute lullaby':'Play lullaby'
    button.setAttribute('aria-label',button.title)
    sync()
  }
  return {foreground(on){visible=on;sync()}}
}
