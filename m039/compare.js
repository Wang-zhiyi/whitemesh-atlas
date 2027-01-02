'use strict';
const $=id=>document.getElementById(id), fmt=n=>n.toLocaleString('en-US'), pct=n=>n==null?'—':n.toFixed(4)+'%';
const sets={
 overview:['ref','front','full','spread'],
 views:['ref','front','cardinal','spread'],
 noise:['ref','rand2','fixedv','full'],
 front:['ref','front_vec','front_coarse','front'],
 cardinal:['ref','cardinal_vec','cardinal_coarse','cardinal'],
 spread:['ref','spread_vec','spread_coarse','spread']
};
const names={overview:'综合对比',views:'单图与四图',noise:'DDCM 选噪',front:'单图逐级',cardinal:'正侧背逐级',spread:'斜视角逐级'};
const notes={
 overview:['看背甲和金箍棒','单图全阶段选噪比原生单图的 RMS 低 1.33%，但两者的采样流程不同。'],
 views:['四图组的初模来自轮廓交集','正侧背组有两个独立轮廓方向，含斜视角组有四个。两组传输的都是四张 PNG。'],
 noise:['这次只在初始阶段选噪的 RMS 最低','三组均采用 M033 采样流程。全阶段选噪比随机对照的 RMS 低 11.15%。'],
 front:['单张正面图 · VecShape 初模','V3 细化了表面，但初模背部的错位延续到了 1024 级。'],
 cardinal:['正侧背 · 0° / 90° / 180° / 270°','四向轮廓交集限制了外形，初模的大平面在两级生成后依然明显。'],
 spread:['含斜视角 · 0° / 45° / 90° / 135°','初模 RMS 为 2.8054%，最终为 2.8427%。V3 增加了局部起伏，整体表面误差略升。']
};
const modes={spin:'旋转 3D',image:'完整渲染'},poses={front:'正面',side:'斜侧',back:'背面'};
const url=new URL(location.href),param=url.searchParams;
const valid=(k,dict,d)=>Object.hasOwn(dict,param.get(k))?param.get(k):d;
let choice=valid('case',sets,'overview'),view=valid('view',modes,'spin'),pose=valid('pose',poses,'front');
let keys=(param.get('items')||'').split(',');
if(keys.length!==4||!keys.every(k=>Object.hasOwn(meshes,k)))keys=[...sets[choice]];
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
function reset(){spin(false);zoom=1;pan=[0,0];orient('front')}
function scale(x){zoom=Math.max(.5,Math.min(10,zoom*x));draw()}
function build(){
 const el=document.createElement('article');
 el.innerHTML='<div class="cap"><select></select><small></small></div><div class="stage"><canvas tabindex="0"></canvas><a hidden target="_blank" rel="noopener"><img alt=""></a><output hidden>载入模型…</output></div><div class="stats"></div>';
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

function save(){
 const custom=keys.some((k,i)=>k!==sets[choice][i]);
 param.set('case',choice);param.set('view',view);param.set('pose',pose);
 if(custom)param.set('items',keys.join(','));else param.delete('items');
 url.hash=location.hash;history.replaceState(null,'',url);
}
function orient(k){
 pose=k;spin(false);yaw={front:Math.PI,back:0,side:Math.PI/4}[pose];pitch=0;
 if(view==='image'){show();return}
 save();cameraButtons();draw()
}
function cameraButtons(){
 tabs('poses',poses,pose,orient);
}
function present(s,key,index,id){
 const r=meshes[key],q=s.q,sel=q('select'),c=s.canvas,img=q('img'),a=q('a'),output=q('output');
 if(!sel.length)for(const [k,v] of Object.entries(meshes))sel.add(new Option(v.label,k));
 sel.setAttribute('aria-label','第 '+(index+1)+' 栏模型');sel.value=key;
 sel.onchange=()=>{keys[index]=sel.value;show()};
 q('small').textContent=key==='ref'?'原始几何参照':fmt(r.size)+' B · '+(r.idx?'含 '+fmt(r.idx)+' B 索引':'无选噪索引');
 q('.stats').innerHTML=[['原件 RMS',pct(r.rms)],['双向 P99',pct(r.p99)],['边界边',fmt(r.boundary)],['法线相似度',r.normal==null?'—':r.normal.toFixed(4)],['整模面数',fmt(r.faces)]].map(([l,v])=>'<div class="stat"><span>'+l+'</span><b>'+v+'</b></div>').join('');
 s.ready=false;c.hidden=view!=='spin';a.hidden=!c.hidden;output.hidden=true;
 c.setAttribute('aria-label',r.label+'，拖动或按方向键旋转');
 function renderImage(){
   const angle={front:180,side:45,back:0}[pose];
   img.alt=r.label+' · '+poses[pose];img.src=r.prefix+'-'+angle+'.webp';a.href=img.src;a.hidden=false
 }
 if(view==='image'){renderImage();return}
 const path=r.prefix+'.bin';
 output.textContent='正在载入网格…';output.hidden=false;c.style.visibility='hidden';
 loadMesh(path).then(mesh=>{
   if(generation!==id)return;
   s.device??=display(c);s.device.load(mesh);s.ready=true;c.style.visibility='visible';output.hidden=true;draw()
 }).catch(()=>{
   if(generation!==id)return;
   cache.delete(path);output.textContent='旋转载入失败，已显示完整渲染';renderImage()
 })
}
function choose(k){
 choice=k;keys=[...sets[k]];show()
}
function show(){
 const id=++generation,custom=keys.some((k,i)=>k!==sets[choice][i]);
 spin(false);save();
 tabs('variants',names,custom?'':choice,choose);
 tabs('views',modes,view,k=>{view=k;zoom=1;pan=[0,0];orient(pose);if(view==='spin')show()});
 cameraButtons();
 document.querySelector('.spinTools').hidden=view!=='spin';
 cards.forEach((s,i)=>present(s,keys[i],i,id));
 $('hint').textContent=view==='spin'?'拖动同步旋转，滚轮缩放，Shift + 拖动平移。每栏可单独更换模型。旋转使用简化网格，指标来自完整网格。':'完整网格渲染 · 点击任意图片查看原尺寸。每栏均可更换模型。';
 [$('verdict').textContent,$('cost').textContent]=custom?['自选模型对照','请同时比较图像字节和索引开销，切换上方方案可恢复预设。']:notes[choice];
 document.querySelectorAll('tr[data-set]').forEach(r=>r.classList.toggle('picked',!custom&&r.dataset.set===choice));
 draw()
}
function row(id,label,values,preset){
 const tr=$(id).insertRow();tr.dataset.set=preset;
 const b=document.createElement('button');b.textContent=label;tr.insertCell().append(b);
 for(const v of values)tr.insertCell().textContent=v;
 tr.onclick=()=>{choose(preset);$('bench').scrollIntoView({block:'start'})}
}
for(const k of ['front','cardinal','spread']){
 const m=meshes[k];
 row('scores',m.label,[fmt(m.size)+' B',pct(meshes[k+'_vec'].rms),pct(meshes[k+'_coarse'].rms),pct(m.rms),pct(m.p99)],k)
}
for(const k of ['rand2','fixedv','full']){
 const m=meshes[k];row('noise',m.label,[fmt(m.idx)+' B',fmt(m.size)+' B',pct(m.rms),pct(m.p99),fmt(m.boundary)],'noise')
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

window.addEventListener('resize',draw);
yaw={front:Math.PI,back:0,side:Math.PI/4}[pose];
show();
