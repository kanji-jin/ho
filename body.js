/* 3D 캐릭터. 옷장(wardrobe.js)의 평면 그림을 둥글게 감싸고, 옷감 결과 주름, 깃·단추·머리카락·신발을 입체로 만든다.
   좌표는 옷장과 같다(폭 400, 정수리 y=18, 발바닥 y=812). z는 앞이 +. 화면에서는 100이 1 */
const Body=(()=>{
let T,G,bones,skel,I,envT={value:null},stamp=0,want=0;
const cl=ENG.cl,sm=x=>{x=cl(x);return x*x*(3-2*x)},mx=(a,b,k)=>a+(b-a)*k,D=Math.PI/180;
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),P=(x,y,z=0)=>new T.Vector3((x-200)/100,(812-y)/100,z/100);
const layers=new Map();

/* ---------- 뼈대 ---------- */
const JO=[['root',200,430],['spine',200,422,0],['head',200,176,1],['shL',114,226,1],['elL',97,344,3],['shR',286,226,1],['elR',303,344,5],['hiL',164,440,0],['knL',160,612,7],['anL',160,776,8],['hiR',236,440,0],['knR',240,612,10],['anR',240,776,11],['hairS',196,112,2],['hemS',200,436,0],['tieS',200,214,1]];
const wArm=R=>(x,y)=>{const t=sm((y-316)/56);return[[R?5:3,1-t],[R?6:4,t]]};
const wLeg=R=>(x,y)=>{const i=R?10:7,r=.7*(1-sm((y-412)/60)),k=sm((y-576)/68),a=sm((y-760)/20);return[[0,r],[i,(1-r)*(1-k)],[i+1,(1-r)*k*(1-a)],[i+2,(1-r)*k*a]]};
const wBody=(x,y)=>{const t=.8*sm((y-436)/190),s=sm((x-165)/70),r=sm((y-395)/50);return[[1,(1-t)*(1-r)],[0,(1-t)*r],[7,t*(1-s)],[10,t*s]]};
const wCoat=(x,y)=>{const t=.94*sm((y-436)/170),s=sm((x-165)/70),r=sm((y-395)/50),h=.36;if(y<400)return[[1,1]];return[[0,(1-t)*(r||.001)+(1-t)*(1-r)],[14,t*h],[7,t*(1-h)*(1-s)],[10,t*(1-h)*s]]};
const wCape=(x,y)=>{const t=.75*sm((y-250)/300);return[[1,1-t],[15,t]]};
const wHead=(x,y)=>{const t=sm((y-166)/26);return[[2,1-t],[1,t]]};
const wHair=(x,y)=>{const t=sm((y-116)/80);return[[2,1-t],[13,t]]};
const wTie=(x,y)=>{const t=.6*sm((y-240)/130);return[[1,1-t],[15,t]]};
const only=i=>()=>[[i,1]];
function sway(){} 

/* ---------- 그림 → 캔버스 ---------- */
const cv=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
const CSS={base:'.u{filter:url(#ub)}.u path{fill:#000;fill-opacity:.34;stroke:#000;stroke-width:5;stroke-opacity:.2}.u circle,.u ellipse,.u rect{display:none}.u path[fill=none]{fill:none;stroke-opacity:0}',up:'#m path,#m circle,#m ellipse,#m rect{display:none}#m .u path,#m .u circle,#m .u ellipse,#m .u rect{display:inline}'};
function raster(s,b,k,css='base',bg){const w=Math.round(b[2]*k),h=Math.round(b[3]*k);return new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const c=cv(w,h),x=c.getContext('2d',{willReadFrequently:k<=1.01});if(bg){x.fillStyle=bg;x.fillRect(0,0,w,h)}x.drawImage(im,0,0,w,h);ok(c)};im.onerror=no;
 im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${b.join(' ')}" width="${w}" height="${h}"><style>${CSS[css]}</style><defs>${DEFS}${CLIPS}<filter id="ub" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="3.2"/></filter></defs><g id="m">${s}</g></svg>`)})}
function pad(c,b,k){const h=c.height,o=cv(c.width,h),x=o.getContext('2d'),X=v=>(v-b[0])*k;x.drawImage(c,0,0);x.globalCompositeOperation='destination-over';for(const s of[-1,1]){x.save();x.beginPath();s<0?x.rect(0,0,X(163),h):x.rect(X(237),0,c.width,h);x.clip();for(let i=1;i<=4;i++){const q=i*1.4*k;x.drawImage(c,0,-q);x.drawImage(c,s*q,0);x.drawImage(c,s*q*.75,-q*.75)}x.restore()}return o}
const pics={},pic=u=>pics[u]||(pics[u]=new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=no;i.src=u}));
const tex=(c,srgb=1)=>{const t=new T.CanvasTexture(c);if(srgb)t.encoding=T.sRGBEncoding;t.anisotropy=8;return t};
function spans(cs,b,k){const h=cs[0].height,w=cs[0].width,lo=new Float32Array(h).fill(1e9),hi=new Float32Array(h).fill(-1);let a=-1,z=-1;
 for(const c of cs){const d=c.getContext('2d').getImageData(0,0,w,h).data;for(let y=0;y<h;y++){let i=y*w*4+3,x=0;for(;x<w;x++,i+=4)if(d[i]>120)break;if(x===w)continue;{let f=x;while(f<x+3&&d[(y*w+f)*4+3]<250)f++;let v=f;for(let j=Math.max(0,x-1);j<f;j++)v-=d[(y*w+j)*4+3]/255;if(v<lo[y])lo[y]=v}let e=w-1;i=(y*w+e)*4+3;for(;e>x;e--,i-=4)if(d[i]>120)break;{let f=e;while(f>e-3&&d[(y*w+f)*4+3]<250)f--;let v=f;for(let j=f+1;j<=Math.min(w-1,e+1);j++)v+=d[(y*w+j)*4+3]/255;if(v>hi[y])hi[y]=v}}}
 for(let y=0;y<h;y++)if(hi[y]>=0){if(a<0)a=y;z=y}
 const at=y=>{let i=Math.round((y-b[1])*k-.5);i=cl(i,a,z);for(let q=0;q<40&&hi[i]<0;q++)i=i<z?i+1:i-1;return[lo[i]/k+b[0],(hi[i]+1)/k+b[0]]};
 return{at,y0:a/k+b[1],y1:(z+1)/k+b[1],empty:a<0}}

/* ---------- 모양 만들기 ---------- */
// 직접 쌓는 모양: 관, 공, 다른 도형을 한 덩어리로
class Geo{constructor(){this.p=[];this.n=[];this.c=[];this.d=[];this.t=[];this.i=[]}
 get k(){return this.p.length/3}
 v(p,n,c,u,w,ao=1,t){this.p.push(p.x,p.y,p.z);this.n.push(n.x,n.y,n.z);this.c.push(c.r,c.g,c.b);this.d.push(u,812-p.y*100,w,ao);this.t.push(t?t.x:0,t?t.y:1,t?t.z:0);return this.k-1}
 // pts: 모델 좌표 점들, rad(t): 굵기, o.nrm 바깥 방향, o.flat 납작함, o.col(t) 색
 tube(pts,rad,o={}){const n=pts.length,r=o.r||8,R=typeof rad==='function'?rad:()=>rad,C=typeof o.col==='function'?o.col:(()=>{const c=o.col||new T.Color(1,1,1);return()=>c})(),b0=this.k,per=o.per||30,off=o.off||0;let N=null;
  for(let i=0;i<n;i++){const t=n>1?i/(n-1):0,tg=pts[Math.min(n-1,i+1)].clone().sub(pts[Math.max(0,i-1)]).normalize();let u=o.nrm?(Array.isArray(o.nrm)?o.nrm[i]:o.nrm).clone():(N||(Math.abs(tg.y)<.9?V(0,1,0):V(1,0,0))).clone();u.addScaledVector(tg,-u.dot(tg));if(u.lengthSq()<1e-6)u.set(1,0,0).addScaledVector(tg,-tg.x);u.normalize();N=u;const w=tg.clone().cross(u),q=R(t),f=o.flat||1,c=C(t),ao=o.ao?o.ao(t):1;
   for(let j=0;j<=r;j++){const a=j/r*Math.PI*2,x=Math.cos(a),y=Math.sin(a);this.v(pts[i].clone().addScaledVector(u,x*q*f).addScaledVector(w,y*q),u.clone().multiplyScalar(x/f).addScaledVector(w,y).normalize(),c,off+j/r*per,j/r,ao*(o.under?mx(.55,1,x*.5+.5):1),tg)}}
  for(let i=0;i<n-1;i++)for(let j=0;j<r;j++){const a=b0+i*(r+1)+j,b=a+1,c=a+r+1,d=c+1;this.i.push(a,b,c,b,d,c)}
  if(o.cap!==0)for(const e of[0,n-1]){const tg=pts[e].clone().sub(pts[e?e-1:1]).normalize(),v=this.v(pts[e],tg,C(e?1:0),off,0,1,tg),s=b0+e*(r+1);for(let j=0;j<r;j++)e?this.i.push(v,s+j,s+j+1):this.i.push(v,s+j+1,s+j)}return this}
 add(g,m,c,ao=1){const p=g.attributes.position,q=g.attributes.normal,b=this.k,N=new T.Matrix3().getNormalMatrix(m),v=V(),w=V();for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(m);w.fromBufferAttribute(q,i).applyMatrix3(N).normalize();this.v(v,w,c,(p.getX(i)+p.getZ(i))*100,0,ao)}
  const flip=m.determinant()<0;if(g.index){const a=g.index.array;for(let i=0;i<a.length;i+=3)flip?this.i.push(b+a[i],b+a[i+2],b+a[i+1]):this.i.push(b+a[i],b+a[i+1],b+a[i+2])}else for(let i=0;i<p.count;i+=3)flip?this.i.push(b+i,b+i+2,b+i+1):this.i.push(b+i,b+i+1,b+i+2);return this}
 ball(p,r,c,s=[1,1,1],seg=14){Geo.S=Geo.S||{};const g=Geo.S[seg]||(Geo.S[seg]=new T.SphereGeometry(1,seg,Math.round(seg*.7)));return this.add(g,new T.Matrix4().compose(p,new T.Quaternion(),V(r*s[0],r*s[1],r*s[2])),c)}
 // 그물: rows×cols 점들
 grid(rows,c,{closed=0,ao,flip}={}){if(flip)rows=rows.map(q=>[...q].reverse());const b=this.k,m=rows.length,n=rows[0].length,nn=rows.map((r,i)=>r.map((p,j)=>{const a=rows[Math.min(m-1,i+1)][j].clone().sub(rows[Math.max(0,i-1)][j]),e=(closed?r[(j+1)%n]:r[Math.min(n-1,j+1)]).clone().sub(closed?r[(j+n-1)%n]:r[Math.max(0,j-1)]);return e.cross(a).normalize()}));
  rows.forEach((r,i)=>r.forEach((p,j)=>this.v(p,nn[i][j],typeof c==='function'?c(i/(m-1),j/(n-1)):c,j*4,j/(n-1),ao?ao(i/(m-1),j/(n-1)):1)));
  for(let i=0;i<m-1;i++)for(let j=0;j<n-(closed?0:1);j++){const a=b+i*n+j,d=b+i*n+(j+1)%n,e=a+n,f=d+n;this.i.push(a,d,e,d,f,e)}return this}
 build(w){const g=new T.BufferGeometry(),f=(a,n)=>new T.Float32BufferAttribute(a,n);g.setAttribute('position',f(this.p,3));g.setAttribute('normal',f(this.n,3));g.setAttribute('color',f(this.c,3));g.setAttribute('dv',f(this.d,4));g.setAttribute('tg',f(this.t,3));const uv=new Float32Array(this.k*2);g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setIndex(this.i);if(w)rig(g,w);return g}}
function rig(g,w){const p=g.attributes.position,n=p.count,si=new Uint16Array(n*4),sw=new Float32Array(n*4);for(let i=0;i<n;i++){const a=w(p.getX(i)*100+200,812-p.getY(i)*100);let s=0;for(let k=0;k<4;k++)s+=a[k]?.[1]||0;for(let k=0;k<4;k++){si[i*4+k]=a[k]?.[0]||0;sw[i*4+k]=(a[k]?.[1]||0)/(s||1)}}g.setAttribute('skinIndex',new T.BufferAttribute(si,4));g.setAttribute('skinWeight',new T.BufferAttribute(sw,4));return g}

const EN=2/2.2,zAt=(L,x,y,front=1)=>{const e=L.at(y),cx=(e[0]+e[1])/2,h=(e[1]-e[0])/2,u=cl(Math.abs(x-cx)/h,0,.995);return front*(front>0?L.zf:L.zb)(h,y)*Math.pow(1-Math.pow(u,2.2),1/2.2)};
/* 줄마다 타원으로 감싸기.
   at(y) 좌우, zf/zb 앞뒤 두께, w 뼈, half 'f'|'b', mir 좌우 뒤집기, lip 끝단 접기, puff 누빔, flute 세로 물결 */
