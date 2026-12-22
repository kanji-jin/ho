/* 그리기 엔진: three.js를 불러오고, 화면을 여러 겹으로 그려 합친다.
   겹 번호(layers): 0 앞(또렷하게) · 1 배경(흐리게) · 2 바닥에 비치는 것
   빛나는 물체는 알파 0으로 그려서 빛 번짐(블룸) 표시로 쓴다 */
const ENG=(()=>{
const CDN=['https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js','https://cdn.jsdelivr.net/npm/three@0.128.0/build/three.min.js'];
let T,lib,ren,rt={},qs,qc,qm,mB,mP,mC,mCopy,W=0,H=0,host,pr=1,slow=0,acc=0,cnt=0,q3=2;
const script=u=>new Promise((ok,no)=>{const s=document.createElement('script');s.src=u;s.onload=ok;s.onerror=no;document.head.append(s)});
const load=()=>lib||(lib=script(CDN[0]).catch(()=>script(CDN[1])).then(()=>{T=THREE;init()}).catch(e=>{lib=null;throw e}));
const VS='varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}';
const pass=(u,f)=>new T.ShaderMaterial({uniforms:u,vertexShader:VS,fragmentShader:'varying vec2 v;'+f,depthTest:false,depthWrite:false,toneMapped:false});
function init(){
 // 밝은 곳이 하얗게 날아가지 않도록 어깨가 부드러운 톤 곡선
 T.ShaderChunk.tonemapping_pars_fragment=T.ShaderChunk.tonemapping_pars_fragment.replace(/vec3 CustomToneMapping\( vec3 color \) \{ return color; \}/,'vec3 CustomToneMapping(vec3 c){c*=toneMappingExposure;float m=max(c.r,max(c.g,c.b));float t=m<.5?m:.5+.5*(1.-exp(-(m-.5)/.5));c*=t/max(m,1e-4);return mix(c,vec3(t),.4*smoothstep(1.,4.,m));}');
 ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',stencil:false});
 ren.outputEncoding=T.sRGBEncoding;ren.toneMapping=T.CustomToneMapping;ren.shadowMap.enabled=true;ren.shadowMap.type=T.PCFSoftShadowMap;ren.shadowMap.autoUpdate=false;ren.info.autoReset=true;
 qs=new T.Scene();qc=new T.Camera();qm=new T.Mesh(new T.PlaneGeometry(2,2));qm.frustumCulled=false;qs.add(qm);
 mCopy=pass({t:{value:null}},'uniform sampler2D t;void main(){gl_FragColor=texture2D(t,v);}');
 mB=pass({t:{value:null},d:{value:new T.Vector2()}},'uniform sampler2D t;uniform vec2 d;void main(){vec4 c=texture2D(t,v)*.227;c+=(texture2D(t,v+d*1.3846)+texture2D(t,v-d*1.3846))*.3162;c+=(texture2D(t,v+d*3.2308)+texture2D(t,v-d*3.2308))*.0703;gl_FragColor=c;}');
 mP=pass({t:{value:null}},'uniform sampler2D t;void main(){vec4 c=texture2D(t,v);float m=1.-smoothstep(.05,.5,c.a);float l=max(c.r,max(c.g,c.b));gl_FragColor=vec4(c.rgb*c.rgb*m+c.rgb*smoothstep(.95,1.,l)*.22,1.);}');
 mC=pass({t:{value:null},a:{value:null},b:{value:null},k:{value:new T.Vector4(1,.5,0,1)},g:{value:new T.Vector4(1.06,1.08,0,0)}},
 `uniform sampler2D t,a,b;uniform vec4 k,g;
 void main(){vec2 o=(v-.5)*(.0012+k.z*.022);vec3 c=vec3(texture2D(t,v+o).r,texture2D(t,v).g,texture2D(t,v-o).b);
 vec3 h=texture2D(a,v).rgb*.55+texture2D(b,v).rgb*.8;h*=k.x;c=1.-(1.-c)*(1.-clamp(h,0.,1.));
 float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,g.y);c=(c-.5)*g.x+.5;c+=vec3(.012,.0,-.012)*(l-.35);
 vec2 p=v-.5;c*=1.-k.y*smoothstep(.12,.62,dot(p,p)*1.6);
 c+=(fract(sin(dot(gl_FragCoord.xy+g.z,vec2(12.9898,78.233)))*43758.5453)-.5)*.011;
 c=mix(c,vec3(1.,.985,.95),g.w);gl_FragColor=vec4(c*k.w,1.);}`);
}
const RT=(w,h,ms)=>{const o={minFilter:T.LinearFilter,magFilter:T.LinearFilter,format:T.RGBAFormat,stencilBuffer:true,generateMipmaps:false},r=ms&&ren.capabilities.isWebGL2?new T.WebGLMultisampleRenderTarget(w,h,o):new T.WebGLRenderTarget(w,h,o);r.texture.encoding=T.sRGBEncoding;return r};
function size(){if(!host)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;pr=Math.min(window.devicePixelRatio||1,q3);ren.setPixelRatio(pr);ren.setSize(w,h,false);const a=Math.round(w*pr),b=Math.round(h*pr);if(a===W&&b===H)return;W=a;H=b;
 for(const r of Object.values(rt))r.dispose();const s=(k,m)=>RT(Math.max(2,Math.round(W/k)),Math.max(2,Math.round(H/k)),m);rt={m:s(1,1),bg:s(2),b1:s(3),b2:s(3),r:s(2.2),r2:s(2.2),g1:s(4),g2:s(4),g3:s(10),g4:s(10)};
 for(const k of['b1','b2','r2','g1','g2','g3','g4'])rt[k].depthBuffer=rt[k].stencilBuffer=false}
let ro;
function attach(el){if(host===el)return;host=el;el.append(ren.domElement);ro?.disconnect();ro=new ResizeObserver(size);ro.observe(el);W=0;size()}
const quad=(m,to)=>{qm.material=m;ren.setRenderTarget(to);ren.render(qs,qc)};
const blur=(src,x,y,r)=>{mB.uniforms.t.value=src.texture;mB.uniforms.d.value.set(r/x.width,0);quad(mB,x);mB.uniforms.t.value=x.texture;mB.uniforms.d.value.set(0,r/y.height);quad(mB,y)};
let rc,texM;
// 바닥(y=0)에 비친 모습
function mirror(cam){rc=rc||new T.PerspectiveCamera();texM=texM||new T.Matrix4();const p=new T.Vector3().setFromMatrixPosition(cam.matrixWorld),d=cam.getWorldDirection(new T.Vector3()),u=new T.Vector3(0,1,0).applyQuaternion(cam.quaternion);
 rc.position.set(p.x,-p.y,p.z);rc.up.set(u.x,-u.y,u.z);rc.lookAt(p.x+d.x,-p.y-d.y,p.z+d.z);rc.projectionMatrix.copy(cam.projectionMatrix);rc.projectionMatrixInverse.copy(cam.projectionMatrixInverse);rc.updateMatrixWorld(true);
 texM.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1).multiply(rc.projectionMatrix).multiply(rc.matrixWorldInverse.copy(rc.matrixWorld).invert());rc.layers.set(2)}
const FX={bloom:1,vig:.5,ca:0,fade:1,flash:0,dof:1,con:1.06,sat:1.08};
function render(scene,cam,clear=0x05040c,reflect=true){
 if(!W)return;cam.updateMatrixWorld();const hi=slow<2;
 ren.setClearColor(clear,1);
 if(reflect){mirror(cam);if(uR.on.value){ren.setRenderTarget(rt.r);ren.autoClear=true;ren.render(scene,rc);blur(rt.r,rt.r2,rt.r,.9)}}
 cam.layers.set(1);ren.setRenderTarget(rt.bg);ren.autoClear=true;ren.render(scene,cam);
 blur(rt.bg,rt.b1,rt.b2,FX.dof);if(FX.dof>.6)blur(rt.b2,rt.b1,rt.b2,FX.dof*1.9);
 mCopy.uniforms.t.value=rt.b2.texture;ren.autoClear=true;quad(mCopy,rt.m);
 ren.autoClear=false;ren.clearDepth();cam.layers.set(0);uR.t.value=rt.r.texture;uR.m.value=texM;ren.shadowMap.needsUpdate=true;ren.setRenderTarget(rt.m);ren.render(scene,cam);ren.autoClear=true;
 mP.uniforms.t.value=rt.m.texture;quad(mP,rt.g1);blur(rt.g1,rt.g2,rt.g1,1.2);if(hi)blur(rt.g1,rt.g4,rt.g3,1.6),blur(rt.g3,rt.g4,rt.g3,2.6);
 const u=mC.uniforms;u.t.value=rt.m.texture;u.a.value=rt.g1.texture;u.b.value=hi?rt.g3.texture:rt.g1.texture;u.k.value.set(FX.bloom,FX.vig,FX.ca,FX.fade);u.g.value.set(FX.con,FX.sat,(performance.now()*.06)%97,FX.flash);quad(mC,null)}
// 느린 폰에서는 해상도 → 번짐 → 반사 순서로 줄인다
function pace(dt){if(dt>250)return;acc+=dt;if(++cnt<50)return;const a=acc/50;acc=cnt=0;if(a>27){if(q3>1.5&&pr>1.5)q3=1.5;else if(q3>1.15&&pr>1.15)q3=1.15;else if(slow<2)slow=2;else if(uR.on.value){uR.on.value=0;slow=3}else return;W=0;size()}}
// 작은 그림 한 장(포즈 고르기 칸): 배경 없이 캐릭터만 그려 캔버스로 돌려준다
let sn;function snap(scene,cam,w,h,bg){if(!sn||sn.width!==w||sn.height!==h){sn?.dispose();sn=new T.WebGLRenderTarget(w,h,{minFilter:T.LinearFilter,magFilter:T.LinearFilter,stencilBuffer:true});sn.texture.encoding=T.sRGBEncoding}
 const o=uR.on.value;uR.on.value=0;cam.layers.set(0);cam.updateMatrixWorld();ren.setClearColor(bg,1);ren.autoClear=true;ren.shadowMap.needsUpdate=true;ren.setRenderTarget(sn);ren.render(scene,cam);const b=new Uint8Array(w*h*4);ren.readRenderTargetPixels(sn,0,0,w,h,b);ren.setRenderTarget(null);uR.on.value=o;
 const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d'),im=x.createImageData(w,h);for(let y=0;y<h;y++)im.data.set(b.subarray((h-1-y)*w*4,(h-y)*w*4),y*w*4);for(let i=3;i<im.data.length;i+=4)im.data[i]=255;x.putImageData(im,0,0);return c}
const uR={t:{value:null},m:{value:null},on:{value:1}};

/* ---------- 옷감 결 ---------- */
const fr=x=>x-Math.floor(x),hash=(x,y)=>fr(Math.sin(x*127.1+y*311.7)*43758.5453);
const vn=(x,y,n,m=n)=>{const X=Math.floor(x),Y=Math.floor(y),f=x-X,h=y-Y,u=f*f*(3-2*f),v=h*h*(3-2*h),a=(i,j)=>hash(((X+i)%n+n)%n+.5,((Y+j)%m+m)%m+.5);return(a(0,0)*(1-u)+a(1,0)*u)*(1-v)+(a(0,1)*(1-u)+a(1,1)*u)*v};
const fbm=(x,y,n)=>vn(x*n,y*n,n)*.55+vn(x*n*2,y*n*2,n*2)*.28+vn(x*n*4,y*n*4,n*4)*.17;
const worley=(x,y,n)=>{const X=Math.floor(x*n),Y=Math.floor(y*n);let a=9,b=9;for(let j=-1;j<2;j++)for(let i=-1;i<2;i++){const cx=((X+i)%n+n)%n,cy=((Y+j)%n+n)%n,px=X+i+.15+.7*hash(cx+3,cy+7),py=Y+j+.15+.7*hash(cx+11,cy+1),d=Math.hypot(px-x*n,py-y*n);if(d<a){b=a;a=d}else if(d<b)b=d}return[a,b]};
const stitch=(u,v)=>{const a=Math.abs(u-.5)*2,t=fr(v+a*.5);return Math.pow(Math.max(0,1-Math.pow(Math.abs(a-.5)*2,2.4)),.6)*(.5+.5*Math.sin(Math.PI*t))};
const KIND={
 flat:()=>.5,
 stitch:(x,y)=>stitch(fr(x*22),fr(y*26))*.85+.15*vn(x*22,y*26,22,26),
 knit:(x,y)=>stitch(fr(x*7),fr(y*9))*.86+.14*vn(x*56,y*56,56),
 rib:(x,y)=>Math.pow(Math.abs(Math.sin(Math.PI*x*10)),.7)*.8+.2*Math.abs(Math.sin(Math.PI*y*30)),
 weave:(x,y)=>{const n=30,a=Math.abs(Math.sin(Math.PI*n*x)),b=Math.abs(Math.sin(Math.PI*n*y));return((Math.floor(n*x)+Math.floor(n*y))%2?a*.8+b*.2:b*.8+a*.2)*.8+.2*vn(x*20,y*20,20)},
 twill:(x,y)=>(.25+.75*Math.abs(Math.sin(Math.PI*(x*26+y*26))))*(.62+.38*vn(x*52,y*52,52))+.12*vn(x*3,y*60,3,60)-.06,
 felt:(x,y)=>.5*fbm(x,y,14)+.5*vn(x*70,y*70,70),
 leather:(x,y)=>{const[a,b]=worley(x,y,15);return Math.min(1,(b-a)*2.6)*.8+.2*fbm(x,y,6)},
 satin:(x,y)=>.5+.5*(vn(x*4,y*90,4,90)-.5)+.2*(vn(x*3,y*3,3)-.5),
 crinkle:(x,y)=>{const a=Math.abs(fbm(x,y,5)-.5)*2,b=Math.abs(fbm(fr(x+.37),fr(y+.61),9)-.5)*2;return 1-Math.pow(1-a,3)*.65-Math.pow(1-b,4)*.35},
 boucle:(x,y)=>{const[a]=worley(x,y,16);return Math.max(0,1-a*1.25)*.75+.25*vn(x*60,y*60,60)},
 cord:(x,y)=>Math.pow(Math.abs(Math.sin(Math.PI*x*12)),.6)*.85+.15*vn(x*60,y*60,60),
 sequin:(x,y)=>{const n=16,Y=Math.floor(y*n),u=fr(x*n+(Y%2)*.5),v=fr(y*n),c=(Math.floor(x*n+(Y%2)*.5)%n+n)%n,d=Math.hypot(u-.5,v-.5);return d>.47?0:.5+((u-.5)*(hash(c,Y)-.5)+(v-.5)*(hash(c+9,Y+4)-.5))*1.6},
 straw:(x,y)=>{const n=12,a=Math.floor(n*x)+Math.floor(n*y),u=fr(n*x),v=fr(n*y);return a%2?Math.sin(Math.PI*v)*(.8+.2*Math.sin(u*31.4)):Math.sin(Math.PI*u)*(.8+.2*Math.sin(v*31.4))},
 strand:(x,y)=>.5*vn(x*46,y*3,46,3)+.35*vn(x*110,y*5,110,5)+.15*vn(x*14,y*2,14,2),
 fuzz:(x,y)=>{const[a]=worley(x,y,34);return Math.max(0,1-a*1.5)*(.55+.45*hash(Math.floor(x*34),Math.floor(y*34)))},
 dots:(x,y)=>vn(x*90,y*90,90)};
const tiles={};
function tile(k){if(tiles[k])return tiles[k];const n=k==='strand'||k==='fuzz'||k==='leather'?256:192,d=new Uint8Array(n*n*4),f=KIND[k];for(let y=0,i=0;y<n;y++)for(let x=0;x<n;x++,i+=4){const v=cl(f(x/n,y/n))*255;d[i]=d[i+1]=d[i+2]=v;d[i+3]=255}
 const t=new T.DataTexture(d,n,n,T.RGBAFormat);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return tiles[k]=t}
const cl=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
/* 주름: [u,v] 줄기들을 부드러운 능선으로. u는 몸 둘레(0 등 가운데, .5 앞 가운데), v는 위에서 아래 */
const FOLD={none:[],
 arm:[[.2,.40,.55,.50,.03,.8],[.3,.44,.66,.53,.026,.7],[.62,.42,.86,.52,.03,.6],[.1,.52,.42,.47,.024,.6],[.5,.56,.82,.50,.024,.6],[.06,.10,.30,.28,.035,.5],[.55,.06,.72,.26,.04,.45],[0,.86,.5,.88,.02,.6],[.45,.91,1,.89,.02,.6],[.1,.80,.6,.83,.022,.4],[.6,.70,.95,.76,.03,.35]],
 leg:[[.55,.03,.80,.14,.03,.7],[.52,.07,.72,.2,.028,.6],[.2,.05,.45,.1,.03,.5],[.35,.46,.66,.50,.026,.6],[.3,.53,.6,.56,.026,.6],[.02,.45,.25,.52,.024,.8],[.75,.47,1,.51,.024,.8],[.02,.54,.2,.57,.022,.6],[.1,.88,.6,.90,.02,.8],[.4,.935,1,.92,.02,.8],[0,.965,.5,.955,.018,.6],[.62,.6,.7,.86,.035,.35],[.42,.62,.4,.84,.03,.3]],
 body:[[.24,.18,.40,.40,.035,.7],[.76,.18,.60,.40,.035,.7],[.27,.28,.42,.52,.03,.45],[.73,.28,.58,.52,.03,.45],[.3,.80,.52,.86,.022,.7],[.70,.78,.5,.84,.022,.6],[.32,.90,.66,.93,.02,.6],[.05,.72,.3,.82,.025,.7],[.95,.74,.7,.84,.025,.7],[.1,.2,.2,.5,.04,.5],[.9,.2,.8,.5,.04,.5],[0,.5,.12,.86,.04,.4]],
 coat:[[.3,.42,.27,.98,.03,.8],[.40,.46,.38,1,.026,.6],[.7,.42,.73,.98,.03,.8],[.60,.46,.62,1,.026,.6],[.1,.44,.08,1,.035,.8],[.9,.44,.92,1,.035,.8],[.2,.4,.18,1,.03,.6],[.8,.4,.82,1,.03,.6],[.02,.45,0,1,.03,.6],[.27,.1,.4,.26,.03,.5],[.73,.1,.6,.26,.03,.5],[.3,.36,.45,.42,.02,.5],[.7,.36,.55,.42,.02,.5]]};
const folds={};
function fold(k){if(folds[k])return folds[k];const w=96,h=192,d=new Uint8Array(w*h*4),L=FOLD[k];for(let y=0,i=0;y<h;y++)for(let x=0;x<w;x++,i+=4){const u=x/w,v=y/h;let s=0;for(const[a,b,c,e,r,g]of L)for(const o of[-1,0,1]){const dx=(c-a)*1.1,dy=e-b,px=(u+o-a)*1.1,py=v-b,t=cl((px*dx+py*dy)/(dx*dx+dy*dy)),bow=Math.sin(t*3.14)*.018,q=Math.hypot(px-dx*t,py-dy*t-bow),n=Math.sin(Math.PI*cl(t*.92+.04));if(q<r*3.2)s+=g*n*(Math.exp(-((q/r)**2))-.42*Math.exp(-(((q-r*1.7)/r)**2)))}
 s+=(fbm(u,v,5)-.5)*(L.length?.5:0);d[i]=d[i+1]=d[i+2]=cl(.42+s*.42)*255;d[i+3]=255}
 const t=new T.DataTexture(d,w,h,T.RGBAFormat);t.wrapS=T.RepeatWrapping;t.wrapT=T.ClampToEdgeWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return folds[k]=t}

/* ---------- 재질 ---------- */
// t 결 · s 결 한 칸 크기 · k 결 높이 · r 거칠기 · sh 보송함 · cav 결 그늘 · f 주름 세기
const FAB={
 plain:{t:'flat',s:[40,40],k:0,r:.7,sh:.1,cav:0,f:0},
 jersey:{t:'stitch',s:[24,24],k:.007,r:.88,sh:.35,cav:.3,f:.9},
 sweat:{t:'stitch',s:[34,34],k:.011,r:.93,sh:.55,cav:.35,f:1},
 knit:{t:'knit',s:[38,38],k:.03,r:.95,sh:.75,cav:.75,f:.35},
 rib:{t:'rib',s:[40,30],k:.02,r:.92,sh:.6,cav:.6,f:0},
 cotton:{t:'weave',s:[22,22],k:.004,r:.8,sh:.16,cav:.2,f:1},
 denim:{t:'twill',s:[22,22],k:.0075,r:.86,sh:.18,cav:.5,f:1.15},
 suit:{t:'twill',s:[13,13],k:.0026,r:.72,sh:.3,cav:.18,f:.5},
 wool:{t:'felt',s:[44,44],k:.012,r:.96,sh:.8,cav:.35,f:.45},
 leather:{t:'leather',s:[30,30],k:.0042,r:.34,sh:0,cav:.12,f:1.45,e:1.35},
 satin:{t:'satin',s:[60,60],k:.003,r:.36,sh:.35,cav:.05,f:.85},
 silk:{t:'satin',s:[50,50],k:.003,r:.5,sh:.45,cav:.08,f:.7},
 nylon:{t:'crinkle',s:[76,76],k:.0026,r:.38,sh:.15,cav:.04,f:.7,e:1},
 boucle:{t:'boucle',s:[44,44],k:.05,r:.98,sh:.9,cav:.6,f:.2},
 cord:{t:'cord',s:[34,34],k:.022,r:.9,sh:.7,cav:.6,f:.6},
 sequin:{t:'sequin',s:[46,46],k:.05,r:.16,m:.75,sh:.2,cav:.25,f:.5,e:1.8},
 straw:{t:'straw',s:[34,34],k:.03,r:.8,sh:.2,cav:.6,f:0},
 rubber:{t:'flat',s:[40,40],k:0,r:.38,sh:.1,cav:0,f:0,e:.8},
 polish:{t:'flat',s:[34,34],k:0,r:.2,sh:0,cav:0,f:0,e:1.2},
 metal:{t:'flat',s:[40,40],k:0,r:.24,m:.95,sh:0,cav:0,f:0,e:1.5},
 balloon:{t:'flat',s:[40,40],k:0,r:.07,sh:.25,cav:0,f:0,e:1.4},
 skin:{t:'dots',s:[26,26],k:.0016,r:.5,sh:.5,cav:.05,f:0,skin:1},
 hair:{t:'strand',s:[30,120],k:.008,r:.52,sh:.22,cav:.45,f:0,hair:1,e:.4}};
const FQ={stitch:26,knit:9,rib:20,weave:46,twill:46,felt:60,leather:16,satin:90,crinkle:11,boucle:18,cord:12,sequin:16,straw:14,strand:52,fuzz:34,dots:90};
let gray;
// 옷감 재질 하나. x: map, bump, fold[종류,y0,y1], clip, vc(정점 색), shell, side
function cloth(name,x={}){
 const F={...FAB[name],...x.fab};if(!gray){gray=new T.DataTexture(new Uint8Array([128,128,128,255]),1,1,T.RGBAFormat);gray.needsUpdate=true}
 const m=new T.MeshStandardMaterial({color:x.color||0xffffff,map:x.map||null,bumpMap:x.bump||gray,bumpScale:x.bump?.22:0,roughness:F.r,metalness:F.m||0,side:x.side??T.DoubleSide,skinning:x.skin!==false,vertexColors:!!x.vc,envMapIntensity:F.e||.75,transparent:!!x.trans,opacity:x.op??1});
 if(x.map&&x.cut!==false){m.alphaTest=.36;m.alphaToCoverage=true}
 if(x.color)m.color.copy(new T.Color(x.color)).convertSRGBToLinear();
 const fo=x.fold||['none',0,1],U={tDet:{value:tile(F.t)},tFold:{value:fold(fo[0])},uDet:{value:new T.Vector4(1/F.s[0],1/F.s[1],F.k*2.2,(FQ[F.t]||30)*1.6)},uFold:{value:new T.Vector3(fo[1],1/(fo[2]-fo[1]),.1*F.f)},uSh:{value:new T.Vector4(F.sh,F.cav,2.6,0)},uClip:x.clip||{value:-999},uShell:{value:new T.Vector3(...(x.shell||[0,0,1]))}};
 const D=(x.soft?`#define SOFT ${x.soft.toFixed(2)}\n`:'')+(F.skin?'#define SKINNY\n':'')+(F.hair?'#define HAIRY\n':'')+(x.shell?'#define SHELL\n':'');
 m.onBeforeCompile=s=>{Object.assign(s.uniforms,U);
  s.vertexShader=D+s.vertexShader.replace('#include <common>','#include <common>\nattribute vec4 dv;varying vec4 vDv;varying float vY;\n#ifdef HAIRY\nattribute vec3 tg;varying vec3 vTg;\n#endif\n#ifdef SHELL\nuniform vec3 uShell;\n#endif')
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvDv=dv;vY=812.-position.y*100.;\n#ifdef SHELL\ntransformed+=normal*uShell.x;transformed.y-=uShell.x*uShell.x*uShell.z;\n#endif')
   .replace('#include <defaultnormal_vertex>',`#include <defaultnormal_vertex>\n#ifdef HAIRY\nvec3 tt=tg;\n#ifdef USE_SKINNING\ntt=(skinMatrix*vec4(tt,0.)).xyz;\n#endif\nvTg=normalMatrix*tt;\n#endif`);
  s.fragmentShader=D+s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec4 vDv;varying float vY;uniform sampler2D tDet,tFold;uniform vec4 uDet,uSh;uniform vec3 uFold;uniform float uClip;\n#ifdef HAIRY\nvarying vec3 vTg;\n#endif\n#ifdef SHELL\nuniform vec3 uShell;\n#endif')
   .replace('#include <bumpmap_pars_fragment>',`#include <bumpmap_pars_fragment>
vec2 detH(){vec2 p=vDv.xy*uDet.xy,dx=dFdx(p),dy=dFdy(p);float h=texture2D(tDet,p).r,fa=clamp(1.6-max(length(dx),length(dy))*uDet.w,0.,1.);vec2 a=vec2(texture2D(tDet,p+dx).r-h,texture2D(tDet,p+dy).r-h)*uDet.z*fa;
vec2 q=vec2(vDv.z,(vY-uFold.x)*uFold.y),qx=dFdx(q),qy=dFdy(q);float f=texture2D(tFold,q).r;return a+vec2(texture2D(tFold,q+qx).r-f,texture2D(tFold,q+qy).r-f)*uFold.z*1.6;}`)
   .replace('#include <color_fragment>',`#include <color_fragment>
if(vY<uClip)discard;float cav=texture2D(tDet,vDv.xy*uDet.xy).r;
#ifdef SHELL
if(cav<uShell.y)discard;diffuseColor.rgb*=.5+.62*uShell.y;
#else
diffuseColor.rgb*=mix(1.,.52+.66*cav,uSh.y);
#endif
diffuseColor.rgb*=vDv.w*(.9+.1*texture2D(tFold,vec2(vDv.z,(vY-uFold.x)*uFold.y)).r*2.);if(!gl_FrontFacing)diffuseColor.rgb*=.42;`)
   .replace('#include <normal_fragment_maps>','normal=perturbNormalArb(-vViewPosition,normal,detH()+dHdxy_fwd()*smoothstep(.02,.11,min(abs(vDv.z-.25),abs(vDv.z-.75))),faceDirection);\n#if defined(SOFT)&&NUM_DIR_LIGHTS>0\nnormal=normalize(mix(normal,directionalLights[0].direction,SOFT));\n#endif')
   .replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`vec3 vv=normalize(vViewPosition);float ff=pow(1.-saturate(dot(normal,vv)),uSh.z);
#ifdef SKINNY
outgoingLight+=diffuseColor.rgb*vec3(.9,.28,.18)*ff*uSh.x*(ambientLightColor+.3);
#else
outgoingLight+=(diffuseColor.rgb*.85+.03)*ff*uSh.x*(ambientLightColor+.45);
#endif
#if defined(HAIRY)&&NUM_DIR_LIGHTS>0
{vec3 tt=normalize(vTg+normal*(cav-.5)*.3);vec3 hv=normalize(directionalLights[0].direction+vv);float th=dot(tt,hv),s1=pow(sqrt(max(0.,1.-th*th)),70.),t2=dot(normalize(vTg-normal*.16+normal*(cav-.5)*.4),hv),s2=pow(sqrt(max(0.,1.-t2*t2)),22.);float nl=smoothstep(-.1,.5,dot(normal,directionalLights[0].direction));outgoingLight+=(directionalLights[0].color*(s1*.1+s2*.22*(diffuseColor.rgb*1.8+.03)))*nl*vDv.w;}
#endif

#ifdef SOFT
outgoingLight*=mix(1.,.72,SOFT);
#endif
gl_FragColor=vec4(outgoingLight,diffuseColor.a);`)};
 m.customProgramCacheKey=()=>'cloth'+D;m.userData.U=U;return m}
const Li=c=>new THREE.Color(c).convertSRGBToLinear();
// 빛나는 물체: 알파 0으로 써서 번짐 표시
const glow=(c,k=1,x={})=>{const m=new T.MeshBasicMaterial({color:Li(c).multiplyScalar(k),opacity:0,fog:false,toneMapped:false,...x});return m};
// 비치는 바닥
function gloss(par,k=.5,rough=1){const m=new T.MeshStandardMaterial(par);m.onBeforeCompile=s=>{s.uniforms.tR=uR.t;s.uniforms.uRM=uR.m;s.uniforms.uOn=uR.on;s.uniforms.uK={value:new T.Vector2(k,rough)};
 s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform mat4 uRM;varying vec4 vRP;').replace('#include <project_vertex>','#include <project_vertex>\nvRP=uRM*modelMatrix*vec4(transformed,1.);');
 s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nuniform sampler2D tR;uniform float uOn;uniform vec2 uK;varying vec4 vRP;').replace('gl_FragColor = vec4( outgoingLight, diffuseColor.a );',`vec2 rp=vRP.xy/vRP.w;vec3 rr=vec3(0.);float bb=.0018*uK.y;for(int i=-2;i<3;i++){float fi=float(i);rr+=texture2D(tR,rp+vec2(fi*bb*.6,abs(fi)*bb*1.4)).rgb;rr+=texture2D(tR,rp+vec2(-fi*bb*1.2,fi*bb)).rgb;}rr*=.1;float fz=mix(.35,1.,pow(1.-saturate(dot(geometryNormal,normalize(vViewPosition))),2.2));outgoingLight+=rr*rr*fz*uK.x*uOn*1.4;gl_FragColor=vec4(outgoingLight,diffuseColor.a);`)};m.customProgramCacheKey=()=>'gloss';return m}
// 스튜디오 조명으로 만든 반사 환경
function env(list,base){const s=new T.Scene(),g=new T.SphereGeometry(50,24,16),b=new T.Mesh(g,new T.MeshBasicMaterial({color:Li(base),side:T.BackSide,toneMapped:false}));s.add(b);for(const[x,y,z,w,h,c,k]of list){const m=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({color:Li(c).multiplyScalar(k),side:T.DoubleSide,toneMapped:false}));m.position.set(x,y,z);m.lookAt(0,4,0);s.add(m)}const p=new T.PMREMGenerator(ren),t=ren.toneMapping;ren.toneMapping=T.NoToneMapping;const e=p.fromScene(s,.03).texture;ren.toneMapping=t;return e}
return{load,attach,render,size,pace,snap,FX,cloth,glow,gloss,env,Li,FAB,tile,cl,get T(){return T},get ren(){return ren},uR,quality:()=>slow}
})();
