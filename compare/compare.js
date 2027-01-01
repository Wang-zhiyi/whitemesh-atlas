(() => {
  'use strict';
  const rows = [
    {"key":"wu","ds":[119972,0.114363595477866],"dr":[116055,0.033079690566819045],"rnd":[99806,0.16536075274995582],"l3":[1240974,0.03357575622873665],"fixed":[1231591,0.03357575622873665],"dr3":[1206009,0.00355415650364341]},
    {"key":"arm","ds":[94539,0.0576159840611053],"dr":[91398,0.0067059590962675756],"rnd":[81660,0.10159148291820377],"l3":[660828,0.00582412193251424],"fixed":[662554,0.00582412193251424],"dr3":[355891,0.0008329352260781536]},
    {"key":"dragon","ds":[85847,0.11432722883891241],"dr":[82886,0.009618382790138229],"rnd":[78458,0.181037005030695],"l3":[460453,0.02551517511991822],"fixed":[457903,0.02551517511991822],"dr3":[440919,0.0031943564305969975]},
    {"key":"knot","ds":[103504,0.087087035025037],"dr":[102221,0.012217215893932399],"rnd":[88795,0.1344734211537947],"l3":[872519,0.01404236395938045],"fixed":[867017,0.01404236395938045],"dr3":[843953,0.0018104758245293094]}
  ];
  const names = {wu:'悟空',arm:'犰狳',dragon:'亚洲龙主壳',knot:'浮雕三叶结'};
  const modes = {
    draco: {
      pair:['ds','dr'],labels:['V3 + DS','QEM + Draco'],
      answer:'同一字节上限，四件几何误差均高于 Draco',
      context:'M029 · 解码端从粗网格重绘条件图，补齐邻格，不传额外校正数据。每件用 V3 的包长给 Draco 设上限。',
      explain:'这是最接近视频博客的一组对照。我们比较同预算下的几何误差，博客比较同感知距离下的码率。四个测试点还不能说明更低码率时谁更好。'
    },
    predict: {
      pair:['ds','rnd'],labels:['V3 + DS','V3 + 固定随机'],
      answer:'选噪让四件白模的几何误差降低了 30.8% 至 43.3%',
      context:'M030 · 固定粗网格、模型、相机和初始种子，比较校正前的生成结果。DS 组多传了噪声索引，两组包长不同。',
      explain:'随机组也使用 V3。该对照衡量选择噪声带来的额外精度，不能单独证明选噪能节省码率。'
    },
    cost: {
      pair:['l3','fixed'],labels:['DS + L3','固定随机 + L3'],
      answer:'校正到相同量化场后，只有犰狳省下了字节',
      context:'M030 · 两组恢复完全相同的 L3 量化几何，均允许与原件有差异。条形显示 DS 相对固定随机的整包增减，旁边列出完整包长。',
      explain:'犰狳少用 1,726 B，其余三件合计多用 17,435 B。四件从 3,219,065 B 增至 3,234,774 B。每付出 1 bit 选噪开销，平均省回 0.715 bit。'
    }
  };
  const $ = id => document.getElementById(id);
  const fmt = n => n.toLocaleString('en-US')+' B';
  const buttons = [...document.querySelectorAll('[data-mode]')];
  const selected = () => Object.hasOwn(modes,location.hash.slice(1)) ? location.hash.slice(1) : '';
  function render(mode) {
    const {pair:[a,b],labels,answer,context,explain} = modes[mode];
    const cost = mode==='cost';
    const max = Math.max(...rows.map(r=>cost?Math.abs(r[a][0]-r[b][0]):Math.max(r[a][1],r[b][1])));
    buttons.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.mode===mode)));
    $('answer').textContent=answer;
    $('context').textContent=context;
    $('explain').textContent=explain;
    $('legend').innerHTML=cost?'<span>整包增加</span><span>整包减少</span><em>条长按差额绝对值</em>':
      '<span>'+labels[0]+'</span><span>'+labels[1]+'</span><em>几何 RMS ↓　/　整包字节</em>';
    $('plot').innerHTML=rows.map(r=>{
      const delta=r[a][0]-r[b][0];
      const line=(v,i,label,size)=>'<div class="line"><div class="track"><div class="bar c'+i+'" style="width:'+(v/max*100)+'%"></div></div><b>'+label+'</b><em>'+size+'</em></div>';
      const bars=cost ? line(Math.abs(delta),delta>0?0:1,(delta>0?'+':'−')+fmt(Math.abs(delta)),
        'DS '+fmt(r[a][0])+'　随机 '+fmt(r[b][0])):
        [a,b].map((k,i)=>line(r[k][1],i,r[k][1].toFixed(6)+'%',fmt(r[k][0]))).join('');
      return '<div class="metric'+(cost?' diff':'')+'"><strong>'+names[r.key]+'</strong><div>'+bars+'</div></div>';
    }).join('');
  }
  function follow(){
    const mode=selected();
    render(mode||'draco');
    if(mode)$('tests').scrollIntoView();
  }
  buttons.forEach(el=>el.onclick=()=>{
    history.replaceState(null,'','#'+el.dataset.mode);
    render(el.dataset.mode);
  });
  window.addEventListener('hashchange',follow);
  $('share').onclick=async()=>{
    try{
      await navigator.clipboard.writeText(location.href);
      $('share').textContent='已复制';
      setTimeout(()=>$('share').textContent='复制链接',1800);
    }catch{window.prompt('复制当前链接',location.href)}
  };
  follow();
})();