function loft(o){
 const seg=o.seg||44,half=o.half,n=2/(o.n||2.2),b=o.b,st=o.step||4,R=[];for(let y=o.y0+.4;y<o.y1-.4;y+=st)R.push({y,i:0,a:1});R.push({y:o.y1-.4,i:0,a:1});
 let ex=R.map(r=>o.at(r.y));if(o.smooth!==0)for(let q=0;q<(o.smooth||2);q++)ex=ex.map((e,i)=>{if(o.sy>R[i].y)return e;const p=ex[Math.max(0,i-1)],s=ex[Math.min(ex.length-1,i+1)];return[(p[0]+e[0]*2+s[0])/4,(p[1]+e[1]*2+s[1])/4]});R.forEach((r,i)=>{r.e=ex[i];r.uy=r.y});
 if(o.dome)for(const q of[.98,.92,.8,.62,.38,.12])R.unshift({q});
 if(o.dome){const b=R[6];for(let i=0;i<6;i++){const q=R[i].q,c=(b.e[0]+b.e[1])/2,h=(b.e[1]-b.e[0])/2;R[i]={y:b.y-o.dome*Math.sqrt(1-q*q),i:0,a:1,e:[c-h*q,c+h*q],zs:q,uy:b.y}}}
 if(o.uy0)for(const q of R)q.uy=Math.max(q.uy,o.uy0);
 const lp=o.lip??0;if(lp){const l=R[R.length-1];R.push({...l,y:l.y+.5,i:lp*.55,a:.8,uy:l.y-2},{...l,y:l.y-.6,i:lp,a:.5,uy:l.y-2},{...l,y:l.y-9,i:lp*1.25,a:.28,uy:l.y-2})}
 if(o.lipT){const l=R[0],q=o.lipT;R.unshift({...l,y:l.y+9,i:q*1.2,a:.3,uy:l.y+2},{...l,y:l.y+.8,i:q,a:.55,uy:l.y+2},{...l,y:l.y-.5,i:q*.5,a:.85,uy:l.y+2})}
 {let L=0;R.forEach((q,i)=>{if(i){const p=R[i-1],a=(p.e[1]-p.e[0])/2,b=(q.e[1]-q.e[0])/2;L+=Math.hypot(q.y-p.y,(b-a)*.6+(o.zf(b,q.y)-o.zf(a,p.y))*.4)}q.v=L})}
 const pos=[],uv=[],dv=[],si=[],sw=[],F=[],K=[],N=seg+1,a0=half==='b'?Math.PI:half==='f'?0:-Math.PI/2,span=half?Math.PI:Math.PI*2,mid=R[R.length>>1],per=Math.PI*((mid.e[1]-mid.e[0])/2+o.zf((mid.e[1]-mid.e[0])/2,mid.y));
 const add=(x,y,z,ux,uy,vv,w,ao)=>{let q=o.xf?o.xf(x,y,z):[x,y,z];const X=o.mir?400-q[0]:q[0];pos.push((X-200)/100,(812-q[1])/100,q[2]/100);uv.push((ux-b[0])/b[2],1-(uy-b[1])/b[3]);dv.push(w*per,vv,w,ao);const g=o.w(o.mir?400-x:x,y);let s=0;for(let k=0;k<4;k++)s+=g[k]?.[1]||0;for(let k=0;k<4;k++){si.push(g[k]?.[0]||0);sw.push((g[k]?.[1]||0)/(s||1))}return pos.length/3-1};
 const P0=o.puff,bul=y=>P0?P0.a*(Math.pow(Math.abs(Math.sin(Math.PI*(y-(P0.y||0))/P0.p)),.5)-.45):0;
 for(const r of R){const[l,g]=r.e,cx=(l+g)/2,hw=Math.max(.6,(g-l)/2),zf=o.zf(hw,r.zs?R[6].y:r.y)*(r.zs||1),zb=(o.zb||o.zf)(hw,r.zs?R[6].y:r.y)*(r.zs||1),cz=o.cz||0,bu=bul(r.y)-r.i-(o.shrink?o.shrink(r.y):0);
  for(let i=0;i<N;i++){const a=a0+span*i/seg,c=Math.cos(a),s=Math.sin(a),C=Math.sign(c)*Math.abs(c)**n,Q=Math.sign(s)*Math.abs(s)**n,fl=o.flute?o.flute(a,r.y):0,x=cx+Math.max(.3,hw+bu+fl)*C,ux=cx+Math.max(.2,hw-(o.ins??1.5))*C;let z=cz+(Q>0?Math.max(.3,zf+bu+fl):Math.max(.3,zb+bu+fl))*Q;if(o.disp&&Q>0)z+=o.disp(x,r.y)*Math.min(1,Q*1.6);
   add(x,r.y,z,ux,r.uy,r.v,half?i/seg*.5+(half==='f'?.25:0):i/seg,r.a*(o.ao?o.ao(x,r.y,Q,C):1))}}
 const tri=(L,a,d,c)=>o.mir?L.push(a,c,d):L.push(a,d,c),sd=o.side||0;
 for(let r=0;r<R.length-1;r++)for(let i=0;i<seg;i++){const a=r*N+i,d=a+1,c=a+N,e=c+1,th=a0+span*(i+.5)/seg,L=half?F:(th>sd&&th<Math.PI-sd?F:K);tri(L,a,d,c);tri(L,d,e,c)}
 if(!half)for(const[f,r]of[[o.capT,0],[o.capB,R.length-1]])if(f){const e=R[r].e,cx=(e[0]+e[1])/2,v=add(cx,R[r].y,o.cz||0,cx,R[r].uy,R[r].v,.5,1);for(let i=0;i<seg;i++){const a=r*N+i,d=a+1,th=a0+span*(i+.5)/seg,L=th>sd&&th<Math.PI-sd?F:K;r?tri(L,v,a,d):tri(L,v,d,a)}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setAttribute('dv',new T.Float32BufferAttribute(dv,4));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(si,4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(sw,4));
 g.setIndex([...F,...K]);g.addGroup(0,F.length,0);if(K.length)g.addGroup(F.length,K.length,1);g.computeVertexNormals();
 // 등 가운데 이음매가 보이지 않게 법선을 맞춘다
 if(!half){const q=g.attributes.normal;for(let r=0;r<R.length;r++){const a=r*N,c=a+seg,x=q.getX(a)+q.getX(c),y=q.getY(a)+q.getY(c),z=q.getZ(a)+q.getZ(c),l=Math.hypot(x,y,z)||1;q.setXYZ(a,x/l,y/l,z/l);q.setXYZ(c,x/l,y/l,z/l)}}
 return g}

/* ---------- 옷 이름 → 옷감 ---------- */
const FN={'니트':'knit','브이넥 니트':'knit','꽈배기 니트':'knit','니트 조끼':'knit','터틀넥':'rib','후드티':'sweat','맨투맨':'sweat','셔츠':'cotton','반팔 셔츠':'cotton','하와이 셔츠':'satin','폴로 셔츠':'jersey','정장 조끼':'suit','한복 저고리':'silk','데님 셔츠':'denim',
 '오픈 셔츠':'cotton','가디건':'knit','데님 재킷':'denim','블레이저':'suit','롱코트':'wool','패딩':'nylon','후드 집업':'sweat','항공 점퍼':'nylon','야구 점퍼':'wool','라이더 재킷':'leather','더블 재킷':'suit','트렌치코트':'cotton','더플코트':'wool','롱패딩':'nylon','패딩 조끼':'nylon','플리스':'boucle','무스탕':'leather','바람막이':'nylon','망토':'wool','도포':'silk','하오리':'silk','반짝이 재킷':'sequin','퍼 코트':'wool',
 '일자 바지':'cotton','청바지':'denim','찢청':'denim','슬랙스':'suit','와이드 팬츠':'suit','카고 바지':'cotton','반바지':'cotton','조거 팬츠':'sweat','트레이닝':'satin','부츠컷':'denim','배기 팬츠':'cotton','롤업 치노':'cotton','가죽 바지':'leather','카고 반바지':'cotton','멜빵바지':'denim','킬트':'wool','한복 바지':'silk','코듀로이':'cord',
 '비니':'rib','볼캡':'cotton','버킷햇':'cotton','베레모':'wool','방울 비니':'knit','뒤로 쓴 캡':'cotton','페도라':'wool','밀짚모자':'straw','카우보이':'leather','실크해트':'satin','갓':'straw','왕관':'metal','선캡':'cotton','헤어밴드':'jersey',
 '두른 목도리':'knit','긴 목도리':'knit','넥타이':'satin','나비넥타이':'satin','반다나':'cotton','넥워머':'knit',
 '에코백':'cotton','크로스백':'leather','서류 가방':'leather','백팩':'nylon','힙색':'nylon','장우산':'nylon','토트백':'leather'};
const PUFF={'패딩':[44,7],'롱패딩':[44,7],'패딩 조끼':[44,6.5],'항공 점퍼':[400,0]};
const fabOf=(k,i)=>FN[S[k].it[i].l]||(k==='sho'?'canvas':'jersey');
const ROUGH={};

/* ---------- 재질 묶음 ---------- */
const mat=(name,x)=>{if(name==='skin'&&!x?.soft)x={...x,soft:.6,fab:{sh:.18,r:.7,e:.35,...x?.fab}};const m=ENG.cloth(name,x);m.envMap=null;return m};
function skinned(geo,m,o={}){const s=new T.SkinnedMesh(geo,m);s.bind(skel,I);s.frustumCulled=false;s.castShadow=o.shadow!==false;s.receiveShadow=o.recv!==false;s.layers.enable(2);if(o.order)s.renderOrder=o.order;return s}
// 털: 껍질을 여러 겹 띄운다
function shells(L,geo,x,len,n,name,drop=0){for(let i=1;i<=n;i++){const h=i/n;L.m.push(skinned(geo,mat(name,{...x,shell:[len*h/100,.08+h*.62,drop],fab:{t:'fuzz',s:x.fs||[16,16],sh:.5,k:0,cav:0,f:0,r:.95}}),{shadow:i===n&&len>3}))}}

/* ---------- 머리카락 ---------- */
const HC0={c:[196,78],ax:51.5,up:60,dn:86,fr:58.5,bk:61};
const dir=(a,e)=>[Math.cos(e*D)*Math.sin(a*D),Math.sin(e*D),Math.cos(e*D)*Math.cos(a*D)];
const rho=(H,d)=>1/Math.sqrt((d[0]/H.ax)**2+(d[1]/(d[1]>0?H.up:H.dn))**2+(d[2]/(d[2]>0?H.fr:H.bk))**2);
const slerp=(a,b,t)=>{const c=cl(a[0]*b[0]+a[1]*b[1]+a[2]*b[2],-1,1),w=Math.acos(c);if(w<.01)return b;const s=Math.sin(w),p=Math.sin((1-t)*w)/s,q=Math.sin(t*w)/s;return[0,1,2].map(i=>a[i]*p+b[i]*q)};
// 이마선: 방위각 a(0 앞, 180 뒤)에서 머리가 끝나는 높이각
const HL=[[0,34],[28,33],[46,27],[58,14],[68,-3],[80,-20],[90,-19],[100,-9],[112,-14],[126,-34],[150,-46],[180,-50]];
const hairline=a=>{a=Math.abs(((a+180)%360+360)%360-180);for(let i=1;i<HL.length;i++)if(a<=HL[i][0]){const p=HL[i-1],q=HL[i];return mx(p[1],q[1],sm((a-p[0])/(q[0]-p[0])))}return-50};
let seed=1;const rnd=(a=0,b=1)=>{seed=(seed*16807)%2147483647;return a+(b-a)*seed/2147483647};
const at3=(H,d,r)=>P(H.c[0]+d[0]*r,H.c[1]-d[1]*r,d[2]*r);
/* 가닥 하나: 뿌리(a0,e0)에서 끝(a1,e1)까지 두피를 타고 간다.
   l 띄운 높이[뿌리,가운데,끝], tail 끝에서 더 뻗기[[x,y,z]…], w 굵기, blunt 뭉툭한 끝, curl 꼬임 */
function lock(g,H,o,C){
 const d0=dir(o.a0,o.e0),d1=dir(o.a1,o.e1),n=o.n||7,[l0,l1,l2]=o.l||[1,6,3],lm=2*l1-.5*(l0+l2),pts=[],nr=[];
 for(let i=0;i<n;i++){const t=i/(n-1),d=slerp(d0,d1,t),r=rho(H,d)+(1-t)**2*l0+2*t*(1-t)*lm+t*t*l2;pts.push(at3(H,d,r));nr.push(V(d[0],d[1],d[2]))}
 if(o.tail){let p=pts[n-1].clone(),q=nr[n-1];for(const v of o.tail){p=p.clone().add(V(v[0]/100,-v[1]/100,v[2]/100));pts.push(p);nr.push(q)}}
 let cur=new T.CatmullRomCurve3(pts),m=o.m||(o.curl?26:10+(o.tail?o.tail.length*3:0)),pp=cur.getPoints(m-1),nn=pp.map((_,i)=>{const f=i/(m-1)*(nr.length-1),k=Math.min(nr.length-2,Math.floor(f));return nr[k].clone().lerp(nr[k+1],f-k)});
 if(o.curl){const ph=rnd(0,6);pp=pp.map((p,i)=>{const t=i/(m-1),tg=pp[Math.min(m-1,i+1)].clone().sub(pp[Math.max(0,i-1)]).normalize(),u=nn[i].clone().addScaledVector(tg,-nn[i].dot(tg)).normalize(),w=tg.clone().cross(u),a=ph+t*o.curl[0]*6.283,r=o.curl[1]/100*Math.min(1,t*4+.3);return p.clone().addScaledVector(u,Math.cos(a)*r+r*.6).addScaledVector(w,Math.sin(a)*r)})}
 const w=(o.w||9)/100,R=o.shape||(o.blunt?t=>w*mx(.7,1,sm(t*3)):t=>w*mx(.62,1,sm(t*2.6))*(t>.45?Math.pow(1-(t-.45)/.55*.96,.72):1));
 g.tube(pp,R,{r:o.r||7,flat:o.flat||.46,nrm:nn,col:C,per:(o.w||9)*3.2,off:rnd(0,60),under:1,ao:t=>mx(.6,1,sm(t*2.4))})}
const jit=(a,k)=>a+rnd(-k,k);
const STY={ // g 모양, H 머리, C(색 고르기)
1:(L)=>{for(let k=0;k<3;k++)for(let a=-172;a<180;a+=15-k){const q=Math.abs(a),f=q<56;L({a0:jit(170,20),e0:jit(80,5),a1:jit(a+k*5,3),e1:f?jit(7-k*2,2.5):q<112?jit(mx(-6,-22,(q-56)/56),3):jit(-46,4),l:[2,6+k*3.2,f?5-k:3],w:jit(11,2)})}},
2:(L)=>{for(let k=0;k<3;k++)for(let i=0;i<13;i++){const t=i/12;for(const s of[-1,1]){const e0=mx(40,90,t*1.2),a0=t<.42?s*3:180-s*4,ee=t<.42?mx(38,88,t/.42):mx(88,58,(t-.42)/.58),a1=s*mx(54,168,Math.pow(t,.8)),q=Math.abs(a1);L({a0,e0:ee,a1:jit(a1,4),e1:q<80?jit(mx(-14,-22,t),3):q<115?jit(-20,4):jit(-46,4),l:[4+k*2,mx(13,9,t)+k*2.4,q<80?6:3],w:jit(11.5,2),tail:q<74?[[s*2.5,7,1]]:0})}}},
3:(L)=>{for(let k=0;k<3;k++)for(let i=0;i<15;i++){const t=i/14,ee=t<.45?mx(37,82,t/.45):mx(82,56,(t-.45)/.55),a0=t<.45?-38+t*10:-160;const a1=mx(62,176,Math.pow(t,.85));L({a0,e0:ee,a1:jit(a1,4),e1:a1<88?jit(mx(4,-18,t*2),3):a1<116?jit(-20,3):jit(-46,4),l:[4+k*2,mx(15,9,t)+k*2.6,5],w:jit(12,2),n:9});if(i<12){const b1=-mx(66,172,Math.pow(i/11,.9));L({a0,e0:ee,a1:jit(b1,4),e1:b1>-116?jit(-18,3):jit(-46,4),l:[3+k,7+k*2,3],w:jit(10,2)})}}},
4:(L)=>{for(let k=0;k<4;k++)for(let a=-46;a<=46;a+=9){const e=34+k*15;L({a0:jit(a*(1-k*.1),3),e0:e,a1:a*2.4+(a<0?-60:60),e1:jit(66-k*4,5),l:[2,24-k*3+rnd(-3,3),13-k*2],w:jit(11.5,2),n:9})}for(let a=60;a<300;a+=13)L({a0:jit(180,30),e0:80,a1:a,e1:jit(34,5),l:[7,10,4],w:jit(10,2)})},
5:(L)=>{for(let k=0;k<4;k++)for(let a=-174;a<180;a+=14){const q=Math.abs(a),s=Math.sign(a)||1;L({a0:jit(172,24),e0:jit(80,6),a1:jit(a+k*4,4),e1:q<48?jit(4-k*2,5):q<100?jit(-24-k*4,5):jit(-50,4),l:[2,8+k*3.4,q<48?4:7],w:jit(10,2.4),tail:q<48?[[s*2,3,1]]:q<100?[[s*4,10+k*4,2],[s*6,7,3]]:[[s*3,14+k*8,-3],[s*7,16+k*6,-6],[s*8,8,-7]]})}},
6:(L)=>{for(let k=0;k<3;k++)for(let a=-178;a<180;a+=11){const q=Math.abs(a),s=Math.sin(a*D),c=Math.cos(a*D);if(q<44){L({a0:jit(170,14),e0:84,a1:jit(a,2),e1:jit(6,1.2),l:[3,9+k*2,6-k],w:jit(11,1),blunt:1})}else L({a0:jit(172,16),e0:82,a1:jit(a,2),e1:-24,l:[3,12+k*2.5,13],w:jit(12,1.5),blunt:1,tail:[[s*3,20,c*2],[s*-1,20,0],[s*-6,12,-c*5]]})}},
7:(L)=>{for(let k=0;k<3;k++)for(let i=0;i<13;i++){const t=i/12;for(const s of[-1,1]){const ee=t<.42?mx(38,88,t/.42):mx(88,60,(t-.42)/.58),a0=t<.42?s*3:180-s*4,a1=s*mx(64,172,Math.pow(t,.85)),fr=t<.36,x=Math.sin(a1*D),z=Math.cos(a1*D);L({a0,e0:ee,a1:jit(a1,3),e1:-20,l:[4+k,12+k*2.2,9],w:jit(13,2),tail:[[s*3,30,fr?5:z*4],[s*3,34,fr?9:-4],[s*(fr?-1:1),36,fr?5:-5],[0,34,fr?1:-2],[s*-1,24+rnd(0,12),0]],m:26})}}},
8:(L)=>{for(let k=0;k<3;k++)for(let a=-176;a<180;a+=17){const q=Math.abs(a);L({a0:jit(170,40),e0:jit(78,8),a1:jit(a+k*7,4),e1:q<60?jit(16-k*9,5):q<112?jit(-18+k*5,5):jit(-44+k*12,5),l:[4+k*3,12+k*5,8+k*2],w:5.4,flat:.8,curl:[jit(4.4,.6),6.5],r:6,blunt:1})}},
10:(L)=>{for(let k=0;k<3;k++)for(let a=-60;a<=60;a+=6.5){L({a0:jit(a,2),e0:hairline(a)-1+k*13,a1:180+a*.9*(k+1)*.5+rnd(-4,4),e1:jit(-30+k*8,4),l:[1.5,8+k*2.2,3.5],w:jit(9.5,1.6),n:11,m:16})}for(const s of[-1,1])for(let a=64;a<112;a+=7)L({a0:s*a,e0:hairline(a)+3,a1:s*jit(168,8),e1:jit(-34,5),l:[1,4,2.5],w:9})},
11:(L)=>{for(let e=26;e<92;e+=12)for(let a=-180;a<180;a+=Math.max(17,16/Math.max(.24,Math.cos(e*D)))){const q=Math.abs(a);if(e<hairline(a)+4&&q<70)continue;const d=dir(a,e),h=q<120?1:.8,k=jit(30,5)*h;L({a0:jit(a,4),e0:e,a1:jit(a,4),e1:Math.min(89,e+5),l:[-1,3,5],w:jit(12.5,1.5),flat:.85,n:3,tail:[[d[0]*k*.45,-k*.5,d[2]*k*.35+3],[d[0]*k*.4,-k*.62,d[2]*k*.2]],shape:t=>.125*(1-t)**.8+.002})}for(const s of[-1,1])for(let a=66;a<176;a+=11)L({a0:s*a,e0:30,a1:s*a,e1:hairline(a)+3,l:[2,4,1.5],w:10})},
12:(L)=>{for(let i=0;i<15;i++){const t=i/14,e=t<.55?mx(35,90,t/.55):mx(90,2,(t-.55)/.45),a=t<.55?0:180,d=dir(a,e),h=mx(34,54,Math.sin(Math.PI*cl(t*1.05)));for(let j=0;j<3;j++)L({a0:a+(j-1)*6,e0:e,a1:a+(j-1)*5,e1:e,l:[-1,2,4],w:13,flat:.75,n:3,tail:[[(j-1)*1.5,-d[1]*h*.5-3,d[2]*h*.5+2],[(j-1)*2,-d[1]*h*.55-3,d[2]*h*.42+(a?-3:4)]],shape:u=>.13*(1-u*.93)**.75})}},
13:(L)=>{STY[10]((o)=>L({...o,a1:180+rnd(-9,9),e1:jit(62,4),l:[1.5,7,6],m:14}));for(let a=70;a<291;a+=9)L({a0:a,e0:hairline(a)+2,a1:180,e1:62,l:[1,4.5,5],w:9.5,m:13})},
14:(L)=>{STY[10]((o)=>L({...o,a1:180+rnd(-7,7),e1:jit(24,3),l:[1.5,6.5,6]}));for(let a=112;a<250;a+=8)L({a0:a,e0:hairline(a)+2,a1:180,e1:20,l:[1,4,5],w:9,m:12});for(let i=0;i<26;i++){const x=rnd(-1,1),z=rnd(-1,1);L({a0:180,e0:24,a1:180,e1:20,l:[4,9,12],w:jit(9,2),n:3,m:22,tail:[[x*5+4,-2,-14+z*4],[x*7+9,16,-9+z*5],[x*6+9,34,0],[x*3+4,40,3],[-2,38,2],[-4,26+rnd(0,14),1]]})}},
15:(L)=>{for(let e=84;e>-26;e-=17)for(let a=-180;a<180;a+=Math.max(15,15/Math.max(.3,Math.cos(e*D)))){const q=Math.abs(a),s=Math.sign(a)||1;if(e<hairline(a)+3)continue;const fr=q<62,a1=fr?s*jit(74,7):a,d=dir(a1,-14);L({a0:a,e0:e,a1,e1:-16,l:[2,10+rnd(0,4),9+rnd(0,6)],w:5.6,flat:.95,r:7,n:9,m:30,shape:t=>.05*(1+.13*Math.sin(t*88))*(t>.97?.7:1),blunt:1,tail:[[d[0]*3,24,d[2]*2],[d[0]*2,26,0],[0,20+rnd(0,16),0]]})}},
16:(L)=>{for(let k=0;k<3;k++)for(let a=-180;a<180;a+=10){const q=Math.abs(a);L({a0:jit(176,12),e0:86,a1:jit(a,1.4),e1:q<150?6:jit(2,1),l:[4,14+k*2,11-k],w:jit(12.5,1),blunt:1,n:9})}}};
const CAPF={12:1,4:1}; // 옆머리가 짧게 드러나는 스타일
let headG;function headGeo(){if(headG)return headG;const{n,m,k,c,r}=HEAD,q=new Uint16Array(Uint8Array.from(atob(r),x=>x.charCodeAt(0)).buffer),N=n+1,pos=[],uv=[],dv=[],ix=[];
 for(let j=0;j<=m;j++){const v=1-2*j/m,e=(2.5+87.5*(k[1]*v+(1-k[1])*v**3))*D;for(let i=0;i<=n;i++){const u=2*i/n-1,A=180*(k[0]*u+(1-k[0])*u**3),a=A*D,R=q[j*N+i]/200,x=c[0]+R*Math.cos(e)*Math.sin(a),y=c[1]-R*Math.sin(e),z=c[2]+R*Math.cos(e)*Math.cos(a);
   // 턱 밑, 귀 뒤는 그늘
   const ao=mx(1,.62,sm((-e/D-52)/16))*mx(1,.86,Math.exp(-(((Math.abs(A)-99)/9)**2)-(((e/D+20)/20)**2)));
   pos.push((x-200)/100,(812-y)/100,z/100);uv.push(i/n,1-j/m);{const w=1.35*R/(1+Math.sin(e));dv.push(Math.cos(e)*Math.sin(a)*w,Math.cos(e)*Math.cos(a)*w,.375,ao)}if(i<n&&j<m){const p=j*N+i;ix.push(p,p+N,p+1,p+1,p+N,p+N+1)}}}
 const g=new T.BufferGeometry(),f=(a,b)=>new T.Float32BufferAttribute(a,b);g.setAttribute('position',f(pos,3));g.setAttribute('uv',f(uv,2));g.setAttribute('dv',f(dv,4));g.setIndex(ix);g.computeVertexNormals();const o=g.attributes.normal,V3=(a,b)=>{const x=o.getX(a)+o.getX(b),y=o.getY(a)+o.getY(b),z=o.getZ(a)+o.getZ(b),l=Math.hypot(x,y,z)||1;for(const p of[a,b])o.setXYZ(p,x/l,y/l,z/l)};for(let j=0;j<=m;j++)V3(j*N,j*N+n);for(let i=0;i<=n;i++)o.setXYZ(i,0,1,0);
 return headG=rig(g,wHead)}
// 머리 둘레: 방향 A(라디안, 0 앞)와 높이 y에서 머리 겉면까지의 거리
let headQ;const headAt=(A,y)=>{const{n,m,k,c,r}=HEAD,N=n+1;headQ=headQ||new Uint16Array(Uint8Array.from(atob(r),x=>x.charCodeAt(0)).buffer);const t=((A/D+540)%360-180)/180;let u=t;for(let q=0;q<6;q++)u-=(k[0]*u+(1-k[0])*u**3-t)/(k[0]+3*(1-k[0])*u*u);const i=cl(Math.round((u+1)*n/2),0,n);for(let j=1;j<=m;j++){const v=1-2*j/m,e=(2.5+87.5*(k[1]*v+(1-k[1])*v**3))*D,R=headQ[j*N+i]/200;if(c[1]-R*Math.sin(e)>=y)return R*Math.cos(e)}return 50};
// 귀: 사진 속 귀를 뒤로 젖혀진 도톰한 판으로 만든다
async function ears(L){for(const q of[-1,1]){const im=await pic(q<0?'earL.webp':'earR.webp'),x0=q<0?132:231,y0=86,w=30,h=56,inX=y=>q<0?mx(148.5,155.5,cl((y-95)/36)):mx(243,240,cl((y-93)/36)),c=cv(im.width,im.height),x=c.getContext('2d');x.drawImage(im,0,0);
  const d=x.getImageData(0,0,c.width,c.height).data,K=c.width/w,rows=[];let a=1e9,b=-1;for(let y=0;y<c.height;y++){let e=-1;for(let i=0;i<c.width;i++){const k=q<0?i:c.width-1-i;if(d[(y*c.width+k)*4+3]>150){e=k/K+x0;break}}const Y=y/K+y0,in_=inX(Y),ok=e>0&&(q<0?e<in_-2:e>in_+2)&&Y>(q<0?93.4:90.8)&&Y<136;rows.push(ok?e:null);if(ok){a=Math.min(a,Y);b=Math.max(b,Y)}}
  x.globalCompositeOperation='destination-over';x.drawImage(c,q*-2*K*.5,0);x.fillStyle=SK3;x.fillRect(0,0,c.width,c.height);
  const at=y=>{const i=cl(Math.round((y-y0)*K),0,rows.length-1);let e=rows[i];for(let k=1;e==null&&k<40;k++)e=rows[cl(i+k,0,rows.length-1)]??rows[cl(i-k,0,rows.length-1)];return e},n=30,m=16,pos=[],uv=[],dv=[],ix=[],put=(X,Y,Z,u,ao)=>{pos.push((X-200)/100,(812-Y)/100,Z/100);uv.push((u-x0)/w,1-(Y-y0)/h);dv.push(X,Y,.4,ao)};
  for(let s_=0;s_<2;s_++)for(let j=0;j<=n;j++){const Y=mx(a+.4,b-.4,j/n),ev=Math.min(1,Math.sqrt(1-(1-cl(j/n/.24))**2))*Math.min(1,Math.sqrt(1-(1-cl((1-j/n)/.2))**2)),in_=inX(Y),e=in_+(at(Y)-in_)*mx(.12,1,ev),tb=Math.sin(Math.PI*cl(j/n))**.5;for(let i=0;i<=m;i++){const t=i/m,X=mx(in_-q*3,e+q*-.35,t),out=Math.abs(X-in_)*Math.sign((X-in_)*q),z=5-Math.max(-3,out)*1.7+(s_?-2.6*Math.sin(Math.PI*cl(t*.94+.06))**.6*tb:1.7*Math.exp(-(((t-.86)/.11)**2))*tb-1.6*Math.exp(-(((t-.42)/.2)**2))*tb);put(X,Y,z,X,s_?.8:mx(.86,1,t))}}
  const N=m+1;for(let s_=0;s_<2;s_++)for(let j=0;j<n;j++)for(let i=0;i<m;i++){const p=s_*(n+1)*N+j*N+i,f=(q>0)!==!!s_;f?ix.push(p,p+N,p+1,p+1,p+N,p+N+1):ix.push(p,p+1,p+N,p+1,p+N+1,p+N)}
  const g=new T.BufferGeometry(),F=(v,k)=>new T.Float32BufferAttribute(v,k);g.setAttribute('position',F(pos,3));g.setAttribute('uv',F(uv,2));g.setAttribute('dv',F(dv,4));g.setIndex(ix);g.computeVertexNormals();L.m.push(skinned(rig(g,wHead),mat('skin',{map:tex(c),cut:false,soft:.8,fab:{sh:.1,r:.8,e:.2,k:0}}),{recv:false}))}}
// 원래 짧은 머리: 사진의 이마선 그대로, 솜털을 겹겹이 돋운다
async function buzz(L,col,clip){const[im,hs]=await Promise.all([pic('headhair.webp'),pic('headskin.webp')]),f=cv(hs.width,hs.height),x=f.getContext('2d');x.drawImage(im,0,0,f.width,f.height);x.globalCompositeOperation='source-in';if(col){x.fillStyle=col;x.fillRect(0,0,f.width,f.height);x.globalCompositeOperation='source-atop';x.globalAlpha=.22;x.drawImage(hs,0,0);x.globalAlpha=1}else x.drawImage(hs,0,0);
 const g=headGeo(),A=tex(f);if(col){const b=mat('wool',{map:A,clip,shell:[.004,0,0],trans:1,cut:false,soft:.5,fab:{sh:.05,k:0,cav:0,f:0,r:.9,e:.3}});b.depthWrite=false;b.polygonOffset=true;b.polygonOffsetFactor=-2;L.m.push(skinned(g,b,{shadow:false,order:1}))}
 for(let i=1;i<=6;i++){const h=i/6,q=mat('wool',{map:A,clip,shell:[(.3+1.5*h)/100,.1+h*.62,0],soft:.45,fab:{t:'fuzz',s:[20,20],sh:.12,k:0,cav:0,f:0,r:.95,e:.3}});q.alphaTest=.5+.45*h;L.m.push(skinned(g,q,{shadow:false}))}}
async function hair(L,l,ctx){
 const i=l.hair[0],col=HC[l.hair[1]],pt=l.hair[2],H=HC0,clip=ctx.clip,g=new Geo(),base=ENG.Li(col),tip=ENG.Li('#f0cf86');seed=77+i*13;
 const shade=(k)=>base.clone().multiplyScalar(k);
 // 두피를 덮는 짧은 머리
 const cap=(a0,a1,off,k,front)=>{const q=new Geo(),na=54,ne=16,rows=[];for(let r=0;r<=ne;r++){const row=[];for(let j=0;j<=na;j++){const a=mx(a0,a1,j/na),h=hairline(a)-(front||0),e=mx(90,h,r/ne),d=dir(a,e);row.push(at3(H,d,rho(H,d)+off*(r===ne?.15:1)))}rows.push(row)}q.grid(rows,shade(k),{flip:1});return q};
 const hm=(x={})=>mat('hair',{vc:1,clip,...x});
 if(i===0||CAPF[i])await buzz(L,l.hair[1]?col:'',clip);
 if(i&&!CAPF[i]&&i!==9){L.m.push(skinned(cap(-180,180,2.4,.55,1.5).build(wHead),hm()))}
 if(i===4){L.m.push(skinned(cap(-60,60,2,.6,0).build(wHead),hm()))}
 if(i===9){// 아프로: 울퉁불퉁한 공 + 솜털
  const n=64,m=44,rows=[];for(let r=0;r<=m;r++){const row=[],e=mx(90,-62,r/m);for(let j=0;j<=n;j++){const a=j/n*360,d=dir(a,e),q=Math.abs(((a+180)%360)-180),face=sm((62-q)/26)*sm((31-e)/20),low=sm((-30-e)/26)*(q>70?1:0);let R=mx(88,rho(H,d)-17,face);R=mx(R,rho(H,d)+3,low*.8);R*=1+.035*Math.sin(d[0]*19+3)*Math.sin(d[1]*17)*Math.sin(d[2]*18+1);row.push(P(196+d[0]*R,58-d[1]*R*.98,d[2]*R-4))}rows.push(row)}
  const q=new Geo().grid(rows,shade(.95),{flip:1,ao:(u,v)=>mx(1,.62,sm((u-.55)*2.4))}),geo=q.build(wHead);L.m.push(skinned(geo,mat('boucle',{vc:1,clip,fab:{s:[22,22],k:.09,cav:.7}})));shells(L,geo,{vc:1,clip,fs:[40,40]},7,5,'hair');return}
 if(!i)return;
 let n=0;STY[i](o=>{const s=rnd(.8,1.12),streak=pt==='hs'&&(++n%4===0),c0=streak?tip.clone().multiplyScalar(s):shade(s),c1=shade(s*1.12);
  lock(g,H,o,t=>pt==='hg'?c0.clone().lerp(tip,sm((t-.42)*2)):c0.clone().lerp(streak?c0:c1,t))});
 if(i===13){// 틀어 올린 매듭
  const p=dir(180,64),c=at3(H,p,rho(H,p)+17);g.ball(c,.15,shade(.7));for(let k=0;k<9;k++){const pts=[];for(let j=0;j<14;j++){const a=k*.7+j*.42,h=(j/13-.5)*2,r=.175*Math.sqrt(1-h*h*.72);pts.push(c.clone().add(V(Math.cos(a)*r,h*.15,Math.sin(a)*r)))}g.tube(pts,.05,{r:6,flat:.7,col:shade(rnd(.85,1.15)),per:20,off:k*9})}}
 if(i===14){const p=dir(180,21),c=at3(H,p,rho(H,p)+10);g.add(new T.TorusGeometry(.085,.032,8,18),new T.Matrix4().compose(c,new T.Quaternion().setFromEuler(new T.Euler(.4,0,0)),V(1,1,1)),ENG.Li('#e2382a'))}
 L.m.push(skinned(g.build(wHair),hm()))}

/* ---------- 신발 ---------- */
const foot=[[772,24.5,30,29],[776,26,41,29.5],[781,27.5,55,30],[787,29,66,30.5],[793,30,71.5,31],[800,30.5,73.5,31],[806,30.5,74,31]];
function shoe(g,o,R,cut=0){ // g: {재질이름: Geo}
 const cx=R?242:158,ang=(R?1:-1)*.12,C=c=>ENG.Li(c),pt=(a,r,y,off=0)=>{const c=Math.cos(a),s=Math.sin(a),hw=r[0]+off,zf=r[1]+off,zb=r[2]+off,x=hw*Math.sign(c)*Math.abs(c)**.84*(s>0?1:.94),z=(s>0?zf:zb)*Math.sign(s)*Math.abs(s)**(s>0?.82:.9),k=Math.cos(ang),q=Math.sin(ang);return P(cx+x*k+z*q,y,-x*q+z*k-2)};
 const rowAt=(T0,y)=>{let i=1;while(i<T0.length-1&&T0[i][0]<y)i++;const a=T0[i-1],b=T0[i],t=cl((y-a[0])/(b[0]-a[0]));return[1,2,3].map(k=>mx(a[k],b[k],sm(t)*.35+t*.65))};
 const ring=(T0,y,off=0,n=40)=>Array.from({length:n},(_,j)=>pt(j/n*Math.PI*2,rowAt(T0,y),y,off));
 const wall=(mt,c,T0,ys,off=0,ao)=>g(mt).grid(ys.map(([y,d=0])=>ring(T0,y,off+d)),C(c),{closed:1,ao});
 const patch=(mt,c,T0,y0,y1,a0,a1,off=1)=>{y0=Math.max(y0,cut);if(y1<y0+4)return;const rows=[];for(let i=0;i<=8;i++){const r=[];for(let j=0;j<=16;j++){const y=mx(y0,y1,i/8),e=Math.min(1,Math.min(i,8-i)/1.2,Math.min(j,16-j)/1.6);r.push(pt(mx(a0,a1,j/16),rowAt(T0,y),y,off*e))}rows.push(r)}g(mt).grid(rows,C(c))};
 const strap=(mt,c,T0,path,w,off=1.6)=>path.some(q=>q[1]<cut+2)?0:g(mt).tube(path.map(([a,y])=>pt(a,rowAt(T0,y),y,off)),w/100,{r:7,flat:.5,col:C(c)});
 const laces=(c,T0,ys,w=.95)=>ys.forEach((y,i)=>{const r=rowAt(T0,y);strap('cotton',c,T0,[-.62,-.3,0,.3,.62].map(d=>[Math.PI/2+d*(30/r[1]+.25),y+Math.abs(d)*1.5]),w*2.2,1.8)});
 const s=o.sole||{},up=o.t||foot,st=s.h||11,y1=818,y0=y1-st,sr=foot.map(r=>[r[0],r[1]*(s.w||1),r[2]*(s.f||1),r[3]*(s.w||1)]);
 // 밑창
 const wav=s.wave?(y,j)=>0:0;g(s.m||'rubber').grid([[y0+.5,-2.5],[y0,.4],[y0+st*.25,1.8+(s.b||0)],[y0+st*.6,1.2+(s.b||0)],[y1-1.5,1.6],[y1,-.4]].map(([y,d])=>ring(sr,Math.min(806,y),d).map(p=>(p.y=(812-y)/100,p))),C(s.c||'#fbf9f3'),{closed:1});
 if(s.band)g('rubber').tube([...ring(sr,806,2.3+(s.b||0)),ring(sr,806,2.3+(s.b||0))[0]].map(p=>(p.y=(812-y0-st*(s.by||.35))/100,p)),.011,{r:5,col:C(s.band),cap:0});
 {const b=ring(sr,806,-1).map(p=>(p.y=(812-y1+.4)/100,p)),c=b.reduce((a,p)=>a.add(p),V()).multiplyScalar(1/b.length),q=g(s.m||'rubber'),k=q.v(c,V(0,-1,0),C('#2a2a2e'),0,0);const f=b.map(p=>q.v(p,V(0,-1,0),C('#2a2a2e'),0,0));f.forEach((v,i)=>q.i.push(k,v,f[(i+1)%f.length]))}
 // 갑피
 if(o.up){const top=Math.max(up[0][0],cut),ys=[];for(let y=top;y<y0+3;y+=2.2)ys.push([y]);ys.push([y0+3]);const f=ys[0][0];wall(o.up,o.c,up,[[f+9,-5],[f+1,-3],[f-1.4,-1],...ys],0,(u)=>u<.12?mx(.25,.9,u/.12):1)}
 o.x?.({patch,strap,laces,wall,ring,rowAt,g,C,pt,cx,ang,up,y0,sr,R})}
const HIGH=[[736,25,27,27],[752,24.5,27,27],[764,25,30,28.5],...foot.slice(1)],BOOT=[[712,28,30,29],[735,27,29,28],[756,26,29,28],[767,26.5,34,29.5],[776,28,47,30.5],[784,30,62,31.5],[793,31.5,72,32],[806,32,75,32]],WELL=[[690,33,35,33],[730,31,33,32],[757,29.5,33,31],[768,30,40,32],[778,31.5,56,33],[788,33,70,34],[806,33.5,77,34]],FLAT=[[786,28,34,28],[790,29,52,29],[795,30,68,30],[806,30,76,30]],SKF=[[766,20,22,22],[776,21,34,24],[786,24,52,26],[795,27,66,27],[806,28,70,27]];
const SHOE=[ // 옷장 신발 순서
 c=>({up:'cotton',c,sole:{h:14,band:null},x:({laces,patch,up})=>{patch('leather',mix(c,.86),up,776,800,Math.PI*1.5-.6,Math.PI*1.5+.6);laces('#fff',up,[775,780,785,790])}}),
 c=>({up:'cotton',c,t:HIGH,sole:{h:12,band:mix(c,.8)},x:({laces,patch,up})=>{patch('rubber','#fbf9f3',up,791,806,Math.PI/2-.66,Math.PI/2+.66,1.6);laces('#fff',up,[742,749,756,763,770,777,784]);patch('rubber','#fbf9f3',up,748,764,-.32,.32,.9)}}),
 c=>({up:'polish',c,sole:{h:7,c:'#1d1714',w:.98},x:({patch,strap,up})=>{patch('polish',mix(c,.8),up,779,789,.35,Math.PI-.35,1.5);strap('polish',mix(c,.7),up,[-.75,-.4,0,.4,.75].map(d=>[Math.PI/2+d,785]),3.4,2.6)}}),
 c=>({up:'leather',c,t:BOOT,sole:{h:10,c:'#2a211c',band:'#e8c98a',by:.1},x:({laces,strap,up})=>{laces('#e8cf9a',up,[722,731,740,749,758,766,774]);strap('leather',mix(c,.7),up,Array.from({length:17},(_,i)=>[i/16*Math.PI*2,714]),5,1.6)}}),
 c=>({sole:{h:9,c:mix(c,.62)},x:({wall,strap})=>{wall('skin',SK3,SKF,[[764],[770],[776],[782],[788],[794],[800],[808]]);strap('leather',c,SKF,[-1.25,-.7,0,.6,1.1].map((d,i)=>[Math.PI/2+d,798-i*4]),4.6);strap('leather',c,SKF,[1.25,.7,0,-.6,-1.1].map((d,i)=>[Math.PI/2+d,798-i*4]),4.6);strap('leather',c,SKF,Array.from({length:17},(_,i)=>[i/16*Math.PI*2,772]),3.6)}}),
 c=>({up:'leather',c,sole:{h:23,w:1.1,f:1.08,b:1.6,band:mix(c,.75),by:.62},x:({laces,patch,up})=>{const a=alt(c);for(const s of[0,Math.PI]){patch('leather',a,up,776,794,s-.42,s+.42,1.7)}patch('leather',mix(c,.82),up,788,800,Math.PI/2-.7,Math.PI/2+.7,1.6);laces('#fff',up,[774,779,784,789],1.15)}}),
 c=>({up:'cotton',c,sole:{h:13,c:'#fffaf0',band:'#e2382a',by:.55},x:({laces,patch,up})=>{patch('rubber','#fffaf0',up,790,806,Math.PI/2-.72,Math.PI/2+.72,1.7);laces('#fff',up,[775,780,785,789])}}),
 c=>({up:'polish',c,sole:{h:7,c:'#17120f'},x:({laces,strap,up})=>{strap('polish',mix(c,.6),up,[-1.0,-.5,0,.5,1.0].map(d=>[Math.PI/2+d,789-Math.abs(d)*3]),1.7,.9);laces(mix(c,.5),up,[775,779,783],.7)}}),
 c=>({up:'leather',c,t:BOOT.map((r,i)=>i?r:[716,27,29,28]),sole:{h:8,c:'#1d1714'},x:({patch,strap,up})=>{for(const s of[0,Math.PI])patch('rib',mix(c,.5),up,720,768,s-.42,s+.42,.9);strap('cotton',mix(c,.6),up,[[Math.PI*1.5,712],[Math.PI*1.5,722]],5,2)}}),
 c=>({up:'wool',c,t:BOOT.map((r,i)=>[r[0]+(i?0:8),r[1]+3,r[2]+3,r[3]+3]),sole:{h:11,c:mix(c,.5),w:1.06},x:({ring,up,g,C})=>{const q=ring(up,722,2);g('fur').tube([...q,q[0]],.075,{r:10,col:C('#fbf4e6'),cap:0})}}),
 c=>({up:'rubber',c,t:WELL,sole:{h:10,c:mix(c,.6),w:1.05},x:({strap,up})=>{strap('rubber',mix(c,.72),up,Array.from({length:25},(_,i)=>[i/24*Math.PI*2,693]),4.6,1);strap('rubber',mix(c,.8),up,Array.from({length:25},(_,i)=>[i/24*Math.PI*2,802]),3.4,1)}}),
 c=>({sole:{h:12,c:mix(c,.6),w:1.03},x:({wall,g,C,pt,rowAt})=>{wall('skin',SK3,SKF,[[764],[770],[776],[782],[788],[794],[800],[808]]);const rows=[];for(let i=0;i<=8;i++){const r=[];for(let j=0;j<=20;j++){const d=mx(-1.5,1.5,j/20),y=mx(781,797,i/8)+Math.abs(d)*3;r.push(pt(Math.PI/2+d,rowAt(SKF,Math.min(806,y)),y,3.4))}rows.push(r)}g('leather').grid(rows,C(c))}}),
 c=>({up:'rubber',c,t:FLAT,sole:{h:6,c:mix(c,.85),m:'rubber'},x:({strap,up})=>{strap('rubber',mix(c,.7),up,Array.from({length:25},(_,i)=>[i/24*Math.PI*2,787]),2,.6)}}),
 c=>({up:'jersey',c,sole:{h:16,c:alt(c),band:'#ff7a5c',by:.8,f:1.04},x:({laces,strap,up})=>{const a=alt(c);for(const s of[0,Math.PI])for(let k=0;k<3;k++)strap('leather',a,up,[0,.5,1].map(t=>[s+(s?-1:1)*mx(-.35+k*.2,-.05+k*.24,t),mx(799,777,t)]),2.4,1.1);laces('#fff',up,[775,780,785,790])}})];

/* ---------- 손 ---------- */
const HAND={relax:[[.35,.4,.45,.5],.05,.35],open:[[.05,.02,.05,.1],.24,.05],point:[[0,1.5,1.55,1.6],.04,.5],horn:[[0,1.5,1.5,.05],.12,.1],fist:[[1.5,1.55,1.55,1.5],.02,.7],claw:[[.6,.65,.65,.6],.26,.3]},handG={};
function handGeo(kind,R){const id=kind+R;if(handG[id])return handG[id];const[cu,sp,th]=HAND[kind],g=new Geo(),side=R?-1:1,w=new T.Color(1,1,1),nail=new T.Color(1.12,1.0,.98);
 g.ball(V(0,-.15,0),1,w,[.074,.2,.14],18);g.ball(V(0,.01,0),1,w,[.086,.13,.098],16);g.ball(V(0,-.27,.01),1,w,[.06,.09,.135],14);
 const chain=(p,ds,ls,r0)=>{const pts=[p.clone()];ds.forEach((d,i)=>{const s=3;for(let k=1;k<=s;k++)pts.push(pts[pts.length-1].clone().addScaledVector(d,ls[i]/s))});const c=new T.CatmullRomCurve3(pts).getPoints(12);g.tube(c,t=>r0*(1-.16*t)*(1+.06*Math.cos(t*19)),{r:9,col:w});g.ball(c[12],r0*.86,w);return[c[12],ds[ds.length-1]]};
 cu.forEach((c,i)=>{const z=.1-i*.068,a=(1.5-i)*sp,r=i===3?.032:.037,l=[.15,.165,.155,.125][i],dr=k=>V(Math.sin(k)*side,-Math.cos(k)*Math.cos(a),Math.cos(k)*Math.sin(a)).normalize();chain(V(0,-.27+Math.abs(i-1.4)*.016,z),[dr(c*.7),dr(c*1.45),dr(c*1.95)],[l,l*.62,l*.5],r)});
 chain(V(.012*side,-.07,.095),[V(.35*side*th*2,-.6,.75-th*.5).normalize(),V(.5*side*th*2,-.85,.35-th*.4).normalize()],[.16,.13],.043);
 return handG[id]=g.build()}

/* ---------- 안경 ---------- */
const circ=(r,n=40)=>Array.from({length:n},(_,i)=>[Math.cos(i/n*6.2832)*r,Math.sin(i/n*6.2832)*r]);
const smooth=(p,n=48)=>new T.CatmullRomCurve3(p.map(q=>V(q[0],q[1],0)),true,'catmullrom',.35).getPoints(n).slice(0,-1).map(v=>[v.x,v.y]);
const GLS={ // 렌즈 모양(오른쪽 눈 기준, y는 위가 +), 안쪽 비율, 렌즈 색, 투명도
 def:()=>({p:circ(15.3),in:.935,lens:'#e8f0f4',op:.05,wire:.5}),
 0:()=>({p:circ(18.6),in:.86,lens:'#0c0d12',op:.93}),
 1:c=>({p:circ(17.6),in:.93,lens:c,op:.5,wire:1}),
 2:()=>({p:smooth([[-20,13],[0,15.5],[21,15],[21.5,4],[15,-14],[3,-17],[-12,-15],[-18,-3]]),in:.82,lens:'#0c0d12',op:.94}),
 4:()=>({p:smooth([[0,10],[-7,17],[-16,17],[-21,9],[-17,-3],[-8,-13],[0,-21],[8,-13],[17,-3],[21,9],[16,17],[7,17]],60),in:.82,lens:null,op:.8}),
 5:()=>({p:Array.from({length:10},(_,i)=>{const r=i%2?10.5:24,a=Math.PI/2+i*Math.PI/5;return[Math.cos(a)*r,Math.sin(a)*r]}),in:.72,lens:null,op:.8}),
 7:()=>({p:smooth([[-19,8],[0,15],[16,20],[28,24],[22,4],[12,-14],[-2,-18],[-15,-12],[-20,-2]]),in:.8,lens:'#1c1218',op:.75})};
function glasses(L,i,c){
 const fr=new Geo(),ln=new Geo(),q=GLS[i]?.(c),C=ENG.Li(c),ey=[[174.8,103,-1],[218.4,103.2,1]],zz=57.5;
 const shape=p=>{const s=new T.Shape();p.forEach((v,k)=>k?s.lineTo(v[0]/100,v[1]/100):s.moveTo(v[0]/100,v[1]/100));s.closePath();return s},ex=(s,d,bv)=>new T.ExtrudeGeometry(s,{depth:d/100,bevelEnabled:bv>0,bevelThickness:bv/100,bevelSize:bv/100,bevelSegments:2,curveSegments:4});
 if(i===6){// 픽셀 선글라스
  const p=[[142,88],[250,88],[250,96],[244,96],[244,104],[238,104],[238,112],[232,112],[232,120],[208,120],[208,112],[202,112],[202,104],[196,104],[196,96],[190,96],[190,104],[184,104],[184,112],[178,112],[178,120],[156,120],[156,112],[150,112],[150,104],[146,104],[146,96],[142,96]].map(v=>[v[0]-196,104-v[1]]);fr.add(ex(shape(p),6,.5),new T.Matrix4().makeTranslation(-.04,(812-104)/100,.68),C);
  for(const o of[154,206])for(const[a,b]of[[0,100],[6,106],[12,112]])fr.add(new T.BoxGeometry(.06,.06,.02),new T.Matrix4().makeTranslation((o+a+3-200)/100,(812-b-3)/100,.75),ENG.Li('#fff'));L.m.push(skinned(fr.build(only(2)),mat('polish',{vc:1})));return}
 if(i===3){// 고글
  const o=smooth([[-50,20],[-25,27],[0,28],[25,27],[50,20],[54,0],[46,-20],[26,-24],[10,-14],[0,-6],[-10,-14],[-26,-24],[-46,-20],[-54,0]],80),bend=g=>{const p=g.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k);p.setZ(k,p.getZ(k)-x*x*.95)}g.computeVertexNormals();return g},s=shape(o);s.holes.push(new T.Path(o.map(v=>new T.Vector2(v[0]*.86/100,(v[1]*.8+1)/100)).reverse()));
  const M=new T.Matrix4().makeTranslation(-.04,(812-101)/100,.72);fr.add(bend(ex(s,7,1.4)),M,ENG.Li('#1b1b22'));
  const lg=new T.PlaneGeometry(1.06,.5,24,8);{const p=lg.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k);p.setZ(k,.07-x*x*.95-y*y*.35)}lg.computeVertexNormals()}const sp=new T.ShapeGeometry(shape(o.map(v=>[v[0]*.9,v[1]*.86])),10);{const p=sp.attributes.position;for(let k=0;k<p.count;k++){const x=p.getX(k),y=p.getY(k);p.setZ(k,.055-x*x*.95-y*y*.3)}sp.computeVertexNormals()}ln.add(sp,M,C);
  const band=[];for(let k=0;k<=30;k++){const a=mx(62,298,k/30);const d=dir(a,-22+8*Math.cos(a*D)),r=rho(HC0,d)+4;band.push(at3(HC0,d,r))}fr.tube(band,.085,{r:7,flat:.28,col:ENG.Li(mix(c,.7)),nrm:band.map(p=>V(p.x+.04,0,p.z).normalize())});
  L.m.push(skinned(fr.build(only(2)),mat('rubber',{vc:1})),skinned(ln.build(only(2)),mat('balloon',{vc:1,fab:{r:.04,e:2.2,sh:.6}})));return}
 for(const[x,y,s]of ey){const p=q.p.map(v=>[v[0]*s,v[1]]);if(s<0)p.reverse();const m=new T.Matrix4().compose(P(x,y,zz-1),new T.Quaternion().setFromEuler(new T.Euler(0,s*.13,0)),V(1,1,1));
  if(q.wire){const r=p.map(v=>V(v[0]/100,v[1]/100,0).applyMatrix4(m));fr.tube([...r,r[0]],q.wire*.0085,{r:7,col:C,cap:0})}
  else{const sh=shape(p);sh.holes.push(new T.Path(p.map(v=>new T.Vector2(v[0]*q.in/100,v[1]*q.in/100)).reverse()));fr.add(ex(sh,2.6,.7),m,C)}
  const lg=new T.ShapeGeometry(shape(p.map(v=>[v[0]*(q.wire?.985:q.in+.03),v[1]*(q.wire?.985:q.in+.03)])),10);{const a=lg.attributes.position;for(let k=0;k<a.count;k++){const u=a.getX(k),v=a.getY(k);a.setZ(k,.03-(u*u+v*v)*.9)}lg.computeVertexNormals()}ln.add(lg,m,ENG.Li(q.lens||mix(c,.75)));
  // 다리
  const ox=x+s*(i==='def'?16:i===7?24:19.5),oy=y-(i==='def'?5:i===7?16:8),r=q.wire?.0052:.017,E=s<0?[147,98]:[246,98];fr.tube(new T.CatmullRomCurve3([P(ox,oy,zz-2.5),P(ox+s*4,oy,zz-9),P(E[0],E[1]-3,18),P(E[0]+s*.6,E[1]-2,6),P(E[0]+s*.8,E[1]-1.6,1)]).getPoints(16),r,{r:7,flat:q.wire?1:.55,col:C})}
 const bx=q.wire?16:18;fr.tube(new T.CatmullRomCurve3([P(ey[0][0]+bx-.5,ey[0][1]-3,zz),P(192.4,ey[0][1]-4.6,zz+2.2),P(200.6,ey[1][1]-4.6,zz+2.2),P(ey[1][0]-bx+.5,ey[1][1]-3,zz)]).getPoints(12),q.wire?.0062:.02,{r:7,col:C});
 L.m.push(skinned(fr.build(only(2)),mat(q.wire?'metal':'polish',{vc:1,fab:q.wire?{m:.85,r:.25,e:1.6}:0}),{shadow:!q.wire}));
 const m=mat('balloon',{vc:1,trans:1,op:q.op,fab:{r:.03,e:q.op<.2?.45:1.9,sh:0}});m.depthWrite=false;L.m.push(skinned(ln.build(only(2)),m,{shadow:false,order:3}))}

