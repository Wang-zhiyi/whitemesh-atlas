'use strict';
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US'), pct=n=>n==null?'—':n.toFixed(5)+'%';
const variants={b:'B · 传图',f:'F · 不传图',g:'G · 前六步',all:'三方案同看'};
const detail={b:'256 图 · 14 次选噪',f:'投影图 · 14 次选噪',g:'投影图 · 6 次选噪'};
const angles={spin:'旋转 3D',front:'正面',side:'斜侧',back:'背面'};
const url=new URL(location.href), param=url.searchParams;
function pick(id,keys,def){return Object.hasOwn(keys,param.get(id))?param.get(id):def}
let obj=pick('model',study,Object.keys(study)[0]),choice=pick('case',variants,'g'),view=pick('view',angles,'spin');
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
function title(k){return k==='ref'?'原始白模':k.startsWith('x')?'减面 + Draco':variants[k]}
function present(s,k,r,best,id){
 const q=s.q;s.el.hidden=false;s.ready=false;s.el.classList.toggle('best',best);
 q('.cap b').textContent=title(k);
 q('.cap small').textContent=k==='ref'?'几何参照':k.startsWith('x')?r.q+' 位量化 · '+fmt(r.size)+' B':detail[k]+' · '+fmt(r.size)+' B';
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
 const row=study[obj],d=row.rows,all=choice==='all',v=d[choice],x=d['x'+choice];
 tabs('models',Object.fromEntries(Object.entries(study).map(([k,m])=>[k,m.label])),obj,k=>{obj=k;show()});
 tabs('variants',variants,choice,k=>{choice=k;show()});
 tabs('views',angles,view,k=>{view=k;show()});
 document.querySelector('.spinTools').hidden=view!=='spin';
 $('deck').classList.toggle('all',all);
 const keys=all?['ref','b','f','g']:['ref',choice,'x'+choice];
 const winner=all?null:(v.rms<x.rms?choice:'x'+choice);
 for(const [i,s] of cards.entries()){
  s.el.hidden=true;
  if(i<keys.length)present(s,keys[i],d[keys[i]],keys[i]===winner,id)
 }
 $('hint').textContent=view==='spin'?'同步旋转 · 拖动任一白模，滚轮缩放，Shift 加拖动平移。旋转预览使用轻量网格，细节请看正面、斜侧或背面的完整网格渲染。':'完整网格渲染 · 点击任一图片查看大图，测量使用未补洞的解码网格。';
 $('verdict').textContent=all?'三个方案的码包大小不同。请切换到单项查看各自预算内的 Draco。':row.label+' · '+choice.toUpperCase()+' 组的 RMS 比 Draco '+(v.rms<x.rms?'低 ':'高 ')+Math.abs(100*(1-v.rms/x.rms)).toFixed(1)+'%';
 $('cost').textContent=all?'相机和归一化尺度在各栏保持一致。':'V3 整包 '+fmt(v.size)+' B　=　包头 '+v.parts[0]+' + 占据 '+fmt(v.parts[1])+' + 图像 '+fmt(v.parts[2])+' + 索引 '+fmt(v.parts[3]);
 for(const r of $('scores').rows)r.classList.toggle('picked',r.dataset.obj===obj&&(choice===r.dataset.key||all));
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
let wins=0,total=0;
for(const [key,m] of Object.entries(study))for(const k of ['b','f','g']){
 const v=m.rows[k],d=m.rows['x'+k],won=v.rms<d.rms;
 if(key!=='wu'){wins+=Number(won);total++}
 const tr=$('scores').insertRow();tr.dataset.obj=key;tr.dataset.key=k;
 const b=document.createElement('button');b.textContent=m.label+' · '+k.toUpperCase();
 tr.insertCell().appendChild(b);
 for(const t of [fmt(v.size),fmt(d.size),pct(v.rms),pct(d.rms),won?'V3':'Draco',pct(v.p99),pct(d.p99),d.q])tr.insertCell().textContent=t;
 tr.cells[won?3:4].className='win';
 tr.onclick=()=>{obj=key;choice=k;show();location.hash='bench';$('bench').scrollIntoView({block:'start'})}
}
if(total===9&&wins===0){
 $('finding').hidden=$('normals').hidden=false;
 $('lead').textContent='换到这三件白模，同预算 Draco 在九组中表面误差都更低。G 最接近，试着拖动模型对比细节。';
}else $('lead').textContent=total?'新增三件白模的 '+total+' 组对照中，V3 有 '+wins+' 组的表面 RMS 低于同预算 Draco。':'本地功能预览，仅含悟空旧数据。';
window.addEventListener('resize',draw);
show();
