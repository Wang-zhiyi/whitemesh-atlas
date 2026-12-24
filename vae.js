'use strict';
const vaeSet={0:'arm',2:'dragon',3:'knot'};
const vaeTitles=['原始白模','TRELLIS.2','混元 3D 2.1','TripoSG'];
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
  list[i][2].push(['VAE 横评',ids,sample.key,sample.title,sample.note]);
 }
 return groups
}
function renderVae(i){
 const name=vaeSet[i], report=VAE_REPORT.samples[name], rows=VAE_REPORT.rows;
 $('vaeSummary').textContent=VAE_REPORT.summary;
 $('vOrbit').href='?model='+i+'&group='+vaeGroups[i]+'#bench';
 tabs('specimens',[models[0][0],models[2][0],models[3][0]],[0,2,3].indexOf(i),j=>{
  const ix=[0,2,3][j];openGroup(ix,vaeGroups[ix]);
 });
 function crop(j){
  const opts=vCrops[name], [,x,y,z]=opts[j];
  tabs('vCrop',opts.map(s=>s[0]),j,crop);
  const left=Math.min(0,Math.max(1-z,.5-x*z)),top=Math.min(0,Math.max(1-z,.5-y*z));
  $('vGallery').innerHTML=vaeKeys(i).map((k,n)=>
   '<a href="./'+k+'.webp" target="_blank" rel="noopener"><b>'+vaeTitles[n]+'</b><span><img loading="lazy" src="./'+k+'.webp" alt="'+models[i][0]+' · '+vaeTitles[n]+' · 未减面渲染" style="width:'+100*z+'%;left:'+100*left+'%;top:'+100*top+'%"></span></a>'
  ).join('');
 }
 crop(0);
 $('vRead').textContent=report.detail;
 const tags=['trellis','hy-256','hy-512','tripo-256','tripo-512'];
 $('vRows').innerHTML=tags.map((k,j)=>{
  const r=rows['vae/'+name+'-'+k],title=['TRELLIS.2 · 1024³','混元 2.1 · 256³','混元 2.1 · 512³','TripoSG · 256³','TripoSG · 512³'][j];
  return '<tr><td>'+[title,pct(r.rms),pct(r.p99),fmt(r.boundary),fmt(r.nonmanifold),fmt(r.shells),fmt(r.zero),fmt(r.faces)].join('</td><td>')+'</td></tr>';
 }).join('');
}
