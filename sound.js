// Generate quiet, looping forest ambience locally. No audio is started on load.
export function ambience(){
  let ctx,volume,timer,enabled=false;
  function setup(){
    ctx=new AudioContext();
    volume=ctx.createGain(); volume.gain.value=0;volume.connect(ctx.destination);
    const noise=ctx.createBuffer(1,ctx.sampleRate*8,ctx.sampleRate),data=noise.getChannelData(0);
    for(let i=0;i<data.length;i++)data[i]=Math.random()*2-1;
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),wave=ctx.createOscillator(),depth=ctx.createGain();
    src.buffer=noise;src.loop=true;filter.type='lowpass';filter.frequency.value=680;filter.Q.value=-5;
    wave.frequency.value=.13;depth.gain.value=190;wave.connect(depth).connect(filter.frequency);
    src.connect(filter).connect(volume);wave.start();src.start();
  }
  function sing(){
    if(!enabled||document.hidden||document.body.dataset.time==='nacht')return;
    const pitch=1700+Math.random()*900;
    for(let i=0;i<3;i++){
      const when=ctx.currentTime+.17*i, osc=ctx.createOscillator(),amp=ctx.createGain();
      osc.frequency.setValueAtTime(pitch*(.85+.08*i),when);
      osc.frequency.exponentialRampToValueAtTime(pitch*1.26,when+.042);
      osc.frequency.exponentialRampToValueAtTime(pitch,when+.12);
      amp.gain.setValueAtTime(0,when);amp.gain.linearRampToValueAtTime(.034,when+.027);
      amp.gain.exponentialRampToValueAtTime(.0001,when+.13);
      osc.connect(amp).connect(volume);osc.start(when);osc.stop(when+.17);
    }
  }
  function refresh(){
    if(!ctx)return;
    clearInterval(timer);
    const on=enabled&&!document.hidden;
    volume.gain.setTargetAtTime(on?.23:0,ctx.currentTime,.13);
    if(on){ctx.resume();timer=setInterval(sing,6300)}
  }
  document.addEventListener('visibilitychange',refresh);
  return ()=>{
    if(!ctx)setup();
    enabled=!enabled;refresh();if(enabled)setTimeout(sing,850);
    return enabled;
  };
}
