/* 움직임: 걷기, 포즈, 반응. 뼈마다의 회전으로 바꿔 캐릭터에 준다 */
const Move=(()=>{
const cl=ENG.cl,sm=x=>{x=cl(x);return x*x*(3-2*x)},mx=(a,b,k)=>a+(b-a)*k;
let T;const JO=Body.JO.slice(0,13),B=Object.fromEntries(JO.map((q,i)=>[q[0],i])),PX=(x,y)=>[(x-200)/100,(812-y)/100];
/* ---------- 움직임 ---------- */
const Z=[0,0,0],REST={shL:[0,0,-.07],shR:[0,0,.07],elL:[-.18,0,0],elR:[-.18,0,0]};
/* 포즈: 손발이 닿을 자리를 적으면 팔다리를 알아서 굽힌다. 단위 1 = 100px, 키 약 8
   r 몸 전체 회전[앞뒤,좌우,기울기] · o 골반 옮기기[x,낮추기,z] · s 허리 · h 고개
   A 왼손 · B 오른손 [x,y,z, 팔꿈치 방향 x,y,z] (가슴 앞 z .8, 턱 y 6.5, 눈 y 7.1, 정수리 y 7.9)
   L 왼발 · R 오른발 [x,z,발끝 방향,들기,발끝 내리기] */
const POCKET=[-1.0,3.85,.3,-1,0,-.5];
const POSE=[
 {n:'손가락 사이로',r:[0,-.2,0],o:[0,.6,0],s:[.05,-.1,.14],h:[.04,.2,-.12],A:[-2.7,4.9,.9,-.4,-1,-.4],B:[.66,6.85,.95,1.2,-1.1,.5],L:[-1.55,.35,-.55],R:[1.5,-.25,.65]},
 {n:'머리 뒤 깍지',r:[0,.15,.1],o:[.25,.1,0],s:[-.08,0,-.22],h:[.08,-.35,.12],A:[-.3,7.7,-.8,-1,.6,.3],B:[.35,7.8,-.75,1,.7,.3],L:[-.5,.6,-.35],R:[.65,-.55,.5]},
 {n:'얼굴 윤곽',r:[0,.3,-.08],o:[-.15,.15,0],s:[-.12,0,.18],h:[0,-.3,-.12],A:[-.66,7.3,.5,-1,.35,.1],B:[.62,7.85,-.1,1,.5,0],L:[-.35,.85,-.2],R:[.75,-.5,.7]},
 {n:'지목',r:[0,-.35,0],o:[0,.08,0],s:[.06,-.25,0],h:[.05,.45,0],A:POCKET,B:[2.25,6.05,2.05,.7,-.8,-.2],f:['fist','point'],L:[-.75,.45,-.5],R:[.7,-.35,.4]},
 {n:'깊은 런지',f:['horn','horn'],r:[0,.25,-.05],o:[.1,1.2,0],s:[-.2,-.35,.18],h:[0,.1,.1],A:[.1,4.4,1.25,-1,-.3,.4],B:[.3,7.9,.8,.6,-1,.5],L:[-2.15,.3,-.7],R:[1.5,-.3,.95]},
 {n:'팔 그늘',r:[0,0,.1],o:[.2,.06,0],s:[0,.1,-.22],h:[.12,.1,.14],A:[-.5,4.2,.7,-1,-.1,.2],B:[-.35,8.35,.4,1,.6,.2],L:[.26,.35,.05],R:[-.22,-.3,.25]},
 {n:'엇갈린 팔',f:['horn','open'],r:[0,-.45,0],o:[0,.04,0],s:[0,-.1,.1],h:[.06,.4,-.1],A:[.75,5.05,.85,-.7,-.6,.5],B:[.82,6.75,.85,.7,-1,.3],L:[-.14,.15,-.2],R:[.3,-.25,.4]},
 {n:'가슴 열기',f:['claw','fist'],r:[0,.1,-.12],o:[0,.65,0],s:[0,-.15,.26],h:[.08,.2,-.16],A:[-.2,5.55,.75,-1,.55,.1],B:[.5,3.75,1.05,1,.3,.3],L:[-1.65,-.2,-.55],R:[1.4,.5,.6]},
 {n:'젖히고 양손',f:['claw','claw'],r:[0,.2,0],o:[0,.3,.1],s:[-.32,0,.1],h:[-.12,.1,0],A:[-1.75,5.95,.8,-.5,-1,-.2],B:[1.75,6.1,.8,.5,-1,-.2],L:[-.1,.45,-.25],R:[.55,-.65,.8,.12,.5]},
 {n:'쪼그려 팔짱',r:[0,0,0],o:[0,1.8,-.1],s:[.08,0,0],h:[-.08,0,0],A:[.6,5.65,.85,-.8,-.7,.3],B:[-.6,5.3,1.02,.8,-.7,.3],L:[-1.35,.35,-.75],R:[1.35,.35,.75]},
 {n:'턱 괴기',f:['open','relax'],r:[0,-.2,-.1],o:[-.15,.1,0],s:[0,0,.2],h:[.1,-.35,-.1],A:[.72,4.4,.75,-.7,-.6,.4],B:[.22,6.45,.9,.6,-1,.4],L:[-.15,.1,-.1],R:[.2,-.55,.5,.18,.7]},
 {n:'외다리 감싸기',r:[0,-.1,.05],o:[.1,.12,0],s:[.08,-.3,.1],h:[.1,.25,.1],A:[.7,5.5,.9,-.8,-.6,.4],B:[-.05,7.75,.85,1,-.1,.5],L:[-.55,-.75,-.3,1.35,.9],R:[.1,.1,.2]},
 {n:'크게 젖히기',f:['claw','claw'],r:[-.3,.95,0],o:[0,.85,.5],s:[-.72,0,0],h:[-.3,-.1,0],A:[-1.5,3.95,.2,-.7,.2,-1],B:[1.5,3.95,.2,.7,.2,-1],L:[-.55,-.45,-.25],R:[.55,.05,.35]},
 {n:'등 돌리기',r:[0,2.2,.04],o:[0,.06,0],s:[-.08,-.4,.06],h:[-.02,-1.05,0],A:[-1,4.15,-.1,-1,0,-.6],B:[1.7,4.6,.3,.6,-.6,-.6],L:[-.75,.25,-.4],R:[.7,-.2,.5]},
 {n:'이마 짚기',f:['fist','point'],r:[0,.25,0],o:[0,.05,0],s:[.05,0,-.08],h:[.16,-.15,.06],A:POCKET,B:[.4,7.4,.85,1,-.2,.4],L:[-.6,.3,-.35],R:[.6,-.25,.5]},
 {n:'콧날에 손끝',f:['point','open'],r:[0,-.5,0],o:[0,.25,0],s:[0,-.1,.06],h:[.03,.45,0],A:[-.05,6.95,1.05,-1,-.5,.6],B:[2.95,5.4,-.9,0,-1,-.2],L:[-1.1,.6,-.45],R:[1.05,-.5,.55]},
 {n:'높은 팔꿈치',f:['open','relax'],r:[0,.1,.06],o:[.15,.15,0],s:[0,.12,-.2],h:[-.12,.25,.12],A:[.1,4.5,1,-1,-.1,.2],B:[.5,6.05,.95,1,1.4,.1],L:[-.85,.4,-.5],R:[.7,-.4,.6]},
 {n:'가슴에 손',r:[0,.2,-.04],o:[0,.1,-.15],s:[-.06,0,.12],h:[0,-.4,.08],A:[-.3,7.6,-.8,-1,.6,.1],B:[.15,5.35,.85,1,-.4,.3],L:[-.3,1,-.2,.05,-.4],R:[.5,-.4,.55]},
 {n:'떠오르기',r:[0,.2,-.1],o:[0,.15,0],s:[-.2,.15,.22],h:[-.05,-.2,-.1],A:[-1.55,7.75,.4,-1,-.4,.1],B:[1.75,4.7,-.4,.8,0,-.7],L:[-.05,.1,-.1],R:[.6,-1,.35,1.15,1]},
 {n:'하늘 짚기',f:['point','open'],r:[0,-.1,.04],o:[-.05,.06,0],s:[-.06,0,-.1],h:[-.1,.15,.05],A:[-.95,8.4,.25,-1,0,.2],B:[.35,7.6,-.8,1,.6,0],L:[-.05,.05,-.1],R:[.45,.45,.35,1.25,.7]},
 {n:'한 무릎 앉기',f:['open','relax'],r:[0,-.25,0],o:[0,1.95,.05],s:[.06,-.1,.1],h:[.04,.35,-.1],A:[.55,5.2,.95,-.9,-.3,.4],B:[.62,6.5,.85,.9,-1,.4],L:[-.55,1.05,-.2],R:[.55,-1.55,.2,.1,1.35]},
 {n:'리듬 타기',r:[0,0,-.13],o:[.2,.4,0],s:[0,0,.26],h:[0,.1,-.12],A:[-.9,8.15,.35,-1,.2,.3],B:[1.85,5.75,.95,.3,-1,0],L:[-.7,.1,-.6],R:[.7,.1,.6]}];
const flip=p=>{const e=a=>[a[0],-a[1],-a[2]],m=a=>[-a[0],a[1],a[2],-a[3],a[4],a[5]],f=a=>[-a[0],a[1],-a[2],a[3],a[4]];const w=a=>a&&[-a[0],a[1],a[2]];return{n:p.n,f:p.f&&[p.f[1],p.f[0]],pA:w(p.pB),pB:w(p.pA),r:e(p.r),o:[-p.o[0],p.o[1],p.o[2]],s:e(p.s),h:e(p.h),A:m(p.B),B:m(p.A),L:f(p.R),R:f(p.L)}};
const STAND={shL:[0,0,-.12],shR:[0,0,.12],elL:[-.12,0,0],elR:[-.12,0,0],hiL:[0,0,-.03],hiR:[0,0,.03]};
const JOY={shL:[0,0,-2.55],elL:[0,0,-.25],shR:[0,0,2.55],elR:[0,0,.25],head:[-.12,0,0]},OK={shL:[.18,0,-.8],elL:[-.35,0,1.62],shR:[-.15,0,2.2],elR:[-.2,0,.45],head:[0,.1,-.06],hiL:[0,-.1,-.1],hiR:[0,.1,.12]},SAD={shL:[-.12,0,-.02],shR:[-.12,0,.02],elL:[-.1,0,0],elR:[-.1,0,0],spine:[.16,0,0],head:[.42,0,0]};
// 자세 = 골반 위치 p + 뼈마다 회전 q
let BD;
const names=Object.keys(B),V3=(x=0,y=0,z=0)=>new (T||(T=THREE)).Vector3(x,y,z),QE=e=>new (T||(T=THREE)).Quaternion().setFromEuler(new T.Euler(e[0],e[1],e[2])),QU=(a,b)=>new T.Quaternion().setFromUnitVectors(a.clone().normalize(),b.clone().normalize());
function euler(P){const L=(h,k)=>1.72*Math.cos(h[0])*Math.cos(h[2])+1.64*Math.cos(h[0]+k[0])*Math.cos(h[2])+.3,l=Math.max(L(P.hiL||Z,P.knL||Z),L(P.hiR||Z,P.knR||Z));return{p:V3(0,l-3.66+(P.y||0)+.06,0),q:names.map(n=>QE(P[n]||Z))}}
// 두 마디로 목표에 닿기: a 시작, t 목표, 길이 l1 l2, 굽히는 방향 h
function reach(a,t,l1,l2,h){const d=t.clone().sub(a);let L=d.length();const M=(l1+l2)*.997;if(L>M){d.multiplyScalar(M/L);L=M}L=Math.max(L,Math.abs(l1-l2)+.05);const u=d.clone().normalize(),k=(l1*l1-l2*l2+L*L)/(2*L),p=h.clone().addScaledVector(u,-h.dot(u)).normalize(),e=a.clone().addScaledVector(u,k).addScaledVector(p,Math.sqrt(Math.max(0,l1*l1-k*k)));return[e,a.clone().addScaledVector(u,L)]}
function solve(J){
 if(!BD)BD=JO.map(q=>{const[x,y]=PX(q[1],q[2]);return V3(x,y,0)});
 const q=names.map(()=>new T.Quaternion()),qr=QE(J.r),yaw=new T.Quaternion().setFromAxisAngle(V3(0,1,0),J.r[1]);q[0]=qr;q[1]=QE(J.s);q[2]=QE(J.h);
 // 발이 닿도록 골반 높이 맞추기
 const foot=[J.L,J.R].map(f=>V3(f[0],.36+(f[3]||0),f[1]).applyQuaternion(yaw)),off=V3(J.o[0],0,J.o[2]).applyQuaternion(yaw),R=BD[0].clone().add(off);let top=R.y-J.o[1];
 [7,10].forEach((b,i)=>{const h=BD[b].clone().sub(BD[0]).applyQuaternion(qr),dx=R.x+h.x-foot[i].x,dz=R.z+h.z-foot[i].z;top=Math.min(top,foot[i].y+Math.sqrt(Math.max(.3,3.34**2-dx*dx-dz*dz))-h.y)});R.y=top;
 [7,10].forEach((b,i)=>{const f=i?J.R:J.L,h=BD[b].clone().sub(BD[0]).applyQuaternion(qr).add(R),fy=J.r[1]+f[2],ku=BD[b+1].clone().sub(BD[b]),sh=BD[b+2].clone().sub(BD[b+1]),[k,e]=reach(h,foot[i],ku.length(),sh.length(),V3(Math.sin(fy),.12,Math.cos(fy))),qi=qr.clone().invert(),u=k.clone().sub(h).applyQuaternion(qi);
  q[b]=QU(ku,u);const w=qr.clone().multiply(q[b]);q[b+1]=QU(sh,e.clone().sub(k).applyQuaternion(w.clone().invert()));w.multiply(q[b+1]);q[b+2]=w.invert().multiply(new T.Quaternion().setFromEuler(new T.Euler(f[4]||0,fy,0,'YXZ')))});
 // 팔 (허리 기준 좌표)
 const hand=[V3(-1.13,3.3),V3(1.13,3.3)];[3,5].forEach((b,i)=>{const a=i?J.B:J.A,up=BD[b+1].clone().sub(BD[b]),fo=hand[i].clone().sub(BD[b+1]),t=V3(a[0],a[1],a[2]),s=BD[b].clone(),[e,g]=reach(s,t,up.length(),fo.length(),V3(a[3],a[4],a[5]));q[b]=QU(up,e.clone().sub(s));q[b+1]=QU(fo,g.sub(e).applyQuaternion(q[b].clone().invert()))});
  // 손바닥 방향: 앞에 있는 손은 몸 쪽을, 옆으로 뻗은 손은 앞을 본다
 const hr=[3,5].map((b,i)=>{const a=i?J.B:J.A,Q=q[b].clone().multiply(q[b+1]),n=V3(...((i?J.pB:J.pA)||(a[2]>.5?[0,.1,-1]:a[2]<-.4?[0,0,1]:[i?-.3:.3,0,1]))).applyQuaternion(Q.invert());return Math.atan2(i?n.z:-n.z,i?-n.x:n.x)});
 return{p:R.sub(BD[0]).add(V3(0,.06,0)),q,hr,ht:J.f||['open','open']}}
const mixS=(a,b,k)=>({ht:k>.5?b.ht:a.ht,hr:k>.5?b.hr:a.hr,p:a.p.clone().lerp(b.p,k),q:a.q.map((q,i)=>q.clone().slerp(b.q[i],cl(k)))});
function apply(g,S){const b=g.userData.bones,[x,y]=PX(200,430);S.q.forEach((q,i)=>b[i].quaternion.copy(q));b[0].position.set(x+S.p.x,y+S.p.y,S.p.z);g.userData.hands3.forEach((m,i)=>{const k=S.ht?S.ht[i]:'relax',G=Body.handGeo(i&&g.userData.hold?'fist':k,i);if(m.geometry!==G)m.geometry=G;m.rotation.y=S.hr?S.hr[i]:0})}
function blend(A,C,k){const o={y:mx(A.y||0,C.y||0,k)};for(const j of names){const a=A[j]||REST[j]||Z,c=C[j]||REST[j]||Z;o[j]=[0,1,2].map(i=>mx(a[i],c[i],k))}return o}
// 이번 무대의 포즈 셋: 한 바퀴 다 돌 때까지 겹치지 않는다
let bag=[];
function deal(){const o=[];while(o.length<3){if(!bag.length)bag=POSE.map((_,i)=>i).sort(()=>Math.random()-.5);const i=bag.pop();if(!o.some(q=>q.i===i))o.push({i,m:Math.random()<.5})}return o}
// 정해 둔 포즈는 그대로, 빈칸만 랜덤으로 채운다
function fill(p){const o=[...(p||[])];for(let k=0;k<3;k++)if(!o[k]){let c;do c=deal()[0];while(o.some(q=>q&&q.i===c.i));o[k]=c}return o.slice(0,3)}
const ready=(c,g)=>{let J=POSE[c.i];if(c.m)J=flip(J);if(g.userData.hold==='up')J={...J,B:[1.2,5.3,1.3,.5,-1,-.3]};else if(g.userData.hold)J={...J,B:[1.35,3.35,.1,.4,0,-1]};return{...solve(J),drop:J.o[1],yaw:J.r[1],n:J.n}};
function walk(ph,g){const A=.43,s=Math.sin(ph),c=Math.cos(ph),arm=g.userData.cape?.1:.38,hL=-A*s,hR=A*s,kL=.12+.75*Math.max(0,c)**1.3,kR=.12+.75*Math.max(0,-c)**1.3;
 const P={hiL:[hL,0,.02],knL:[kL,0,0],anL:[-(hL+kL)*.7,0,0],hiR:[hR,0,-.02],knR:[kR,0,0],anR:[-(hR+kR)*.7,0,0],shL:[arm*s,0,-.1],elL:[-.28-.14*Math.max(0,-s),0,.04],shR:[-arm*s,0,.1],elR:[-.28-.14*Math.max(0,s),0,-.04],root:[0,s*.1,c*.035],spine:[.02,-s*.17,-c*.05],head:[0,s*.08,c*.02]};return hands(P,g)}
function hands(P,g){const h=g.userData.hold;if(h==='up'){P.shR=[-.55,0,-.08];P.elR=[-.95,0,-.2]}else if(h){P.shR=[(P.shR?.[0]||0)*.35,0,.14];P.elR=[-.06,0,0]}return P}


return{euler,solve,mixS,apply,blend,walk,hands,ready,deal,fill,POSE,STAND,JOY,OK,SAD,REST,sm,mx}
})();
