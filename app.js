/* 옷 고르기 화면과 런웨이 진행 */
{
const $=i=>document.getElementById(i);
$('defs').innerHTML=DEFS+CLIPS+'<mask id="hmT" maskUnits="userSpaceOnUse" x="130" y="0" width="130" height="200"><image href="hair.webp" x="137" y="18" width="117" height="174.2"/></mask>';
const START={hair:[0,0,''],top:[0,0,''],out:[0,3,''],bot:[0,1,'c'],sho:[0,11,''],hat:null,sca:null,eye:null,bag:null}; // 처음 차림
const VIEW={f:[0,-24,400,864],u:[40,-20,320,520],h:[56,-66,280,350],s:[80,560,240,280],l:[60,380,280,440]};
const THUMB={hair:[96,-60,200,270],top:[60,170,280,284],out:[50,166,300,330],bot:[80,400,240,400],sho:[92,684,216,142],hat:[90,-58,212,146],sca:[120,164,160,250],eye:[126,68,138,68],bag:[212,380,190,240]};
const TB={'out:18':[60,170,280,410],'bag:3':[90,180,220,260],'bag:6':[250,30,180,470],'bag:7':[210,450,200,350],'bag:4':[110,350,180,130]};
// 옷마다 정해진 기본색(COL 번호)
const BASE={hair:Array(17).fill(0),top:[0,2,13,5,17,22,19,7,20,1,6,3,23,11,12,7,14,4,10],out:[3,10,4,3,11,1,2,13,7,1,3,11,10,1,9,11,10,17,19,5,3,15,0],bot:[1,4,1,11,13,3,4,2,3,4,13,11,1,11,4,7,0,10],sho:[11,6,10,10,10,0,6,1,1,11,8,15,0,17],hat:[6,3,13,7,6,1,10,11,10,1,1,8,1,14,0,6],sca:[6,21,3,7,6,8,0,2,4],eye:[1,23,1,9,6,8,1,6,1],bag:[0,10,10,9,1,14,6,3,10]};
const CN=['흰색','검정','회색','남색','파랑','하늘색','빨강','와인색','노랑','주황','갈색','베이지','초록','카키','분홍','보라','핫핑크','청록','라임','진초록','라벤더','금색','회청색','코랄'],HN=['흑발','다크브라운','브라운','밝은 갈색','금발','백금발','애쉬','빨강','분홍','주황','파랑','민트','보라','초록'];
const mem={get(k,d){try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v))}catch{}}};
const cp=x=>JSON.parse(JSON.stringify(x));
let look=norm(mem.get('dress-look',null)||cp(START)),tint=mem.get('dress-tint',{}),saved=mem.get('dress-saved',[]),best=mem.get('dress-best',0),shows=mem.get('dress-shows',0),tab='top',view='f',hist=[],poses=[0,1,2].map(i=>{const p=mem.get('dress-pose',[])?.[i];return p&&Move.POSE[p.i]?{i:p.i,m:!!p.m}:null}),slot=0,posing=false,drawn='',vb=[...VIEW.f],raf=0,d3=false;
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;

/* 화면 확대: 3D가 준비되면 카메라가, 그전에는 그림이 움직인다 */
function go(v){view=v;$('zoom').textContent=v==='f'?'얼굴':'전신';Room.view(v);if(d3)return;
 const a=[...vb],b=VIEW[v],t0=performance.now(),D=calm()?1:320;cancelAnimationFrame(raf);
 const f=t=>{const k=Math.max(0,Math.min(1,(t-t0)/D)),e=1-(1-k)**3;vb=a.map((x,i)=>x+(b[i]-x)*e);$('doll').setAttribute('viewBox',vb.join(' '));if(k<1)raf=requestAnimationFrame(f)};raf=requestAnimationFrame(f)}
