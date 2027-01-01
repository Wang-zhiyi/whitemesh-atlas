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
// M027 shares only the already public, reduced preview geometry with the standalone page.
const wuIndex=models.length,wuData={"wukong/v/wu-source":[["原始白模","Ultra3D · 025 号样例"],[null,null,null,1726940,0,379]],"wukong/v/wu-vae":[["VAE 往返","1024³ · 仅编解码"],[null,0.005790099665445844,0.022533788459967966,9043426,131481,110331]],"wukong/v/wu-q0":[["四图基础","32 步 · 无残差"],[2294665,0.03208746052402081,0.10118587458805246,8994350,174299,149489]],"wukong/v/wu-q8":[["四图加残差","8 位 · 未纠错"],[2715508,0.0057959811443019935,0.022502583657444755,9043166,131319,109921]],"wukong/v/wu-q4":[["四图低 4 位","预测辅助 · 未纠错"],[2540565,0.007503299123119262,0.02671838706382442,9057438,146300,127534]],"wukong/v/wu-q6":[["直编 6 位","潜变量 · 未纠错"],[372650,0.006370724692297444,0.0239408252450971,9048452,137122,116989]],"wukong/v/wu-q9":[["直编 8 位","潜变量 · 未纠错"],[442748,0.005831073564975982,0.022501763104915244,9044148,131613,110907]],"wukong/v/wu-f8":[["四图完整方案","8 位残差 + 连接纠错"],[2964238,0.004125122319828146,0.012935631223002108,8991860,0,17]],"wukong/v/wu-f9":[["直编加纠错","8 位潜变量 + 连接纠错"],[693330,0.004137129795927937,0.012985392357751334,8991860,0,17]],"wukong/v/wu-f4":[["低 4 位纠错","四图 · 低位与连接"],[2895249,0.004872731892132697,0.014625108484681642,8991860,0,17]],"wukong/v/wu-f0":[["无残差纠错","四图 · 仅纠正连接"],[3254710,0.010683217439699813,0.02913253742943052,8991860,0,17]]};
for(const [k,[label]] of Object.entries(wuData))names[k]=label;
const wuPanels=[
 ['结果总览',['source','vae','f8','f9'],'76.61%','直编加纠错的整包比四图完整方案小 76.61%','整包从 2,964,238 B 降到 693,330 B。两者 RMS 分别为 0.004125% 和 0.004137%。若已知条件图，扣掉条件块后只差 3,067 B。两者仍各有 17 条非流形边。'],
 ['四图预测',['q0','q4','q8','f8'],'0.004125%','先补潜变量信息，再纠正网格连接','四图预测不加残差时 RMS 为 0.032087%。8 位残差将它降至 0.005796%，仍有 131,319 条边界边。分层纠错和格内限位后边界边为 0，尚未证明完全水密。'],
 ['残差开销',['f0','f4','f8','f9'],'+290,472 B','去掉残差，四图方案的整包反而变大','前三栏固定四图条件，分别不发残差、传低四位和传八位残差。去掉残差节省 420,843 B，纠错与封装却多用 711,315 B。第四栏直编不需要条件图。'],
 ['潜变量直编',['vae','q6','q9','f9'],'693,330 B','直编也需要额外的连接信息','6 位与 8 位直编都不传条件图。8 位直编从 442,748 B 增至 693,330 B 后，边界边从 131,613 条降到 0。VAE 往返是精度参照，没有独立码包。']
].map(([label,keys,...rest])=>[label,keys.map(tag=>'wukong/v/wu-'+tag),...rest]);
models.push(['悟空',31082448,wuPanels]);
const v3Data={"wukong/v/wu-v3-a":[["V3 · Turbo-DDCM","无残差 · 补洞前"],[642519,0.12896286581587293,0.45680021744865473,8292823,2709,0]],"wukong/v/wu-v3-b":[["V3 · DS-DDCM","无残差 · 补洞前"],[642453,0.11274394252129444,0.39709831480103813,8388891,1825,0]],"wukong/v/wu-v3-c":[["V3 · Turbo + 残差","8 位距离场残差 · 补洞前"],[18443992,0.03427192850829089,0.2547749393129411,7701191,153193,0]],"wukong/v/wu-v3-d":[["V3 · DS + 残差","8 位距离场残差 · 补洞前"],[18053668,0.034273021231357066,0.25479658871872707,7701537,153213,0]],"v3/arm-v3-a":[["V3 · Turbo-DDCM","无残差 · 补洞前"],[452645,0.06545247980200372,0.20252757986507863,4766981,759,0]],"v3/arm-v3-b":[["V3 · DS-DDCM","无残差 · 补洞前"],[452624,0.058253063979001096,0.17248118961044492,4717098,720,0]],"v3/arm-v3-c":[["V3 · Turbo + 残差","8 位距离场残差 · 补洞前"],[9354358,0.007282608249052828,0.02508065738448104,4605949,34559,0]],"v3/arm-v3-d":[["V3 · DS + 残差","8 位距离场残差 · 补洞前"],[9228066,0.0072837684593034,0.025076353510519317,4606263,34581,0]],"v3/dragon-v3-a":[["V3 · Turbo-DDCM","无残差 · 补洞前"],[351475,0.13654612997923957,0.4338269161169505,2767224,1314,0]],"v3/dragon-v3-b":[["V3 · DS-DDCM","无残差 · 补洞前"],[351451,0.11953305174500277,0.3840223369512297,2725702,880,0]],"v3/dragon-v3-c":[["V3 · Turbo + 残差","8 位距离场残差 · 补洞前"],[6224968,0.031137511810091258,0.2268881374703086,2582051,41337,0]],"v3/dragon-v3-d":[["V3 · DS + 残差","8 位距离场残差 · 补洞前"],[6056852,0.031139015937056386,0.22688822209990755,2582051,41239,0]],"v3/knot-v3-a":[["V3 · Turbo-DDCM","无残差 · 补洞前"],[546157,0.1027828987835646,0.27890958167980406,5624661,1791,0]],"v3/knot-v3-b":[["V3 · DS-DDCM","无残差 · 补洞前"],[546107,0.08089040175202694,0.2290685130470608,5704054,3250,0]],"v3/knot-v3-c":[["V3 · Turbo + 残差","8 位距离场残差 · 补洞前"],[13042391,0.013205796769466784,0.10055757219831618,5724726,93578,0]],"v3/knot-v3-d":[["V3 · DS + 残差","8 位距离场残差 · 补洞前"],[12455348,0.013206698318212723,0.10055046642633525,5725236,93630,0]]};
Object.assign(wuData,v3Data);
for(const [k,[label]] of Object.entries(v3Data))names[k]=label;
for(const [i,g] of [[4,["V3 两种选码",["wukong/v/wu-v3-a","wukong/v/wu-v3-b","wukong/v/wu-v3-c","wukong/v/wu-v3-d"],"M028","悟空 · 相同索引预算下，Turbo 与 DS 的 RMS 分别为 0.128963% 和 0.112744%","加入 8 位残差后分别为 0.034272% 和 0.034273%。四栏均显示自动补洞前的结果。整包包含粗网格和条件图。"]],[0,["V3 两种选码",["v3/arm-v3-a","v3/arm-v3-b","v3/arm-v3-c","v3/arm-v3-d"],"M028","犰狳 · 相同索引预算下，Turbo 与 DS 的 RMS 分别为 0.065452% 和 0.058253%","加入 8 位残差后分别为 0.007283% 和 0.007284%。四栏均显示自动补洞前的结果。整包包含粗网格和条件图。"]],[2,["V3 两种选码",["v3/dragon-v3-a","v3/dragon-v3-b","v3/dragon-v3-c","v3/dragon-v3-d"],"M028","亚洲龙主壳 · 相同索引预算下，Turbo 与 DS 的 RMS 分别为 0.136546% 和 0.119533%","加入 8 位残差后分别为 0.031138% 和 0.031139%。四栏均显示自动补洞前的结果。整包包含粗网格和条件图。"]],[3,["V3 两种选码",["v3/knot-v3-a","v3/knot-v3-b","v3/knot-v3-c","v3/knot-v3-d"],"M028","浮雕三叶结 · 相同索引预算下，Turbo 与 DS 的 RMS 分别为 0.102783% 和 0.080890%","加入 8 位残差后分别为 0.013206% 和 0.013207%。四栏均显示自动补洞前的结果。整包包含粗网格和条件图。"]]])models[i][2].push(g);
const m32Data={"wukong/v/wu-m032-raw":[["V3 + Turbo-DDCM","共享正面图 · 无残差"],[14616,7.020886821620127,30.94431741534324,6017413,1363,0]],"wukong/v/wu-m032-draco":[["Draco · 共享图预算","上限 14,616 B"],[13097,0.16538615295905046,0.5143069737976408,4972,450,0]],"wukong/v/wu-m032-full":[["Draco · 含图预算","上限 535,633 B"],[400141,0.013496910985905513,0.04760367678621729,241298,1164,0]]};
Object.assign(wuData,m32Data);
for(const [k,[label]] of Object.entries(m32Data))names[k]=label;
const m32Panel=wuPanels.length;
wuPanels.push(['不传粗网格',['wukong/v/wu-source',...Object.keys(m32Data)],'M032','正面五官清晰，背面几何仍有偏差','V3 共享正面图时传 14,616 B，连图共 535,633 B。两栏 Draco 分别按这两个上限编码。转到背面看棍子、手臂和底座。']);
const m33Data={"wukong/v/wu-m033-off":[["关闭 DDCM","各级随机噪声"],[19,7.810291572502499,31.768430165951667,5265185,477,0]],"wukong/v/wu-m033-initial":[["仅初始网格选噪","VecShape · 48 次"],[2455,6.859844573717457,30.42533138423335,4833291,501,0]],"wukong/v/wu-m033-coarse":[["初始＋粗级选噪","再加 V3 粗级 · 14 次"],[6008,6.893775957188291,30.378887845810077,4918837,439,0]],"wukong/v/wu-m033-all":[["全阶段选噪","初始、粗级、细级"],[20218,6.939387632887573,30.438582523253142,5183011,1181,0]],"wukong/v/wu-m033-native":[["旧流程关闭选噪","M032 · 仅细级随机"],[19,7.033601066324868,30.90888774103341,5988852,570,0]]};
Object.assign(wuData,m33Data);
for(const [k,[label]] of Object.entries(m33Data))names[k]=label;
const m33Panel=wuPanels.length;
const m33Keys=tags=>tags.map(tag=>'wukong/v/wu-'+tag);
wuPanels.push(['M033 选噪对照',m33Keys(['source','m033-off','m033-initial','m033-all']),'M033','仅初始网格选噪的 RMS 最低','从背面比较肩甲、金箍棒和底座。关闭 DDCM 仍加随机噪声，19 B 全为包头。三组都用同一张正面图。']);
wuPanels.push(['逐级选噪',m33Keys(['m033-off','m033-initial','m033-coarse','m033-all']),'M033','加上粗级与细级，多传 17,763 B','固定已选的前段编号，依次打开下一阶段。仅初始网格选噪的 RMS 为 6.85984%，全阶段为 6.93939%。']);
const m34Data={"wukong/v/wu-m034-rough":[["粗网格直出","5 万面 · Draco"],[99806,0.04534105663638329,0.1483177209297387,50000,976,0]],"wukong/v/wu-m034-random":[["V3 · 随机噪声","粗网格 + 17 B 包头"],[99823,0.1631731142885114,0.5511988063575447,7851933,435,0]],"wukong/v/wu-m034-turbo":[["V3 · 两级选噪","Turbo-DDCM · 无残差"],[128954,0.07505652841339701,0.2549822879517405,7956855,1499,0]],"wukong/v/wu-m034-draco":[["减面 + Draco","上限 128,954 B"],[113914,0.042583454420904984,0.14267281726560743,57938,1024,0]]};
Object.assign(wuData,m34Data);
for(const [k,[label]] of Object.entries(m34Data))names[k]=label;
const m34Panel=wuPanels.length;
wuPanels.push(['M034 粗网格',m33Keys(['source','m034-rough','m034-random','m034-turbo']),'M034','粗网格保住了轮廓，发束与甲纹明显变钝','两端从粗网格重画正面图。选噪组 RMS 比随机组低 54%，仍高于粗网格直出。请对照完整网格的局部特写判断细节。']);
wuPanels.push(['M034 与 Draco',m33Keys(['source','m034-rough','m034-draco','m034-turbo']),'M034','相同字节上限下，Draco 的整体 RMS 更低','两级选噪用 128,954 B，减面加 Draco 用 113,914 B。旋转看轮廓，完整网格特写看纹饰。']);
const m35Data={"wukong/v/wu-m035-a":[["A · 256 随机","条件图 10,642 B"],[26129,0.06870725832843319,0.2355743204750018,8085020,190,0]],"wukong/v/wu-m035-xa":[["Draco · A 预算","减面 · 9 位量化"],[26129,0.07617930373339957,0.24052447136244923,22802,762,0]],"wukong/v/wu-m035-b":[["B · 256 选噪","条件图 10,642 B"],[50286,0.03311641456825672,0.11163559667436451,8230487,191,0]],"wukong/v/wu-m035-xb":[["Draco · B 预算","减面 · 9 位量化"],[50150,0.0500982042127539,0.15512879111133648,51272,976,0]],"wukong/v/wu-m035-c":[["C · 512 选噪","条件图 26,592 B"],[66236,0.03363062131130652,0.10736316430888312,8431247,269,0]],"wukong/v/wu-m035-xc":[["Draco · C 预算","减面 · 9 位量化"],[66033,0.04062335235859244,0.1193963514527389,71046,1074,0]],"wukong/v/wu-m035-e":[["E · 无图随机","占据投影 · 图像 0 B"],[15487,0.07067378521523159,0.2513801338155866,7967744,282,0]],"wukong/v/wu-m035-xe":[["Draco · E 预算","减面 · 8 位量化"],[15461,0.10244150196019026,0.31278336451298505,14776,766,0]],"wukong/v/wu-m035-f":[["F · 无图选噪","占据投影 · 图像 0 B"],[39644,0.03511920017125873,0.12173218741574325,8132895,321,0]],"wukong/v/wu-m035-xf":[["Draco · F 预算","减面 · 9 位量化"],[39574,0.05992485793804718,0.19082513578933533,37176,932,0]],"wukong/v/wu-m035-g":[["G · 前六步","占据投影 · 图像 0 B"],[25840,0.041920806973563894,0.14069145039959274,8132006,468,0]],"wukong/v/wu-m035-xg":[["Draco · G / H 预算","减面 · 8 位量化"],[25765,0.0765527021324813,0.22043862539052075,27592,894,0]],"wukong/v/wu-m035-h":[["H · 后六步","占据投影 · 图像 0 B"],[25840,0.06653939646132831,0.24018450443618147,7974240,206,0]]}, m35Gallery=[{"title":"B 与 Draco","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-a","title":"A · 256 随机","note":"26,129 B · 0.06871%"},{"key":"wu-m035-b","title":"B · 256 选噪","note":"50,286 B · 0.03312%"},{"key":"wu-m035-xb","title":"Draco · B 预算","note":"50,150 B · 0.05010%"}],"desc":"B 的实际码包为 50,286 B，比该档 Draco 多 136 B。A 为相同条件、不选噪的对照。"},{"title":"A 与 Draco","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-xa","title":"Draco · A 预算","note":"26,129 B · 0.07618%"},{"key":"wu-m035-a","title":"A · 256 随机","note":"26,129 B · 0.06871%"},{"key":"wu-m035-b","title":"B · 256 选噪","note":"50,286 B · 0.03312%"}],"desc":"Draco 配对的是 A 的 26,129 B。请转到背面查看盔甲和棒身。"},{"title":"C 与 Draco","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-b","title":"B · 256 选噪","note":"50,286 B · 0.03312%"},{"key":"wu-m035-c","title":"C · 512 选噪","note":"66,236 B · 0.03363%"},{"key":"wu-m035-xc","title":"Draco · C 预算","note":"66,033 B · 0.04062%"}],"desc":"C 多用 15,950 B，整体 RMS 略升、P99 略降。Draco 取 C 的预算。"},{"title":"F 与 Draco","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-e","title":"E · 无图随机","note":"15,487 B · 0.07067%"},{"key":"wu-m035-f","title":"F · 无图选噪","note":"39,644 B · 0.03512%"},{"key":"wu-m035-xf","title":"Draco · F 预算","note":"39,574 B · 0.05992%"}],"desc":"E 和 F 都从活跃块投影生成条件图，F 多传了选噪索引。Draco 取 F 的预算。"},{"title":"E 与 Draco","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-xe","title":"Draco · E 预算","note":"15,461 B · 0.10244%"},{"key":"wu-m035-e","title":"E · 无图随机","note":"15,487 B · 0.07067%"},{"key":"wu-m035-a","title":"A · 256 随机","note":"26,129 B · 0.06871%"}],"desc":"E 使用随机噪声，条件图由投影得到。A 另传一张 256 图。Draco 对应 E 的预算。"},{"title":"前后六步","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-g","title":"G · 前六步","note":"25,840 B · 0.04192%"},{"key":"wu-m035-h","title":"H · 后六步","note":"25,840 B · 0.06654%"},{"key":"wu-m035-xg","title":"Draco · G / H 预算","note":"25,765 B · 0.07655%"}],"desc":"G 选第 1 至 6 步，H 选第 9 至 14 步，其余注噪点使用相同种子的随机噪声。"},{"title":"图像开销","keys":[{"key":"wu-source","title":"原始白模","note":"几何参照"},{"key":"wu-m035-f","title":"F · 无图选噪","note":"39,644 B · 0.03512%"},{"key":"wu-m035-b","title":"B · 256 选噪","note":"50,286 B · 0.03312%"},{"key":"wu-m035-c","title":"C · 512 选噪","note":"66,236 B · 0.03363%"}],"desc":"依次比较占据投影、256 和 512 的条件图，三者的索引均为 24,157 B。"}], m35Panel=wuPanels.length;
Object.assign(wuData,m35Data);
for(const [k,[label]] of Object.entries(m35Data))names[k]=label;
wuPanels.push(...[["B 与 Draco",["wukong/v/wu-source","wukong/v/wu-m035-a","wukong/v/wu-m035-b","wukong/v/wu-m035-xb"],"M035","256 图选噪和相同预算下的 Draco","B 的实际码包为 50,286 B，比该档 Draco 多 136 B。A 为相同条件、不选噪的对照。"],["A 与 Draco",["wukong/v/wu-source","wukong/v/wu-m035-xa","wukong/v/wu-m035-a","wukong/v/wu-m035-b"],"M035","同一张 256 图，增加选噪花费 24,157 B","Draco 配对的是 A 的 26,129 B。请转到背面查看盔甲和棒身。"],["C 与 Draco",["wukong/v/wu-source","wukong/v/wu-m035-b","wukong/v/wu-m035-c","wukong/v/wu-m035-xc"],"M035","条件图从 256 增至 512","C 多用 15,950 B，整体 RMS 略升、P99 略降。Draco 取 C 的预算。"],["F 与 Draco",["wukong/v/wu-source","wukong/v/wu-m035-e","wukong/v/wu-m035-f","wukong/v/wu-m035-xf"],"M035","只传空间占据与选噪信息","E 和 F 都从活跃块投影生成条件图，F 多传了选噪索引。Draco 取 F 的预算。"],["E 与 Draco",["wukong/v/wu-source","wukong/v/wu-m035-xe","wukong/v/wu-m035-e","wukong/v/wu-m035-a"],"M035","只靠表面块坐标能生成什么","E 使用随机噪声，条件图由投影得到。A 另传一张 256 图。Draco 对应 E 的预算。"],["前后六步",["wukong/v/wu-source","wukong/v/wu-m035-g","wukong/v/wu-m035-h","wukong/v/wu-m035-xg"],"M035","同为 25,840 B，比较选噪时机","G 选第 1 至 6 步，H 选第 9 至 14 步，其余注噪点使用相同种子的随机噪声。"],["图像开销",["wukong/v/wu-source","wukong/v/wu-m035-f","wukong/v/wu-m035-b","wukong/v/wu-m035-c"],"M035","固定 14 次选噪，比较条件图","依次比较占据投影、256 和 512 的条件图，三者的索引均为 24,157 B。"]]);
const wuAngles=[['head','头冠与毛发'],['armor','肩甲'],['180','正面'],['45','斜侧'],['0','背面']];
function render35(n,a){
 const group35=m35Gallery[n], view=wuAngles[a][0];
 tabs('m35sets',m35Gallery.map(x=>x.title),n,i=>render35(i,a));
 tabs('m35angles',wuAngles.map(x=>x[1]),a,i=>render35(n,i));
 $('m35go').href='?model=4&group='+(m35Panel+n)+'&wuView='+view+'#deck';
 $('m35desc').textContent=group35.desc+' 点图可看全尺寸渲染。';
 Array.from($('m35cards').children).forEach((card,i)=>{
  const model=group35.keys[i], img=card.querySelector('img');
  card.querySelector('b').textContent=model.title;
  card.querySelector('small').textContent=model.note;
  card.href='wukong/v/'+model.key+'-'+view+'.webp';
  img.src=card.href;img.alt=model.title+' · '+wuAngles[a][1];
 });
}
function render34(angle){
 const [key,caption]=wuAngles[angle];
 tabs('m34angles',wuAngles.map(x=>x[1]),angle,i=>{
   q.set('detail34',wuAngles[i][0]);syncUrl();render34(i);
 });
 for(const card of $('m34cards').children){
   const url='./wukong/v/'+card.dataset.model+'-'+key+'.webp';
   const img=card.querySelector('img');
   card.href=url;img.src=url;img.alt=card.querySelector('b').textContent+' · '+caption;
 }
 $('m34pair').href='./wukong/?a=wu-m034-rough&b=wu-m034-turbo&view='+key+'#tabs';
}
function renderWu(panel,angle){
 const [label,keys]=wuPanels[panel], [key,view]=wuAngles[angle];
 tabs('wuPanels',wuPanels.map(x=>x[0]),panel,i=>{openGroup(wuIndex,i)});
 tabs('wuAngles',wuAngles.map(x=>x[1]),angle,i=>{
   q.set('wuView',wuAngles[i][0]);syncUrl();renderWu(panel,i)
 });
 $('wuRotate').href='?model='+wuIndex+'&group='+panel+'&wuView='+key+'#bench';
 $('wuRotate').onclick=e=>{
   if(e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
   e.preventDefault();openGroup(wuIndex,panel);location.hash='bench';$('bench').scrollIntoView()
 };
 $('wuPair').href='./wukong/?a='+keys[2].split('/').pop()+'&b='+keys[3].split('/').pop()+'&view='+key;
 if(panel===m32Panel)$('wuPair').href='./wukong/?a=wu-source&b=wu-m032-raw&view='+key;
 $('wuPair').textContent=panel===m32Panel?'原件与 V3 同步放大 ↗':'后两栏同步放大 ↗';
 $('wuGallery').innerHTML=keys.map(k=>{
    const src='./'+k+'-'+key+'.webp', name=names[k][0], [bytes,rms]=wuData[k][1];
    return '<a href="'+src+'" target="_blank" rel="noopener"><b>'+name+'</b><img loading="lazy" alt="'+name+' · '+view+'" width="1024" height="1024" src="'+src+'"><span>'+(k==='wukong/v/wu-m032-raw'?'共享图 14,616 B':Object.hasOwn(m33Data,k)?'共享图 '+fmt(bytes)+' B':bytes?fmt(bytes)+' B':'参考网格')+' · RMS '+pct(rms)+'</span></a>'
 }).join('');
 $('wuFinding').textContent=wuPanels[panel][3]+'。'+wuPanels[panel][4];
}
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
if(!models[model])model=0;if(q.get('v3')==='1'&&model!==1){group=models[model][2].findIndex(g=>g[2]==='M028');q.delete('v3')}if(!models[model][2][group])group=0;
claw=model===0&&group===2&&q.get("hand")==="1";
render35(0,0);
render34(Math.max(0,wuAngles.findIndex(v=>v[0]===q.get('detail34'))));
const cells=[],cache=new Map();
function draw(){if(!frame)frame=requestAnimationFrame(()=>{frame=0;for(const c of cells)if(c.ready&&!c.el.hidden)c.device.draw()})}
function setSpin(b){if(b===spin)return;spin=b;$('spin').setAttribute('aria-pressed',b);$('spin').lastElementChild.textContent=b?'暂停旋转':'自动旋转';if(b){let t=performance.now();requestAnimationFrame(function tick(n){if(!spin)return;yaw+=Math.min(75,n-t)*.00055;t=n;draw();requestAnimationFrame(tick)})}}
function reset(){setSpin(false);pan=[0,0];zoom=1;const back=model===wuIndex&&group>=m33Panel&&group<m34Panel;yaw=model===wuIndex&&!back?Math.PI:0;pitch=0;$('view').selectedIndex=back?1:0;draw()}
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
 const isWu=model===wuIndex;
 if(isWu||!$('wuGallery').innerHTML)renderWu(isWu?group:0,Math.max(0,wuAngles.findIndex(x=>x[0]===(q.get('wuView')||(isWu&&group>=m33Panel&&group<m34Panel?'0':'head')))));
 $('wuJump').hidden=!isWu;
 const direct=isWu&&group===m32Panel;
 const stageStudy=isWu&&group>=m33Panel;
 const meshStudy=isWu&&group>=m34Panel;
 $('deck').classList.toggle('m33',stageStudy);
 $('more33').onclick=()=>{
   const expanded=$('deck').classList.toggle('expanded');
   $('more33').setAttribute('aria-expanded',expanded);
   $('more33').textContent=expanded?'收起更多指标 ↑':'展开全部指标 ↓';
 };
 $('bench').querySelector('h1').textContent=stageStudy?'悟空 · DDCM 选噪对比':'三维白模压缩对比';
 $('bench').querySelector('.intro p').textContent=stageStudy?'拖动任一模型同步旋转。先看背甲和棍子，再切到正面。':'旋转任一模型，观察四栏的轮廓、表面细节与开边。';
 cells.forEach((c,i)=>c.el.classList.toggle('accent',i===(direct?1:3)));
 $('wuJump').href=direct?'./wukong/?a=wu-source&b=wu-m032-raw&view=spin':'#wukong';
 $('wuJump').textContent=direct?'原件与 V3 双栏旋转 ↗':'查看悟空全模细节与数据 ↓';
 if(isWu&&group>=m35Panel){
   $('bench').querySelector('h1').textContent='悟空 · 只生成最后一级';
   $('bench').querySelector('.intro p').textContent='拖动任一栏同步旋转。切换到完整网格特写，看毛发、肩甲和背部。';
   $('wuJump').href='#m035';
   $('wuJump').textContent='对照字节与误差 ↓';
   render35(group-m35Panel,Math.max(0,wuAngles.findIndex(x=>x[0]===q.get('wuView'))));
 }else if(meshStudy){
   $('bench').querySelector('h1').textContent='悟空 · 从粗网格到两级选噪';
   $('bench').querySelector('.intro p').textContent='拖动同步旋转看轮廓。毛发、五官和肩甲请看下方的完整网格特写。';
   $('wuJump').href='#m034';
   $('wuJump').textContent='放大看毛发与肩甲 ↓';
 }else if(stageStudy){
   $('wuJump').href='./wukong/?a=wu-m033-initial&b=wu-m033-all&view=spin#tabs';
   $('wuJump').textContent='初始与全阶段双栏旋转 ↗';
 }
 tabs('models',models.map(m=>m[0]),model,i=>openGroup(i,vaeMode?(family[i]??0):(i===0?2:0)));
 renderVae(vaeGroups[model]!=null?model:0,family||finalGroups);
 const primary=[finalGroups[model],fieldGroups[model],vaeGroups[model]].filter(i=>i!==undefined);
 const order=model===0?[groups.length-1,...primary,2]:[...primary,...groups.map((_,i)=>i).filter(i=>!primary.includes(i))];
 tabs('groups',order.map(i=>groups[i][0]),order.indexOf(group),i=>openGroup(model,order[i]));
 const more=$('more');more.hidden=model!==0;
 more.replaceChildren(new Option('更多实验',''));more.firstChild.disabled=true;
 if(model===0){groups.forEach(([label],i)=>{if(!order.includes(i))more.add(new Option(label,i))});more.value=!order.includes(group)?group:''}
 more.onchange=()=>openGroup(0,Number(more.value));
 $('hand').hidden=model!==0||group!==2;$('hand').textContent=claw?'返回全身':'指爪原面';$('hand').setAttribute('aria-pressed',claw);
 $('hand').onclick=()=>openGroup(0,2,!claw);
 $('caption').textContent=isWu?'悟空旋转预览已减面，P99 取双向较大值。下方可看完整网格渲染。':claw?'指爪保留局部原面，裁剪边缘不计入全模指标。':'旋转预览经过简化，测量使用完整网格。';
 $('key').textContent=key;$('finding').textContent=title;$('detail').textContent=note;
 await Promise.all(keys.map(async(k,i)=>{
 const c=cells[i],f=c.find,[b,a,v,n,e,h]=stats[k];
 c.ready=false;c.canvas.style.visibility='hidden';f('.loading').textContent='正在载入网格…';
 f('h3').textContent=names[k][0];f('small').textContent=names[k][1];c.canvas.setAttribute('aria-label',names[k].join(' ')+'，用方向键旋转');
 const values=[b?fmt(b)+' B':'—',b?(model===2?'≈ ':'')+(size/b).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+'×':'—',pct(a),pct(v),fmt(n),fmt(e),fmt(h)];
 if(isWu||v3Data[k]){
   const shared=k==='wukong/v/wu-m032-raw'||Object.hasOwn(m33Data,k);
   if(shared)values[1]=fmt(b+521017)+' B';
   f('.stats').innerHTML=[shared?'已有图':'实际码流',shared?'含图共':'压缩比','原件 RMS','双向 P99','全模面数','边界边','非流形边'].map((label,j)=>'<div class="row"><span>'+label+'</span><b>'+values[j]+'</b></div>').join('');
 }else if(vaeMode){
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
$('view').onchange=()=>{setSpin(false);[yaw,pitch]=[[0,0],[Math.PI,0],[Math.PI/2,0],[0,Math.PI/2]][$('view').selectedIndex];if(model===wuIndex&&$('view').selectedIndex!==3)yaw+=Math.PI;draw()};
$('spin').onclick=()=>setSpin(!spin);$('shade').onchange=draw;$('reset').onclick=reset;
$('plus').onclick=()=>scale(1.3);$('minus').onclick=()=>scale(1/1.3);
$('share').onclick=async()=>{const url=location.href;try{await navigator.clipboard.writeText(url);$('share').lastElementChild.textContent='已复制';setTimeout(()=>$('share').lastElementChild.textContent='复制链接',1700)}catch{window.prompt('复制当前对比链接',url)}};
window.addEventListener('resize',draw);window.addEventListener('keydown',e=>{if(e.key==='Escape')focus(-1)});
const ready=Promise.all(['./metrics.json','./lab/data.json'].map(path=>fetch(path).then(r=>r.json()))).then(([data,lab])=>{stats={...data,...lab.stats};for(const [k,[,measure]] of Object.entries(wuData))stats[k]=measure;for(const key of Object.keys(VAE_REPORT.rows))stats[key]=[];initStudy(lab);renderVae(vaeGroups[model]==null?0:model);for(let i=0;i<4;i++)cells.push(cell(i));return show()}).catch(()=>{$('detail').textContent='初始化失败，请刷新或换用新版浏览器。'});
if(location.hash==='#deck')ready.then(()=>{
 if(model===wuIndex&&group>=m33Panel)requestAnimationFrame(()=>$('deck').scrollIntoView({behavior:'instant',block:'start'}));
});
if(location.hash==='#m034')ready.then(()=>{
 if(location.hash==='#m034')requestAnimationFrame(()=>$('m034').scrollIntoView({behavior:'instant',block:'start'}));
});
if(location.hash==='#m035')ready.then(()=>{
 if(location.hash==='#m035')requestAnimationFrame(()=>$('m035').scrollIntoView({behavior:'instant',block:'start'}));
});
