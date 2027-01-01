(() => {
  'use strict';
  const root=document.getElementById('noise');
  if(!root)return;
  const data=[
    {"id":"wu","coarse_B":99806,"magnitudes_B":797126,"common_header_B":20,"random_sign_B":334639,"ds_sign_B":323856,"indices_B":20097,"ds_header_B":69,"random_total_B":1231591,"ds_total_B":1240974,"delta_B":9383,"random_uncorrected_RMS_pct":0.16536075274995582,"ds_uncorrected_RMS_pct":0.114363595477866},
    {"id":"arm","coarse_B":81660,"magnitudes_B":402861,"common_header_B":20,"random_sign_B":178013,"ds_sign_B":163408,"indices_B":12810,"ds_header_B":69,"random_total_B":662554,"ds_total_B":660828,"delta_B":-1726,"random_uncorrected_RMS_pct":0.10159148291820377,"ds_uncorrected_RMS_pct":0.0576159840611053},
    {"id":"dragon","coarse_B":78458,"magnitudes_B":268181,"common_header_B":20,"random_sign_B":111244,"ds_sign_B":106405,"indices_B":7320,"ds_header_B":69,"random_total_B":457903,"ds_total_B":460453,"delta_B":2550,"random_uncorrected_RMS_pct":0.181037005030695,"ds_uncorrected_RMS_pct":0.11432722883891241},
    {"id":"knot","coarse_B":88795,"magnitudes_B":538374,"common_header_B":20,"random_sign_B":239828,"ds_sign_B":230621,"indices_B":14640,"ds_header_B":69,"random_total_B":867017,"ds_total_B":872519,"delta_B":5502,"random_uncorrected_RMS_pct":0.1344734211537947,"ds_uncorrected_RMS_pct":0.087087035025037}
  ];
  const get=id=>document.getElementById('nc-'+id);
  const text=(id,value)=>{get(id).textContent=value};
  const models=[...root.querySelectorAll('[data-nc]')],units=[...root.querySelectorAll('[data-unit]')];
  let key='all',unit=1;
  const number=x=>(x*unit).toLocaleString('en-US');
  const price=x=>number(x)+(unit===1?' B':' bit');
  const hash=()=> '#noise'+(key==='all'?'':'-'+key)+(unit===8?'-bits':'');
  const names=Object.fromEntries(models.map(b=>[b.dataset.nc,b.textContent]));
  for(const k of Object.keys(names)) for(const bits of [false,true]){
    if(k==='all'&&!bits)continue;
    const anchor=document.createElement('span');
    anchor.id='noise'+(k==='all'?'':'-'+k)+(bits?'-bits':'');
    anchor.className='nc-anchor';root.prepend(anchor);
  }
  function draw(updateURL=false){
    const rows=key==='all'?data:data.filter(r=>r.id===key);
    const sum=k=>rows.reduce((n,r)=>n+r[k],0);
    const cost=sum('indices_B')+sum('ds_header_B'),save=sum('random_sign_B')-sum('ds_sign_B');
    const random=sum('random_total_B'),ds=sum('ds_total_B'),delta=ds-random,win=delta<0;
    const scale=Math.max(cost,save);
    const items=[
      ['粗网格',sum('coarse_B'),sum('coarse_B')],
      ['距离幅值',sum('magnitudes_B'),sum('magnitudes_B')],
      ['共同包头',sum('common_header_B'),sum('common_header_B')],
      ['内外符号',sum('random_sign_B'),sum('ds_sign_B')],
      ['噪声索引',0,sum('indices_B')],
      ['额外包头',0,sum('ds_header_B')]
    ];
    if(cost-save!==delta||items.reduce((s,r)=>s+r[1],0)!==random||items.reduce((s,r)=>s+r[2],0)!==ds)
      throw Error('包长校验未通过');
    models.forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.nc===key)));
    units.forEach(b=>b.setAttribute('aria-pressed',String(Number(b.dataset.unit)===unit)));
    root.dataset.win=String(win);
    text('name',names[key]);text('fee',price(cost));text('save',price(save));
    get('spend').style.width=100*cost/scale+'%';get('earn').style.width=100*save/scale+'%';
    text('parts','索引 '+price(sum('indices_B'))+' ＋ 额外包头 '+price(sum('ds_header_B')));
    text('symbols','内外符号码流从 '+price(sum('random_sign_B'))+' 减至 '+price(sum('ds_sign_B')));
    text('rule','选噪每付出 1 bit，校正就省下 '+(save/cost).toFixed(3)+' bit。'+(win?'超过 1 bit，整包缩小。':'低于 1 bit，整包变大。'));
    text('label',names[key]+' · DS 相对固定随机');
    text('rate',(win?'−':'+')+(100*Math.abs(delta)/random).toFixed(2)+'%');
    text('net',(win?'少 ':'多 ')+price(Math.abs(delta)));
    text('eq',number(cost)+' − '+number(save)+' = '+(win?'−':'+')+price(Math.abs(delta)));
    text('random',price(random));text('ds',price(ds));
    text('conclusion',key==='all'?'四件中只有犰狳的整包缩小。点上方「犰狳」看差别。':win?
      '犰狳是四件里唯一省下字节的白模。':'若其他项不变，校正还要再省 '+price(delta)+' 才能持平。');
    const rr=rows[0];
    const improvement=r=>(1-r.ds_uncorrected_RMS_pct/r.random_uncorrected_RMS_pct)*100;
    const reductions=rows.map(improvement);
    text('rms',key==='all'?'校正前，DS 让四件的几何 RMS 误差分别降低了 '+Math.min(...reductions).toFixed(1)+'% 至 '+Math.max(...reductions).toFixed(1)+'%。校正后，两组恢复相同的量化距离场，比较的是实际包长。':
      names[key]+'校正前，几何 RMS 从 '+rr.random_uncorrected_RMS_pct.toFixed(6)+'% 降到 '+rr.ds_uncorrected_RMS_pct.toFixed(6)+'%，下降 '+improvement(rr).toFixed(2)+'%。校正后两组重建一致。RMS 以原件包围盒对角线为单位。');
    const tbody=get('breakdown');tbody.replaceChildren();
    for(const [label,r,d] of [...items,['总包长',random,ds]]){
      const tr=document.createElement('tr');
      for(const val of [label,price(r),price(d),r===d?'0':(d>r?'+':'−')+price(Math.abs(d-r))]){
        const td=document.createElement('td');td.textContent=val;tr.append(td);
      }
      tbody.append(tr);
    }
    if(updateURL)history.replaceState(history.state,'',hash());
  }
  function applyHash(){
    const m=/^#noise(?:-(wu|arm|dragon|knot))?(-bits)?$/.exec(location.hash);
    if(m){key=m[1]||'all';unit=m[2]?8:1}
    draw();
    return !!m;
  }
  models.forEach(b=>b.onclick=()=>{key=b.dataset.nc;draw(true)});
  units.forEach(b=>b.onclick=()=>{unit=Number(b.dataset.unit);draw(true)});
  get('copy').onclick=async()=>{
    const url=new URL(location.href);url.search='';url.hash=hash();
    try{await navigator.clipboard.writeText(url.href);text('copy','已复制');setTimeout(()=>text('copy','复制本组链接'),1600)}
    catch{window.prompt('复制本组链接',url.href)}
  };
  window.addEventListener('hashchange',applyHash);
  if(applyHash()){
    let moved=false;
    for(const e of ['wheel','touchstart','pointerdown','keydown'])window.addEventListener(e,()=>{moved=true},{once:true,passive:true});
    window.addEventListener('DOMContentLoaded',async()=>{
      if(typeof ready!=='undefined'){try{await ready}catch{}}
      if(!moved&&location.hash===hash())root.scrollIntoView({behavior:'instant'});
    },{once:true});
  }
})();