const viewOf=k=>k==='bot'?'l':S[k].view;
function put(l){hist.push(cp(look));if(hist.length>40)hist.shift();look=norm(l);wear()}
function wear(){mem.set('dress-look',look);for(const k of KEYS)if(look[k])(tint[k]??={})[look[k][0]]=[look[k][1],look[k][2]];mem.set('dress-tint',tint);if(d3)Room.dress(cp(look));keep(show)}
function set(k,v){const l=cp(look);l[k]=v;put(l)}
const pop=e=>{e.classList.remove('pop');void e.offsetWidth;e.classList.add('pop')};
const icon=c=>c.base?'<g fill="none" stroke="#b8924c" stroke-width="3"><circle cx="25" cy="30" r="13"/><circle cx="55" cy="30" r="13"/><path d="M38 29q2-3 4 0"/></g>':'<circle cx="40" cy="30" r="17" fill="none" stroke="#b3aa9d" stroke-width="4"/><path d="M28 42L52 18" stroke="#b3aa9d" stroke-width="4"/>';
function show(){
 if(!d3)$('doll').innerHTML=draw(look);$('undo').disabled=!hist.length;$('best').hidden=!best;$('best').innerHTML=`최고 <b>${best}</b>점`;
 $('tabs').innerHTML=[...KEYS,'sav'].map(k=>`<button role="tab" data-t="${k}" aria-selected="${k===tab}">${k==='sav'?'내 코디':S[k].n}</button>`).join('');
 if(tab==='sav'){$('items').innerHTML=saved.length?saved.map((l,i)=>`<button data-s="${i}" aria-pressed="false"><svg viewBox="0 -24 400 864">${draw(l)}</svg>코디 ${i+1}</button>`).join(''):'<p>비어 있음</p>';$('cols').innerHTML=$('pats').innerHTML='';return}
 const c=S[tab],v=look[tab],H=tab==='hair';
 const tile=(t,i)=>{const me=v&&v[0]===i,q=me?v:[i,...(tint[tab]?.[i]||[BASE[tab][i],''])];
   return`<button data-i="${i}" aria-pressed="${!!me}"><svg viewBox="${t.nc?'0 0 80 60':(TB[tab+':'+i]||THUMB[tab]).join(' ')}">${t.nc?icon({}):solo(tab,[i,q[1],t.np||c.np?'':q[2]])}</svg>${t.l}</button>`};
 $('items').innerHTML=c.it.map((t,i)=>t.nc?tile(t,i):'').join('')+(c.none?`<button data-i="-1" aria-pressed="${!v}"><svg viewBox="0 0 80 60">${icon(c)}</svg>${c.base||'없음'}</button>`:'')
  +c.it.map((t,i)=>t.nc?'':tile(t,i)).join('');
 $('cols').innerHTML=v&&!c.it[v[0]].nc?(H?HC:COL).map((h,i)=>`<button data-c="${i}" aria-label="${(H?HN:CN)[i]}" aria-pressed="${v[1]===i}"><i style="background:${h}"></i></button>`).join(''):'';
 $('pats').innerHTML=v&&!c.np&&!c.it[v[0]].np&&!(H&&!v[0])?(H?HPAT:PAT).map(p=>`<button data-p="${p[0]}" aria-pressed="${v[2]===p[0]}">${p[1]}</button>`).join(''):'';
}
const keep=f=>{const n=['items','cols','tabs','pats'],a=n.map(i=>$(i).scrollLeft);f();n.forEach((i,k)=>$(i).scrollLeft=a[k])};
$('tabs').onclick=e=>{const b=e.target.closest('button'),t=b?.dataset.t;if(!t)return;Snd.fx('tab');tab=t;keep(show);for(const i of['items','cols','pats'])$(i).scrollLeft=0;$('tabs').querySelector('[aria-selected=true]').scrollIntoView({inline:'center',block:'nearest',behavior:calm()?'auto':'smooth'});go(t==='sav'?'f':viewOf(t))};
$('items').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.s){Snd.fx('rand');return put(cp(saved[b.dataset.s]))}const i=+b.dataset.i;{const t=S[tab].it[i];Snd.fx((i<0?!S[tab].base:t.nc)?'none':tab,t?.l||'')}set(tab,i<0?null:[i,...(tint[tab]?.[i]||[BASE[tab][i],START[tab]?.[0]===i?START[tab][2]:''])])};
$('cols').onclick=e=>{const b=e.target.closest('button');if(b){Snd.fx('color',+b.dataset.c);set(tab,[look[tab][0],+b.dataset.c,look[tab][2]])}};
$('pats').onclick=e=>{const b=e.target.closest('button');if(b){Snd.fx('pat');set(tab,[look[tab][0],look[tab][1],b.dataset.p])}};
$('zoom').onclick=()=>{Snd.fx('zoom');go(view==='f'?'h':'f')};
$('undo').onclick=()=>{Snd.fx('undo');look=norm(hist.pop());wear()};
$('rand').onclick=()=>{Snd.fx('rand');const r=a=>a[Math.random()*a.length|0],l={},pal=[0,1,2].map(()=>Math.random()*COL.length|0); // 색 세 가지 안에서 맞춘다
 for(const k of KEYS){if(S[k].none&&Math.random()<(k==='out'?.25:.5)){l[k]=null;continue}const i=Math.random()*S[k].it.length|0,t=S[k].it[i];l[k]=[i,k==='hair'?(Math.random()<.5?0:Math.random()*HC.length|0):Math.random()<.4?BASE[k][i]:r(pal),t.np||S[k].np||Math.random()<.68?'':r(k==='hair'?HPAT:PAT)[0]]}
 put(l);go('f')};
