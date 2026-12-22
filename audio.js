/* 소리: 런웨이 노래(music 폴더)와 그 자리에서 만드는 효과음 */
const Snd=(()=>{
const SONG=[['neon',124,[41,37,39]],['noir',128,[33,34,36]],['disco',116,[40,45,47]],['boom',96,[37,33,32]],['city',108,[43,45,47]],['carni',120,[43,41,38]]]; // 파일, 빠르기(1분에 몇 박), 심사위원 차례마다의 으뜸음
const LOOP=[72,104]; // 총점 뒤에 되풀이하는 구간(박)
let ac,out,noise,src=null,vol=null,cur=null,raw={},nx=null,bag=[],last=-1,late=false,mark=0,api;
const ctx=()=>{try{if(!ac){ac=new(self.AudioContext||self.webkitAudioContext)();out=ac.createDynamicsCompressor();out.threshold.value=-3;out.knee.value=2;out.ratio.value=20;out.attack.value=.002;out.release.value=.12;out.connect(ac.destination);noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);const d=noise.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;ac.onstatechange=()=>{if(ac.state==='running'&&late)api.sync?.()}}if(ac.state!=='running')ac.resume()?.catch?.(()=>{})}catch{}return ac};
const file=i=>raw[i]||(raw[i]=fetch(`music/${SONG[i][0]}.mp3`).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).catch(e=>{delete raw[i];throw e}));
const decode=async i=>{const b=(await file(i)).slice(0);return new Promise((ok,no)=>{const p=ac.decodeAudioData(b,ok,no);p?.catch?.(no)})};
const prep=i=>{if(nx?.i!==i){const n=nx={i,p:decode(i)};n.p.catch(()=>{if(nx===n)nx=null})}return nx.p};
// 여섯 곡이 다 나올 때까지 겹치지 않게 뽑는다
const peek=()=>{if(!bag.length){bag=SONG.map((_,i)=>i).sort(()=>Math.random()-.5);if(bag[bag.length-1]===last&&bag.length>1)bag.unshift(bag.pop())}return bag[bag.length-1]};
function halt(f=.06){late=false;if(!src)return;const s=src,g=vol;src=null;try{g.gain.cancelScheduledValues(ac.currentTime);g.gain.setValueAtTime(g.gain.value,ac.currentTime);g.gain.linearRampToValueAtTime(0,ac.currentTime+f);s.stop(ac.currentTime+f+.02)}catch{}}
// 노래를 at초 자리부터 튼다. 귀에 들리기까지 걸리는 시간(초)을 돌려주면 화면이 거기에 맞춘다
function begin(at){halt(.03);if(!cur?.buf||!ac)return 0;if(ac.state!=='running'){late=true;return 0}
 const b=60/SONG[cur.i][1],a=LOOP[0]*b,z=Math.min(LOOP[1]*b,cur.buf.duration);at=Math.max(0,at);if(at>=z)at=a+(at-a)%(z-a);
 vol=ac.createGain();vol.gain.setValueAtTime(0,ac.currentTime);vol.gain.linearRampToValueAtTime(.66,ac.currentTime+(at?.03:.004));src=ac.createBufferSource();src.buffer=cur.buf;src.loop=true;src.loopStart=a;src.loopEnd=z;src.connect(vol);vol.connect(out);src.start(0,at);mark=ac.currentTime-at;return Math.min(.25,ac.outputLatency||ac.baseLatency||0)}

/* ---------- 옷장 배경음악: 잔잔한 곡 하나를 이음매 없이 되풀이 ---------- */
const BG={a:4*60/72+.012,z:68*60/72+.012,v:.5};let bb=null,bl=null,bs=null,bg=null,bon=false,bp=0,bt=0;
const ramp=(g,v,d)=>{const t=ac.currentTime;g.cancelScheduledValues(t);g.setValueAtTime(g.value,t);g.linearRampToValueAtTime(v,t+d)};
function calm(on){bon=on;if(!ac)return;
 if(on&&!bb){bl=bl||fetch('music/calm.mp3').then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(b=>new Promise((ok,no)=>{const p=ac.decodeAudioData(b,ok,no);p?.catch?.(no)})).then(b=>{bb=b;if(bon)calm(true)}).catch(()=>{bl=null});return}
 if(on&&!bs){bg=ac.createGain();bg.gain.value=0;bs=ac.createBufferSource();bs.buffer=bb;bs.loop=true;bs.loopStart=BG.a;bs.loopEnd=Math.min(BG.z,bb.duration);bs.connect(bg);bg.connect(out);bs.start(0,bp);bt=ac.currentTime-bp;ramp(bg.gain,BG.v,1.6)}
 else if(!on&&bs){bp=ac.currentTime-bt;if(bp>BG.z)bp=BG.a+(bp-BG.a)%(BG.z-BG.a);const s=bs;bs=null;ramp(bg.gain,0,.5);s.stop(ac.currentTime+.6)}}

