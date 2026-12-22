/* 옷장 화면: 3D 피팅룸. 손가락으로 밀면 캐릭터가 돈다 */
const Room=(()=>{
let pz=null,tr=null,lastS=null,job=0;
let T,scene,cam,W={},G,host,on=false,prev=0,yaw=0,vy=0,ty=null,view='f',cur=null,want=0,drag=null,pop=0,idle=0,clock=0,first=true,ready=false,frame=0;
const {sm,mx}=Move,cl=ENG.cl,FX=ENG.FX,Li=c=>ENG.Li(c),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const std=(c,x={})=>new T.MeshStandardMaterial({color:Li(c),roughness:.8,envMap:W.env,envMapIntensity:.5,...x});
const put=(g,m,x=0,y=0,z=0,ly)=>{const q=new T.Mesh(g,m);q.position.set(x,y,z);scene.add(q);if(ly!==undefined)q.layers.set(ly);return q};
const VIEW={p:[4.0,9.9,7.4],f:[4.02,8.9,3.6],u:[5.75,5.3,3.3],h:[7.0,3.15,2.2],s:[1.0,3.0,2.6],l:[2.5,6.0,3.2]}; // [바라볼 높이, 담을 높이, 담을 폭]
function wood(){const c=document.createElement('canvas');c.width=512;c.height=512;const x=c.getContext('2d');x.fillStyle='#7a5237';x.fillRect(0,0,512,512);const w=64,h=128;for(let r=-2;r<10;r++)for(let k=-6;k<14;k++){for(const d of[0,1]){x.save();const X=k*w*1.0+(r%2)*0,Y=r*w;x.translate(X+(d?w:0),Y+k*0);x.beginPath();if(d)x.rect(0,(k%2)*w,h,w);else x.rect(0,(k%2)*w,w,h);const l=.82+Math.random()*.36;x.fillStyle=`rgb(${128*l|0},${86*l|0},${56*l|0})`;x.fill();x.strokeStyle='#3d261755';x.lineWidth=1.5;x.stroke();x.restore()}}
 for(let i=0;i<900;i++){x.fillStyle=Math.random()<.5?'#2a170b18':'#ffe0b012';x.fillRect(Math.random()*512,Math.random()*512,2+Math.random()*60,1)}const t=new T.CanvasTexture(c);t.encoding=T.sRGBEncoding;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(7,7);t.anisotropy=8;return t}
function build(){
 T=THREE;scene=new T.Scene();cam=new T.PerspectiveCamera(30,1,.1,120);G=Body.init();
 W.env=ENG.env([[7,9,8,8,10,'#fff1dc',6],[-9,7,5,5,11,'#e6ecff',3.4],[0,15,1,14,14,'#fff6ea',2.6],[0,6,-12,18,9,'#ffd3a3',1.7],[-4,3,11,3,6,'#ffffff',1.8]],'#4a3a34');
 const h=new T.HemisphereLight('#fff4e6','#8a6a58',.5),k=new T.DirectionalLight('#fff0db',1.0),r=new T.DirectionalLight('#c9d8ff',.6),r2=new T.DirectionalLight('#ffc9a0',.4);k.position.set(4.2,11,9);k.target.position.set(0,3.6,0);r.position.set(-7,8,-8);r2.position.set(7,5,-7);k.castShadow=true;k.shadow.mapSize.set(1536,1536);Object.assign(k.shadow.camera,{left:-4.6,right:4.6,top:8.6,bottom:-3.4,near:1,far:30});k.shadow.bias=-.0005;k.shadow.normalBias=.022;scene.add(h,k,k.target,r,r2);for(const l of[h,k,r,r2])l.layers.enableAll();
 const fl=put(new T.PlaneGeometry(60,60).rotateX(-Math.PI/2),std('#ffffff',{map:wood(),roughness:.5}),0,-.36,0,1);fl.receiveShadow=true;
 // 둥근 단: 대리석 + 빛 테
 const mc=document.createElement('canvas');mc.width=mc.height=512;{const x=mc.getContext('2d');x.fillStyle='#b9aea1';x.fillRect(0,0,512,512);for(let i=0;i<26;i++){x.strokeStyle=`rgba(96,78,66,${.08+Math.random()*.22})`;x.lineWidth=.6+Math.random()*2.6;x.beginPath();let a=Math.random()*512,b=Math.random()*512;x.moveTo(a,b);for(let k=0;k<9;k++){a+=(Math.random()-.35)*90;b+=(Math.random()-.5)*80;x.lineTo(a,b)}x.stroke()}}const mt=new T.CanvasTexture(mc);mt.encoding=T.sRGBEncoding;mt.anisotropy=8;
 const top=put(new T.CircleGeometry(2.7,96).rotateX(-Math.PI/2),ENG.gloss({map:mt,roughness:.32,envMap:W.env,envMapIntensity:.3},.5,1.2),0,0,0);top.receiveShadow=true;put(new T.CylinderGeometry(2.7,2.78,.3,96,1,true),std('#a3988b',{roughness:.4}),0,-.15,0);const gw=ENG.glow('#ffe2b4',1);const ring=put(new T.TorusGeometry(2.8,.035,8,120).rotateX(Math.PI/2),gw,0,-.3,0);ring.layers.enable(2);
 // 뒤쪽: 둥근 벽, 아치 조명, 옷걸이 봉과 옷들 (흐리게 보인다)
 const wall=put(new T.CylinderGeometry(15,15,18,80,1,true),std('#a98a72',{side:T.BackSide,roughness:.95}),0,8.4,3,1);
 const sl=new T.InstancedMesh(new T.BoxGeometry(.22,17,.25),std('#7d553a',{roughness:.6}),90),o=new T.Object3D();for(let i=0;i<90;i++){const a=Math.PI+(i/89-.5)*3.5;o.position.set(Math.sin(a)*14.7,8,3+Math.cos(a)*14.7);o.rotation.y=a;o.updateMatrix();sl.setMatrixAt(i,o.matrix)}sl.layers.set(1);sl.frustumCulled=false;scene.add(sl);
 for(const[x,w,hh,c]of[[0,4.7,11.6,'#ffe9c9']]){const s=new T.Shape();s.moveTo(-w,0);s.lineTo(-w,hh-w);s.absarc(0,hh-w,w,Math.PI,0,true);s.lineTo(w,0);const m=put(new T.ShapeGeometry(s,40),new T.MeshBasicMaterial({color:Li('#f3dcc0'),toneMapped:false}),x,-.36,-10.9,1);const p=s.getPoints(60).map(q=>V(q.x+x,q.y-.36,-10.8));put(new Body.Geo().tube(p,.09,{r:8}).build(),ENG.glow(c,1),0,0,0,1)}
 const cols=['#e2382a','#22214f','#f1ebe0','#4c7a4a','#d8a24a','#8a6bb0','#2b2b33','#4d78a8','#e8a0b0','#c9b690','#7c2430','#24a598'],hang=new Body.Geo();for(const s of[-1,1]){hang.tube([V(s*4.6,7.5,-7.4),V(s*10.8,7.5,-3.4)],.06,{r:8,col:Li('#d8b06a')});for(let i=0;i<17;i++){const t=(i+.5)/17,cx=mx(4.8,10.6,t)*s,cz=mx(-7.3,-3.5,t),c=Li(cols[(i*5+(s>0?3:0))%12]).multiplyScalar(.75+Math.random()*.4),a=Math.atan2(6.2*s,4)*1+Math.random()*.3-.15,L=2.6+Math.random()*1.5,rows=[];for(let k=0;k<=8;k++){const v=k/8,w=mx(.5,.95+Math.random()*.03,Math.min(1,v*2.4)),R=[];for(let j=0;j<=14;j++){const q=j/14*6.2832,X=Math.cos(q)*w*.95,Z=Math.sin(q)*(.13+.1*v)*(1+.25*Math.sin(q*5+i));R.push(V(cx+X*Math.sin(a)*.0+X*Math.cos(a+1.2)+Z*Math.sin(a+1.2),7.2-v*L,cz-X*Math.sin(a+1.2)+Z*Math.cos(a+1.2)))}rows.push(R)}hang.grid(rows,c,{closed:0});hang.tube([V(cx,7.2,cz),V(cx,7.5,cz)],.025,{r:5,col:Li('#d9dce2')})}}
 const hm=new T.Mesh(hang.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.85,side:T.DoubleSide,envMap:W.env,envMapIntensity:.4}));hm.layers.set(1);hm.frustumCulled=false;scene.add(hm);
 // 선반, 화분, 전구
 for(const s of[-1,1]){for(const y of[1.6,3.3]){put(new T.BoxGeometry(4.4,.12,1.3),std('#6b4630',{roughness:.5}),s*8.4,y,-5.8,1).rotation.y=s*-.57;for(let i=0;i<5;i++)put(new T.BoxGeometry(.7,.34+.1*(i%3),.8),std(cols[(i*3+y*2|0)%12]),s*(6.9+i*.72),y+.28,-6.75+i*.46,1).rotation.y=s*-.57}
  const gl=new Body.Geo();for(let i=0;i<26;i++){const a=i*2.4,l=1.2+Math.random()*1.1,p=[V(s*5.6,.9,-8),V(s*5.6+Math.cos(a)*l*.4,1.9+l*.6,-8+Math.sin(a)*l*.4),V(s*5.6+Math.cos(a)*l,1.8+l*.5,-8+Math.sin(a)*l)];gl.tube(new T.CatmullRomCurve3(p).getPoints(8),t=>.16*Math.sin(Math.PI*Math.min(1,t*.85+.12)),{r:6,flat:.15,col:Li('#3f7a45').multiplyScalar(.7+Math.random()*.6)})}const gm=new T.Mesh(gl.build(),new T.MeshStandardMaterial({vertexColors:true,roughness:.6,side:T.DoubleSide,envMap:W.env}));gm.layers.set(1);scene.add(gm);put(new T.CylinderGeometry(.6,.45,1.2,28),std('#efe7da',{roughness:.5}),s*5.6,.3,-8,1)}
 for(let i=0;i<9;i++){const a=(i-4)*.36,x=Math.sin(a)*9,z=-4-Math.cos(a)*3.4,y=10.4-Math.abs(i-4)*.12;put(new T.SphereGeometry(.24,16,12),ENG.glow('#ffd79a',1),x,y,z,1);put(new T.CylinderGeometry(.015,.015,5,5),std('#2a1c14'),x,y+2.6,z,1)}
 ready=true}