/* ---------- 옷 입히기 ---------- */
const SK3='#d19a7a',bare0=s=>s.replace(/ stroke(-width|-linecap)?="[^"]*"/g,''),ARM=bare0(L_ARM).split(SKIN).join(SK3),LEG=bare0(L_LEG).split(SKIN).join(SK3).replace(/<path[^>]*fill="#fbfaf6"[^>]*>/,'');
function ev(k,v,nq){const o={F:{},R:{},H:{},M:[]};if(!v)return o;try{NQ=nq;MARK.length=0;M3=true;BK=false;HT=0;o.F=part(k,v);o.M=MARK.splice(0);BK=true;o.R=part(k,v);BK=false;M3=false;HT=96;o.H=part(k,v)}finally{M3=BK=NQ=false;HT=0;MARK.length=0}return o}
// SVG 문자열에서 칠해진 윤곽선만 뽑는다. only: 'u' 덧댄 조각, 'b' 바탕
let pathEl;function outlines(str,only){const out=[],st=[{u:0,m:0}],re=/<g([^>]*)>|<\/g>|<path d="([^"]+)" fill="(#[0-9a-f]{6})"/g;let m;while(m=re.exec(str)){if(m[0]==='</g>'){st.pop();continue}const t=st[st.length-1]||{u:0,m:0};if(m[2]===undefined){st.push({u:t.u||/class="u"/.test(m[1]),m:/matrix\(-1/.test(m[1])?!t.m:t.m});continue}if(only==='u'?t.u:!t.u)out.push({d:m[2],c:m[3],m:t.m})}
 pathEl=pathEl||document.createElementNS('http://www.w3.org/2000/svg','path');return out.map(o=>{pathEl.setAttribute('d',o.d);const L=pathEl.getTotalLength(),n=Math.max(8,Math.min(120,Math.round(L/4))),p=[];for(let i=0;i<=n;i++){const q=pathEl.getPointAtLength(L*i/n);p.push([o.m?400-q.x:q.x,q.y])}return{p,c:o.c}})}
