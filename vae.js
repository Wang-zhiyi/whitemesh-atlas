'use strict';
const vaeSet={0:'arm',2:'dragon',3:'knot'};
const finalGroups={},fieldGroups={};
const fieldSeries=['source','input','ds','zero','sign'];
const fieldTitles=['原始白模','输入距离场','默认 · 0.2','等值面 · 0','内部符号 · 0'];
Object.assign(VAE_REPORT.rows,EXT26.rows);
const vaeTitles=['原始白模','TRELLIS.2¹','混元 3D 2.1','TripoSG'];
const vaeSeries=['source','trellis','hy-512','tripo-512'];
const vaeKeys=i=>vaeSeries.map(t=>'vae/'+vaeSet[i]+'-'+t);
const vCrops={
 arm:[['完整视图',.5,.5,1],['指爪',.19,.23,4],['头部',.50,.19,4],['双腿之间',.54,.81,4]],
 dragon:[['完整视图',.5,.5,1],['左侧细节',.23,.5,3],['中部',.5,.5,3],['右侧细节',.76,.5,3]],
 knot:[['完整视图',.5,.5,1],['左侧纹理',.27,.5,3],['中部',.5,.5,3],['右侧纹理',.74,.5,3]]
};
function registerVae(list,labels){
 const groups={};
 for(const [i,key] of Object.entries(vaeSet)){
  const sample=VAE_REPORT.samples[key],ids=vaeKeys(i);
  ids.forEach((id,j)=>labels[id]=[vaeTitles[j],['完整原件 · 水密输入','FDG · 1024³','等值面 · 512³','等值面 · 512³'][j]]);
  groups[i]=list[i][2].length;
  list[i][2].push(['混元与 TripoSG',ids,sample.key,sample.title,sample.note]);
  const meta=EXT26.samples[key],all=fieldSeries.map(t=>'vae/'+key+'-'+t);
  all.slice(1).forEach((id,j)=>labels[id]=[['输入距离场','Direct3D-S2','等值面阈值 0','内部符号推断'][j],['跳过 VAE · 512³','512³ · 阈值 0.2','同一解码场 · 512³','阈值 0 · 仅诊断'][j]]);
  finalGroups[i]=list[i][2].length;
  list[i][2].push(['VAE 总览',[ids[0],ids[1],all[2],all[4]],meta.key,meta.title,meta.note]);
  fieldGroups[i]=list[i][2].length;
  list[i][2].push(['S2 提面对照',[all[1],all[2],all[3],all[4]],meta.change,'固定同一份解码结果，改变提面规则',meta.detail]);
 }
 return groups
}
function renderVae(i,family=finalGroups){
 const name=vaeSet[i], report=EXT26.samples[name], rows=VAE_REPORT.rows;
 const field=family===fieldGroups;
 const titles=field?fieldTitles:['原始白模','TRELLIS.2 / Pixal3D','混元 3D 2.1','TripoSG','Direct3D-S2'];
 const keys=field?fieldSeries.map(t=>'vae/'+name+'-'+t):[...vaeKeys(i),'vae/'+name+'-ds'];
 tabs('vaeMode',['五个项目横评','S2 提面实验'],field?1:0,j=>openGroup(i,(j?fieldGroups:finalGroups)[i]));
 $('vaeSummary').textContent=EXT26.summary;
 $('vOrbit').href='?model='+i+'&group='+family[i]+'#bench';
 tabs('specimens',[models[0][0],models[2][0],models[3][0]],[0,2,3].indexOf(i),j=>{
  const ix=[0,2,3][j];openGroup(ix,family[ix]);
 });
 function crop(j){
  const opts=vCrops[name], [,x,y,z]=opts[j];
  tabs('vCrop',opts.map(s=>s[0]),j,crop);
  const left=Math.min(0,Math.max(1-z,.5-x*z)),top=Math.min(0,Math.max(1-z,.5-y*z));
  $('vGallery').innerHTML=keys.map((k,n)=>
   '<a href="./'+k+'.webp" target="_blank" rel="noopener"><b>'+titles[n]+'</b><span><img loading="lazy" src="./'+k+'.webp" alt="'+models[i][0]+' · '+titles[n]+' · 未减面渲染" style="width:'+100*z+'%;left:'+100*left+'%;top:'+100*top+'%"></span></a>'
  ).join('');
 }
 crop(0);
 $('vRead').textContent=field?report.detail:report.note+' '+VAE_REPORT.samples[name].detail;
 const cuts=EXT26.cuts[name];
 $('cuts26').innerHTML=['input','ds','zero','sign'].map((tag,j)=>
  '<div><b>'+['输入距离场','默认外部 · 0.2','默认外部 · 0','推断内外 · 0'][j]+'</b><svg viewBox="0 0 512 512" role="img" aria-label="'+models[i][0]+' 剖面 '+tag+'"><path stroke="'+['#4d6078','#bf521c','#bf521c','#046b60'][j]+'" fill="none" stroke-width="2.6" stroke-linecap="round" d="'+cuts[tag]+'"/></svg></div>'
 ).join('');
 const tags=field?['input','ds','zero','sign02','sign']:['trellis','hy-256','hy-512','tripo-256','tripo-512','ds','sign'];
 $('vRows').innerHTML=tags.map((k,j)=>{
  const r=rows['vae/'+name+'-'+k],title=(field?['输入 SDF · 0','默认外部 · 0.2','默认外部 · 0','推断内外 · 0.2','推断内外 · 0']:['TRELLIS.2 / Pixal3D¹ · 1024³','混元 2.1 · 256³','混元 2.1 · 512³','TripoSG · 256³','TripoSG · 512³','Direct3D-S2 · 默认 512³','S2 · 推断内外 + 阈值 0'])[j];
  return '<tr><td>'+[title,pct(r.rms),pct(r.p99),fmt(r.boundary),fmt(r.nonmanifold),fmt(r.shells),fmt(r.zero),fmt(r.faces)].join('</td><td>')+'</td></tr>';
 }).join('');
}