$('save').onclick=()=>{Snd.fx('save');saved.unshift(cp(look));saved=saved.slice(0,20);mem.set('dress-saved',saved);pop($('save'));if(tab==='sav')show()};

/* 포즈 정하기: 세 번 멈출 때의 포즈를 고른다. 비워 둔 칸은 랜덤 */
const dice='<svg viewBox="0 0 88 79"><g transform="translate(44 40) rotate(-10)"><rect x="-22" y="-22" width="44" height="44" rx="10" fill="#22214f"/><g fill="#ffd32a"><circle cx="-10" cy="-10" r="4.4"/><circle cx="10" cy="-10" r="4.4"/><circle r="4.4"/><circle cx="-10" cy="10" r="4.4"/><circle cx="10" cy="10" r="4.4"/></g></g></svg>';
function poseUI(){const p=poses[slot];
 $('slots').innerHTML=poses.map((q,i)=>`<button role="tab" data-n="${i}" aria-selected="${i===slot}"><b>${i+1}</b>${q?Move.POSE[q.i].n:'랜덤'}</button>`).join('');
 if(!$('poses').children.length)$('poses').innerHTML=`<button data-i="-1"><span>${dice}</span>랜덤</button>`+Move.POSE.map((q,i)=>`<button data-i="${i}"><span></span>${q.n}</button>`).join('');
 for(const b of $('poses').children)b.setAttribute('aria-pressed',+b.dataset.i===(p?p.i:-1));$('flip').disabled=!p;$('allr').disabled=!poses.some(Boolean)}
function pick(p){poses[slot]=p;mem.set('dress-pose',poses);poseUI();Snd.fx(p?'pose':'tab');Room.pose(p)}
const toPose=()=>{const b=$('poses').querySelector('[aria-pressed=true]');b?.scrollIntoView({inline:'center',block:'nearest',behavior:calm()?'auto':'smooth'})};
function mode(on){if(posing===on)return;posing=on;$('app').classList.toggle('posing',on);$('posb').textContent=on?'옷 고르기':'포즈 정하기';
 if(!on){Room.stopThumbs();Room.pose(null);return go('f')}
 slot=0;poseUI();toPose();Room.view('p');Room.pose(poses[0]);const k=JSON.stringify(look);if(k!==drawn)Room.thumbs(176,158,(i,c)=>{$('poses').children[i+1].firstChild.replaceChildren(c);if(i===Move.POSE.length-1)drawn=k})}
$('posb').onclick=()=>{Snd.fx('tab');mode(!posing)};
$('slots').onclick=e=>{const b=e.target.closest('button');if(!b)return;slot=+b.dataset.n;Snd.fx(poses[slot]?'pose':'tab');poseUI();toPose();Room.pose(poses[slot])};
$('poses').onclick=e=>{const b=e.target.closest('button');if(!b)return;const i=+b.dataset.i;pick(i<0?null:{i,m:poses[slot]?.i===i&&poses[slot].m})};
$('flip').onclick=()=>poses[slot]&&pick({i:poses[slot].i,m:!poses[slot].m});
$('allr').onclick=()=>{poses=[null,null,null];slot=0;pick(null);toPose()};

