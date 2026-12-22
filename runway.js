/* 3D 런웨이: 무대, 관객, 심사위원, 카메라, 시간표 */
const Runway=(()=>{
let T,scene,cam,W,G,on=false,run=0,opt,t0=0,held=-1,prev=0,cue,done;
const {sm,mx}=Move,cl=ENG.cl,bk=x=>{x=cl(x);const c=1.9;return 1+(c+1)*(x-1)**3+c*(x-1)**2},FX=ENG.FX;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// 시간표(ms)는 노래 박자에 맞춘다: 걷기 → 포즈 셋(탁 탁 탁) → 카메라가 돌아 심사위원 → 점수판 → 총점
let STEP,W0,W1,C0,CD,TURN,LOOK,J0,GAP,HIT,SUM,BACK;
function clock(bpm){const b=60000/bpm;STEP=b;W0=2*b;W1=14*b;C0=16*b;CD=2*b;TURN=24*b;LOOK=TURN+Math.min(3*b,1400);J0=28*b;GAP=8*b;HIT=2*b;SUM=56*b;BACK=64*b}
clock(116);
const JZ=18.6,DX=3.5;
const Li=c=>ENG.Li(c),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const rnd=(a=0,b=1)=>a+Math.random()*(b-a);

/* ---------- 재질 ---------- */
const std=(c,x={})=>new T.MeshStandardMaterial({color:Li(c),roughness:.7,envMapIntensity:.6,...x});
const vcm=(name,x={})=>ENG.cloth(name,{skin:false,vc:1,...x,fab:{f:0,...x.fab}});
const addA=x=>({transparent:true,depthWrite:false,blending:T.CustomBlending,blendSrc:T.SrcAlphaFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor,toneMapped:false,fog:false,...x});
const put=(p,g,m,x=0,y=0,z=0,ly)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);p.add(q);if(ly!==undefined)q.layers.set(ly);return q};
const bg=o=>{o.traverse(q=>q.layers.set(1));return o},mir=o=>{o.traverse(q=>q.layers.enable(2));return o};
const PAL=[['#ff7a3d','#ff2d6f','#2b1a6b'],['#36d1ff','#3a6bff','#1b1450'],['#ffd36b','#ff8a3d','#5a1f4e'],['#7dffd2','#1fa3c9','#12324f'],['#ff9ad5','#a46bff','#2a1a5e']];