const far=(h,w)=>{const t=Math.tan(15*Math.PI/180);return Math.max(h/2/t,w/2/(t*cam.aspect))};
function paint(dt){
 clock+=dt;idle+=dt;const c=ENG.ren.domElement;cam.aspect=c.width/c.height;const v=VIEW[view],w=[v[0],far(v[1],v[2])];if(!cur)cur=[...w];const k=1-Math.exp(-dt*7);cur[0]+=(w[0]-cur[0])*k;cur[1]+=(w[1]-cur[1])*k;
 if(!drag){yaw+=vy*dt;vy*=Math.exp(-dt*3.2);if(ty!==null){let d=((ty-yaw+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;yaw+=d*(1-Math.exp(-dt*6));if(Math.abs(d)<.01)ty=null}}
 // 숨쉬기와 무게 옮기기
 const b=Math.sin(clock*1.7),s=Math.sin(clock*.55),j=pop>0?Math.sin(Math.PI*Math.min(1,pop*2.2))*.5:0;pop=Math.max(0,pop-dt);
 const P={root:[0,0,s*.022],spine:[.012*b,s*.03,-s*.035],head:[.02*Math.sin(clock*.8),-Math.sin(yaw)*.25*Math.max(0,Math.cos(yaw))+.05*s,.02*s],shL:[.04+.02*b,0,-.13-.02*b-j*.5],shR:[.04-.02*b,0,.13+.02*b+j*.5],elL:[-.2,0,.03],elR:[-.2,0,-.03],hiL:[0,0,-.05-s*.022],hiR:[0,0,.05-s*.022],knL:[.03,0,0],knR:[.03,0,0]};
 let S=pz?pz.S:Move.euler(Move.hands(P,G));if(tr){tr.t+=dt;const x=Math.min(1,tr.t/tr.d);S=Move.mixS(tr.S,S,pz?1+2.2*(x-1)**3+1.2*(x-1)**2:sm(x));if(x>=1)tr=null}lastS=S;Move.apply(G,S);G.position.set(0,0,0);G.rotation.y=yaw;G.scale.setScalar(1+.03*Math.sin(Math.PI*Math.min(1,pop*2.4)));Body.springs(dt);
 const cy=cur[0]+(view==='s'?1.6:view==='f'?.15:.12);cam.position.set(0,cy,cur[1]);cam.lookAt(0,cur[0],0);cam.updateProjectionMatrix();
 Object.assign(FX,{bloom:.7,vig:.28,ca:0,fade:1,flash:0,dof:1.5,con:1.05,sat:1.07});ENG.render(scene,cam,0x2a1d16)}
function loop(now){if(!on)return;const dt=Math.min(.05,(now-prev)/1000);frame++;
 // 가만히 있을 때는 절반만 그려 배터리를 아낀다
 if(idle>1.5&&!drag&&pop<=0&&!tr&&frame%2){requestAnimationFrame(loop);return}ENG.pace(idle>1.5&&!drag?(now-prev)/2:now-prev);prev=now;paint(dt);requestAnimationFrame(loop)}
function bind(el){el.addEventListener('pointerdown',e=>{drag={x:e.clientX,y:yaw,t:performance.now(),l:e.clientX};ty=null;vy=0;idle=0;try{el.setPointerCapture(e.pointerId)}catch{}});el.addEventListener('pointermove',e=>{if(!drag)return;const n=performance.now();vy=(e.clientX-drag.l)/Math.max(8,n-drag.t)*1000*.011;drag.l=e.clientX;drag.t=n;yaw=drag.y+(e.clientX-drag.x)*.011;idle=0});const up=()=>{if(drag&&performance.now()-drag.t>90)vy=0;drag=null};for(const t of['pointerup','pointercancel','lostpointercapture'])el.addEventListener(t,up)}
return{
 async open(el,look){host=el;await ENG.load();if(!scene){build();bind(el)}await Body.dress(look);Room.show()},
 show(){if(!ready||!host)return;ENG.attach(host);ENG.size();scene.add(G);Body.setEnv(W.env);Body.rest();if(!on){on=true;prev=performance.now();requestAnimationFrame(loop)}},
 hide(){on=false},
 async dress(look,spin){const me=++want;await Body.dress(look);if(me!==want)return;if(yaw)ty=0;if(pz)pz.S=Move.ready(pz.c,G);else pop=.42;idle=0;if(!on&&ready)paint(.016)},
 view(v,face=1){view=v;idle=0;if(face)ty=0},turn(a){ty=a},
 // 포즈 미리 보기: c가 없으면 원래 자세로
 pose(c){if(!ready)return;if(lastS)tr={S:lastS,t:0,d:c?.17:.3};pz=c?{c,S:Move.ready(c,G)}:null;pop=0;idle=0;ty=0},
 // 포즈 칸 그림: 지금 차림으로 한 장씩
 async thumbs(w,h,each){if(!ready)return;const me=++job,c=new T.PerspectiveCamera(26,w/h,.5,60),t=Math.tan(13*Math.PI/180);for(let i=0;i<Move.POSE.length;i++){await new Promise(requestAnimationFrame);if(me!==job||!ready)return;const S=Move.ready({i},G),y=G.rotation.y,k=G.scale.x;Move.apply(G,S);G.rotation.y=0;G.scale.setScalar(1);G.updateMatrixWorld(true);const H=Math.max(6.9,9.1-S.drop*.95),cy=H/2-.42,d=Math.max(H/2,3.5/c.aspect)/t;c.position.set(S.p.x*.6,cy+.7,d);c.lookAt(S.p.x*.6,cy,0);c.updateProjectionMatrix();each(i,ENG.snap(scene,c,w,h,0xf4ede2));if(lastS)Move.apply(G,lastS);G.rotation.y=y;G.scale.setScalar(k)}},
 stopThumbs(){job++},
 // 도감 사진: 그 차림으로 갈아입혀 한 장씩 찍는다
 async shots(list,each){if(!ready)return;const me=++job,c=new T.PerspectiveCamera(24,.75,.5,60),t=Math.tan(12*Math.PI/180);for(const q of list){await Body.dress(q.l);await new Promise(requestAnimationFrame);if(me!==job||!ready)return;scene.add(G);Body.setEnv(W.env);Body.rest();const S=Move.ready(q.p,G),y=G.rotation.y;Move.apply(G,S);G.rotation.y=0;G.scale.setScalar(1);G.position.set(0,0,0);G.updateMatrixWorld(true);const H=Math.max(7.6,9.5-S.drop*.9),cy=H/2-.45,d=Math.max(H/2,3.3/.75)/t;c.position.set(S.p.x*.6,cy+.8,d);c.lookAt(S.p.x*.6,cy,0);c.updateProjectionMatrix();each(q,ENG.snap(scene,c,228,304,q.bg));if(lastS)Move.apply(G,lastS);G.rotation.y=y}},
 still3(a,p,d,ty,r=0){Room.still('h',a);cam.position.set(0,ty/100+Math.sin(p)*d,Math.cos(p)*d);cam.lookAt(0,ty/100,0);cam.rotateZ(r);cam.updateProjectionMatrix();ENG.render(scene,cam,0x2a1d16);return ENG.ren.domElement.toDataURL('image/jpeg',.92)},
 still(v,a,t=2){on=false;view=v;yaw=a;ty=null;vy=0;cur=null;pop=0;clock=t;idle=0;drag=1;for(let i=0;i<6;i++)Body.springs(.03);paint(.016);drag=null;return ENG.ren.domElement.toDataURL('image/jpeg',.92)}}
})();