/* 런웨이와 심사 */
let R=null,busy=false;
const hue=v=>v>=78?'hi':v>=55?'mid':'lo';
async function start(again){if(busy)return;busy=true;Snd.fx('go');Snd.calm(false);mode(false);
 if(!again){const x=Judge.read(look);R={v:x.v,say:[0,1,2].map(i=>Judge.talk(i,x)),n:Math.round(x.v.reduce((a,b)=>a+b,0)/3),place:shows%5,look:cp(look),cuts:Move.fill(poses)};R.top=R.n>best}
 Room.hide();$('run').hidden=false;$('bar').hidden=$('say').hidden=$('skip').hidden=true;$('wait').hidden=false;const r=R,ok=await new Promise(f=>requestAnimationFrame(()=>setTimeout(f,30))).then(()=>Runway.play({look:cp(r.look),scores:r.v,place:r.place,cuts:r.cuts,again,
  say(i,v){const s=$('say');if(i<0){s.hidden=true;return}s.innerHTML=`<div><b>${Judge.WHO[i][0]}</b><span>${Judge.WHO[i][1]}</span><i class="${hue(v)}">${v}점</i></div><p>${r.say[i]}</p>`;s.hidden=false;pop(s)},
  phase(p){$('skip').hidden=p===1},
  total(){$('say').hidden=true;if(!again){Book.add({l:r.look,v:r.v,s:r.say,p:r.cuts});shows++;mem.set('dress-shows',shows);if(r.n>best){best=r.n;mem.set('dress-best',best)}}
   $('tot').innerHTML=`<span>총점</span><b class="big">${r.n}</b><span>/ 100</span>${r.top?'<em>최고 기록</em>':''}`;
   $('rv').innerHTML=r.v.map((v,i)=>`<li><b>${Judge.WHO[i][0]}</b><i class="${hue(v)}">${v}</i><p>${r.say[i]}</p></li>`).join('');
   $('bar').hidden=false;$('skip').hidden=true;pop($('tot'));Runway.cover($('bar').offsetHeight/$('run').offsetHeight*.94)}}));
 $('wait').hidden=true;$("skip").hidden=!ok;busy=false}
const close=()=>{Runway.stop();busy=false;$('run').hidden=true;keep(show);if(d3){Room.show();Room.dress(cp(look)).then(()=>Book.shoot(look))}go('f');Snd.ready();Snd.calm(true)};
$('done').onclick=()=>start(false);$('re').onclick=()=>start(true);$('bk').onclick=()=>{Snd.fx('tab');close()};$('skip').onclick=()=>Runway.skip();$('gl').onclick=()=>Runway.next();

$('scene').innerHTML=SC.shop;show();go('f');
/* 3D 옷장: 준비되는 동안은 그림을 보여준다 */
Room.open($('room'),cp(look)).then(()=>{d3=true;$('posb').disabled=false;Snd.ready();$('stage').classList.add('on');Room.dress(cp(look));Room.view(view);setTimeout(()=>{$('scene').innerHTML=$('doll').innerHTML=''},700)}).catch(e=>console.warn(e));
Book.init({sync(){const b=Math.max(best,Book.best());if(b!==best){best=b;keep(show)}},back(q){if(d3){Room.show();if(!q?.wear)Room.dress(cp(look))}if(q?.wear){Snd.fx('out');put(cp(q.wear));go('f')}if(q?.run){R={...q.run,look:cp(q.run.look),place:shows%5,top:false};start(true)}}});best=Math.max(best,Book.best());keep(show);
document.addEventListener('visibilitychange',()=>{Snd.sleep(document.hidden);if(Book.on)return;if(!$('run').hidden)document.hidden?Runway.pause():Runway.resume();else if(d3)document.hidden?Room.hide():Room.show()});
document.addEventListener('click',()=>{Snd.unlock();Snd.ready();Snd.calm(true)},{once:true,capture:true});
self.dressTest=self.location.hostname==='localhost'?{START,BASE,set:l=>{look=norm(l);wear()},get:()=>look,ready:()=>d3,poses:()=>poses}:undefined;
}
