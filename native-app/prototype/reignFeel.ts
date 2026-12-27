import { Capacitor } from "@capacitor/core";
import { Haptics, ImpactStyle, NotificationType } from "@capacitor/haptics";

export type ReignCue = "select" | "place" | "turn" | "move" | "build" | "luxury" | "blocked" |
  "foundation" | "recruit" | "appointment" | "dispatch" | "expedition" | "legacy" | "ascension";

type Note = [frequency: number, delay: number, decay: number, amplitude: number];
type Cue = {noise?: [frequency: number, decay: number, amplitude: number]; notes?: Note[]};
const cues: Record<ReignCue, Cue> = {
  select:{noise:[1400,.055,.07]},
  place:{noise:[950,.06,.075], notes:[[350,0,.08,.026]]},
  turn:{noise:[1100,.077,.065], notes:[[420,0,.058,.022],[570,.025,.07,.019]]},
  move:{noise:[560,.11,.09]},
  build:{noise:[380,.14,.18], notes:[[120,0,.16,.065],[195,.05,.14,.041]]},
  luxury:{noise:[1850,.09,.052], notes:[[392,0,.16,.045],[523,.061,.23,.054],[659,.125,.26,.044]]},
  blocked:{noise:[260,.08,.06], notes:[[146,0,.1,.026]]},
  foundation:{noise:[460,.2,.11], notes:[[196,0,.34,.078],[294,.13,.32,.052],[392,.25,.46,.062]]},
  recruit:{notes:[[330,0,.18,.039],[494,.09,.25,.048]]},
  appointment:{noise:[660,.08,.083], notes:[[247,0,.18,.049],[370,.07,.25,.052],[494,.14,.3,.037]]},
  dispatch:{noise:[1750,.14,.10], notes:[[513,.073,.18,.029]]},
  expedition:{notes:[[262,0,.28,.065],[330,.11,.34,.056],[392,.23,.36,.052],[523,.34,.44,.048]]},
  legacy:{noise:[380,.18,.12], notes:[[196,0,.47,.067],[330,.15,.48,.060],[494,.29,.52,.064],[587,.42,.57,.048]]},
  ascension:{noise:[300,.36,.12], notes:[[130.81,0,.88,.090],[196,0,.78,.068],[261.63,.13,.87,.066],
    [329.63,.29,.84,.066],[392,.44,.88,.072],[523.25,.58,.92,.072],[659.25,.66,.79,.055]]},
};

let lastTouch=0;
let lastTouchKind:ReignCue|undefined;
export function reignTouch(kind: ReignCue) {
  if(document.hidden) return;
  const now=performance.now();
  if (now-lastTouch<70 && kind===lastTouchKind) return;
  lastTouch=now;
  lastTouchKind=kind;
  const ceremony=kind==="ascension" || kind==="legacy";
  const weight=kind==="build" || kind==="foundation" || kind==="luxury";
  try {
    if (Capacitor.isNativePlatform()) {
      const request = kind==="blocked" ? Haptics.notification({type:NotificationType.Warning}) :
        ceremony ? Haptics.notification({type:NotificationType.Success}) :
        Haptics.impact({style:weight ? ImpactStyle.Medium : ImpactStyle.Light});
      void request.catch(()=>{});
    } else navigator.vibrate?.(ceremony ? [14,40,13] : weight ? 14 : 7);
  } catch {}
}

type Habitat = {zoom:number; water:number; town:number; quiet:boolean};
const openCountry: Habitat = {zoom:.5,water:.1,town:.05,quiet:false};
const clamp = (value:number) => Math.min(1,Math.max(0,value));
const floor=.0001;

function noiseBuffer(audio:AudioContext, rate:number, seconds:number, layer:"wind"|"river"|"town"|"foley") {
  const buffer=audio.createBuffer(1,Math.ceil(rate*seconds),rate);
  const data=buffer.getChannelData(0);
  let seed=238153, low=0, slower=0;
  for(let i=0;i<data.length;i++) {
    seed=(Math.imul(1664525,seed)+1013904223)>>>0;
    const value=seed/2147483648-1;
    low+=(value-low)*.055;
    slower+=(value-slower)*.005;
    const phase=i/data.length*Math.PI*2;
    const bed=layer==="wind"?low*.5+slower*2:
      layer==="river"?low*.8+value*.19:
      layer==="town"?(low-slower)*(.41+.27*Math.sin(phase*7)+.18*Math.sin(phase*17)):
      value;
    const seam=Math.min(1,i/(rate*.08),(data.length-i-1)/(rate*.08));
    data[i]=seam*bed*(.82+.18*Math.cos(phase*3));
  }
  return buffer;
}

export class ReignSound {
  private audio?: AudioContext;
  private master?: GainNode;
  private effects?: GainNode;
  private wind?: GainNode;
  private river?: GainNode;
  private town?: GainNode;
  private foley?: AudioBuffer;
  private birdTimer?: ReturnType<typeof setTimeout>;
  private habitat=openCountry;
  private lastMix=-Infinity;
  private lastCue=new Map<ReignCue,number>();
  private enabled=true;

  unlock() {
    if (!this.enabled || document.hidden) return;
    try {
      if (!this.audio) this.start();
      const audio=this.audio;
      if (audio?.state==="suspended") void audio.resume().then(()=>this.mix(true)).catch(()=>{});
    } catch {}
  }

