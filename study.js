'use strict';
function initStudy({sizes,parts}){
 const costLabels=['条件图及封装','形状、占据与基础包头','8 位潜变量残差','连接纠错及附加包头'];
 const total=parts.reduce((x,y)=>x+y,0);
 const ratio=n=>(models[0][1]/n).toFixed(2)+'×';
 const meter=document.querySelector('.meter');
 parts.forEach((n,i)=>{
  const piece=document.createElement('i');piece.style.width=100*n/total+'%';meter.append(piece);
  const row=document.createElement('div');row.innerHTML='<span>'+costLabels[i]+'</span><b>'+fmt(n)+' B</b><b>'+(100*n/total).toFixed(2)+'%</b>';
  $('cost').append(row)
 });
 $('viewsizes').textContent=sizes.map((s,i)=>i*45+'° · '+fmt(s)+' B').join('　')+'。';
 const charge=[['四图基础','four0'],['只加残差','fine0'],['只加连接','replay'],['残差、连接与限位','fine10']];
 for(const [label,tag] of charge){
  const [n,a,,,e]=stats['lab/'+tag],no=n-parts[0];
  $('rates').insertAdjacentHTML('beforeend','<tr>'+[label,fmt(n)+' B',ratio(n),fmt(no)+' B',ratio(no),pct(a),fmt(e)].map(x=>'<td>'+x+'</td>').join('')+'</tr>')
 }
 const trials=[
 ['32 步去量化',['B','C-32-256-4','lab/U-32-0-4'],3,'无图 · 比较右两栏的掌心凹凸和手腕纹路。连续方向改善了整体距离，但仍有 41,600 条边界边。'],
 ['16 步去量化',['B','C-16-256-4','lab/U-16-0-4'],3,'无图 · 右栏平均距离更低，局部误差和开边反而增加。P99 表示第 99 百分位的表面距离。'],
 ['四图去量化',['lab/vae0','lab/four0','lab/continuous0'],4,'四图 · 右栏每个引导步读取目标，无法独立解码。注意胸口和手臂是否还留有零星亮点。'],
 ['逐层纠错',['lab/four0','lab/four4','lab/replay'],5,'保持同一潜变量。中列补齐活跃格仍有 6,895 条边界边，右列再校正穿越标记。像素亮点与实际破洞并非一一对应。'],
 ['残差与连接',['lab/four0','lab/fine0','lab/fine10'],7,'中列加 8 位潜变量残差，形状更接近原件。右列再纠正连接并限位，四向孤立深度异常像素从 4,214 降至 0。'],
 ['最终与原件',['A','lab/four0','lab/fine10'],2,'左列为原件。重点检查爪尖、鼻尖和胸腹的细节。最终版增加 363,055 B，原件 RMS 相对下降约 82.53%。']
 ];
 const crops=[['全身',.5,.5,1],['左侧指爪',.19,.23,3.6],['右侧掌心',.8,.23,3.6],['胸腹',.5,.43,2.7],['小腿',.32,.78,3.3]];
 let pair=Number(q.get('pair'))||0,crop=Number(q.get('crop'))||0;
 if(!trials[pair])pair=0;if(!crops[crop])crop=0;
 function reframe(x=crops[crop][1],y=crops[crop][2]){
  const z=crops[crop][3],lim=t=>Math.min(1-.5/z,Math.max(.5/z,t));
  $('renders').querySelectorAll('img').forEach(img=>img.style.transform='translate('+(50-100*z*lim(x))+'%,'+(50-100*z*lim(y))+'%) scale('+z+')')
 }
 function setCrop(i,update=true){
  crop=i;
  tabs('zooms',crops.map(row=>row[0]),i,j=>setCrop(j));reframe();
  if(update){q.set('crop',crop);syncUrl()}
 }
 function select(i,update=true){
  pair=i;const [,ks,g,note]=trials[i];
  tabs('pairs',trials.map(t=>t[0]),pair,j=>select(j));
  $('renders').replaceChildren();
  ks.forEach(k=>{
   const [b,a,, ,e]=stats[k],card=document.createElement('div'),[title]=names[k];
   const image=k==='A'?'original':k.replace('lab/','');
   card.innerHTML='<h3>'+title+'</h3><figure><img width="1024" height="1024" loading="lazy" alt="'+title+'，犰狳正面完整网格渲染" src="./lab/'+image+'.png"></figure><div class="renderStats"><span>原件 RMS <b>'+pct(a)+'</b></span><span>边界边 <b>'+fmt(e)+'</b></span><span>'+(b?fmt(b)+' B':k==='A'||k==='B'||k==='lab/vae0'?'参考网格':'仅诊断')+'</span></div>';
   $('renders').append(card);
   const f=card.querySelector('figure');
   f.onpointermove=event=>{if(crop===0)return;const r=f.getBoundingClientRect();reframe((event.clientX-r.left)/r.width,(event.clientY-r.top)/r.height)};
   f.onpointerleave=()=>reframe()
  });
  $('readout').textContent=note;$('rotateGroup').onclick=()=>go(0,g);
  setCrop(crop,false);if(update){q.set('pair',pair);syncUrl()}
 }
 function go(m,g){openGroup(m,g);location.hash='bench';$('bench').scrollIntoView()}
 document.querySelectorAll('[data-open]').forEach(b=>b.onclick=()=>go(...b.dataset.open.split(',').map(Number)));
 select(pair,false);
}