function ledMat(){return new T.ShaderMaterial({uniforms:{t:{value:0},m:{value:0},k:{value:1},c1:{value:Li('#f63')},c2:{value:Li('#36f')},c3:{value:Li('#113')}},toneMapped:false,fog:false,
 vertexShader:'varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec2 v;uniform float t,m,k;uniform vec3 c1,c2,c3;
 float h(float x){return fract(sin(x*91.7)*437.5);}
 void main(){vec2 p=(v-.5)*vec2(1.5,1.);float s=0.,q=0.;
 if(m<.5){for(int i=0;i<7;i++){float f=float(i);float x=sin(t*.23+f*1.9)*.62+sin(p.y*2.4+t*.4+f)*.09;s+=exp(-abs(p.x-x)*(16.-f))*.7;q+=exp(-abs(p.x-x)*3.)*.16;}}
 else if(m<1.5){float r=length(p-vec2(0.,-.06));s=smoothstep(.16,.02,abs(fract(r*4.2-t*.22)-.5))*smoothstep(.95,.1,r);q=exp(-r*2.6);}
 else if(m<2.5){float d=p.x*.8+p.y*.55;float n=floor(d*9.-t*.5);s=step(.55,h(n))*smoothstep(0.,.12,fract(d*9.-t*.5))*smoothstep(1.,.8,fract(d*9.-t*.5))*.85;q=.35+.3*sin(d*3.+t);}
 else if(m<3.5){for(int i=0;i<5;i++){float f=float(i);float y=sin(p.x*(2.+f*.6)+t*(.35+f*.07)+f*2.)*.17+(f-2.)*.15;s+=exp(-abs(p.y-y)*(22.-f*2.))*.6;q+=exp(-abs(p.y-y)*5.)*.2;}}
 else{float r=length(p-vec2(0.,.04));s=smoothstep(.33,.325,r)*(1.-smoothstep(.0,.03,abs(fract((v.y+t*.02)*15.)-.5)-(.5-(v.y)*.62)));q=exp(-r*2.)*.8;}
 vec3 c=c3*(.35+.5*v.y)+c2*q+c1*s;float g=.9+.1*sin(v.y*520.);gl_FragColor=vec4(pow(clamp(c*k*g,0.,1.),vec3(.4545)),mix(.5,.12,clamp(s,0.,1.)));}`})}

/* ---------- 심사위원 ---------- */
const JN=[['미나','창의성'],['초이','간지력'],['봉 여사','센스']];
function text(c,s,x,y,px,col,f="'Black Han Sans'"){const q=c.getContext('2d');q.font=`${px}px ${f},'Gothic A1',sans-serif`;q.textAlign='center';q.textBaseline='middle';q.fillStyle=col;q.fillText(s,x,y)}
function limb(m,a,b,r){const d=V().subVectors(b,a),l=d.length()||.01;m.position.copy(a).addScaledVector(d,.5);m.scale.set(r,l,r);m.quaternion.setFromUnitVectors(V(0,1,0),d.divideScalar(l))}
function judgeMan(i){
 const Geo=Body.Geo,g=new T.Group(),h=new T.Group(),sk=['#f1c9a8','#d3966c','#edc3a0'][i],top=['#f7c61f','#1b1c22','#8562b5'][i],hc=['#2f6fe0','#2c211d','#e3e0e4'][i],H={c:[200,812],ax:94,up:107,dn:107,fr:94,bk:97};
 const M=(geo,m,p=h)=>{const q=new T.Mesh(geo,m);q.castShadow=q.receiveShadow=true;p.add(q);return q},S=Li(sk);
 // 몸통
 const prof=[[1.6,1.12,.8],[2.4,1.05,.76],[3.1,1.1,.74],[3.7,1.2,.7],[4.05,1.2,.62],[4.28,1.0,.54],[4.44,.68,.46],[4.56,.44,.4]].concat(i===0?[[4.66,.42,.4],[4.86,.41,.39],[4.98,.4,.38]]:[]),cur=new T.CatmullRomCurve3(prof.map(p=>V(p[0],p[1],p[2]))).getPoints(34).reverse(),rows=cur.map(p=>Array.from({length:48},(_,j)=>{const a=j/48*6.2832,c=Math.cos(a),s=Math.sin(a);return V(Math.sign(c)*Math.abs(c)**.88*p.y,p.x,Math.sign(s)*Math.abs(s)**.88*p.z)})),b=new Geo().grid(rows,Li(top),{closed:1});
 const cloth=vcm(['knit','suit','wool'][i],{fab:i===0?{s:[30,30],k:.03}:{}});M(b.build(),cloth,g);
 const nk=new Geo();nk.tube([V(0,4.3,0),V(0,4.7,.02),V(0,5.15,.05)],.33,{r:18,col:S});M(nk.build(),vcm('skin'),g);
 if(i===1){// 셔츠와 라펠
  const s=new Geo(),l=new Geo(),z=(x,y)=>{const p=cur.reduce((a,q)=>Math.abs(q.x-y)<Math.abs(a.x-y)?q:a);return p.z*Math.pow(Math.max(.02,1-Math.pow(Math.min(.98,Math.abs(x)/p.y),2.27)),.44)},P=(x,y,o)=>V(x,y,z(x,y)+o),R=[];for(let k=0;k<=10;k++){const y=mx(4.5,2.6,k/10),w=mx(.3,.02,k/10);R.push([-1,-.5,0,.5,1].map(u=>P(-u*w,y,.025)))}s.grid(R,Li('#fbf9f4'));
  for(const q of[-1,1]){const A=[];for(let k=0;k<=12;k++){const t=k/12,y=mx(4.52,2.5,t),x0=mx(.3,.03,t),x1=x0+(t<.42?mx(.16,.46,t/.42):mx(.34,.04,(t-.42)/.58));const r=[0,.5,1].map(u=>P(q*mx(x0,x1,u),y,.05+.03*Math.sin(u*3.1)));A.push(q>0?r.reverse():r)}l.grid(A,Li('#2b2c34'));}M(s.build(),vcm('cotton'),g);M(l.build(),vcm('satin'),g);
  const bt=new Geo();for(const y of[4.05,3.6,3.15])bt.ball(P(0,y,.04),.035,Li('#d9dce2'));M(bt.build(),vcm('polish'),g)}
 if(i===2){const p=new Geo();for(let k=0;k<17;k++){const a=(k/16-.5)*2.7;p.ball(V(Math.sin(a)*.6,4.5-Math.cos(a)*.24,Math.cos(a)*.46+.13),.085,Li('#fff8ee'),[1,1,1],16)}M(p.build(),vcm('balloon',{fab:{r:.16,sh:.6}}),g);const br=new Geo();for(let k=0;k<6;k++)br.ball(V(.6+Math.cos(k)*.09,3.75+Math.sin(k)*.09,.69),.06,Li('#ffd36b'));br.ball(V(.6,3.75,.73),.06,Li('#ff5a7a'));M(br.build(),vcm('metal'),g);
  const ed=new Geo();for(const q of[-1,1])ed.tube(Array.from({length:14},(_,k)=>{const y=mx(4.42,1.7,k/13);return V(q*mx(.36,.1,Math.min(1,k/6)),y,.5+.3*Math.min(1,k/5))}),.055,{r:8,flat:.6,nrm:V(0,0,1),col:Li('#6d4d9c')});M(ed.build(),vcm('rib'),g)}
 // 머리
 h.position.set(0,5.75,.04);g.add(h);const hd=new Geo(),HR=[];for(let r=0;r<=30;r++){const e=mx(1.5707,-1.5707,r/30),R=[];for(let j=0;j<=48;j++){const a=j/48*6.2832,ch=Math.sin(e)<0?1-.16*Math.pow(-Math.sin(e),1.4):1,ck=1+.05*Math.exp(-(((e+.35)/.35)**2))*Math.max(0,Math.cos(a));R.push(V(Math.cos(e)*Math.sin(a)*.93*ch,Math.sin(e)*1.06,Math.cos(e)*Math.cos(a)*.93*ck))}HR.push(R)}hd.grid(HR,S,{flip:1});
 hd.ball(V(0,-.1,.95),1,S.clone().multiplyScalar(1.02),i===1?[.17,.16,.17]:[.13,.13,.14],18);for(const s of[-1,1]){hd.ball(V(s*.92,-.04,-.02),1,S,[.1,.21,.15],14);hd.ball(V(s*.46,-.3,.76),1,Li(['#ff9a86','#c98058','#f2a68c'][i]).lerp(S,.45),[.17,.11,.06],14)}M(hd.build(),vcm('skin',{fab:{k:.0004,r:.48}}));
 // 눈
 const lids=[],brows=[],mouth=[],eye=new Geo(),dark=new Geo();
 if(i!==1){for(const s of[-1,1]){const c=V(s*.34,.1,.735);eye.ball(c,.215,Li('#ffffff'),[1,1.08,.8],20);const d=V(s*-.03,.0,.165);dark.ball(c.clone().add(d),1,Li(i?'#5a4634':'#2a4f9c'),[.118,.13,.05],18);dark.ball(c.clone().add(d).add(V(0,0,.024)),1,Li('#0a0a0e'),[.07,.078,.034],14);dark.ball(c.clone().add(d).add(V(.045,.055,.05)),.026,Li('#ffffff').multiplyScalar(1.6));
   const l=new T.Mesh(new T.SphereGeometry(.232,22,14,0,6.2832,0,1.15),std(sk,{roughness:.5,side:T.DoubleSide}));l.position.copy(c);l.scale.set(1.02,1.1,.86);h.add(l);lids.push(l);
   const bw=new Geo().tube(new T.CatmullRomCurve3([V(-.17*s,-.02,.03),V(0,.05,.03),V(.19*s,-.01,-.06)]).getPoints(10),t=>.034*(1-.5*Math.abs(t*2-1)**2),{r:7,flat:.7,col:Li(i?'#b9b5bd':'#234f9e')}),q=M(bw.build(),vcm('wool'));q.position.set(s*.36,.42,.84);brows.push([q,s])}
  M(eye.build(),vcm('balloon',{fab:{r:.1,sh:0,e:.7}}));M(dark.build(),vcm('balloon',{fab:{r:.08,sh:0,e:.8}}))}
 else{const gl=new Geo(),fr=new Geo();for(const s of[-1,1]){gl.ball(V(s*.38,.1,.8),1,Li('#07080b'),[.34,.25,.13],26);fr.tube(new T.CatmullRomCurve3([V(s*.68,.16,.72),V(s*.86,.15,.4),V(s*.93,.1,-.05)]).getPoints(10),.026,{r:7,col:Li('#d8a94a')});const bw=new Geo().tube(new T.CatmullRomCurve3([V(-.19*s,0,.03),V(0,.05,.04),V(.2*s,-.03,-.06)]).getPoints(10),t=>.05*(1-.45*Math.abs(t*2-1)**2),{r:7,flat:.7,col:Li('#231a17')}),q=M(bw.build(),vcm('wool'));q.position.set(s*.38,.44,.84);brows.push([q,s])}fr.tube([V(-.1,.17,.92),V(0,.2,.96),V(.1,.17,.92)],.03,{r:8,col:Li('#d8a94a')});M(gl.build(),vcm('polish',{fab:{r:.06,e:2}}));M(fr.build(),vcm('metal'))}
 // 입: 0 시무룩 1 담담 2 활짝
 const lip=Li(i===1?'#a85c4a':i?'#c8505a':'#d8404f');for(const m of[0,1,2]){const q=new T.Group();if(m<2){const c=m?.06:-.09;q.add(new T.Mesh(new Geo().tube(new T.CatmullRomCurve3([V(-.22,c*.6,-.05),V(-.1,-c*.35,0),V(.1,-c*.35,0),V(.22,c*.6,-.05)]).getPoints(14),t=>.032*(1-.55*Math.abs(t*2-1)**3),{r:7,col:lip}).build(),vcm('skin',{fab:{r:.35}})))}
   else{const a=new Geo(),R=[];for(let r=0;r<=8;r++){const row=[];for(let j=0;j<=20;j++){const u=j/20*2-1,y0=.05-.05*u*u,y1=y0-.27*Math.sqrt(Math.max(0,1-u*u)),y=mx(y0,y1,r/8);row.push(V(-u*.3,y,.03-u*u*.1-Math.abs(y)*.1))}R.push(row)}a.grid(R,(u)=>u<.3?Li('#fffdf8'):u>.62?Li('#e4707a'):Li('#5a1218'));q.add(new T.Mesh(a.build(),vcm('skin',{fab:{r:.3,sh:0}})));const e=[...R.map(r=>r[0]),...R[8],...R.map(r=>r[20]).reverse(),...[...R[0]].reverse()];q.add(new T.Mesh(new Geo().tube([...R[0],...R.map(r=>r[20]).slice(1),...[...R[8]].reverse(),...R.map(r=>r[0]).reverse()],.021,{r:6,col:lip,cap:0}).build(),vcm('skin',{fab:{r:.35}})))}q.position.set(0,-.46,i===1?.9:.86);q.rotation.x=.12;h.add(q);mouth.push(q)}
 // 머리카락
 const hg=new Geo(),C0=Li(hc);Body.rnd(31+i);const L=o=>{const k=rnd(.82,1.12),a=C0.clone().multiplyScalar(k);Body.lock(hg,H,o,()=>a)},J=(a,k)=>a+rnd(-k,k);
 const cap=(ef,off=3)=>{const R=[];for(let r=0;r<=14;r++){const row=[];for(let j=0;j<=52;j++){const a=j/52*360,q=Math.abs(((a+180)%360)-180),e=mx(90,ef(q),r/14)*Math.PI/180,A=a*Math.PI/180,k=1.0+off/100*(r===14?.1:1);row.push(V(Math.cos(e)*Math.sin(A)*.94*k,Math.sin(e)*1.07*k,Math.cos(e)*Math.cos(A)*.94*k))}R.push(row)}hg.grid(R,C0.clone().multiplyScalar(.55),{flip:1})};
 if(i===0){cap(q=>q<50?30:q<80?mx(30,-30,(q-50)/30):-42);for(let k=0;k<3;k++)for(let a=-178;a<180;a+=9){const q=Math.abs(a),s=Math.sin(a*Math.PI/180),c=Math.cos(a*Math.PI/180);q<46?L({a0:J(170,12),e0:84,a1:J(a,2),e1:J(22,1),l:[5,14,9-k],w:J(17,2),blunt:1,n:9}):L({a0:J(172,14),e0:82,a1:J(a,2),e1:-20,l:[5,17+k*3,17],w:J(18,2),blunt:1,n:9,tail:[[s*3,24,c*2],[s*-3,22,0],[s*-10,14,-c*4]]})}
  const be=new Geo(),R=[];for(let r=0;r<=22;r++){const t=r/22,row=[];for(let j=0;j<=52;j++){const a=j/52*6.2832,rr=t<.72?Math.sin(t/.72*1.5707)*1.24:mx(1.24,.98,sm((t-.72)/.28)),y=t<.72?.46*Math.cos(t/.72*1.35):mx(.1,-.16,(t-.72)/.28);row.push(V(Math.sin(a)*rr,y+.05*Math.sin(a*3+1)*t,Math.cos(a)*rr*.98))}R.push(row)}be.grid(R,Li('#e2382a'),{flip:1});be.tube([V(0,.44,0),V(.03,.54,.01),V(.1,.62,.02)],.045,{r:8,col:Li('#b3261a')});const bb=M(be.build(),vcm('wool',{fab:{s:[40,40],k:.012}}));bb.position.set(.1,.82,-.06);bb.rotation.set(-.1,0,-.17);
  const er=new Geo();for(const s of[-1,1])er.add(new T.TorusGeometry(.17,.035,10,26),new T.Matrix4().makeTranslation(s*.99,-.42,.1),Li('#ffc94d'));M(er.build(),vcm('metal'))}
 if(i===1){cap(q=>q<40?34:q<72?mx(34,2,(q-40)/32):q<105?-16:-44,4);for(let k=0;k<4;k++)for(let a=-54;a<=54;a+=8)L({a0:J(a,3),e0:34+k*13,a1:a<0?-168:168,e1:J(48-k*7,5),l:[3,20-k*3,9],w:J(17,2),n:9});for(let a=60;a<301;a+=11)L({a0:a,e0:28,a1:a,e1:Math.abs(((a+180)%360)-180)>110?-40:-12,l:[4,6,2],w:15});
  const be=new Geo(),R=[];for(let r=0;r<=16;r++){const row=[];for(let j=0;j<=44;j++){const u=j/44*2-1,a=u*1.62,hi=mx(-.30,.02,Math.abs(u)**2.2)-(Math.abs(u)<.3?.0:0),e=mx(hi-.16*(1-Math.min(1,Math.abs(u)*3.2)),-1.12,r/16),k=1.0+.045*Math.sin(Math.PI*Math.min(1,r/16*1.1))*(1-Math.abs(u)**6);const ch=Math.sin(e)<0?1-.16*Math.pow(-Math.sin(e),1.4):1;row.push(V(Math.cos(e)*Math.sin(a)*.94*ch*k,Math.sin(e)*1.07*k,Math.cos(e)*Math.cos(a)*.945*k))}R.push(row)}be.grid(R,C0.clone().multiplyScalar(.8),{flip:1});const geo=be.build();M(geo,vcm('wool',{fab:{t:'fuzz',s:[16,16],k:.03,sh:.2}}));for(let n=1;n<5;n++)M(geo,vcm('wool',{shell:[.012*n,.1+n*.13,0],fab:{t:'fuzz',s:[24,24],k:0,cav:0,sh:.3}}));
  const ms=new Geo();for(const s of[-1,1])ms.tube(new T.CatmullRomCurve3([V(s*.02,-.32,.98),V(s*.18,-.33,.95),V(s*.34,-.44,.86)]).getPoints(8),t=>.062*(1-.5*t),{r:8,flat:.6,col:C0});M(ms.build(),vcm('hair'))}
 if(i===2){cap(q=>q<40?30:q<74?mx(30,0,(q-40)/34):q<105?-14:-44,3);for(let k=0;k<3;k++)for(let a=-176;a<180;a+=9){const q=Math.abs(a);if(q<100)L({a0:a,e0:q<46?33+k*14:mx(28,-6,(q-46)/54)+k*18,a1:180+J(0,8),e1:J(66,4),l:[2,12+k*3,8],w:J(17,2),n:10,m:14});else L({a0:a,e0:-34+k*16,a1:180,e1:64,l:[2,8+k*2,8],w:16,n:10,m:14})}
  const c=V(0,1.34,-.2);hg.ball(c,.36,C0.clone().multiplyScalar(.7),[1,.86,1],20);for(let k=0;k<13;k++){const p=[];for(let j=0;j<16;j++){const a=k*.5+j*.36,t=(j/15-.5)*2,r=.4*Math.sqrt(1-t*t*.75);p.push(c.clone().add(V(Math.cos(a)*r,t*.34,Math.sin(a)*r)))}hg.tube(p,.085,{r:7,flat:.6,col:C0.clone().multiplyScalar(rnd(.85,1.12)),per:24})}
  const gd=new Geo();for(const s of[-1,1]){const p=[];for(let k=0;k<=32;k++){const a=k/32*6.2832;p.push(V(s*.35+Math.cos(a)*.29,.08+Math.sin(a)*.27,.985-Math.abs(Math.cos(a)*.29+.35)*.13))}gd.tube(p,.024,{r:7,col:Li('#e6b95c'),cap:0});gd.tube(new T.CatmullRomCurve3([V(s*.63,.12,.9),V(s*.86,.13,.5),V(s*.94,.06,-.02)]).getPoints(8),.018,{r:6,col:Li('#e6b95c')})}gd.tube([V(-.07,.13,.98),V(0,.16,1.0),V(.07,.13,.98)],.022,{r:7,col:Li('#e6b95c')});M(gd.build(),vcm('metal'))}
 M(hg.build(),vcm('hair'));
 // 팔, 손, 점수판
 const cy=new T.CylinderGeometry(.9,1.08,1,22,1),am=std(top,{roughness:i===1?.7:.92}),A=[0,1,2,3].map(()=>M(cy,am,g)),J2=[0,1].map(()=>M(new T.SphereGeometry(.262,18,14),am,g)),Sh=[-1,1].map(s=>{const q=M(new T.SphereGeometry(.4,20,14),am,g);q.position.set(s*.98,4.0,.02);q.scale.set(1,1,.95);return q}),Hn=['relax','fist'].map((k,s)=>{const q=new T.Mesh(Body.handGeo(k,s),ENG.cloth('skin',{skin:false,color:sk}));q.scale.setScalar(1.75);q.castShadow=true;g.add(q);return q}),cf=[0,1].map(()=>M(new T.CylinderGeometry(.25,.25,.16,20),std(i===1?'#fbf9f4':top,{roughness:.8}),g));
 const pd=new T.Group();g.add(pd);put(pd,new T.CylinderGeometry(.07,.08,2,14),std('#9a6232',{roughness:.45}),0,.1,0).castShadow=true;const bd=put(pd,new T.CylinderGeometry(1.3,1.3,.2,56),std('#1c1a3c',{roughness:.3}),0,2.1,0);bd.rotation.x=Math.PI/2;bd.castShadow=true;const rimM=ENG.glow('#ffffff',1),rim=put(pd,new T.TorusGeometry(1.29,.055,12,64),rimM,0,2.1,.02),sc=cv(256,256),st=new T.CanvasTexture(sc);st.encoding=T.sRGBEncoding;st.anisotropy=8;put(pd,new T.CircleGeometry(1.2,56),new T.MeshStandardMaterial({map:st,roughness:.35,envMapIntensity:.4}),0,2.1,.104);const bb=put(pd,new T.CircleGeometry(1.2,56),std('#fff'),0,2.1,-.104);bb.rotation.y=Math.PI;
 const score=v=>{const x=sc.getContext('2d');x.fillStyle='#fdfcf8';x.fillRect(0,0,256,256);if(v!=='')text(sc,v,128,140,v>99?112:158,'#1c1a3c');st.needsUpdate=true;rimM.color.copy(Li(v>=80?'#ffc53d':v>=55?'#fff3da':v===''?'#fff3da':'#7fa4ff'))};score('');
 const arm=(k,s,hand,dirH)=>{const a=V(s*1.02,4.0,.05),d=hand.clone().sub(a),l=Math.min(d.length(),2.5),mid=a.clone().addScaledVector(d,.5),off=Math.sqrt(Math.max(0,1.3*1.3-(l/2)**2)),e=mid.add(V(s*off*.8,-off*.35,-off*.2));limb(A[k*2],a,e,.29);const w=hand.clone().addScaledVector(hand.clone().sub(e).normalize(),-.12);limb(A[k*2+1],w,e,.215);A[k*2+1].scale.x=A[k*2+1].scale.z=.215;J2[k].position.copy(e);const f=hand.clone().sub(e).normalize();cf[k].position.copy(w);cf[k].quaternion.setFromUnitVectors(V(0,1,0),f);Hn[k].position.copy(w).addScaledVector(f,.05);Hn[k].quaternion.setFromUnitVectors(V(0,-1,0),f);if(dirH)Hn[k].rotateY(dirH)};
 const mood=m=>{mouth.forEach((q,k)=>q.visible=k===m);lids.forEach(l=>l.rotation.x=m===0?-.25:m===2?-.95:-.72);brows.forEach(([q,s])=>{q.rotation.z=(m===0?.34:m===2?-.1:0)*s;q.position.y=(i===1?.44:.42)+(m===2?.07:m===0?-.05:0)})};mood(1);
 g.traverse(q=>{if(q.isMesh)q.frustumCulled=false});
 return{g,h,score,mood,raise(k,t,f=1){const c=cl(k),w=Math.sin(t/260)*.045*c,X=mx(.72,1.5,k),y=mx(3.5,5.55,k),z=mx(1.62,.95,c);arm(1,1,V(X,y,z),1.4*(1-c)+1.2*c);pd.position.set(X+.02,y+.72,z+.03);pd.rotation.set(0,Math.PI*(1-f),-.05+w);pd.scale.setScalar(Math.max(.01,cl(k*2.5)));pd.visible=k>.02;arm(0,-1,V(-.72,3.5,1.62),-1.4)}}}

/* ---------- 관객 ---------- */
function people(seats){const Geo=Body.Geo,w=new T.Color(1,1,1),b=new Geo(),pr=[[1.62,.17,.17],[1.52,.42,.27],[1.34,.62,.35],[1.0,.6,.4],[.5,.52,.42],[0,.62,.5]];b.grid(new T.CatmullRomCurve3(pr.map(p=>V(p[0],p[1],p[2]))).getPoints(14).map(p=>Array.from({length:18},(_,j)=>{const a=j/18*6.2832;return V(Math.cos(a)*p.y,p.x,Math.sin(a)*p.z)})),w,{closed:1});
 for(const s of[-1,1]){b.tube(new T.CatmullRomCurve3([V(s*.52,1.38,0),V(s*.72,.85,.1),V(s*.4,.42,.62)]).getPoints(7),.15,{r:8,col:w});b.tube([V(s*.25,.1,.2),V(s*.27,.12,.85),V(s*.27,-.7,.95)],.2,{r:8,col:w})}
 const h=new Geo();h.ball(V(0,2.02,.03),.31,w,[.9,1.12,.98],16);h.tube([V(0,1.5,0),V(0,1.8,.02)],.13,{r:10,col:w});for(const s of[-1,1])h.ball(V(s*.38,.44,.68),.11,w,[1,1,1],8);
 const hs=[g=>g.ball(V(0,2.12,-.05),.33,w,[.98,1.0,1.0],14),g=>{g.ball(V(0,2.1,-.06),.35,w,[1.02,1.02,1.0],14);g.ball(V(0,1.82,-.14),.32,w,[1.1,1.0,.75],12)},g=>{g.ball(V(0,2.11,-.06),.34,w,[1,1,1],14);g.ball(V(0,2.5,-.14),.15,w)},g=>{g.ball(V(0,2.1,-.06),.35,w,[1.02,1.02,1.0],14);g.ball(V(0,1.5,-.2),.33,w,[.95,1.6,.55],12)}].map(f=>{const g=new Geo();f(g);return g.build()});
 const uT={value:0},mat=r=>{const m=std('#fff',{roughness:r,envMapIntensity:.25});m.onBeforeCompile=s=>{s.uniforms.uT=uT;s.vertexShader='uniform float uT;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n#ifdef USE_INSTANCING\nfloat ph=instanceMatrix[3].x*2.1+instanceMatrix[3].z*1.3;transformed.x+=sin(uT*1.1+ph)*.035*position.y;transformed.z+=sin(uT*.8+ph*1.7)*.025*position.y;\n#endif')};m.customProgramCacheKey=()=>'crowd';return m};
 const o=new T.Object3D(),C=new T.Color(),im=(g,m,n)=>{const q=new T.InstancedMesh(g,m,n);q.frustumCulled=false;q.layers.set(1);scene.add(q);return q},n=seats.length,B=im(b.build(),mat(.85),n),Hd=im(h.build(),mat(.6),n),hx=hs.map(g=>im(g,mat(.55),Math.ceil(n/4)+1)),cnt=[0,0,0,0],cl0=['#3a4560','#6a548a','#3f5d8a','#8a4458','#4a4a58','#8f7a5c','#2f6a68','#8f8a9a','#6a3650'],sk0=['#e8b896','#d39c74','#a86f4a','#f0c9ab','#7a4a30'],hr0=['#1a1414','#2c1d18','#4a2f1e','#1d1a1e','#8a5a34','#c9b8a8'];
 seats.forEach((q,i)=>{o.position.set(q[0],q[1],q[2]);o.rotation.set(0,q[3]+rnd(-.12,.12),0);const s=1.7*rnd(.94,1.06);o.scale.set(s,s,s);o.updateMatrix();B.setMatrixAt(i,o.matrix);B.setColorAt(i,C.copy(Li(cl0[Math.random()*9|0])));Hd.setMatrixAt(i,o.matrix);Hd.setColorAt(i,C.copy(Li(sk0[Math.random()*5|0])));const k=i%4;hx[k].setMatrixAt(cnt[k],o.matrix);hx[k].setColorAt(cnt[k]++,C.copy(Li(hr0[Math.random()*6|0])))});hx.forEach((q,k)=>q.count=cnt[k]);
 const ph=seats.filter((_,i)=>i%5===2),pm=im(new T.BoxGeometry(.2,.36,.02),ENG.glow('#a9cfff',.9),ph.length);ph.forEach((q,i)=>{o.position.set(q[0]+Math.sin(q[3])*1.25,q[1]+3.1,q[2]+Math.cos(q[3])*1.25);o.rotation.set(-.15,q[3]+Math.PI,0);o.scale.setScalar(1.4);o.updateMatrix();pm.setMatrixAt(i,o.matrix)});return uT}

/* ---------- 무대 ---------- */
function stage(){
 T=THREE;scene=new T.Scene();scene.fog=new T.Fog('#0a0817',26,96);cam=new T.PerspectiveCamera(42,1,.6,170);W={};G=Body.init();
 W.env=ENG.env([[0,16,2,10,26,'#fff3dd',5],[-11,8,2,3,16,'#8fb4ff',5],[11,8,2,3,16,'#ff8fc4',4],[0,7,-14,16,9,'#ffb27a',2.4],[0,6,14,14,4,'#fff0da',2.6]],'#0c0a18');
 W.hemi=new T.HemisphereLight('#cfd4ff','#3a2c4c',.34);W.key=new T.DirectionalLight('#fff0dc',1.05);W.key.castShadow=true;W.key.shadow.mapSize.set(1536,1536);Object.assign(W.key.shadow.camera,{left:-5.5,right:5.5,top:9.5,bottom:-3,near:1,far:40});W.key.shadow.bias=-.0005;W.key.shadow.normalBias=.022;W.rimA=new T.DirectionalLight('#7fa8ff',.9);W.rimB=new T.DirectionalLight('#ff86b8',.6);W.jl=new T.PointLight('#fff0dd',.95,24,1.3);W.jl.position.set(1.5,9.5,JZ-8.5);scene.add(W.hemi,W.key,W.key.target,W.rimA,W.rimA.target,W.rimB,W.rimB.target,W.jl);
 for(const l of[W.hemi,W.key,W.rimA,W.rimB,W.jl])l.layers.enableAll();
 // 런웨이: 거울처럼 비치는 검은 바닥과 빛 테두리
 const L=44,rt=cv(64,512),x=rt.getContext('2d');x.fillStyle='#14141c';x.fillRect(0,0,64,512);for(let i=0;i<11;i++){x.fillStyle='#07070b';x.fillRect(0,i*46.5,64,1.6);x.fillStyle='#20202b';x.fillRect(0,i*46.5+1.6,64,.8)}const rm=new T.CanvasTexture(rt);rm.encoding=T.sRGBEncoding;rm.anisotropy=8;
 const fl=put(scene,new T.PlaneGeometry(6.4,L).rotateX(-Math.PI/2),ENG.gloss({map:rm,roughness:.32,envMap:W.env,envMapIntensity:.5},1.15,1),0,0,-L/2+3.6);fl.receiveShadow=true;const sd=std('#0f0f16',{roughness:.4,envMap:W.env});put(scene,new T.BoxGeometry(6.4,.88,L),sd,0,-.46,-L/2+3.6);
 const gw=ENG.glow('#ffe9c9',1),ln=(a,b,c,x,y,z)=>mir(put(scene,new T.BoxGeometry(a,b,c),gw,x,y,z));for(const s of[-1,1]){ln(.07,.05,L,s*3.17,.03,-L/2+3.6);ln(.05,.06,L,s*3.22,-.62,-L/2+3.6)}ln(6.4,.05,.07,0,.03,3.57);ln(6.44,.06,.05,0,-.62,3.62);
 // 빛 문틀이 줄지어 선 통로
 W.arch=[];for(let i=0;i<5;i++){const z=-36+i*7.2,m=ENG.glow('#ffffff',1),g=new T.Group(),X=8.7,H=13.6,f=std('#0c0b14',{roughness:.45,envMap:W.env});for(const s of[-1,1]){put(g,new T.BoxGeometry(.2,H,.34),f,s*(X+.12),H/2-.9,0);put(g,new T.BoxGeometry(.075,H-.1,.05),m,s*(X+.02),H/2-.95,.19)}put(g,new T.BoxGeometry(X*2+.44,.2,.34),f,0,H-.8,0);put(g,new T.BoxGeometry(X*2,.075,.05),m,0,H-.9,.19);g.position.z=z;scene.add(g);mir(g);W.arch.push(m)}
 // 전광판
 W.led=ledMat();const led=put(scene,new T.PlaneGeometry(25,16.5),W.led,0,7.6,-40.4);led.layers.set(1);led.layers.enable(2);
 // 홀 바닥과 벽
 const hf=put(scene,new T.PlaneGeometry(150,150).rotateX(-Math.PI/2),std('#0a0814',{roughness:1,envMapIntensity:.0}),0,-.92,0,1);
 W.wall=new T.ShaderMaterial({uniforms:{c1:{value:Li('#5a2a8a')},c2:{value:Li('#0a0716')},k:{value:1}},side:T.BackSide,toneMapped:false,fog:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;uniform vec3 c1,c2;uniform float k;void main(){float a=atan(p.x,p.z);float s=.62+.38*pow(abs(sin(a*34.)),.5);float g=exp(-max(p.y+1.,0.)*.16);vec3 c=mix(c2,c1,g*s*k*.55);gl_FragColor=vec4(pow(c,vec3(.4545)),1.);}'});put(scene,new T.CylinderGeometry(46,46,46,72,1,true),W.wall,0,20,-2,1);
 // 움직이는 조명
 const bmat=c=>new T.ShaderMaterial(addA({uniforms:{c:{value:Li(c)},k:{value:1}},side:T.DoubleSide,vertexShader:'varying vec2 v;varying vec3 n,e;void main(){v=uv;vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-m.xyz);gl_Position=projectionMatrix*m;}',fragmentShader:'varying vec2 v;varying vec3 n,e;uniform vec3 c;uniform float k;void main(){float f=pow(abs(dot(normalize(n),normalize(e))),2.2);gl_FragColor=vec4(pow(c,vec3(.4545)),f*pow(v.y,1.9)*.2*k);}'}));
 const cg=new T.CylinderGeometry(.18,2.3,16,40,1,true),hous=std('#15141d',{roughness:.35,metalness:.6,envMap:W.env}),disc=new T.CircleGeometry(.36,24).rotateX(Math.PI/2);W.beam=[];
 for(let i=0;i<6;i++)for(const s of[-1,1]){const p=new T.Group();p.position.set(s*7.4,14.6,-32+i*7);const m=bmat(i%2?'#ffd9a6':s>0?'#ff9ac8':'#9dbcff');put(p,new T.CylinderGeometry(.34,.48,.95,22),hous,0,.1,0);put(p,new T.TorusGeometry(.5,.05,8,24),hous,0,-.32,0).rotation.x=Math.PI/2;put(p,disc,ENG.glow('#fff4e0',1),0,-.4,0);put(p,cg,m,0,-8.4,0).renderOrder=5;p.rotation.z=-s*.42;scene.add(p);W.beam.push([p,s,i,m])}
 for(const s of[-1,1])for(const y of[15.2,15.9])put(scene,new T.CylinderGeometry(.07,.07,46,8).rotateX(Math.PI/2),hous,s*7.4,y,-14);
 // 떠다니는 먼지 빛
 {const n=260,p=new Float32Array(n*3);for(let i=0;i<n;i++){p[i*3]=rnd(-7,7);p[i*3+1]=rnd(.2,12);p[i*3+2]=rnd(-34,14)}const g=new T.BufferGeometry();g.setAttribute('position',new T.BufferAttribute(p,3));W.dust=new T.ShaderMaterial(addA({uniforms:{t:{value:0},h:{value:800}},vertexShader:'uniform float t,h;varying float a;void main(){vec3 p=position;p.x+=sin(t*.3+p.z)*.6;p.y=mod(p.y+t*.12+sin(p.x)*.3,12.);vec4 m=modelViewMatrix*vec4(p,1.);a=.5+.5*sin(t*1.7+p.z*5.);gl_PointSize=clamp(h*.045/-m.z,1.,9.);gl_Position=projectionMatrix*m;}',fragmentShader:'varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(1.,.93,.8,smoothstep(.5,0.,d)*a*.55);}'}));const q=new T.Points(g,W.dust);q.frustumCulled=false;scene.add(q)}
 // 관객
 const seats=[];for(let r=0;r<4;r++)for(let i=0;i<20;i++)for(const s of[-1,1])if(i<11||r<3)seats.push([s*((i<11?5.5:13.6)+r*2.2)+rnd(-.12,.12),r*.72-(i<11?.35:.1),-33+i*2.55+(r%2)*1.25,s>0?-Math.PI/2:Math.PI/2]);for(let r=0;r<4;r++)for(let i=0;i<13;i++)seats.push([(i-6)*2.35+(r%2)*1.15,r*.95+.1,25.5+r*2.7,Math.PI]);W.near=seats.filter(q=>q[2]<2);W.crowd=people(seats);
 // 플래시
 const fc=cv(128,128),f=fc.getContext('2d');f.translate(64,64);const rg=f.createRadialGradient(0,0,0,0,0,62);rg.addColorStop(0,'#fff');rg.addColorStop(.16,'#fffffff0');rg.addColorStop(.4,'#cfe0ff50');rg.addColorStop(1,'#fff0');f.fillStyle=rg;f.fillRect(-64,-64,128,128);for(const[a,w]of[[0,2.6],[Math.PI/2,1.5]]){f.save();f.rotate(a);const g=f.createLinearGradient(-62,0,62,0);g.addColorStop(0,'#fff0');g.addColorStop(.5,'#fff');g.addColorStop(1,'#fff0');f.fillStyle=g;f.fillRect(-62,-w/2,124,w);f.restore()}const ftx=new T.CanvasTexture(fc);
 W.fl=Array.from({length:14},()=>{const q=new T.Sprite(new T.SpriteMaterial(addA({map:ftx,blendDstAlpha:T.OneMinusSrcAlphaFactor})));q.visible=false;q.renderOrder=6;scene.add(q);return{q,t:-9e9}});
 // 포즈마다 켜지는 빛 고리
 W.halo=[4.5,5.05].map((r,i)=>{const m=ENG.glow('#ffffff',1),q=put(scene,new T.TorusGeometry(r,i?.022:.075,10,120),m);q.visible=false;q.layers.enable(2);return[q,m]});
 // 심사위원 뒤쪽 빛기둥과 화면
 W.led2=ledMat();const l2=put(scene,new T.PlaneGeometry(46,15),W.led2,0,17.5,41);l2.rotation.y=Math.PI;l2.layers.set(1);W.col=[];for(let i=0;i<9;i++){const m=ENG.glow('#ffffff',1);put(scene,new T.BoxGeometry(.5,8.4,.2),m,(i-4)*5.2,5.4,41.5,1);W.col.push(m)}
 // 심사석
 const wd=DX*3+1.3,dk=cv(1536,384),d=dk.getContext('2d');d.fillStyle='#000';d.fillRect(0,0,1536,384);JN.forEach((q,i)=>{const X=1536*(.5+(i-1)*DX/wd);text(dk,q[1],X,196,112,'#fff3df')});const dt=new T.CanvasTexture(dk);dt.encoding=T.sRGBEncoding;dt.anisotropy=8;
 const dg=new T.Group(),R=60,rows=y=>Array.from({length:R+1},(_,j)=>{const u=j/R*2-1,a=u*(wd/2);return V(-a,y,JZ-2.5+Math.pow(Math.abs(u),2.4)*.9)}),dgeo=new Body.Geo().grid([1.98,1.9,1.2,.2,-.8,-.9].map((y,k)=>rows(y).map(p=>(p.z+=k===0?.05:0,p))),Li('#17151f'),{flip:1}).build(),uvs=dgeo.attributes.uv;for(let i=0;i<uvs.count;i++){const p=dgeo.attributes.position;uvs.setXY(i,.5-p.getX(i)/wd,(p.getY(i)+.9)/2.88)}
 const dm=new T.MeshStandardMaterial({color:Li('#16141f'),roughness:.28,metalness:.2,envMap:W.env,envMapIntensity:.9,emissiveMap:dt,emissive:new T.Color(1,1,1),emissiveIntensity:1,side:T.DoubleSide});put(dg,dgeo,dm).receiveShadow=true;
 const tp=new Body.Geo().grid([0,.35,1].map(k=>rows(2.02).map((p,j)=>V(p.x*(k?1:1.015),2.02-(k?0:.02),mx(p.z-.12,JZ-.35,k)))),Li('#26232f'),{flip:0}).build();put(dg,tp,new T.MeshStandardMaterial({color:Li('#2a2635'),roughness:.25,envMap:W.env,envMapIntensity:.8,side:T.DoubleSide})).receiveShadow=true;
 for(const[y,r]of[[2.0,.035],[-.78,.03]])put(dg,new Body.Geo().tube(rows(y).map(p=>(p.z-=.13,p)),r,{r:7}).build(),gw);scene.add(dg);
 W.j=[0,1,2].map(i=>{const q=judgeMan(i);q.g.position.set(-(i-1)*DX,-1.45,JZ);q.g.rotation.y=Math.PI;q.g.traverse(m=>{if(m.material)for(const k of[].concat(m.material))if('envMap'in k&&!k.envMap)k.envMap=W.env});scene.add(q.g);q.raise(0,0);return q});W.jg=[dg,...W.j.map(q=>q.g)];
 // 색종이
 W.cf=new T.InstancedMesh(new T.PlaneGeometry(.17,.27),new T.MeshStandardMaterial({side:T.DoubleSide,roughness:.25,metalness:.5,envMap:W.env,envMapIntensity:1.4}),220);W.cf.frustumCulled=false;const cc=['#ffd36b','#ff5a5a','#5aa8ff','#ffffff','#ff9ad5'],C=new T.Color();for(let i=0;i<220;i++)W.cf.setColorAt(i,C.copy(Li(cc[i%5])));W.cf.visible=false;scene.add(W.cf);W.o=new T.Object3D();
 scene.traverse(q=>{if(q.isLight)q.layers.enableAll()})}

/* ---------- 카메라 ---------- */
let low=0;const far=(h,w,f)=>{const t=Math.tan(f*Math.PI/360);return Math.max(h/2/t/(1-low),w/2/(t*cam.aspect))};
function wideJ(){const n=cam.aspect<.6,f=n?52:46,a=n?.5:.22,d=Math.min(JZ+2,far(9.4,n?11.7:12.8,f)),c=[n?-.25:-.6,4.6,JZ-1];return{p:[c[0]+Math.sin(a)*d,c[1]+d*.05,c[2]-Math.cos(a)*d],t:c,f}}
function nearJ(i){const f=38,d=far(8.2,5.7,f),x=-(i-1)*DX-.72,a=(i-1)*.12+.05;return{p:[x+Math.sin(a)*d,5.0,JZ-1-Math.cos(a)*d],t:[x,5.0,JZ-1],f}}
const lerpC=(a,b,k)=>({p:a.p.map((v,i)=>mx(v,b.p[i],k)),t:a.t.map((v,i)=>mx(v,b.t[i],k)),f:mx(a.f,b.f,k),ro:mx(a.ro||0,b.ro||0,k)});
// 탁 · 탁 · 탁: 왼쪽 아래 → 오른쪽 위 → 정면
const ANG=[[-.62,1.15,10.6,.1],[.66,6.6,10.2,-.09],[.06,3.2,9.6,0]];
function cutCam(t){const n=Math.min(2,Math.floor((t-C0)/CD)),e=t-C0-n*CD,S=opt.cut[n],[a0,h,H,ro]=ANG[n],sg=opt.side,back=Math.abs(S.yaw)>2?.55:0,a=(a0+(n===2?0:Math.sign(a0)*back*.4))*sg+e/CD*.07*sg,d=far(H,5.7,38)*(1+(calm()?0:.4*(1-sm(e/190))))-e/CD*.4,ty=4.25-S.drop*.62;
 return{p:[Math.sin(a)*d+S.p.x*.6,Math.max(.5,h-S.drop*.25),Math.cos(a)*d+S.p.z*.5],t:[S.p.x*.6,ty,S.p.z*.5],f:38,ro:calm()?0:ro*sg}}
function shot(t,z){
 const wk=W1-W0,wa=W0+wk*.38,wb=W0+wk*.7;
 if(t<wa){const k=sm((t-W0)/(wa-W0));return{p:[mx(-1.4,1,k),mx(1.2,2.8,k),z+far(10.2,4.6,38)+mx(5,1.5,k)],t:[0,4.3,z],f:38}}
 if(t<wb){const k=(t-wa)/(wb-wa),d=far(9.8,4.6,36),x=mx(4.6,3.9,k);return{p:[x,mx(5.2,3.6,k),z+Math.sqrt(Math.max(4,d*d-x*x))*mx(.88,1.04,k)],t:[0,4.15,z+.3],f:36}}
 if(t<C0){const k=sm((t-wb)/(W1-wb));return{p:[mx(1.3,-.6,k),mx(1.5,1.9,k),mx(far(10,4.6,38)+3.5,far(9.4,4.6,38)+.6,k)],t:[0,4.3,Math.min(0,z)],f:38}}
 if(t<TURN)return cutCam(t);
 const a=cutCam(TURN),P=(q,h,d,y,f)=>({p:[Math.sin(q)*d,h,Math.cos(q)*d],t:[0,y,0],f}),w=wideJ();
 if(t<LOOK){const k=sm((t-TURN)/(LOOK-TURN)),dir=c=>{const d=[0,1,2].map(i=>c.t[i]-c.p[i]),h=Math.hypot(d[0],d[2]);return[Math.atan2(d[0],d[2]),Math.atan2(d[1],h)]},A=dir(a),E=dir(w),ya=mx(A[0]<0?A[0]+Math.PI*2:A[0],E[0],k),pi=mx(A[1],E[1],k)-Math.sin(k*Math.PI)*.12,p=[0,1,2].map(i=>mx(a.p[i],w.p[i],i===1?sm(k*1.5):k));p[0]+=Math.sin(k*Math.PI)*3.6;
  return{p,t:[p[0]+Math.sin(ya)*Math.cos(pi)*10,p[1]+Math.sin(pi)*10,p[2]+Math.cos(ya)*Math.cos(pi)*10],f:mx(a.f,w.f,k)}}
 if(t<J0)return w;for(let i=0;i<3;i++)if(t<J0+GAP*(i+1)){const n=nearJ(i);return lerpC(i?nearJ(i-1):w,n,sm((t-J0-GAP*i)/650))}
 if(t<BACK)return lerpC(nearJ(2),w,sm((t-J0-GAP*3)/800));
 const q=(t-BACK)%13000;if(q<7000){const b=q/7000;const D=12.2,f=Math.atan(Math.max(4.9/(1-low),2.7/cam.aspect)/D)*360/Math.PI;return P(mx(-.4,.4,b),2.9,D,4.3,f)}return w}

/* ---------- 소리 ---------- */
function flash(n,t){for(let i=0;i<n;i++){const f=W.fl[cue.fi=(cue.fi+1)%W.fl.length],s=W.near[Math.random()*W.near.length|0];f.t=t+i*28;f.q.position.set(s[0],s[1]+3.3,mx(s[2],-7,.35))}Snd.fx('snap',n)}

/* ---------- 한 장면 ---------- */
const wz=t=>mx(-33,0,cl((t-W0)/(W1-W0)));
function paint(t,dt=.016){
 const lt=t<TURN?0:t<SUM?.25*sm((t-TURN)/1200):opt.cov||.25;low=dt>=.5?lt:low+(lt-low)*(1-Math.exp(-dt*6));if(t<TURN)low=0;
 const z=wz(t),mv=t>W0&&t<W1,ph=(t-W0)/STEP*Math.PI,ci=t<C0?-1:Math.min(2,Math.floor((t-C0)/CD)),{walk,hands,euler,blend,mixS,apply}=Move;let P;
 if(ci<0){const e=walk(mv?ph:Math.round((W1-W0)/STEP)*Math.PI,G);P=euler(t<=W0?blend(e,Move.REST,1):t<W1?e:blend(walk((W1-W0)/STEP*Math.PI,G),hands({...Move.STAND},G),sm((t-W1)/220)))}
 else{const e=t-C0-ci*CD;P=mixS(ci?opt.cut[ci-1]:opt.stand,opt.cut[ci],calm()?1:sm(e/115));P.p.y+=Math.sin(t/700)*.012}
 if(t>=BACK){const n=opt.sum,q=hands({...(n>=76?Move.JOY:n>=52?Move.OK:Move.SAD)},G),d=t-BACK;if(n>=76){const h=Math.abs(Math.sin(d/330));q.y=h*.42;q.knL=[(1-h)*.35,0,0];q.knR=[(1-h)*.35,0,0];q.hiL=[-(1-h)*.17,0,-.08];q.hiR=[-(1-h)*.17,0,.08]}else if(n>=52)q.elR=[q.elR[0],0,q.elR[2]+Math.sin(d/150)*.38];else q.head=[q.head[0],Math.sin(d/420)*.22,0];P=mixS(opt.cut[2],euler(blend(q,{},0)),sm(d/500))}
 apply(G,P);G.position.set(0,0,z);Body.springs(dt);
 cam.aspect=ENG.ren.domElement.width/ENG.ren.domElement.height;const c=calm()?shot(t<C0?W1:t<TURN?t:t<LOOK?LOOK:t<J0?J0-1:t<J0+GAP*3?J0+GAP*Math.floor((t-J0)/GAP)+700:t<BACK?BACK-1:BACK+3500,z):shot(t,z);cam.position.set(...c.p);cam.fov=c.f;const cw=ENG.ren.domElement.width,ch=ENG.ren.domElement.height;if(low>.002)cam.setViewOffset(cw,ch,0,low*ch/2,cw,ch);else if(cam.view)cam.view=null;cam.updateProjectionMatrix();cam.lookAt(...c.t);if(c.ro)cam.rotateZ(c.ro);
 // 조명: 포즈 때는 어둡고 강하게
 const cut=t>=C0&&t<TURN,e=cut?t-C0-ci*CD:9e9,dim=cut?1:t>=TURN?1-sm((t-TURN)/500):0,ju=sm((t-TURN)/900)*(1-sm((t-BACK)/400));
 W.key.position.set(3.6,12.5,z+10.5);W.key.target.position.set(0,3.4,z);W.rimA.position.set(-8,8,z-9);W.rimA.target.position.set(0,4,z);W.rimB.position.set(8,6,z-7);W.rimB.target.position.set(0,4,z);if(ju>.5){W.key.position.set(5,13,JZ-14);W.key.target.position.set(0,3,JZ);W.rimA.position.set(-8,9,JZ+8);W.rimA.target.position.set(0,4,JZ);W.rimB.position.set(8,8,JZ+8);W.rimB.target.position.set(0,4,JZ)}
 W.hemi.intensity=mx(.4,.3,dim);W.key.intensity=mx(1,1.12,dim)*mx(1,.82,ju);W.rimA.intensity=mx(.8,1.5,dim);W.rimB.intensity=mx(.55,1.15,dim);W.jl.intensity=.35+.6*ju;
 W.led2.uniforms.t.value=t/1400;W.led2.uniforms.k.value=.62;W.col.forEach((m,i)=>m.color.copy(W.pal[i%2]).multiplyScalar(.35+.4*(.5+.5*Math.sin(t/600+i*1.3))));W.led.uniforms.t.value=t/1000;W.led.uniforms.k.value=mx(.92,.5,dim);W.wall.uniforms.k.value=mx(1,.45,dim);W.dust.uniforms.t.value=t/1000;W.dust.uniforms.h.value=ENG.ren.domElement.height;W.crowd.value=t/1000;
 const pu=calm()||t<0?0:Math.exp(-(t/STEP%1)*3.4);W.led.uniforms.k.value*=1+.16*pu;
 W.arch.forEach((m,i)=>{const w=.5+.5*Math.cos(t/STEP*Math.PI/2-i*1.2),k=cut?(i%2?.18:.4):mx(.35,1,w);m.color.copy(W.pal[0]).lerp(W.pal[1],i/4).multiplyScalar(k*(1.12+.38*pu))});
 for(const[p,s,i,m]of W.beam){p.rotation.x=Math.sin(t/STEP*Math.PI/4+i*.9)*.22;p.rotation.z=-s*(.42+.1*Math.sin(t/STEP*Math.PI/8+i));m.uniforms.k.value=mx(.94,1.,dim)*(1+.22*pu)}
 W.halo.forEach(([q,m],i)=>{q.visible=cut;if(cut){const k=bk(e/260),d=V(...c.t).sub(V(...c.p)).normalize();q.position.set(...c.t).addScaledVector(d,4.2+i*.5);q.position.y=Math.max(q.position.y,3.6);q.lookAt(cam.position);q.scale.setScalar(mx(.55,1,k)*(i?1+e/CD*.09:1));m.color.copy(W.pal[ci===1?1:0]).lerp(new T.Color(1,1,1),.35).multiplyScalar(i?.8:1.2)}});
 FX.flash=calm()?0:cut?.75*Math.max(0,1-e/150):t<W0?0:0;FX.ca=calm()?0:cut?Math.max(0,1-e/260):0;FX.bloom=cut?1.15+.9*Math.max(0,1-e/300):1.05;FX.vig=mx(.42,.75,dim);FX.fade=sm((t-120)/700);FX.dof=t<TURN?mx(.75,1.2,dim):t<LOOK?.8:t<J0||t>J0+GAP*3&&t<BACK?.7:1.15;FX.con=mx(1.06,1.12,dim);
 {const p=t<C0?0:t<C0+CD*3?1:2;if(cue.p!==p){cue.p=p;opt.phase?.(p)}}
 // 발소리와 음악
 const s=Math.floor((t-W0)/STEP+.02);if(mv&&s!==cue.s){cue.s=s;Snd.fx('step');if(s%2===1&&!calm())flash(1,t)}
 if(cut&&cue.k!==ci){cue.k=ci;if(!calm())flash(6,t);Snd.fx('clap',5+ci*5)}
 if(t>TURN&&!cue.w){cue.w=1;Snd.fx('whoosh')}
 for(const f of W.fl){const k=(t-f.t)/260;f.q.visible=k>=0&&k<1;if(f.q.visible){f.q.scale.setScalar(mx(3.4,1.1,k));f.q.material.opacity=(1-k)**1.5}}
 // 심사
 for(const q of W.jg)q.visible=t>=TURN;
 for(let i=0;i<3;i++){const st=J0+GAP*i,at=st+HIT*.42,d=t-st-HIT,q=W.j[i];q.raise(t>at?bk((t-at)/(HIT*.42)):0,t,sm((d+190)/230));q.h.rotation.set(d>0&&d<900?Math.sin(d/900*Math.PI*4)*.09:Math.sin(t/900+i*2)*.03,Math.sin(t/1300+i)*.09,d<0&&t>st?Math.sin(t/160)*.1:0);
  if(t>st&&d<0&&i&&!cue['h'+i]){cue['h'+i]=1;opt.say?.(-1)}if(t>at&&!cue['u'+i]){cue['u'+i]=1;Snd.fx('lift')}
  if(d>=0&&!done[i]){done[i]=1;const v=opt.scores[i];q.score(v);q.mood(v>=78?2:v>=55?1:0);opt.say?.(i,v);const K=Snd.root(i);if(v>=78){Snd.fx('good',K);Snd.fx('clap',12)}else Snd.fx(v>=55?'soso':'bad',K)}}
 if(t>=SUM&&!done[3]){done[3]=1;opt.say?.(-1);opt.total();const n=opt.sum;if(n>=84){Snd.fx('clap',46);Snd.fx('cheer');cue.c=calm()?0:t}else if(n>=55)Snd.fx('clap',18)}
 W.cf.visible=!!cue.c;if(cue.c){const e=(t-cue.c)/1000,o=W.o;for(let i=0;i<220;i++){const q=(i*.618)%1,r=(i*.383)%1,a=t<BACK;o.position.set((q-.5)*(a?15:12)+Math.sin(e*2+i)*.5,14-((e*(1.7+r*1.6)+r*15)%16),a?JZ-3-r*8:-3+r*8);o.rotation.set(e*3+i,e*2+i*2,i);o.updateMatrix();W.cf.setMatrixAt(i,o.matrix)}W.cf.instanceMatrix.needsUpdate=true}
 ENG.render(scene,cam,0x05040c)}
function loop(now){if(!on)return;const dt=now-prev;prev=now;if(dt>1500)seek(Math.max(0,performance.now()-t0-dt+60));ENG.pace(dt);paint(Math.max(0,performance.now()-t0),Math.min(.05,dt/1000));requestAnimationFrame(loop)}

// 처음 한 번은 장면마다 한 장씩 미리 그려 둔다. 도중에 멈칫하지 않게
let warm=false;function warmup(){if(warm)return;warm=true;const o=opt;opt={...o,say(){},total(){},phase(){}};Snd.hush=true;try{for(const t of[W0+STEP*3,C0+30,J0+HIT+80,SUM+60,BACK+800])paint(t,1)}finally{Snd.hush=false;opt=o;fresh();paint(0,1)}}
function fresh(){done=[];cue={fi:0};W.j.forEach(q=>{q.score('');q.mood(1);q.raise(0,0)});for(const f of W.fl){f.t=-9e9;f.q.visible=false}W.cf.visible=false;low=0}
const now=()=>performance.now()-t0,seek=t=>{t0=performance.now()-t+Snd.start(t/1000)*1000};
Snd.sync=()=>on&&seek(now());
return{
 async play(o){const me=++run;on=false;Snd.unlock();try{const song=Snd.pick(o.again);await ENG.load();if(!scene){try{await document.fonts.load("60px 'Black Han Sans'",'창의성간지력센스0123456789')}catch{}stage()}
   await Body.dress(o.look);let got=false;await Promise.race([song.then(()=>got=true),new Promise(f=>setTimeout(f,4000))]);if(me!==run)return false;if(!got)song.then(()=>me===run&&on&&seek(now()));ENG.attach(document.getElementById('gl'));ENG.size();scene.add(G);G.rotation.set(0,0,0);G.scale.setScalar(1);Body.setEnv(W.env);Body.rest()}
  catch(e){console.error(e);if(me===run)o.total();return false}
  clock(Snd.bpm());const p=o.place%5,pal=PAL[p];W.led2.uniforms.m.value=3;for(const[a,b]of[['c1',0],['c2',1],['c3',2]])W.led2.uniforms[a].value=Li(pal[b]);W.led.uniforms.m.value=p;W.led.uniforms.c1.value=Li(pal[0]);W.led.uniforms.c2.value=Li(pal[1]);W.led.uniforms.c3.value=Li(pal[2]);W.wall.uniforms.c1.value=Li(pal[1]).lerp(Li('#5a2a8a'),.4);W.pal=[Li(pal[0]),Li(pal[1])];
  opt={...o,sum:Math.round(o.scores.reduce((s,x)=>s+x,0)/3),side:Math.random()<.5?1:-1,cut:Move.fill(o.cuts).map(c=>Move.ready(c,G)),stand:Move.euler(Move.blend(Move.hands({...Move.STAND},G),{},0))};fresh();warmup();
  seek(calm()?C0:0);on=true;held=-1;prev=performance.now();requestAnimationFrame(loop);return true},
 stop(){on=false;held=-1;run++;Snd.stop();Object.assign(FX,{flash:0,ca:0,fade:1,bloom:1,vig:.4,dof:1.2,con:1.05})},
 // 건너뛰기 버튼: 걷는 중이면 포즈로, 포즈가 끝났으면 총점으로. 포즈 세 컷은 넘길 수 없다
 skip(){if(!on)return;const t=now();if(t<C0)return seek(Math.max(t,C0-60));if(t<C0+CD*3||t>=SUM)return;opt.scores.forEach((v,i)=>{done[i]=1;W.j[i].score(v);W.j[i].mood(v>=78?2:v>=55?1:0)});seek(SUM)},
 // 다른 앱에 다녀오는 동안은 멈춰 둔다
 pause(){if(on){held=now();on=false;Snd.stop()}},resume(){if(held<0)return;const h=held;held=-1;Snd.unlock();seek(h);on=true;prev=performance.now();requestAnimationFrame(loop)},
 // 화면을 누르면: 걷는 중 → 바로 포즈, 포즈 세 컷 → 그대로, 그 뒤 → 바로 다음 점수, 셋 다 나왔으면 총점
 next(){if(!on)return;const t=now();if(t<C0)return seek(Math.max(t,C0-60));if(t<C0+CD*3||t>=SUM)return;for(let i=0;i<3;i++)if(!done[i])return seek(Math.max(t,J0+GAP*i+HIT-140));seek(SUM)},
 cover(k){if(opt)opt.cov=k},
 still(t,p,side,cov){on=false;opt.cov=cov;if(p)opt.cut=p.map(c=>Move.ready(c,G));if(side)opt.side=side;for(let i=0;i<4;i++)if(t>=(i<3?J0+GAP*i+HIT:SUM)&&!done[i])paint(i<3?J0+GAP*i+HIT+60:SUM+1);paint(t,1);return ENG.ren.domElement.toDataURL('image/jpeg',.92)},
 get T(){return{STEP,W0,W1,C0,CD,TURN,LOOK,J0,GAP,HIT,SUM,BACK,t:on?now():-1}}}
})();