function edges(L,str,s,off,w,opt={}){const g=new Geo();for(const o of outlines(str,'u')){const pts=o.p.filter(q=>q[1]>s.y0+1&&q[1]<s.y1+2).map(q=>P(opt.mir?400-q[0]:q[0],q[1],zAt(s,q[0],cl(q[1],Math.max(s.y0+1,s.y0<195?193:0),s.y1-1))+off));if(pts.length>4)g.tube(pts,.0105,{r:6,col:ENG.Li(o.c).multiplyScalar(.92),nrm:V(0,0,1),cap:0})}if(g.k)L.m.push(skinned(g.build(w),mat(opt.f||'cotton',{vc:1,fab:{f:0,k:0,cav:0}})))}
// 앞이 열린 옷의 여밈선
function opening(L,str,s,w,f){const g=new Geo();for(const o of outlines(str,'b')){const ym=Math.max(...o.p.map(q=>q[1]));let i=o.p.length-1;while(i>0&&o.p[i][1]<ym-14)i--;const q=o.p.slice(i).filter(v=>v[0]>140&&v[0]<260&&v[1]>s.y0+12&&v[1]<s.y1);if(q.length<6)continue;g.tube(q.map(v=>P(v[0],v[1],zAt(s,v[0],v[1])-.2)),.0165,{r:7,col:ENG.Li(o.c).multiplyScalar(.9),nrm:V(0,0,1)})}if(g.k)L.m.push(skinned(g.build(w),mat(f,{vc:1,fab:{f:0,k:0,cav:0}})))}
async function layer(key,make){let L=layers.get(key);if(!L){L={m:[]};layers.set(key,L);L.p=make(L).catch(e=>{layers.delete(key);throw e})}await L.p;L.t=++stamp;return L}

