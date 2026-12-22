/* 도감: 런웨이에 나간 코디와 점수를 모아 둔다.
   이 기기에 저장하고, 쓸 수 있으면 계정 저장소에도 함께 저장해 다른 기기에서도 보이게 한다 */
const Book=(()=>{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"'`]/g,c=>`&#${c.charCodeAt(0)};`);
const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},put=(k,v)=>{try{localStorage.setItem(k,typeof v==='string'?v:JSON.stringify(v));return true}catch{return false}};
const CN=['흰색','검정','회색','남색','파랑','하늘색','빨강','와인색','노랑','주황','갈색','베이지','초록','카키','분홍','보라','핫핑크','청록','라임','진초록','라벤더','금색','회청색','코랄'],HN=['흑발','다크브라운','브라운','밝은 갈색','금발','백금발','애쉬','빨강','분홍','주황','파랑','민트','보라','초록'];
const hue=v=>v>=78?'hi':v>=55?'mid':'lo',BG={hi:0xffd04a,mid:0xbfdfe4,lo:0xcfd2e8},tot=e=>Math.round((e.v[0]+e.v[1]+e.v[2])/3);
/* 저장된 값 검사: 모르는 옷이나 색이 있으면 그 기록은 쓰지 않는다 */
function look(l){const o={};for(const k of KEYS){const q=l?.[k],H=k==='hair';if(!Array.isArray(q)){if(S[k].must)return null;o[k]=H?[0,0,'']:null;continue}const[i,c,p]=q;if(!S[k].it[i]||!(H?HC:COL)[c])return null;o[k]=[+i,+c,(H?HPAT:PAT).some(t=>t[0]===p)?p:'']}return o}
const key=l=>{let a=0xdeadbeef,b=0x41c6ce57;for(const ch of JSON.stringify(l)){const c=ch.charCodeAt(0);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}return'c'+(a>>>0).toString(36)+'-'+(b>>>0).toString(36)};
function clean(e){try{const l=look(typeof e.l==='string'?JSON.parse(e.l):e.l),v=(e.v||[]).slice(0,3).map(x=>Math.max(0,Math.min(100,Math.round(+x))));if(!l||v.length<3||v.some(isNaN))return null;
 const p=[0,1,2].map(i=>{const q=e.p?.[i];return q&&Move.POSE[q.i]?{i:+q.i,m:!!q.m}:{i:(v[0]+i*7)%Move.POSE.length,m:false}});return{k:key(l),l,v,s:[0,1,2].map(i=>String(e.s?.[i]??'').slice(0,120)),p,f:+e.f||Date.now(),t:+e.t||Date.now(),c:Math.max(1,+e.c||1)}}catch{return null}}
let list=[],sort=get('dress-booksort','t'),sel=null,col=null,on=false,hook={},arm=0;
for(const e of get('dress-book',[])){const q=clean(e);if(q&&!list.some(x=>x.k===q.k))list.push(q)}
const save=()=>{list.sort((a,b)=>b.t-a.t);list=list.slice(0,400);put('dress-book',list)};
/* 사진은 따로 저장한다. 자리가 모자라면 오래된 사진부터 지운다(열 때 다시 찍는다) */
const pics={},pic=k=>pics[k]??(pics[k]=(()=>{try{return localStorage.getItem('dress-pic-'+k)||''}catch{return''}})());
function keep(k,d){pics[k]=d;if(put('dress-pic-'+k,d))return;for(const e of[...list].reverse()){if(e.k===k)continue;try{if(localStorage.getItem('dress-pic-'+e.k)===null)continue;localStorage.removeItem('dress-pic-'+e.k)}catch{return}if(put('dress-pic-'+k,d))return}}
/* 계정 저장소 */
const pack=e=>({l:JSON.stringify(e.l),v:e.v,s:e.s,p:e.p,f:e.f,t:e.t,c:e.c});
async function cloud(){try{const U=self.claude?.use;if(!U)return;const[d,u]=await Promise.all([self.claude.use('db'),self.claude.use('user')]),id=d&&u&&await u.id();if(!id)return;
 const c=d.doc(`data/users/${id}/book`).collection('looks'),s=await c.limit(1000).get(),gone=get('dress-gone',[]),seen=new Set();
 for(const q of s.docs){seen.add(q.id);if(gone.includes(q.id)){c.doc(q.id).delete().catch(()=>{});continue}const e=clean(q.data());if(!e||e.k!==q.id)continue;const m=list.find(x=>x.k===e.k);if(!m)list.push(e);else if(e.t>m.t)Object.assign(m,e)}
 col=c;save();badge();hook.sync?.();if(on)cards(),shoot();if(!s.metadata?.fromCache){put('dress-gone',[]);for(const e of list)if(!seen.has(e.k))await c.doc(e.k).set(pack(e))}}catch(e){console.warn('도감 동기화',e?.code||e)}}
const badge=()=>{$('bookn').textContent=list.length||'';$('bookn').hidden=!list.length};
function add(o){const e=clean({...o,f:Date.now(),t:Date.now(),c:1});if(!e)return;const m=list.find(x=>x.k===e.k);if(m)Object.assign(m,{v:e.v,s:e.s,p:e.p,t:e.t,c:m.c+1});else list.push(e);if(m){pics[e.k]='';try{localStorage.removeItem('dress-pic-'+e.k)}catch{}}
 put('dress-gone',get('dress-gone',[]).filter(k=>k!==e.k));save();badge();const w=list.find(x=>x.k===e.k);col?.doc(w.k).set(pack(w)).catch(()=>{})}
function drop(k){list=list.filter(e=>e.k!==k);delete pics[k];try{localStorage.removeItem('dress-pic-'+k)}catch{}put('dress-gone',[...get('dress-gone',[]),k].slice(-300));save();badge();col?.doc(k).delete().then(()=>put('dress-gone',get('dress-gone',[]).filter(x=>x!==k))).catch(()=>{})}

/* 사진 찍기: only가 있으면 그 코디만 */
function shoot(only){const L=list.filter(e=>!pic(e.k)&&(!only||e.k===key(only)));if(!L.length)return Promise.resolve();
 return Room.shots(L.map(e=>({k:e.k,l:e.l,p:e.p[0],bg:BG[hue(tot(e))]})),(q,c)=>{keep(q.k,c.toDataURL('image/jpeg',.84));for(const s of document.querySelectorAll(`[data-ph="${q.k}"]`))s.innerHTML=photo(q)}).catch(e=>console.warn(e))}
const photo=e=>pic(e.k)?`<img src="${esc(pic(e.k))}" alt="">`:`<svg viewBox="-40 -40 480 880" aria-hidden="true">${draw(e.l)}</svg>`;

/* 화면 */
const nums=()=>{const m={};[...list].sort((a,b)=>a.f-b.f).forEach((e,i)=>m[e.k]=i+1);return m};
function cards(){const N=nums(),L=[...list].sort(sort==='s'?(a,b)=>tot(b)-tot(a)||b.t-a.t:(a,b)=>b.t-a.t);
 $('bcount').textContent=list.length?`${list.length}벌`:'';for(const b of $('bsort').children)b.setAttribute('aria-pressed',b.dataset.s===sort);$('bsort').hidden=list.length<2;
 $('cards').innerHTML=L.length?L.map(e=>`<button data-k="${e.k}" class="${hue(tot(e))}"><span class="ph" data-ph="${e.k}">${photo(e)}</span><i>No.${N[e.k]}</i><b>${tot(e)}<small>점</small></b></button>`).join(''):'<p>런웨이에 나간 코디가<br>여기에 모여요</p>'}
const name=(k,q)=>S[k].it[q[0]].nc?S[k].it[q[0]].l:`${k==='hair'?(q[1]?HN[q[1]]+' ':''):CN[q[1]]+' '}${q[2]?(k==='hair'?HPAT:PAT).find(p=>p[0]===q[2])[1]+' ':''}${S[k].it[q[0]].l}`;
function detail(k){const e=list.find(x=>x.k===k);if(!e)return;sel=k;arm=0;const d=new Date(e.t),n=tot(e);
 $('dtop').className=hue(n);$('dtop').innerHTML=`<span class="ph" data-ph="${e.k}">${photo(e)}</span><div><em>No.${nums()[k]}</em><time>${d.getMonth()+1}월 ${d.getDate()}일${e.c>1?` · ${e.c}번 나감`:''}</time><p><b>${n}</b>/ 100</p></div>`;
 $('drv').innerHTML=e.v.map((v,i)=>`<li><b>${esc(Judge.WHO[i][0])}</b><i class="${hue(v)}">${v}</i><p>${esc(e.s[i])}</p></li>`).join('');
 $('dit').innerHTML=KEYS.filter(q=>e.l[q]).map(q=>`<li><span>${S[q].n}</span>${esc(name(q,e.l[q]))}</li>`).join('');$('ddel').textContent='지우기';
 $('detail').hidden=false;$('dbody').scrollTop=0;$('dback').focus({preventScroll:true})}
const list0=()=>{$('detail').hidden=true;sel=null};
function open(){if(on)return;on=true;Snd.fx('page');$('book').hidden=false;list0();cards();$('cards').scrollTop=0;Room.hide();shoot()}
function close(q){if(!on)return;on=false;list0();$('book').hidden=true;Room.stopThumbs();hook.back?.(q)}
function init(h){hook=h;badge();cloud();
 $('bookb').onclick=open;$('bx').onclick=()=>{Snd.fx('page');close()};$('dback').onclick=()=>{Snd.fx('page');list0()};
 $('bsort').onclick=e=>{const b=e.target.closest('button');if(!b)return;Snd.fx('tab');sort=b.dataset.s;put('dress-booksort',JSON.stringify(sort));cards();$('cards').scrollTop=0};
 $('cards').onclick=e=>{const b=e.target.closest('button');if(b){Snd.fx('page');detail(b.dataset.k)}};
 $('ddel').onclick=()=>{if(Date.now()-arm>3500){arm=Date.now();$('ddel').textContent='한 번 더 누르면 지움';Snd.fx('tab');return}const k=sel;Snd.fx('none');drop(k);list0();cards()};
 $('dgo').onclick=()=>{const e=list.find(x=>x.k===sel);if(e)close({run:{v:[...e.v],say:[...e.s],n:tot(e),look:e.l,cuts:e.p}})};
 $('dwear').onclick=()=>{const e=list.find(x=>x.k===sel);if(e)close({wear:e.l})};
 addEventListener('keydown',e=>{if(e.key==='Escape'&&on)sel?list0():close()})}
return{init,add,shoot,open,get list(){return list},get on(){return on},best:()=>Math.max(0,...list.map(tot)),key,clean}
})();
