'use strict';
const KEY='alchemy_save_v1';
const U=[
 {id:'eff',name:'연금술 효율',desc:'탭당 마나가 증가합니다.',icon:'science',base:15,g:1.4,type:'tap',val:1},
 {id:'app',name:'견습생',desc:'초당 마나를 생산합니다.',icon:'school',base:50,g:1.15,type:'cps',val:1},
 {id:'alc',name:'연금술사',desc:'초당 마나를 생산합니다.',icon:'biotech',base:400,g:1.15,type:'cps',val:6},
 {id:'gol',name:'골렘',desc:'초당 마나를 생산합니다.',icon:'precision_manufacturing',base:3000,g:1.15,type:'cps',val:40},
 {id:'dis',name:'증류탑',desc:'초당 마나를 생산합니다.',icon:'local_fire_department',base:20000,g:1.15,type:'cps',val:250},
 {id:'res',name:'공명 증폭',desc:'모든 마나 획득량이 10% 증가합니다.',icon:'graphic_eq',base:8000,g:2.1,type:'mult',val:0.1}
];
const TITLES=['초보 연금술사','견습 연금술사','숙련 연금술사','상급 연금술사','대연금술사','현자'];
let S=load();
function load(){try{const s=JSON.parse(localStorage.getItem(KEY));if(s&&s.lv)return s}catch(e){}return{mana:0,total:0,lv:{},t:Date.now()}}
function save(){S.t=Date.now();localStorage.setItem(KEY,JSON.stringify(S))}
const lvl=id=>S.lv[id]||0;
const cost=u=>Math.floor(u.base*Math.pow(u.g,lvl(u.id)));
function mult(){return 1+0.1*lvl('res')}
function tapVal(){return (1+lvl('eff'))*mult()}
function cps(){let c=0;for(const u of U)if(u.type==='cps')c+=u.val*lvl(u.id);return c*mult()}
function fmt(n){if(n<1000)return n<10&&n%1?n.toFixed(1):Math.floor(n).toString();
 const s=['K','M','B','T','Qa','Qi'];let i=-1;while(n>=1000&&i<s.length-1){n/=1000;i++}
 return (n<10?n.toFixed(2):n<100?n.toFixed(1):Math.floor(n))+s[i]}
function playerLevel(){let l=1,need=100,acc=0;while(S.total>=acc+need){acc+=need;need=Math.floor(need*1.9);l++}return{l,cur:S.total-acc,need}}
const $=id=>document.getElementById(id);
function render(){
 $('mana').textContent=fmt(S.mana);$('cps').textContent='+'+fmt(cps())+' / sec';
 $('tapv').textContent='+'+fmt(tapVal());$('mult').textContent='배율 x'+mult().toFixed(1);
 const p=playerLevel();$('lvl').textContent='Lv.'+p.l;$('ltitle').textContent=TITLES[Math.min(Math.floor((p.l-1)/3),TITLES.length-1)];
 $('xpbar').style.width=Math.min(100,p.cur/p.need*100)+'%';$('xpn').textContent=fmt(p.cur)+' / '+fmt(p.need);
 for(const u of U){const b=$('b_'+u.id);if(!b)continue;const c=cost(u);b.querySelector('b').textContent=fmt(c);b.classList.toggle('off',S.mana<c);
  $('l_'+u.id).firstChild.textContent='Lv.'+lvl(u.id);$('e_'+u.id).textContent=eff(u)}
}
function eff(u){const n=lvl(u.id);if(u.type==='tap')return '+'+n+'/탭';if(u.type==='cps')return '+'+fmt(u.val*n)+'/s';return '+'+(n*10)+'%'}
function buildList(){
 $('list').innerHTML=U.map(u=>`<div class="row"><div class="ic"><span class="i">${u.icon}</span></div><div class="t"><b>${u.name}</b><small>${u.desc}</small></div>
 <div class="lv" id="l_${u.id}">Lv.0<small id="e_${u.id}"></small></div><button class="buy" id="b_${u.id}"><span>강화</span><b></b></button></div>`).join('');
 for(const u of U)$('b_'+u.id).onclick=()=>buy(u);
}
function buy(u){const c=cost(u);if(S.mana<c)return;S.mana-=c;S.lv[u.id]=lvl(u.id)+1;vib(10);render();save()}
function vib(ms){try{navigator.vibrate&&navigator.vibrate(ms)}catch(e){}}
function floatTxt(x,y,t){const d=document.createElement('div');d.className='float';d.textContent=t;d.style.left=(x-20)+'px';d.style.top=(y-30)+'px';$('fx').appendChild(d);setTimeout(()=>d.remove(),800)}
function doTap(e){const v=tapVal();S.mana+=v;S.total+=v;
 const r=$('tap').getBoundingClientRect();let x=r.left+r.width/2+(Math.random()-.5)*80,y=r.top-40-Math.random()*50;
 floatTxt(x,y,'+'+fmt(v));const h=$('hero');h.classList.add('pop');setTimeout(()=>h.classList.remove('pop'),80);vib(8);render()}
$('tap').addEventListener('pointerdown',doTap);
$('stage').addEventListener('pointerdown',e=>{if(e.target.closest('#tap'))return;doTap(e)});
let last=Date.now();
setInterval(()=>{const n=Date.now(),dt=Math.min((n-last)/1000,5);last=n;const g=cps()*dt;if(g>0){S.mana+=g;S.total+=g;render()}},250);
setInterval(save,5000);
document.addEventListener('visibilitychange',()=>{if(document.hidden)save()});
function sheet(html){$('sheetbox').innerHTML=html;$('sheet').classList.remove('hidden')}
function closeSheet(){$('sheet').classList.add('hidden')}
$('sheet').addEventListener('pointerdown',e=>{if(e.target.id==='sheet')closeSheet()});
$('btnSet').onclick=()=>{sheet(`<h2>설정</h2><p>진행 상황은 이 기기에 자동 저장됩니다.</p>
 <button class="b danger" id="rst">진행 초기화</button><button class="b sec" id="cl">닫기</button>`);
 $('cl').onclick=closeSheet;$('rst').onclick=()=>{sheet(`<h2>정말 초기화할까요?</h2><p>모든 마나와 강화가 사라지며 되돌릴 수 없습니다.</p><button class="b danger" id="ok">초기화</button><button class="b sec" id="no">취소</button>`);
  $('no').onclick=closeSheet;$('ok').onclick=()=>{S={mana:0,total:0,lv:{},t:Date.now()};save();closeSheet();render()}}};
// offline gain
(function(){const away=Math.min((Date.now()-(S.t||Date.now()))/1000,8*3600);const g=cps()*away*0.5;
 if(away>60&&g>=1){S.mana+=g;S.total+=g;sheet(`<h2>돌아오신 것을 환영합니다</h2><p>자리를 비운 동안 조수들이 마나 ${fmt(g)}을(를) 모았습니다.</p><button class="b" id="ok">받기</button>`);$('ok').onclick=closeSheet}})();
buildList();render();save();