async function dress(l0){
 const me=++want,l=norm(l0),J=JSON.stringify,it=k=>l[k]&&S[k].it[l[k][0]],E={};
 for(const k of KEYS)E[k]=ev(k,l[k],!!(l[k]&&PUFF[S[k].it[l[k][0]].l]?.[1]));
 const o=it('out'),tp=it('top'),bt=it('bot'),sh=it('sho'),ht=it('hat'),bg=it('bag'),hr=it('hair'),sc=it('sca'),fb=k=>fabOf(k,l[k][0]),jobs=[],id=k=>J(l[k]);
 const BBX=[60,160,280,560],BX={arm:[30,192,112,300],body:[90,160,220,310],coat:[60,160,280,560]};
 const TZ=off=>(hw,y)=>Math.max(.57*hw,mx(35,31,sm((y-230)/60)))+off;
 const spOf=async(f,r)=>spans(await Promise.all([raster(f||'',BBX,1),raster(r||'',BBX,1)]),BBX,1);
 const topS=await spOf(E.top.F.b,E.top.R.b),outS=E.out.F.b?await spOf(E.out.F.b,E.out.R.b):null,surf=outS||topS;
 if(me!==want)return;
 const lim=(s,y)=>s.at(cl(y,190,s.y1-3)),long=outS&&outS.y1>520,longO=E.out.F.s&&!o.sh,offO=outS?5:0,out=k=>'o'+id('out')+'t'+id('top')+k;
 const coatZ=(off,b)=>(h,y)=>TZ(off)(h,y)+(b?24*sm((y-420)/120):0);
 // 앞뒤 그림 + 높낮이 + 덧댄 조각을 한꺼번에 입체로
 const lay=(key,f,r,h,b,k,q,both)=>jobs.push(layer(key,async L=>{
  const cs=await Promise.all([raster(f||'',b,k),raster(r||'',b,k),h?raster(h,b,1.4,'base').then(c=>{const o=pad(c,b,1.4),x=o.getContext('2d');x.globalCompositeOperation='destination-over';x.fillStyle='#606060';x.fillRect(0,0,o.width,o.height);return o}):null]),sp=q.at?null:spans([await raster(f||'',b,1),await raster(r||'',b,1)],b,1);if(sp?.empty)return;if(q.paint)await q.paint(cs[0]);if(/^(arm|ts|tb|os|ob)/.test(key)){cs[0]=pad(cs[0],b,k);cs[1]=pad(cs[1],b,k)}
  const at=q.at||sp.at,y0=Math.max(sp?sp.y0:q.y0,q.y0??-1e9),y1=Math.min(sp?sp.y1:q.y1,q.y1??1e9),z={...q,b,at,y0,y1},x={fold:q.fold,fab:q.fab,soft:q.soft},m=q.half==='b'?[mat(q.f,{...x,map:tex(cs[1])})]:[mat(q.f,{...x,map:tex(cs[0]),bump:cs[2]&&tex(cs[2],0)}),mat(q.f,{...x,map:tex(cs[1])})];
  L.s={at,zf:q.zf,zb:q.zb||q.zf,y0,y1};const g=loft(z);L.m.push(skinned(g,m,{recv:q.recv}));if(both)L.m.push(skinned(loft({...z,mir:1,w:both}),m));
  if(q.fur)for(const gg of both?[g,L.m[1].geometry]:[g])shells(L,gg,{map:m[0].map,fs:q.fur[2]||[15,15]},q.fur[0],q.fur[1],'wool',1.5);
  if(q.up&&/class="u"/.test(f)){const u=await raster(f,b,k,'up'),uc=u.getContext('2d');L.lift=(x,y)=>uc.getImageData(cl(Math.round((x-b[0])*k),0,u.width-1),cl(Math.round((y-b[1])*k),0,u.height-1),1,1).data[3]>120?q.up:0;L.m.push(skinned(loft({...z,half:'f',at,lip:0,lipT:0,ins:.6,y0:Math.max(y0,q.u0??y0),zf:(a,y)=>q.zf(a,y)+q.up,flute:q.flute,ao:0,w:q.w}),mat(q.uf||q.f,{map:tex(u),fold:q.fold,fab:{...q.fab,f:(ENG.FAB[q.uf||q.f].f||0)*.5}})));if(both)L.m.push(skinned(loft({...z,half:'f',mir:1,w:both,lip:0,lipT:0,ins:.6,zf:(a,y)=>q.zf(a,y)+q.up}),L.m[L.m.length-1].material))}
  if(q.up&&/class="u"/.test(f)){edges(L,f,L.s,q.up,q.w,{f:q.uf||q.f});if(both)edges(L,f,L.s,q.up,both,{mir:1,f:q.uf||q.f})}
  if(q.open)opening(L,f,L.s,q.w,q.f);
  if(q.after)await q.after(L)}));
 const armAO=(x,y,Q,C)=>mx(.62,1,sm((1-C)*.9))*1;
 /* 살 */
 {const sl=E.out.F.s&&longO||E.top.F.s&&!tp.sh,y0=longO||(!tp.sh&&E.top.F.s)?430:205;lay('arm'+y0,ARM,ARM,0,[60,200,80,320],1.2,{f:'skin',zf:h=>h*.86,y0,y1:474,w:wArm(0),step:4,capB:1,seg:30,shrink:y=>4.2*sm((y-432)/40),ao:(x,y,Q,C)=>mx(.75,1,sm((1.2-C)*.8))*(y0<300&&!longO?mx(.55,1,sm((y-(o?.sh||tp.sh?322:0))/22)):1)},wArm(1))}
 const bare=bt.sh||l.bot[0]===11;if(bare)lay('leg'+(bt.sk?1:0),LEG,LEG,0,[120,430,92,370],1.2,{f:'skin',zf:h=>h*.92,y0:540,y1:772,w:wLeg(0),step:7,seg:28,ao:(x,y)=>mx(.5,1,sm((y-(l.bot[0]===11?706:602))/34))},wLeg(1));
 if(bare&&![4,11].includes(l.sho[0]))jobs.push(layer('sock',async L=>{for(const R of[0,1]){const g=new Geo(),cx=R?240:160,rows=[];for(let i=0;i<=9;i++){const y=mx(736,784,i/9),r=[];for(let j=0;j<=28;j++){const a=j/28*6.2832,q=(i===0?23.5:i===1?25:24.4)*(y>770?1:1);r.push(P(cx+Math.cos(a)*q,y,Math.sin(a)*q*.96))}rows.push(r)}g.grid(rows,ENG.Li('#fbfaf6'));L.m.push(skinned(g.build(wLeg(R)),mat('rib',{vc:1,fab:{s:[60,30]}})))}}));
 {const nw=y=>mx(33,35,sm((y-164)/30))+6*Math.exp((122-y)/10),at=y=>{const t=sm((y-190)/18),e=lim(topS,Math.max(192,y));return[mx(196.5-nw(y),e[0]+5,t),mx(196.5+nw(y),e[1]-5,t)]},sk=`<rect x="100" y="120" width="200" height="192" fill="${SK3}"/>`;
  lay('chest'+id('top'),sk,sk,0,[100,120,200,192],3,{f:'skin',recv:false,soft:.82,fab:{sh:.12,r:.82,e:.2,k:0},paint:async c=>{c.getContext('2d').drawImage(await pic('neck.webp'),150,60,282,270)},at,y0:122,y1:304,zf:(h,y)=>mx(mx(33,28.5,sm((y-160)/22)),TZ(-3.4)(h,y),sm((y-190)/20)),zb:(h,y)=>mx(33.5+14*Math.exp((122-y)/12),TZ(-3.4)(h,y),sm((y-190)/20)),n:2.1,w:(x,y)=>y<196?wHead(x,y):wBody(x,y),step:2.4,ins:8,ao:(x,y,Q)=>mx(mx(.97,.76,sm((Q+.15)/.8)),1,sm((y-160)/26))})}
 /* 하의 */
 const tuck=s=>s&&TUCK(l,s),bf=fb('bot'),legF=['leg',412,790],wide=[3,9,10].includes(l.bot[0]);
 const flL=wide?(a,y)=>3.4*sm((y-520)/200)*Math.sin(a*6+1):0;
 if(E.bot.F.l)lay('bl'+id('bot')+(sh.ov||0),tuck(E.bot.F.l),tuck(E.bot.R.l),tuck(E.bot.H.l),[60,400,150,410],2.3,{f:l.bot[0]===15?'knit':bf,fold:legF,zf:h=>h*.95,w:wLeg(0),step:5,seg:40,lip:3.4,up:2.4,flute:flL||undefined,ao:(x,y,Q,C)=>mx(.7,1,sm((1.15-C)*.8))},wLeg(1));
 if(E.bot.F.l&&!E.bot.F.sk)lay('bh'+id('bot'),two(E.bot.F.l)+(E.bot.F.h||''),two(E.bot.R.l)+(E.bot.R.h||''),two(E.bot.H.l)+(E.bot.H.h||''),[110,400,180,90],2.3,{f:bf,fold:legF,zf:(h,y)=>TZ(.8)(h*.98,300),w:wBody,y1:478,step:5,up:2,after:async L=>marks(L,E.bot.M,1)});
 if(E.bot.F.sk)lay('sk'+id('bot'),E.bot.F.sk,E.bot.R.sk,E.bot.H.sk,[90,400,220,230],2.2,{f:bf,fold:['none',0,1],zf:TZ(3),w:(x,y)=>wCoat(x,y+14),step:4,seg:120,lip:3,up:4,flute:(a,y)=>3.6*sm((y-425)/60)*(Math.abs(((a*20/6.2832)%1+1)%1-.5)*4-1)});
 /* 상의 */
 const pt=PUFF[tp.l],tf=fb('top'),bodyF=['body',186,444];
 if(E.top.F.s&&!longO)lay('ts'+id('top'),E.top.F.s,E.top.R.s,E.top.H.s,[40,196,100,290],2.6,{f:tf,fold:['arm',204,466],zf:h=>h*.96,w:wArm(0),step:4.5,seg:32,lip:tp.sh?3:2.6,ao:armAO,fab:tp.sh?{f:.4}:0},wArm(1));
 lay('tb'+id('top'),E.top.F.b,E.top.R.b,E.top.H.b,BX.body,2.8,{f:tf,uf:tf==='knit'?'cotton':0,fold:bodyF,zf:TZ(0),w:wBody,step:4,seg:56,lip:3,up:2.4,after:async L=>marks(L,E.top.M,1)});
 if(E.top.F.cl&&!E.out.F.cl)lay('tc'+id('top'),E.top.F.cl,E.top.R.cl,0,[140,160,120,70],3,{f:tf,zf:h=>h*.95+2.5,w:wHead2,step:2.5,seg:44,lipT:3,puff:{p:13,a:1.6,y:172}});
 if(E.bot.F.t)lay('bt'+id('bot')+id('top'),E.bot.F.t,E.bot.R.t,E.bot.H.t,BBX,2,{f:bf,fold:bodyF,at:y=>{const e=y<436?lim(topS,y):lim(topS,430);return[e[0]-1,e[1]+1]},y0:186,y1:428,zf:TZ(2.6),w:wBody,step:4,seg:52,up:2,after:async L=>marks(L,E.bot.M.filter(m=>m.y<400),1)});
 /* 겉옷 */
 const pf=o&&PUFF[o.l],of=o&&fb('out'),puff=pf&&pf[1]?{p:pf[0],a:pf[1],y:218}:0,fur=o?.l==='퍼 코트'?[15,9,[74,74]]:o?.l==='플리스'?[4,3,[46,46]]:0;
 if(E.out.F.s)lay('os'+id('out'),E.out.F.s,E.out.R.s,E.out.H.s,BX.arm,2.5,{fab:o.l==='항공 점퍼'||o.l==='바람막이'?{k:.0032}:0,f:o.l==='야구 점퍼'?'leather':of,fold:['arm',204,466],zf:h=>h*.98+2.6,w:wArm(0),step:puff?3.4:4.5,seg:34,lip:3.6,ao:armAO,puff,up:2,fur},wArm(1));
 if(E.out.F.b)lay('ob'+id('out'),E.out.F.b,E.out.R.b,E.out.H.b,BX.coat,2.4,{f:of,fab:o.l==='항공 점퍼'||o.l==='바람막이'?{k:.0032}:0,uf:o.l==='반짝이 재킷'?'satin':0,fold:long?['coat',186,Math.min(700,outS.y1)]:bodyF,zf:coatZ(o.cape?15:5,long&&!o.cape),w:o.cape?wCape:long?wCoat:wBody,open:!!E.out.R.b&&o.l!=='바람막이'&&o.l!=='도포'&&!puff,step:puff?3.4:4,seg:long?84:60,lip:o.cape?3:3.6,ins:1.7,puff,up:4,fur,flute:o.cape?(a,y)=>9*sm((y-240)/260)*Math.sin(a*9):long?(a,y)=>(o.l==='롱패딩'?1.2:4.6)*sm((y-450)/170)*Math.sin(a*8+.6):0,after:async L=>marks(L,E.out.M,1)});
 if(E.out.F.cl)lay('oc'+id('out'),E.out.F.cl,E.out.R.cl,0,[140,160,120,70],3,{f:of,zf:h=>h*.95+4,w:wHead2,step:2.5,seg:44,lipT:3.4});
 /* 신발 */
 const cut=bare||sh.ov?0:763;jobs.push(layer('sho'+id('sho')+cut,async L=>{const c=COL[l.sho[1]];for(const R of[0,1]){const gs={},g=n=>gs[n]||(gs[n]=new Geo());shoe(g,SHOE[l.sho[0]](c),R,cut);for(const n in gs){const geo=gs[n].build((x,y)=>y>748?[[R?12:9,1]]:wLeg(R)(x,y));if(n==='fur'){L.m.push(skinned(geo,mat('wool',{vc:1})));shells(L,geo,{vc:1,fs:[56,56]},8,6,'wool')}else L.m.push(skinned(geo,mat(n,{vc:1,fab:n==='cotton'?{s:[14,14],k:.0016,cav:.08,f:0}:n==='leather'?{s:[15,15],k:.003,f:0,r:.42,e:.9}:{f:0}})))}}}));
 /* 목 */
 const paint=(key,q,x)=>{const un=x.un;lay(key+(un?id('top'):out('')),q.F.t,q.R.t,q.H.t,BBX,2.5,{at:y=>{const e=un?lim(topS,y):lim(surf,y);return[e[0]-1.5,e[1]+1.5]},y0:180,y1:x.y1||460,zf:(h,y)=>(un||!long?TZ((un?0:offO)+x.off):coatZ(offO+x.off,1))(h,y),w:x.w||wBody,step:4,seg:56,f:x.f,fold:x.fold,fab:x.fab})};
 if(sc){const n=sc.l,c=COL[l.sca[1]];
  if(['체인 목걸이','진주 목걸이','펜던트'].includes(n))jobs.push(layer('nk'+id('sca')+out(''),async L=>{const g=new Geo(),off=offO+2.4,C=ENG.Li(c),at=(x,y)=>P(x,y,Math.max(zAt({at:q=>lim(surf,q),zf:TZ(offO),zb:TZ(offO)},x,y),y<205?33:0)+off);
   if(n==='체인 목걸이')for(let i=0;i<=22;i++){const a=i/22*Math.PI,p=at(200-Math.cos(a)*37,204+Math.sin(a)*78),q=at(200-Math.cos(a+.05)*37,204+Math.sin(a+.05)*78).sub(p).normalize();g.add(new T.TorusGeometry(.05,.0165,8,16),new T.Matrix4().compose(p,new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(q,V(0,0,1).cross(q).normalize(),q.clone().cross(V(0,0,1).cross(q)).normalize())).multiply(new T.Quaternion().setFromEuler(new T.Euler(i%2?1.1:.25,0,0))),V(1.25,.85,1)),C)}
   else if(n==='진주 목걸이')for(let i=0;i<=20;i++){const a=i/20*Math.PI;g.ball(at(200-Math.cos(a)*37,202+Math.sin(a)*46),.046,C,[1,1,1],16)}
   else{const pts=[];for(let i=0;i<=24;i++){const a=i/24*Math.PI;pts.push(at(200-Math.cos(a)*35,200+Math.sin(a)*86))}g.tube(pts,.007,{r:6,col:ENG.Li('#e8ebf0')});g.add(new T.OctahedronGeometry(.13),new T.Matrix4().compose(at(200,303).add(V(0,0,.03)),new T.Quaternion(),V(.75,1.15,.45)),C)}
   L.m.push(skinned(g.build(n==='펜던트'?wTie:only(1)),mat(n==='진주 목걸이'?'balloon':n==='펜던트'?'polish':'metal',{vc:1,fab:n==='진주 목걸이'?{r:.18,sh:.6}:0})))}));
  else{if(E.sca.F.t||E.sca.R.t)paint('st'+id('sca'),E.sca,{un:sc.un,off:sc.l==='나비넥타이'?13:sc.un?5:7,f:fb('sca'),w:wTie,y1:430,fab:{f:0}});
   if(E.sca.F.n)lay('sn'+id('sca'),E.sca.F.n,E.sca.R.n,0,[130,160,140,95],3,{f:fb('sca'),zf:h=>h*.94+6,w:(x,y)=>[[1,.7],[2,.3]],step:2.4,seg:56,lipT:4,lip:4,puff:{p:l.sca[0]===7?14:17,a:4,y:186},flute:a=>1.6*Math.sin(a*7+1)})}}
 /* 소품 */
 const turn=(px,a,cx0,cz0)=>(x,y,z)=>[px+(x-px)*Math.cos(a)+z*Math.sin(a)+cx0,y,-(x-px)*Math.sin(a)+z*Math.cos(a)+cz0];
 if(bg){const n=bg.l,c=COL[l.bag[1]],q=E.bag,f=fb('bag');
  if(q.F.t||q.R.t)paint('gt'+id('bag'),q,{off:9,f:f==='nylon'?'nylon':'leather',fab:{f:0}});
  if(q.F.c)lay('gc'+id('bag')+(offO||0),q.F.c,q.R.c,q.H.c,[150,380,190,96],3,{f,zf:()=>17,zb:()=>9,xf:bg.cx===0?(x,y,z)=>[x,y,z+TZ(offO)(90,430)+8]:turn(276,.5,2,48+offO),w:wBody,step:3,seg:44,n:3.6,capT:1,capB:1,up:1.6,fab:{f:.3},after:async L=>marks({...L,s:{...L.s}},[],1)});
  if(n==='꽃다발')jobs.push(layer('fl'+id('bag'),async L=>{const g=new Geo(),w=new Geo(),C=ENG.Li,hand=P(308,486,0),q0=new T.Matrix4().compose(hand,new T.Quaternion().setFromEuler(new T.Euler(1.42,0,0)),V(1,1,1));seed=9;
    const pet=new T.SphereGeometry(1,10,7),put=(c0,s,col,n1)=>{const N=n1.clone().normalize(),qq=new T.Quaternion().setFromUnitVectors(V(0,0,1),N),M=new T.Matrix4().compose(c0,qq,V(s,s,s)).premultiply(q0);for(let r=0;r<2;r++)for(let k=0;k<6;k++){const a=k/6*6.2832+r*.5,rr=r?.55:1;g.add(pet,new T.Matrix4().compose(V(Math.cos(a)*.62*rr,Math.sin(a)*.62*rr,r*.22),new T.Quaternion().setFromEuler(new T.Euler(0,0,a)).multiply(new T.Quaternion().setFromEuler(new T.Euler(0,-.55-r*.35,0))),V(.52*rr,.34*rr,.1)).premultiply(M),col)}g.add(pet,new T.Matrix4().compose(V(0,0,.26),new T.Quaternion(),V(.24,.24,.18)).premultiply(M),C('#ffcf3a'))};
    const F=[];for(let i=0;i<17;i++){const a=i*2.4,r=.075*Math.sqrt(i),v=V(Math.cos(a)*r,.62+.13*(1-r*2.4)+rnd(-.02,.02),Math.sin(a)*r);put(v,rnd(.1,.125),C(i%3===0?'#fff8f0':i%3===1?c:mix(c,1.18)).multiplyScalar(rnd(.85,1.08)),V(Math.cos(a)*r*2.6,.55,Math.sin(a)*r*2.6))}
    for(let i=0;i<14;i++){const a=i/14*6.2832,p=[V(Math.cos(a)*.1,.38,Math.sin(a)*.1),V(Math.cos(a)*.27,.55,Math.sin(a)*.27),V(Math.cos(a)*.4,.6+rnd(0,.1),Math.sin(a)*.4)].map(v=>v.applyMatrix4(q0));g.tube(new T.CatmullRomCurve3(p).getPoints(6),t=>.05*Math.sin(Math.PI*cl(t*.9+.08)),{r:6,flat:.25,col:C('#4c7f3f').multiplyScalar(rnd(.7,1.1))})}
    const rows=[];for(let i=0;i<=8;i++){const t=i/8,r=[];for(let j=0;j<=40;j++){const a=j/40*6.2832,R=mx(.055,.33,t**.9)*(1+.05*t*Math.sin(a*9));r.push(V(Math.cos(a)*R,mx(-.28,.58,t)+.05*t*Math.sin(a*5),Math.sin(a)*R).applyMatrix4(q0))}rows.push(r)}w.grid(rows.reverse(),C('#efe2c6'));for(const s of[-1,1])w.tube([V(0,.03,.09),V(s*.1,.09,.13),V(s*.14,.02,.12),V(0,.03,.1)].map(v=>v.applyMatrix4(q0)),.018,{r:6,flat:.5,col:C(c)});
    L.m.push(skinned(g.build(only(6)),mat('satin',{vc:1,fab:{f:0,sh:.7}})),skinned(w.build(only(6)),mat('cotton',{vc:1,fab:{f:0}})))}));
  else if(n==='풍선')jobs.push(layer('bl'+id('bag'),async L=>{const g=new Geo(),C=ENG.Li(c),s=new Geo(),B=[[178,2],[172,9],[160,19],[140,32],[118,41],[95,44.5],[72,42],[55,34],[45,22],[41,8],[40.4,1]],rows=[];const cc=new T.CatmullRomCurve3(B.map(q=>V(q[1],q[0],0))).getPoints(34);for(const p of cc.reverse()){const r=[];for(let j=0;j<=40;j++){const a=j/40*6.2832;r.push(P(348+Math.cos(a)*p.x,p.y,Math.sin(a)*p.x-6))}rows.push(r)}g.grid(rows,C);g.add(new T.ConeGeometry(.05,.07,14),new T.Matrix4().makeTranslation(1.48,(812-181)/100,-.06),C);
    const pts=[];for(let i=0;i<=26;i++){const t=i/26;pts.push(P(mx(309,348,t**1.4)+Math.sin(t*9)*2.2*(1-t),mx(486,182,t),mx(4,-6,t)))}s.tube(pts,.006,{r:5,col:ENG.Li('#fff')});const w=(x,y)=>{const t=sm((y-290)/170);return[[1,1-t],[6,t]]};L.m.push(skinned(g.build(w),mat('balloon',{vc:1})),skinned(s.build(w),mat('plain',{vc:1})))}));
  else if(q.F.a){const h=bg.hold;lay('ga'+id('bag'),q.F.a,q.R.a||q.F.a,q.H.a,[240,390,140,410],2.4,{f,zf:a=>h?a*.92:Math.min(a,n==='에코백'?9:n==='토트백'?14:12),xf:h?undefined:turn(308,.75,2,0),w:only(6),step:h?4:3.4,seg:36,n:h?2:4.4,capB:1,up:1.4,fab:{f:n==='에코백'?.6:.15},puff:h?{p:400,a:0}:0,flute:h?(a,y)=>y>505&&y<770?1.2*Math.cos(a*8):0:0})}
  if(q.F.bk)lay('gk'+id('bag')+out(''),q.F.bk,q.R.bk,q.H.bk,[100,190,200,250],2,{f:'nylon',zf:()=>22,zb:()=>31,cz:-66-offO,w:wBody,step:4,seg:48,n:3.2,capT:1,capB:1,fab:{f:.3},after:async L=>{const g=new Geo(),C=ENG.Li(mix(c,.85)),z=-101-offO,rows=[];for(let i=0;i<=8;i++){const r=[];for(let j=0;j<=20;j++){const u=j/20*2-1,v=i/8*2-1,b=Math.min(1,(1-Math.abs(u)**5)*1.6)*Math.min(1,(1-Math.abs(v)**5)*1.6);r.push(P(200-u*52,362+v*34,z+6-14*b))}rows.push(r)}g.grid(rows,C);g.tube([P(152,340,z-9),P(200,338,z-10),P(248,340,z-9)],.02,{r:6,col:ENG.Li('#d9dce2')});g.tube(new T.CatmullRomCurve3([P(186,212,z+36),P(188,196,z+34),P(200,191,z+33),P(212,196,z+34),P(214,212,z+36)]).getPoints(12),.028,{r:7,col:ENG.Li(mix(c,.6))});L.m.push(skinned(g.build(wBody),mat('nylon',{vc:1,fab:{f:0}})))}})}
 /* 얼굴 */
 const cv0=ht?.cv??-999;jobs.push(layer('head'+cv0,async L=>{const im=await pic('headskin.webp'),c=cv(im.width,im.height);c.getContext('2d').drawImage(im,0,0);L.m.push(skinned(headGeo(),mat('skin',{map:tex(c),cut:false,clip:{value:cv0},soft:.82,fab:{sh:.12,r:.82,e:.2,k:0}}),{recv:false}));await ears(L)}));
 // 머리카락, 안경, 모자
 jobs.push(layer('hair'+id('hair')+(cv0),async L=>hair(L,l,{clip:{value:cv0}})));
 if(!(l.eye&&S.eye.it[l.eye[0]].nc))jobs.push(layer('eye'+id('eye'),async L=>l.eye?glasses(L,l.eye[0],COL[l.eye[1]]):glasses(L,'def','#b8945f')));
 if(ht){const n=ht.l,c=COL[l.hat[1]],vol=ht.lift?Math.max(0,hr.up-14):0,XB=[70,-130,252,270],mv=s=>s&&`<g transform="translate(0 ${-vol})">${s}</g>`,f=fb('hat'),wH=only(2);
  if(n==='헤드폰'||n==='귀마개')jobs.push(layer('hp'+id('hat')+id('hair'),async L=>{const g=new Geo(),q=new Geo(),C=ENG.Li(c),D1=ENG.Li(mix(c,.55)),H=hr.up?8+hr.up*.55:2,pts=[];for(let i=0;i<=30;i++){const a=mx(-1.52,1.52,i/30);pts.push(P(196+Math.sin(a)*(56+H*.4),76-Math.cos(a)*(60+H),-4))}g.tube(pts,.034,{r:9,flat:.5,col:C,nrm:pts.map(p=>V(p.x+.04,p.y-7.3,0).normalize())});
    if(n==='헤드폰'){g.tube(pts.slice(9,22).map(p=>p.clone().add(V(0,-.045,0))),.062,{r:9,flat:.5,col:D1});for(const s of[-1,1]){const p=P(196+s*(57+H*.4),108,-3),m=(x,sx,ry)=>new T.Matrix4().compose(p.clone().add(V(s*x,0,0)),new T.Quaternion().setFromEuler(new T.Euler(0,0,Math.PI/2)),V(1,1,1));g.add(new T.CylinderGeometry(.2,.215,.12,32),m(.06),C);g.add(new T.TorusGeometry(.165,.062,12,30),new T.Matrix4().compose(p.clone().add(V(-s*.02,0,0)),new T.Quaternion().setFromEuler(new T.Euler(0,Math.PI/2,0)),V(1,1,1)),D1);g.add(new T.CylinderGeometry(.12,.12,.015,28),m(.125),ENG.Li('#e8ebf0'))}}
    else for(const s of[-1,1])q.ball(P(196+s*(60+H*.4),110,-3),.19,C,[.62,1,1],26);
    L.m.push(skinned(g.build(wH),mat(n==='헤드폰'?'polish':'rubber',{vc:1,fab:{r:.35}})));if(q.k){const geo=q.build(wH);L.m.push(skinned(geo,mat('wool',{vc:1})));shells(L,geo,{vc:1,fs:[52,52]},8,7,'wool')}}));
  else if(n==='왕관')jobs.push(layer('cr'+id('hat')+vol,async L=>{const g=new Geo(),q=new Geo(),C=ENG.Li(c),N=192,sp=8,by=45-vol,top=a=>16+27*(1-Math.abs(((a/6.2832*sp)%1+1)%1*2-1))**1.1,at=(a,h,o=0)=>P(196+Math.sin(a)*(56+h*.14+o),by-h,Math.cos(a)*(60+h*.14+o)-2),A=Array.from({length:N+1},(_,j)=>j/N*6.2832);
    g.grid([1,.8,.55,.3,.12,0].map(k=>A.map(a=>at(a,top(a)*k))),C,{flip:1});g.grid([1,.7,.4,.1,0].map(k=>A.map(a=>at(a,top(a)*k,-1.6))),C.clone().multiplyScalar(.7));g.tube(A.map(a=>at(a,top(a),-.8)),.017,{r:7,col:C,cap:0,nrm:A.map(a=>V(Math.sin(a),0,Math.cos(a)))});for(const[h,w]of[[1.5,.034],[11.5,.02]])g.tube(A.map(a=>at(a,h,.6)),w,{r:8,col:C,cap:0,nrm:A.map(a=>V(Math.sin(a),0,Math.cos(a)))});
    for(let i=0;i<sp;i++){const a=(i+.5)/sp*6.2832,b=i/sp*6.2832;q.ball(at(a,top(a)+3),.052,ENG.Li('#fff8ee'),[1,1,1],16);q.ball(at(b,6.6,1.4),.05,ENG.Li(['#e2382a','#1f86bd','#2f9a52','#ff5aa0'][i%4]),[1,1,1],16);q.ball(at(a,7,1.2),.032,ENG.Li('#fff8ee'),[1,1,1],12)}
    L.m.push(skinned(g.build(wH),mat('metal',{vc:1})),skinned(q.build(wH),mat('balloon',{vc:1,fab:{r:.12,sh:.3}})))}));
  else{const hd=ht.hd;if(E.hat.F.m)lay('hm'+id('hat')+vol+(hd?id('hair'):''),mv(E.hat.F.m),mv(E.hat.R.m),mv(E.hat.H.m),XB,3,{f,zf:h=>hd?hd[0]:h*1.1+11,zb:h=>hd?hd[1]:h*1.14+10,w:wH,step:2,seg:60,capT:!hd&&n!=='왕관',lip:3,up:1.4,fab:{f:0},flute:hd?(a,y)=>{const C=Math.cos(a),Q=Math.sin(a),z=Q>0?hd[0]:hd[1],A=Math.atan2(55*C,z*Q);return headAt(A,y)+(l.hair[0]&&!CAPF[l.hair[0]]?8:3.4)-Math.hypot(55*C,z*Q)}:0,puff:n==='비니'?{p:400,a:0}:0,after:async L=>marks(L,E.hat.M.filter(m=>m.t==='btn'),1)});
   if(E.hat.F.r)lay('hr'+id('hat'),E.hat.F.r,E.hat.R.r,E.hat.H.r,XB,3,{f,zf:h=>Math.max(h,72),zb:h=>Math.max(h,74),w:wH,step:1.2,seg:72,fab:{f:0}});
   if(E.hat.F.v||ht.vb)jobs.push(layer('hv'+id('hat'),async L=>{// 챙
    const g=new Geo(),C=ENG.Li(mix(c,.86)),bk=ht.vb,mk=(off,flip)=>{const rows=[];for(let i=0;i<=9;i++){const t=i/9,r=[];for(let j=0;j<=26;j++){const a=mx(-1.12,1.12,j/26),R0=[57,68],w=1-Math.abs(a/1.12)**2.6*.86,x=Math.sin(a)*(R0[0]+t*7),z=Math.cos(a)*(R0[1])+t*47*w,y=62+t*10*w+Math.abs(a)**2*7+off;r.push(bk?P(196-x,y+6,-z):P(196+x,y,z))}rows.push(flip?r.reverse():r)}return rows};g.grid(mk(0,1),C);g.grid(mk(2.4,0),C.clone().multiplyScalar(.7));const e=mk(1.2,1)[9];g.tube(e,.016,{r:7,col:C});for(const t of[3,6]){const q=mk(-.3,1)[t+2];g.tube(q,.0035,{r:4,col:C.clone().multiplyScalar(.6)})}
    L.m.push(skinned(g.build(wH),mat('cotton',{vc:1,fab:{f:0}})))}));
   if(n==='방울 비니')jobs.push(layer('pm'+id('hat'),async L=>{const g=new Geo().ball(P(196,-8,-2),.15,ENG.Li(alt(c)),[1,1,1],24),geo=g.build(wH);L.m.push(skinned(geo,mat('wool',{vc:1})));shells(L,geo,{vc:1,fs:[52,52]},9,8,'wool')}))}}
 const res=await Promise.all(jobs);if(me!==want)return;
 for(const c of[...G.children])if(c.isSkinnedMesh)G.remove(c);for(const L of res)for(const m of L.m)G.add(m);
 if(layers.size>90)for(const[k,L]of[...layers].sort((a,b)=>a[1].t-b[1].t).slice(0,30))if(!res.includes(L)){layers.delete(k);for(const m of L.m){m.geometry.dispose();for(const q of[].concat(m.material)){q.map?.dispose();if(q.bumpMap&&q.bumpMap.image?.width>1)q.bumpMap.dispose();q.dispose()}}}
 applyEnv();G.userData.cape=o?.cape;G.userData.hold=bg&&(E.bag.F.a||bg.l==='꽃다발')?(bg.round?'up':1):0;G.userData.look=l0;return G}
