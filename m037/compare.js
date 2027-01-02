'use strict';
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US'), pct=n=>n==null?'—':n.toFixed(5)+'%';
const variants={split:'减面与量化',noise:'选噪时机',equal:'等字节对比',base:'随机与 Draco',full:'追加八次'};
const titles={ref:'原始白模',q:'只减面',xg:'减面 + Draco',xe:'减面 + Draco',xf:'减面 + Draco',e:'E · 随机噪声',g:'G · 前六次',h:'H · 后六次',f:'F · 全十四次'};
const sets={split:['ref','q','xg','g'],noise:['ref','e','g','h'],equal:['ref','xg','g','h'],base:['ref','xe','e'],full:['ref','g','f','xf']};
const angles={spin:'旋转 3D',front:'正面',side:'斜侧',back:'背面'};
const url=new URL(location.href), param=url.searchParams;
function pick(id,keys,def){return Object.hasOwn(keys,param.get(id))?param.get(id):def}
let obj=pick('model',study,Object.keys(study)[0]),choice=pick('case',variants,'split'),view=pick('view',angles,'spin');
const claw=false, cache=new Map();
let yaw=0,pitch=0,zoom=1,pan=[0,0],anim=false,frame=0,generation=0,dirty=false;
function draw(){
 if(dirty)return;dirty=true;
 requestAnimationFrame(()=>{dirty=false;for(const s of cards)if(s.ready&&!s.el.hidden&&view==='spin')s.device.draw()});
}
function spin(b){
 anim=b;$('spin').setAttribute('aria-pressed',b);$('spin').textContent=b?'暂停旋转':'自动旋转';
 cancelAnimationFrame(frame);
 let last=performance.now();
 function tick(t){yaw+=Math.min(60,t-last)*.0005;last=t;draw();if(anim)frame=requestAnimationFrame(tick)}
 if(anim)frame=requestAnimationFrame(tick)
}
function reset(){spin(false);zoom=1;pan=[0,0];yaw=obj==='wu'?Math.PI:0;pitch=0;draw()}
function scale(x){zoom=Math.max(.5,Math.min(10,zoom*x));draw()}
function build(){
 const el=document.createElement('article');
 el.innerHTML='<div class="cap"><div><b></b><small></small></div><span hidden>RMS 较低</span></div><div class="stage"><canvas tabindex="0"></canvas><a hidden target="_blank" rel="noopener"><img alt=""></a><output hidden>载入模型…</output></div><div class="stats"></div>';
 $('deck').appendChild(el);
 const q=s=>el.querySelector(s),canvas=q('canvas'),s={el,canvas,q,ready:false};
 let drag;
 canvas.onpointerdown=e=>{spin(false);canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]};
 canvas.onpointermove=e=>{
  if(!drag||drag[2]!==e.pointerId)return;
  const dx=(e.clientX-drag[0])/canvas.clientWidth,dy=(e.clientY-drag[1])/canvas.clientHeight;
  drag=[e.clientX,e.clientY,e.pointerId];
  if(e.shiftKey){pan[0]+=2*dx;pan[1]-=2*dy}else{yaw+=4.8*dx;pitch+=4.8*dy}draw()
 };
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-.0014*e.deltaY))};
 canvas.ondblclick=reset;
 canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();pitch+=e.key==='ArrowUp'?-.12:e.key==='ArrowDown'?.12:0;yaw+=e.key==='ArrowLeft'?-.12:e.key==='ArrowRight'?.12:0;draw()}};
 return s;
}
const cards=Array.from({length:4},build);
async function loadMesh(path){
 if(!cache.has(path)){
  while(cache.size>=9)cache.delete(cache.keys().next().value);
  const job=fetch(path).then(r=>{if(!r.ok)throw Error(r.status);return r.arrayBuffer()}).then(unpack);
  cache.set(path,job)
 }
 return cache.get(path)
}
function tabs(id,keys,selected,onChange){
 const el=$(id);el.replaceChildren();
 for(const [k,title] of Object.entries(keys)){
  const b=document.createElement('button'); b.textContent=title; b.dataset.key=k;
  b.setAttribute('aria-pressed',String(k===selected));b.onclick=()=>onChange(k);el.append(b)
 }
}
function title(k){return titles[k]}
function present(s,k,r,best,id){
 const q=s.q;s.el.hidden=false;s.ready=false;s.el.classList.toggle('best',best);
 q('.cap b').textContent=title(k);
 q('.cap small').textContent=k==='ref'?'几何参照':k==='q'?'量化前 · 未编码':(k.startsWith('x')?r.q+' 位量化 · ':k==='e'?'无选噪索引 · ':'含索引 · ')+fmt(r.size)+' B';
 q('.cap span').hidden=!best;
 q('.stats').innerHTML=[['原件 RMS',pct(r.rms)],['双向 P99',pct(r.p99)],['法线相似度',r.normal==null?'—':r.normal.toFixed(5)],['边界边',fmt(r.boundary)],['整模面数',fmt(r.faces)]].map(([key,t])=>'<div class="stat"><span>'+key+'</span><b>'+t+'</b></div>').join('');
 const c=s.canvas,img=q('img'),a=q('a'),output=q('output');
 c.hidden=view!=='spin';output.hidden=true;a.hidden=!c.hidden;
 c.setAttribute('aria-label',study[obj].label+' · '+title(k)+'，拖动或方向键旋转');
 const angle=view==='side'?45:(view==='front')===(obj==='wu')?180:0;
 if(view!=='spin'){
  img.alt=study[obj].label+' · '+title(k)+' · '+angles[view];
  img.src=r.prefix+'-'+angle+'.webp';a.href=img.src;return;
 }
 const path=r.prefix+'.bin';
 output.textContent='载入旋转预览…';output.hidden=false;c.style.visibility='hidden';
 loadMesh(path).then(mesh=>{
  if(generation!==id)return;
  s.device??=display(c);s.device.load(mesh);s.ready=true;c.style.visibility='visible';output.hidden=true;draw()
 }).catch(e=>{
  if(generation!==id)return;
  cache.delete(path);output.textContent='加载失败，切换视图可重试';
  a.hidden=false;img.src=r.prefix+'-'+(obj==='wu'?180:0)+'.webp';a.href=img.src;
 });
}
function show(){
 const id=++generation;reset();
 const row=study[obj],d=row.rows,keys=sets[choice],all=keys.length===4;
 tabs('models',Object.fromEntries(Object.entries(study).map(([k,m])=>[k,m.label])),obj,k=>{obj=k;show()});
 tabs('variants',variants,choice,k=>{choice=k;show()});
 tabs('views',angles,view,k=>{view=k;show()});
 document.querySelector('.spinTools').hidden=view!=='spin';
 $('deck').classList.toggle('all',all);
 const winner=choice==='equal'||choice==='base'?keys.slice(1).sort((a,b)=>d[a].rms-d[b].rms)[0]:null;
 for(const [i,s] of cards.entries()){
  s.el.hidden=true;
  if(i<keys.length)present(s,keys[i],d[keys[i]],keys[i]===winner,id)
 }
 $('hint').textContent=view==='spin'?'同步旋转 · 拖动任一白模，滚轮缩放，Shift 加拖动平移。旋转预览使用轻量网格，细节请看正面、斜侧或背面的完整网格渲染。':'完整网格渲染 · 点击任一图片查看大图，测量使用未补洞的解码网格。';
 const [pre,quant,fin]=row.cuts.g;
 const fall=(a,b)=>Math.abs(100*(1-d[b].rms/d[a].rms)).toFixed(1)+'%';
 const delta=(a,b)=>(d[b].rms<d[a].rms?'低 ':'高 ')+fall(a,b);
 const notes={
  split:['减面后的 RMS 已比 G '+delta('g','q'),'量化前后相距 '+pct(quant)+'，最终相对原件 '+pct(fin)+'。两段误差不能直接相加。'],
  noise:['前六次比后六次 RMS '+delta('h','g'),'G 和 H 同为 '+fmt(d.g.size)+' B。E 少传 '+fmt(d.g.size-d.e.size)+' B 的索引。'],
  equal:['G 比同预算 Draco 的 RMS '+delta('xg','g'),'G 与 H 等长，Draco 在该上限内选择 RMS 最低的一档。'],
  base:['随机 E 比同预算 Draco 的 RMS '+delta('xe','e'),'两端共享种子。E 传 '+fmt(d.e.size-33)+' B 的占据和 33 B 包头。'],
  full:['再传八次，F 比 G 的 RMS '+delta('g','f'),'多用 '+fmt(d.f.size-d.g.size)+' B，F 比本档 Draco 的 RMS '+delta('xf','f')+'。']
 };
 [$('verdict').textContent,$('cost').textContent]=notes[choice];
 for(const r of document.querySelectorAll('tr[data-obj]'))r.classList.toggle('picked',r.dataset.obj===obj);
 param.set('model',obj);param.set('case',choice);param.set('view',view);url.hash=location.hash;
 history.replaceState(null,'',url);draw()
}
$('shade').onchange=draw;
$('plus').onclick=()=>scale(1.3);
$('minus').onclick=()=>scale(1/1.3);
$('reset').onclick=reset;
$('spin').onclick=()=>spin(!anim);
$('copy').onclick=async()=>{
 try{await navigator.clipboard.writeText(location.href);$('copy').textContent='已复制'}
 catch(e){prompt('复制当前对照链接',location.href)}
 setTimeout(()=>$('copy').textContent='复制链接',1600);
};
for (const [id,m] of Object.entries(study)){
 const d=m.rows;
 for(const [table,mode,items] of [['scores','split',[fmt(d.g.size),fmt(d.xg.size),d.xg.q,...m.cuts.g.map(pct),pct(d.g.rms)]],['effects','noise',[pct(d.e.rms),pct(d.xe.rms),pct(d.g.rms),pct(d.h.rms),pct(d.f.rms),(100*(1-d.g.rms/d.h.rms)).toFixed(1)+'%']]]){
   const r=$(table).insertRow();r.dataset.obj=id;
   const b=document.createElement('button');b.textContent=m.label;r.insertCell().appendChild(b);
   for(const x of items)r.insertCell().textContent=x;
   r.cells[table==='effects'?3:(d.g.rms<d.xg.rms?7:6)].className='win';
   r.onclick=()=>{obj=id;choice=mode;view='spin';show();location.hash='bench';$('bench').scrollIntoView({block:'start'})}
 }
}
window.addEventListener('resize',draw);
show();