  private start() {
    const Constructor=window.AudioContext ?? (window as Window & {webkitAudioContext?:typeof AudioContext}).webkitAudioContext;
    if (!Constructor) return;
    const audio=this.audio=new Constructor();
    const master=this.master=audio.createGain();
    master.gain.value=floor;
    master.connect(audio.destination);
    this.effects=audio.createGain();
    this.effects.gain.value=1;
    this.effects.connect(master);
    this.foley=noiseBuffer(audio,12000,.45,"foley");
    const bed=(layer:"wind"|"river"|"town",seconds:number, frequency:number)=>{
      const source=audio.createBufferSource();
      source.buffer=noiseBuffer(audio,8000,seconds,layer);
      source.loop=true;
      const filter=audio.createBiquadFilter();
      filter.type=layer==="river"?"bandpass":"lowpass";
      filter.frequency.value=frequency;
      filter.Q.value=layer==="river"?.72:.6;
      const gain=audio.createGain();
      gain.gain.value=floor;
      source.connect(filter).connect(gain).connect(master);
      source.start();
      return gain;
    };
    this.wind=bed("wind",11,340);
    this.river=bed("river",7,1030);
    this.town=bed("town",13,510);
    this.mix(true);
    this.scheduleBird();
  }

  private scheduleBird() {
    clearTimeout(this.birdTimer);
    if (!this.audio || !this.enabled || document.hidden) return;
    this.birdTimer=setTimeout(()=>{
      const {quiet,town}=this.habitat;
      if (this.audio?.state==="running" && Math.random()>.24+town*.62) {
        const target=this.master!;
        const pitch=1340+Math.random()*460;
        this.tone([pitch,0,.15,quiet?.020:.029],target,pitch*1.29);
        this.tone([pitch*1.10,.19,.11,quiet?.013:.019],target,pitch*.85);
      }
      this.scheduleBird();
    }, 6200+Math.random()*8500);
  }

  setEnabled(enabled:boolean) {
    if(this.enabled===enabled) return;
    this.enabled=enabled;
    this.refresh();
  }

  refresh() {
    this.mix(true);
    this.scheduleBird();
  }

  setHabitat(habitat:Habitat) {
    const changedMode=this.habitat.quiet!==habitat.quiet;
    this.habitat=habitat;
    this.mix(changedMode);
  }


  private mix(force:boolean) {
    const audio=this.audio;
    const now=performance.now();
    if (!audio || (!force && now-this.lastMix<95)) return;
    this.lastMix=now;
    const time=audio.currentTime;
    const {zoom,water,town,quiet}=this.habitat;
    const near=clamp((zoom-.35)/.8);
    const write=(node:GainNode|undefined,level:number,speed:number)=>{
      node?.gain.setTargetAtTime(level,time,speed);
    };
    write(this.master,this.enabled&&!document.hidden ? .61 : 0,.055);
    write(this.effects,quiet ? 0 : 1,.04);
    write(this.wind,.36-near*.14,.25);
    write(this.river,.045+clamp(water)*(.21+near*.31),.23);
    write(this.town,.008+clamp(town)*near*(quiet?.095:.22),.26);
  }

  private tone(note:Note, target:AudioNode, slide?:number) {
    const audio=this.audio!;
    const [frequency,delay,decay,amplitude]=note;
    const time=audio.currentTime+delay;
    const oscillator=audio.createOscillator();
    const gain=audio.createGain();
    oscillator.type=slide ? "sine" : "triangle";
    oscillator.frequency.value=frequency;
    if (slide) {
      oscillator.frequency.setValueAtTime(frequency,time);
      oscillator.frequency.exponentialRampToValueAtTime(slide,time+decay*.68);
    }
    gain.gain.setValueAtTime(floor,time);
    gain.gain.exponentialRampToValueAtTime(amplitude,time+.013);
    gain.gain.exponentialRampToValueAtTime(floor,time+decay);
    oscillator.connect(gain).connect(target);
    oscillator.start(time);
    oscillator.stop(time+decay+.015);
  }

  play(kind:ReignCue) {
    const audio=this.audio;
    if (!audio || !this.effects || !this.enabled || document.hidden || this.habitat.quiet || audio.state==="closed") return;
    const now=performance.now();
    if (now-(this.lastCue.get(kind)??-Infinity)<75) return;
    this.lastCue.set(kind,now);
    const {notes,noise}=cues[kind];
    notes?.forEach(note=>this.tone(note,this.effects!));
    if (!noise || !this.foley) return;
    const [frequency,decay,amplitude]=noise;
    const time=audio.currentTime;
    const source=audio.createBufferSource();
    source.buffer=this.foley;
    const filter=audio.createBiquadFilter();
    filter.type="bandpass";
    filter.frequency.value=frequency;
    filter.Q.value=.8;
    const gain=audio.createGain();
    gain.gain.setValueAtTime(floor,time);
    gain.gain.exponentialRampToValueAtTime(amplitude,time+.01);
    gain.gain.exponentialRampToValueAtTime(floor,time+decay);
    source.connect(filter).connect(gain).connect(this.effects);
    source.start(time);
    source.stop(time+decay+.01);
  }

  close() {
    clearTimeout(this.birdTimer);
    if (this.audio && this.audio.state!=="closed") void this.audio.close().catch(()=>{});
    this.audio=undefined;
  }
}