/* ---------- 효과음 재료 ---------- */
const LV={page:2.2,hair:2.4,top:2.9,out:1.7,bot:2.7,sho:1.2,hat:1.9,sca:2.5,eye:3.1,bag:1.6,none:2.6,color:3.4,pat:2.5,tab:10,zoom:4.6,rand:2.3,undo:3.6,save:1.9,pose:1.2,ok:1.7,go:1.1,step:6.5,snap:13,clap:9,whoosh:3,lift:6,good:2.2,soso:3.1,bad:3.6,cheer:3.2};let lv=1; // 소리마다 크기 맞추기
const E=(g,t,a,d,v)=>{v*=lv;g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d)};
const N=(f0,f1,q,d,v,dl=0,type='bandpass',a=.004)=>{const t=ac.currentTime+dl,s=ac.createBufferSource(),f=ac.createBiquadFilter(),g=ac.createGain();s.buffer=noise;f.type=type;f.Q.value=q;f.frequency.setValueAtTime(f0,t);f.frequency.exponentialRampToValueAtTime(f1,t+a+d);E(g,t,a,d,v);s.connect(f);f.connect(g);g.connect(out);s.start(t,Math.random()*.6,a+d+.05)};
const O=(type,f0,f1,d,v,dl=0,a=.003)=>{const t=ac.currentTime+dl,o=ac.createOscillator(),g=ac.createGain();o.type=type;o.frequency.setValueAtTime(f0,t);o.frequency.exponentialRampToValueAtTime(Math.max(20,f1),t+a+d);E(g,t,a,d,v);o.connect(g);g.connect(out);o.start(t);o.stop(t+a+d+.05)};
const hz=m=>440*2**((m-69)/12),r=(a,b)=>a+Math.random()*(b-a);
const swish=(lo,hi,d,v,dl=0)=>N(lo*r(.9,1.1),hi*r(.9,1.1),.8,d,v,dl,'bandpass',d*.45);
const zip=(dl=0,up=1)=>{for(let i=0;i<16;i++){const k=i/15,f=up?mix(1500,3600,k):mix(3600,1500,k);N(f,f*1.1,5,.012,.30+.12*k,dl+i*.0125*(1-k*.25))}};
const mix=(a,b,k)=>a+(b-a)*k;
const FX={
 hair(){swish(900,2600,.15,.34);swish(2300,900,.13,.20,.13);[0,4,7,12].forEach((n,i)=>{O('sine',hz(79+n),hz(79+n),.34,.085,.10+i*.065,.006);O('sine',hz(91+n),hz(91+n),.16,.018,.10+i*.065,.006)})}, // 스르륵 넘기고 반짝
 top(){swish(900,2600,.12,.42);swish(1500,800,.12,.30,.12)},
 out(l){swish(600,1900,.16,.5);swish(1200,520,.17,.42,.16);O('sine',120,80,.09,.28,.27);if(/패딩|집업|점퍼|라이더|바람막이|플리스/.test(l))zip(.24)},
 bot(){swish(700,2000,.13,.44);N(1700,900,1,.10,.28,.13);O('sine',150,95,.06,.2,.2)},
 sho(l){const hard=/구두|로퍼|부츠/.test(l),soft=/슬리퍼|샌들|고무신/.test(l);for(const d of[0,.17]){O('sine',hard?190:130,60,.09,.55,d);hard?N(2100,1300,3,.035,.55,d):N(soft?900:1300,soft?500:700,1.2,.05,.42,d)}if(l==='장화')O('sine',520,900,.08,.12,.32)},
 hat(){N(500,1500,.9,.07,.26);O('sine',280,560,.075,.42,.05);O('sine',560,520,.05,.12,.12)},
 sca(l){if(/목걸이|펜던트/.test(l))for(let i=0;i<7;i++)O('sine',hz(94+[0,5,2,7,4,9,12][i]),hz(94+[0,5,2,7,4,9,12][i]),.16,.09,i*.035);else{swish(1300,3400,.12,.34);swish(2400,1200,.10,.24,.11)}},
 eye(){for(const[d,f]of[[0,3300],[.075,4700]]){O('triangle',f,f*.96,.05,.20,d);N(6200,5200,6,.018,.28,d)}O('sine',2600,5200,.22,.05,.13)},
 bag(l){if(l==='풍선'){O('sine',240,620,.14,.34);O('sine',620,430,.10,.22,.13)}else if(l==='꽃다발'){swish(2400,5200,.14,.24);[0,4,7,12].forEach((n,i)=>O('sine',hz(84+n),hz(84+n),.20,.10,.05+i*.05))}else{N(2300,1700,5,.03,.42);O('triangle',900,620,.045,.20,.01);O('sine',150,75,.10,.42,.06);N(1900,1300,4,.03,.32,.11)}},
 none(){swish(2300,700,.14,.32);O('sine',420,240,.08,.16,.06)},
 color(i=0){const n=hz(72+[0,2,4,7,9][i%5]+12*(Math.floor(i/5)%2));O('sine',n*.7,n*1.18,.085,.36);O('sine',n*2,n*2.2,.04,.08,.03)},
 pat(){O('triangle',hz(79),hz(79),.06,.24);O('triangle',hz(86),hz(86),.08,.22,.07);N(3200,2600,3,.02,.16)},
 page(){N(1500,4200,.9,.10,.30,0,'bandpass',.02);N(5200,2400,1.1,.07,.20,.085)},
 tab(){O('triangle',1500,1150,.03,.16);N(4200,3200,4,.012,.12)},
 zoom(){swish(700,2100,.10,.22)},
 rand(){for(let i=0;i<6;i++){swish(900+i*320,2000+i*420,.045,.30,i*.055);O('triangle',hz(67+[0,2,4,7,9,12][i]),hz(67+[0,2,4,7,9,12][i]),.07,.16,i*.055)}},
 undo(){O('sine',760,330,.13,.26);swish(1900,700,.10,.18)},
 save(){N(3800,2600,2,.028,.5);N(2600,1800,2,.04,.42,.075);O('sine',hz(88),hz(88),.24,.13,.12);O('sine',hz(95),hz(95),.30,.11,.19)},
 pose(){swish(700,2600,.07,.34);O('sine',210,58,.14,.62,.075);N(2500,900,1.2,.05,.46,.075)},
 ok(){[0,4,7,12].forEach((n,i)=>O('triangle',hz(67+n),hz(67+n),.12,.20,i*.05))},
 go(){[0,7,12,16].forEach((n,i)=>O('sawtooth',hz(55+n),hz(55+n),.24,.07,i*.045));swish(500,3400,.26,.34);O('sine',150,46,.28,.55,.19)},
 // 런웨이에서 쓰는 소리
 step(){N(1900,900,1.4,.035,.16);O('sine',130,60,.06,.18)},
 snap(n=1){for(let i=0;i<n;i++){const d=i*.03+Math.random()*.012;N(5600,3600,2.2,.02,.20,d);O('sine',2400,5200,.09,.018,d+.01)}},
 clap(n=10){for(let i=0;i<n;i++)N(r(1100,2700),r(900,1800),1.1,.04,.12,i*.036+Math.random()*.03)},
 whoosh(){swish(300,1700,.42,.34);swish(1500,400,.42,.26,.4)},
 lift(){swish(500,1600,.09,.3)},
 good(k){[0,7,12,19,24].forEach((n,i)=>O('triangle',hz(k+n),hz(k+n),.26,.19,i*.055));O('sine',hz(k+31),hz(k+31),.5,.05,.28)},
 soso(k){[0,7].forEach((n,i)=>O('triangle',hz(k+n),hz(k+n),.18,.20,i*.1))},
 bad(k){O('sawtooth',hz(k-5),hz(k-5.4),.17,.12);O('sawtooth',hz(k-8),hz(k-14),.42,.13,.18)},
 cheer(){N(700,1300,.6,1.5,.20,0,'bandpass',.5);N(1500,1100,.7,1.2,.12,.15,'bandpass',.4)}};
const fx=(k,...a)=>{if(!api.hush&&ctx()&&FX[k])try{lv=LV[k]||1;FX[k](...a)}catch{}};
return api={fx,unlock:ctx,SONG,sync:null,hush:false,
 ready(){const i=peek();(ac?prep(i):file(i)).catch(()=>{})},                        // 다음 노래를 미리 받아 둔다
 pick(again){ctx();halt();if(!again||!cur){const i=peek();bag.pop();last=i;cur={i}}const c=cur;if(c.buf||!ac)return Promise.resolve(c);return prep(c.i).then(b=>{c.buf=b;nx=null;return c},()=>c)},
 bpm:()=>SONG[cur?cur.i:0][1],root:i=>60+SONG[cur?cur.i:0][2][i]%12,start:begin,stop(){halt(.35)},calm,
 // 화면을 떠나면 소리도 멈춘다
 sleep(q){try{q?ac?.suspend():ac?.resume()}catch{}},get bgm(){return!!bs},
 get song(){return cur?.i},get at(){return src?ac.currentTime-mark:-1}}
})();