const wHead2=(x,y)=>{const t=sm((y-176)/20);return[[2,.55*(1-t)],[1,1-.55*(1-t)]]};
function applyEnv(){G.traverse(o=>{if(o.material)for(const m of[].concat(o.material))if(m.envMap!==envT.value){const n=!m.envMap!==!envT.value;m.envMap=envT.value;if(n)m.needsUpdate=true}})}

/* 단추, 지퍼, 깃, 후드, 털을 표면에 붙인다 */
function marks(L,M,front){if(!M?.length||!L.s)return;const s=L.s,gs={},g=n=>gs[n]||(gs[n]=new Geo()),C=ENG.Li,z=(x,y,o=0)=>zAt(s,x,y)+o;
 const nrm=(x,y)=>{const a=P(x-2,y,z(x-2,y)),b=P(x+2,y,z(x+2,y)),c=P(x,y+3,z(x,y+3)),d=P(x,y-3,z(x,y-3));return b.sub(a).cross(d.sub(c)).normalize()};
 for(const m of M){
  if(m.t==='btn'){if(m.y<s.y0||m.y>s.y1||m.x<108)continue;const n=nrm(m.x,m.y),q=new T.Quaternion().setFromUnitVectors(V(0,1,0),n),p=P(m.x,m.y,z(m.x,m.y,1.6+(L.lift?.(m.x,m.y)||0))),r=m.r*1.12/100,mt=/^#(e6c069|d8a860|c9a35c|e8ebf0)/.test(m.c)?'metal':'polish',B=(geo,o,k,c)=>g(mt).add(geo,new T.Matrix4().compose(p.clone().addScaledVector(n,o),q,V(k,k,k)),c);const c=C(m.c);B(new T.CylinderGeometry(.92,1,.42,20),0,r,c);B(new T.TorusGeometry(.8,.2,8,22).rotateX(Math.PI/2),r*.22,r,c);if(mt==='polish')for(const[a,b]of[[-.28,-.28],[.28,-.28],[-.28,.28],[.28,.28]])g('plain').add(new T.SphereGeometry(.13,6,5),new T.Matrix4().compose(p.clone().addScaledVector(n,r*.24).add(V(a*r,b*r,0).applyQuaternion(q)),q,V(r,r,r)),C('#1a1410'))}
  if(m.t==='zip'){const pts=[],tt=[];const y0=Math.max(m.a,s.y0+2),y1=Math.min(m.b,s.y1-2);for(let y=y0;y<=y1;y+=6)pts.push(P(m.x,y,z(m.x,y,1.4)));if(pts.length>1){g('cotton').tube(pts,.036,{r:7,flat:.24,nrm:V(0,0,1),col:C('#26262c')});for(let y=y0;y<y1;y+=3.1)g('metal').add(new T.BoxGeometry(.05,.016,.022),new T.Matrix4().makeTranslation((m.x-200)/100,(812-y)/100,z(m.x,y,2.8)/100),C(m.c));g('metal').add(new T.BoxGeometry(.05,.085,.02),new T.Matrix4().makeTranslation((m.x-200)/100,(812-y0-9)/100,z(m.x,y0+9,4.4)/100),C(m.c))}}
  if(m.t==='rib'){const pts=[],n=[];for(let i=0;i<=22;i++){const t=i/22,x=(1-t)**2*163+2*t*(1-t)*200+t*t*237,y=(1-t)**2*190+2*t*(1-t)*226+t*t*190;pts.push(P(x,y-1,z(x,Math.max(y,191),.4)))}for(let i=1;i<18;i++){const a=mx(-.12,Math.PI+.12,i/18);pts.push(P(200+Math.cos(a)*37.5,190-Math.sin(a)*2.5,-z(200,195)*Math.sin(a)*.98))}pts.push(pts[0].clone());g('rib').tube(new T.CatmullRomCurve3(pts).getPoints(90),.036,{r:9,flat:.62,cap:0,col:C(mix(m.c,.86)),per:26,nrm:Array.from({length:91},(_,i)=>{const p=pts[Math.min(pts.length-1,Math.round(i/90*(pts.length-1)))];return V(p.x,.35,p.z).normalize()})})}
  if(m.t==='collar'){const c=C(m.c),sp=[];for(const sd of[-1,1]){const rows=[],n=22;for(let i=0;i<=n;i++){const t=i/n,row=[];let a,b,bow;if(t<.56){const u=t/.56,al=Math.PI-u*Math.PI*.56,r=38.5;a=[200+sd*Math.sin(al)*r,mx(181,184,u),Math.cos(al)*36.5];b=[200+sd*Math.sin(al)*(r+13),mx(206,204,u),Math.cos(al)*(36.5+13)];bow=4.5}else{const u=(t-.56)/.44,x0=200-sd*0,ax=mx(38.2,1.5,u**1.05),ay=mx(184,222,u**1.25);a=[200+sd*ax,ay,Math.max(z(200+sd*ax,Math.max(192,ay)),mx(8,34,sm(u*2.2)))+4.5];const bx=mx(51,19,u),by=mx(204,243,u**.9);b=[200+sd*bx,by,Math.max(z(200+sd*bx,by),mx(4,30,sm(u*2)))+4];bow=3.2}
     for(let j=0;j<=7;j++){const v=j/7,k=Math.sin(Math.PI*Math.min(1,v*.9+.1))*bow,p=[0,1,2].map(q=>mx(a[q],b[q],v)),l=Math.hypot(p[0]-200,p[2])||1;row.push(P(p[0]+(p[0]-200)/l*k*.5,p[1]-k*(t<.56?.75:.2),p[2]+p[2]/l*k*(t<.56?.5:.9)))}rows.push(sd<0?row:row.reverse())}g('cotton').grid(rows,c,{ao:(u,v)=>.97});const ed=rows.map(r=>sd<0?r[7]:r[0]),q=rows[n];g('cotton').tube([...ed,...(sd<0?q.slice(0,7).reverse():q.slice(1))],.012,{r:6,col:c});
     const st=[];for(let i=0;i<=16;i++){const al=Math.PI-i/16*Math.PI*.6;st.push(al)}g('cotton').grid([181,190,199].map((y,k)=>st.map(al=>P(200+sd*Math.sin(al)*(37.6-k*.2),y+(1+Math.cos(al))*3,Math.cos(al)*(35.6)))).map(r=>sd<0?r.reverse():r),c.clone().multiplyScalar(.8))}}
  if(m.t==='hood'){const n=48,k=12,rows=[],C0=C(m.c);for(let i=0;i<=k*2;i++){const b=i/(k*2)*Math.PI*2,r=[];for(let j=0;j<=n;j++){const a=j/n*Math.PI*2,bk=(1-Math.cos(a))/2,fz=Math.cos(a),R=mx(m.z?6:7.5,21,bk**1.3)*(1+.07*Math.sin(a*7+b*2)),mj=[mx(41,47,Math.abs(Math.sin(a))),mx(36,43,bk)],cy=mx(m.z?206:214,199,bk)+Math.abs(Math.sin(a))*-8,hang=bk**2*13;r.push(P(200+Math.sin(a)*(mj[0]+Math.cos(b)*R*.9),cy-Math.sin(b)*R+hang*(Math.cos(b)*.5+.5),fz*mj[1]+Math.cos(b)*R*fz*.95-bk*6))}rows.push(r)}g(L.hoodF||'sweat').grid(rows,(u,v)=>C0,{ao:(u)=>mx(.62,1,Math.cos(u*6.2832)*.5+.5)});
   if(!m.z)for(const sd of[-1,1]){const p=[];for(let i=0;i<=8;i++){const y=mx(226,284,i/8);p.push(P(200+sd*mx(13,15.5,i/8),y,z(200+sd*15,y,3.4)))}g('cotton').tube(p,.017,{r:7,col:C('#fbf8f1')});g('metal').tube([p[8],p[8].clone().add(V(0,-.07,0))],.02,{r:8,col:C('#d9dce2')})}}
  if(m.t==='fluff'){let p=[...m.pts];if(m.two){if(p[0][0]<100){const a=p[0],b=p[p.length-1],q=(b[0]-a[0])/2+1,o=[];for(let i=0;i<15;i++){const t=i/15*6.2832;o.push([(a[0]+b[0])/2+Math.cos(t)*q,(a[1]+b[1])/2+Math.cos(t)*(b[1]-a[1])/2,Math.sin(t)*q*.98])}p=o}else{const g=[];for(let i=0;i<p.length-1;i++)g.push(p[i],[(p[i][0]+p[i+1][0])/2,(p[i][1]+p[i+1][1])/2]);p=[...g,p[p.length-1]]}p=[...p,...p.map(q=>[400-q[0],q[1],q[2]])]}const by=p[0][1]<120?0:1;const cc=p.map(q=>q[2]!==undefined?P(q[0],q[1],q[2]):by&&s.y0<q[1]&&q[1]<s.y1+8?P(q[0],q[1],z(q[0],Math.min(q[1],s.y1-1),1)):P(q[0],q[1],6));L.fur=L.fur||new Geo();for(const v of cc)L.fur.ball(v,m.r*.95/100,C(m.c),[1,1,.9],14)}}
 const w=(x,y)=>L.wm?L.wm(x,y):y>446&&L.fur&&(x<112||x>288)?[[x<200?4:6,1]]:y<130?[[2,1]]:y<400?[[1,1]]:wBody(x,y);
 for(const n in gs)L.m.push(skinned(gs[n].build(w),mat(n,{vc:1,fab:n==='rib'?{s:[10,8]}:n==='cotton'?{f:0}:{f:0}})));
 if(L.fur){const geo=L.fur.build(w);L.m.push(skinned(geo,mat('wool',{vc:1})));shells(L,geo,{vc:1,fs:[50,50]},5,5,'wool')}}

/* ---------- 흔들림: 머리끝, 옷자락, 넥타이가 늦게 따라온다 ---------- */
const SW=[[13,-.95,.62,90,11],[14,-1.6,.5,70,9],[15,-1.2,.4,110,12]],sst=SW.map(()=>({p:null,x:0,z:0,vx:0,vz:0}));
function springs(dt){dt=Math.min(.034,dt);if(dt<=0)return;const q=new T.Quaternion(),p=new T.Vector3();G.updateMatrixWorld(true);SW.forEach(([b,len,k,st,da],i)=>{const o=bones[b],s=sst[i];o.parent.getWorldQuaternion(q).invert();o.getWorldPosition(p);const v=s.p?p.clone().sub(s.p).multiplyScalar(1/dt):V();s.p=p.clone();if(v.length()>30)v.set(0,0,0);const d=V(0,-1,0).addScaledVector(v,-.055).normalize().applyQuaternion(q),tx=cl(Math.atan2(-d.z,-d.y)*k,-.6,.6),tz=cl(Math.atan2(d.x,-d.y)*k,-.45,.45);s.vx+=((tx-s.x)*st-s.vx*da)*dt;s.vz+=((tz-s.z)*st-s.vz*da)*dt;s.x+=s.vx*dt;s.z+=s.vz*dt;o.rotation.set(s.x,0,s.z)})}
function rest(){sst.forEach((s,i)=>{s.p=null;s.x=s.z=s.vx=s.vz=0;bones[SW[i][0]].rotation.set(0,0,0)})}

function init(){if(G)return G;T=THREE;G=new T.Group();I=new T.Matrix4();bones=JO.map(q=>{const b=new T.Bone();b.name=q[0];return b});
 JO.forEach((q,i)=>{const a=P(q[1],q[2]);if(q[3]===undefined){bones[i].position.copy(a);G.add(bones[i])}else{bones[i].position.copy(a.sub(P(JO[q[3]][1],JO[q[3]][2])));bones[q[3]].add(bones[i])}});G.updateMatrixWorld(true);skel=new T.Skeleton(bones);
 const hm=mat('skin',{skin:false,color:SK3});const hands3=[4,6].map((b,i)=>{const d=new T.Group(),m=new T.Mesh(handGeo('relax',i),hm);m.castShadow=m.receiveShadow=true;m.layers.enable(2);d.position.set(i?.115:-.115,-1.2,0);d.rotation.z=i?.08:-.08;m.scale.setScalar(1.12);d.add(m);bones[b].add(d);return m});
 G.userData={bones,hands3,cape:0,hold:0};return G}
return{init,dress,springs,rest,handGeo,Geo,lock,STY,hairline,setEnv(e){envT.value=e;if(G)applyEnv()},get group(){return G},JO,mat,rnd:(s)=>{seed=s},P:(x,y,z)=>P(x,y,z)}
})();
