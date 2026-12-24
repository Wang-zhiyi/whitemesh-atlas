'use strict';
const $=id=>document.getElementById(id), fmt=n=>n==null?'—':n.toLocaleString('en-US'), pct=n=>n==null?'—':n.toFixed(6)+'%';
const models=[
['犰狳',6919168,[
 ['传统对照',['A','B','T','C-16-256-4'],'27.43%','与传统组相比，DDCM 对 VAE 的误差更低','同一预算上限下，减面后 Draco 用了 5,766 B，DDCM 用了 5,949 B。二者对 VAE 的 RMS 分别为 0.067681% 和 0.049114%。DDCM 的边界边更多。传统组为本次筛选最优，尚未验证 SOTA。'],
 ['采样步数',['A','C-16-256-4','C-32-256-4','C-64-256-4'],'48.78%','16 步增加到 64 步后，原件 RMS 约减半','固定 M256 和 shift 4。32 步已能改善全局误差，继续增加步数仍有收益，也需要更多字节。开边问题没有随之消失。']]],
['Lucy',533059290,[
 ['传统对照',['LA','LB','TL','LC'],'19.77%','DDCM 对 VAE 的 RMS 从传统组的 0.070672% 降至 0.056703%','Draco 和 DDCM 分别为 4,590 B 和 4,631 B。这里以 VAE 往返为参照选取传统组，未测这份传统包的原件误差。Lucy 原件已有 100 条边界边。尚未验证 SOTA。']]],
['亚洲龙',3609455*12+7218906*13,[
 ['解码纠错',['doriginal','dvae0','dfour0','shell16'],'0 条','纠错后，边界边与非流形边均归零','同为四图 32 步。额外传输残差和连接信息，并在连面前纠正薄层位置。独立解码得到闭合单壳，原件 RMS 约 0.005628%。压缩比按主壳几何字节估算。'],
 ['四图与无图',['doriginal','dvae0','plain16','shell16'],'4.74 倍','加入四图后，实包大约变为原来的 4.74 倍','两组均作相同纠错，10 万点测量的原件 RMS 几乎相同。加密到每方向 100 万点后排名翻转，无法据此认定四图更准。压缩比按主壳几何字节估算。']]],
['浮雕三叶结',29491440,[
 ['四图纠错',['input','vae','four0','four16'],'86.14%','四图纠错后，原件 RMS 从 0.021698% 降至 0.003008%','冻结参数后构造的程序白模，主要收益来自随包传输的原件残差与连接信息。与未经纠错的四图基础版相比，包长增加 416,515 B。'],
 ['无图纠错',['input','vae','zero0','zero16'],'86.37%','无图纠错也能恢复闭合表面','无图包由 26,349 B 增至 443,828 B。对原件的 RMS 从 0.022084% 降至 0.003009%。该样本仅作程序留出测试。'],
 ['四图与无图',['input','vae','zero16','four16'],'0.035%','两组纠错后，四图版的相对误差优势很小','四图多传了 1,662,179 B。三轮测距中两轮无图略好，现有结果不足以支持四图稳定占优。']]]
];
const names={A:['原始白模','Armadillo · 水密输入'],LA:['原始白模','Lucy · 含开边'],doriginal:['原始白模','亚洲龙 · 最大主壳'],input:['原始白模','程序生成 · 水密输入'],dfour0:['DDCM 基础','四图 · 32 步'],four0:['DDCM 基础','四图 · 32 步'],zero0:['DDCM 基础','无图 · 32 步'],shell16:['DDCM 纠错','四图 · 32 步'],plain16:['DDCM 纠错','无图 · 32 步']};
names.four16=names.shell16;names.zero16=names.plain16;
for(const key of ['B','LB','dvae0','vae'])names[key]=['VAE 往返','1024³ · 仅编解码'];
names.T=names.TL=['传统最优','QEM 减面 + Draco'];
for(const s of [16,32,64])names['C-'+s+'-256-4']=['DDCM '+s+' 步','无图 · M256 · shift 4'];
names.LC=names['C-16-256-4'];
const labels={
 vae0:['VAE 往返','1024³ · 仅编解码'],four0:['DDCM 基础','四图 · 32 步'],fine10:['DDCM 纠错','四图 · 残差与连接 · 限位'],
 'U-16-0-4':['16 步连续','无图 · FP32 方向'],'U-32-0-4':['32 步连续','无图 · FP32 方向'],
 continuous0:['四图连续','读取目标 · 仅诊断'],zero0:['无图基础','32 步 · 相同码本'],
 four3:['约束到 512³','四图 · 仅诊断'],four4:['约束到 1024³','四图 · 仅诊断'],replay:['再纠正连接','四图 · 穿越与朝向'],
 fine0:['仅加残差','四图 · 逐通道 8 位'],fine:['残差与连接','四图 · 不限位'],
 local20:['局部 20%','残差与连接'],fine20:['全局 20%','残差与连接'],
 deep0:['64 步基础','四图 · 60 步引导'],deepReplay:['64 步纠错','仅加连接'],
 gap:['邻格限位','仅加连接'],margin1:['1% 限位','仅加连接'],margin10:['10% 限位','仅加连接']
};
for(let i=1;i<=4;i++)labels['vae'+i]=['约束到 '+(64<<i)+'³','VAE · 仅诊断'];
for(const [k,v] of Object.entries(labels))names['lab/'+k]=v;
const arm=models[0][2];
arm.push(
 ['最终结果',['A','lab/vae0','lab/four0','lab/fine10'],'4.12×','完整发送四张图，犰狳从 6.92 MB 压缩到 1.68 MB','同一四图基础包增加 363,055 B 纠错信息。原件 RMS 从 0.019565% 降到 0.003417%，边界边从 45,655 降到 0。若接收端已有条件图，扣除图像段后估算为 17.80×。'],
 ['无图去量化',['C-16-256-4','lab/U-16-0-4','C-32-256-4','lab/U-32-0-4'],'45.63%','32 步使用连续方向后，原件 RMS 下降','连续版保存每个引导步的 FP32 方向，能够独立回放，但比原始 PLY 更大。16 步时平均误差下降而边界边增加。'],
 ['四图去量化',['A','lab/vae0','lab/four0','lab/continuous0'],'44,939','连续引导仍有大量边界边','32 步四视角，连续方向在引导时访问目标，几何误差下降但开边仍在。右栏只作诊断，没有独立码流。'],
 ['逐层纠正连接',['lab/four0','lab/four3','lab/four4','lab/replay'],'0 条','补齐细格后，还要校正穿越标记','同一四图潜变量。只约束到 512³ 时边界边增多，约束到 1024³ 后仍有 6,895 条。最后恢复连接并统一朝向，仍需排查局部接触。'],
 ['VAE 解码展开',['lab/vae0','lab/vae2','lab/vae3','lab/vae4'],'5,143','固定同一潜变量，观察逐层恢复活跃格的效果','参考格来自原件。在 1024³ 展开后，开边从 36,233 降至 5,143。右栏没有额外修正穿越标记。'],
 ['残差与连接',['lab/four0','lab/fine0','lab/replay','lab/fine'],'0.002911%','同时传残差和连接差异，平均误差最低','第二栏只改善位置，第三栏只修正连接。第四栏仍有局部接触，首页最终版额外施加了 10% 格内限位。'],
 ['格内位置限位',['lab/fine','lab/local20','lab/fine20','lab/fine10'],'同一实包','位置约束要同时考虑形状和接触','四列使用相同连接与残差，局部 20% 只限制邻近位置。全局 10% 将坐标逐轴限制在格内 0.10 到 0.90，减轻相邻格子的接触。'],
 ['四图与无图',['A','lab/vae0','lab/zero0','lab/four0'],'1.75%','四图基础版原件 RMS 相对降低约 1.75%','两列均为 32 步，使用相同码本和种子。四图实包增加 1,290,848 B，边界边仍超过四万。'],
 ['四图 32 与 64 步',['lab/four0','lab/deep0','lab/replay','lab/deepReplay'],'28.57%','四图基础版加倍步数，开边没有随 RMS 减少','前两列比较基础版，后两列都在对应步数下增加连接纠错。'],
 ['VAE 前两层',['lab/vae0','lab/vae1','lab/vae2','lab/vae3'],'36,233','最粗一层的参考活跃格与预测相同','固定同一份 VAE 潜变量，逐层提供参考格。前两层只带来很小变化。'],
 ['仅连接的限位',['lab/replay','lab/gap','lab/margin1','lab/margin10'],'同一实包','固定三角面连接，改变格内位置','四列均只发送连接纠错，各有不同程度的接触疑点。验收时还需检查非流形边和局部交叠。']
);
const vaeGroups=registerVae(models,names);
const handKeys=['lab/original-hand','lab/vae0-hand','lab/four0-hand','lab/fine10-hand'];
function openGroup(m,i,hand=false){
 model=m;group=i;claw=!!hand&&m===0&&i===2;show()
}
function syncUrl(){
 q.set('model',model);q.set('group',group);if(claw)q.set('hand','1');else q.delete('hand');
 history.replaceState(null,'','?'+q+location.hash)
}
let yaw=0,pitch=0,zoom=1,pan=[0,0],claw=false,spin=false,solo=-1,epoch=0,stats,frame=0;
let q=new URLSearchParams(location.search),model=+q.get('model')||0,group=q.has('group')?(+q.get('group')||0):(finalGroups[model]??0);
if(!models[model])model=0;if(!models[model][2][group])group=0;
claw=model===0&&group===2&&q.get("hand")==="1";
const cells=[],cache=new Map();
function draw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;for(const c of cells)if(c.ready&&!c.el.hidden)c.device.draw()})}
function setSpin(b){if(b===spin)return;spin=b;$('spin').setAttribute('aria-pressed',b);$('spin').lastElementChild.textContent=b?'暂停旋转':'自动旋转';if(b){let t=performance.now();requestAnimationFrame(function tick(n){if(!spin)return;yaw+=Math.min(75,n-t)*.00055;t=n;draw();requestAnimationFrame(tick)})}}
function reset(){setSpin(false);pan=[0,0];zoom=1;yaw=pitch=0;$('view').selectedIndex=0;draw()}
function scale(s){zoom=Math.min(12,Math.max(.5,zoom*s));draw()}
function focus(i){solo=i;$('deck').classList.toggle('focus',solo>=0);cells.forEach((c,j)=>{c.el.hidden=solo>=0&&j!==solo;c.btn.title=solo<0?'单独查看':'返回四栏';c.btn.setAttribute('aria-label',c.btn.title);c.btn.innerHTML=solo<0?'<svg viewBox="0 0 24 24"><path d="M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6"/></svg>':'返回四栏'});draw()}
function cell(i){
 const el=document.createElement('div');el.className='cell'+(i===3?' accent':'');
 el.innerHTML='<div class="label"><div><h3></h3><small></small></div><button></button></div><div class="stage"><canvas tabindex="0"></canvas><div class="loading" role="status"></div></div><div class="stats"></div>';
 $('deck').append(el);
 const find=s=>el.querySelector(s),canvas=find('canvas'),btn=find('button'),device=display(canvas);
 btn.onclick=()=>focus(solo===i?-1:i);
 let drag;
 canvas.onpointerdown=e=>{setSpin(false);canvas.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY,e.pointerId]};
 canvas.onpointermove=e=>{if(!drag||e.pointerId!==drag[2])return;
 const x=e.clientX-drag[0],y=e.clientY-drag[1];drag=[e.clientX,e.clientY,e.pointerId];
 if(e.shiftKey){pan[0]+=2*x/canvas.clientWidth;pan[1]-=2*y/canvas.clientHeight}else{yaw+=x*4.8/canvas.clientWidth;pitch+=y*4.8/canvas.clientWidth}draw()};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onwheel=e=>{e.preventDefault();scale(Math.exp(-e.deltaY*.0014))};
 canvas.ondblclick=reset;
 canvas.onkeydown=e=>{if(e.key.startsWith('Arrow')){e.preventDefault();yaw+=e.key==='ArrowRight'?.14:e.key==='ArrowLeft'?-.14:0;pitch+=e.key==='ArrowDown'?.14:e.key==='ArrowUp'?-.14:0;draw()}};
 return {el,find,btn,canvas,device}
}
function tabs(id,labels,active,fn){const host=$(id);host.replaceChildren();labels.forEach((t,i)=>{let b=document.createElement('button');b.textContent=t;b.setAttribute('aria-pressed',active===i);b.onclick=()=>fn(i);host.append(b)})}
async function show(){
 const g=++epoch;focus(-1);reset();
 const [,size,groups]=models[model],[,keys,key,title,note]=groups[group];
 syncUrl();
 const family=[finalGroups,fieldGroups,vaeGroups].find(g=>g[model]===group);
 const vaeMode=!!family;
 tabs('models',models.map(m=>m[0]),model,i=>openGroup(i,vaeMode?(family[i]??0):(i===0?2:0)));
 renderVae(vaeGroups[model]!=null?model:0,family||finalGroups);
 const primary=[finalGroups[model],fieldGroups[model],vaeGroups[model]].filter(i=>i!==undefined);
 const order=model===0?[...primary,2]:[...primary,...groups.map((_,i)=>i).filter(i=>!primary.includes(i))];
 tabs('groups',order.map(i=>groups[i][0]),order.indexOf(group),i=>openGroup(model,order[i]));
 const more=$('more');more.hidden=model!==0;
 more.replaceChildren(new Option('更多实验',''));more.firstChild.disabled=true;
 if(model===0){groups.forEach(([label],i)=>{if(!order.includes(i))more.add(new Option(label,i))});more.value=!order.includes(group)?group:''}
 more.onchange=()=>openGroup(0,Number(more.value));
 $('hand').hidden=model!==0||group!==2;$('hand').textContent=claw?'返回全身':'指爪原面';$('hand').setAttribute('aria-pressed',claw);
 $('hand').onclick=()=>openGroup(0,2,!claw);
 $('caption').textContent=claw?'指爪保留局部原面，裁剪边缘不计入全模指标。':'旋转预览经过简化，测量使用完整网格。';
 $('key').textContent=key;$('finding').textContent=title;$('detail').textContent=note;
 await Promise.all(keys.map(async(k,i)=>{
 const c=cells[i],f=c.find,[b,a,v,n,e,h]=stats[k];
 c.ready=false;c.canvas.style.visibility='hidden';f('.loading').textContent='正在载入网格…';
 f('h3').textContent=names[k][0];f('small').textContent=names[k][1];c.canvas.setAttribute('aria-label',names[k].join(' ')+'，用方向键旋转');
 const values=[b?fmt(b)+' B':'—',b?(model===2?'≈ ':'')+(size/b).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'×':'—',pct(a),pct(v),fmt(n),fmt(e),fmt(h)];
 if(vaeMode){
   const row=VAE_REPORT.rows[k];
   const data=[pct(row.rms),pct(row.p99),fmt(row.faces),fmt(row.boundary),fmt(row.nonmanifold),row.shells==null?'—':fmt(row.shells),fmt(row.zero)];
   f('.stats').innerHTML=['原件 RMS','双向 P99','全模面数','边界边','非流形边','连通壳','零面积面'].map((label,j)=>'<div class="row"><span>'+label+'</span><b>'+data[j]+'</b></div>').join('');
 }else f('.stats').innerHTML=['实际码流','压缩比','原件 RMS','VAE RMS','全模面数','边界边','非流形边'].map((label,j)=>'<div class="row"><span>'+label+'</span><b class="'+(v?'good':'')+'">'+values[j]+'</b></div>').join('');
 try{
 const path=claw?handKeys[i]:k;
 if(!cache.has(path))cache.set(path,fetch('./'+path+'.bin').then(r=>{if(!r.ok)throw Error();return r.arrayBuffer()}).then(unpack));
 const m=await cache.get(path);if(epoch!==g)return;
 c.device.load(m);c.ready=true;c.canvas.style.visibility='visible';f('.loading').textContent='';draw()
 }catch(err){cache.delete(claw?handKeys[i]:k);if(epoch===g)f('.loading').textContent='载入失败，点击当前分组重试'}
 }));
 if(epoch===g&&cache.size>8)for(const k of cache.keys())if(!(claw?handKeys:keys).includes(k))cache.delete(k)
}
$('view').onchange=()=>{setSpin(false);[yaw,pitch]=[[0,0],[Math.PI,0],[Math.PI/2,0],[0,Math.PI/2]][$('view').selectedIndex];draw()};
$('spin').onclick=()=>setSpin(!spin);$('shade').onchange=draw;$('reset').onclick=reset;
$('plus').onclick=()=>scale(1.3);$('minus').onclick=()=>scale(1/1.3);
$('share').onclick=async()=>{const url=location.href;try{await navigator.clipboard.writeText(url);$('share').lastElementChild.textContent='已复制';setTimeout(()=>$('share').lastElementChild.textContent='复制链接',1700)}catch{window.prompt('复制当前对比链接',url)}};
window.addEventListener('resize',draw);window.addEventListener('keydown',e=>{if(e.key==='Escape')focus(-1)});
const ready=Promise.all(['./metrics.json','./lab/data.json'].map(path=>fetch(path).then(r=>r.json()))).then(([data,lab])=>{stats={...data,...lab.stats};for(const key of Object.keys(VAE_REPORT.rows))stats[key]=[];initStudy(lab);renderVae(vaeGroups[model]==null?0:model);for(let i=0;i<4;i++)cells.push(cell(i));return show()}).catch(()=>{$('detail').textContent='初始化失败，请刷新或换用新版浏览器。'});
