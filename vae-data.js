const VAE_REPORT={
 "summary": "三件原件分别经过三套 VAE 编解码流程。TRELLIS.2 在三件上的表面距离都最小，也都有大量开边。混元和 TripoSG 的 12 份重建都没有边界边和非流形边，只有 TripoSG 在两档分辨率下都保持单壳。还没有一套方案同时保住最高精度和原件拓扑。",
 "samples": {
  "arm": {
   "key": "5 个壳",
   "title": "犰狳的分离碎片明显拉高了整模误差",
   "note": "放大双腿之间的区域。混元 512³ 多出 4 个小壳。TripoSG 只有一个壳，指爪等局部细节仍需看原图。",
   "detail": "混元 512³ 的 4 个小壳共 6,608 面。整模 RMS 为 0.278897%，单独测最大壳为 0.027435%。TripoSG 整模 RMS 更低，但 P99 更高，说明两者的误差分布不同。"
  },
  "dragon": {
   "key": "2 → −6",
   "title": "亚洲龙没有开边，仍可能出现新的贯通孔",
   "note": "TripoSG 512³ 的欧拉示性数从原件的 2 变成 −6。表面仍是单壳，连接方式已经改变。",
   "detail": "欧拉示性数等于顶点数减边数再加面数。亚洲龙原件为 2，TripoSG 的 256³ 和 512³ 分别为 −2 和 −6。两档都是闭合单壳，但拓扑与原件不同。混元 512³ 有两个壳，单看最大壳 RMS 为 0.036001%。"
  },
  "knot": {
   "key": "0.002791%",
   "title": "三叶结上，TRELLIS.2 离原件最近，但开边最多",
   "note": "对比绳身浮雕与内侧凹槽。混元 512³ 的整模误差低于 TripoSG，同时多出一个分离壳。",
   "detail": "三叶结原件有一个贯通孔，欧拉示性数为 0。TripoSG 保持了单壳和这一数值，512³ 仍有 14 个零面积面。混元 512³ 整模 RMS 为 0.061770%，只测最大壳为 0.045035%。"
  }
 },
 "rows": {
  "vae/arm-source": {
   "rms": null,
   "p99": null,
   "faces": 345944,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 0
  },
  "vae/arm-trellis": {
   "rms": 0.0032573622092669408,
   "p99": 0.010969278417807923,
   "faces": 4992754,
   "boundary": 36233,
   "nonmanifold": 30584,
   "shells": null,
   "zero": 0
  },
  "vae/arm-hy-256": {
   "rms": 0.2648013925036494,
   "p99": 0.09103974323785373,
   "faces": 305448,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 5,
   "zero": 6
  },
  "vae/arm-hy-512": {
   "rms": 0.2788972513630015,
   "p99": 0.0925380601468469,
   "faces": 1223724,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 5,
   "zero": 26
  },
  "vae/arm-tripo-256": {
   "rms": 0.06503374751021501,
   "p99": 0.21972510995530098,
   "faces": 299308,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 4
  },
  "vae/arm-tripo-512": {
   "rms": 0.0648369706917105,
   "p99": 0.21882157638433963,
   "faces": 1198144,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 16
  },
  "vae/dragon-source": {
   "rms": null,
   "p99": null,
   "faces": 7218906,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 0
  },
  "vae/dragon-trellis": {
   "rms": 0.006599901571587193,
   "p99": 0.022099308358749466,
   "faces": 2934098,
   "boundary": 40134,
   "nonmanifold": 31266,
   "shells": null,
   "zero": 0
  },
  "vae/dragon-hy-256": {
   "rms": 0.12712772562980867,
   "p99": 0.13941013025337018,
   "faces": 174232,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 2,
   "zero": 6
  },
  "vae/dragon-hy-512": {
   "rms": 0.14341820121635085,
   "p99": 0.12689070157518773,
   "faces": 702188,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 2,
   "zero": 12
  },
  "vae/dragon-tripo-256": {
   "rms": 0.08349667704678772,
   "p99": 0.34301799826411644,
   "faces": 169042,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 0
  },
  "vae/dragon-tripo-512": {
   "rms": 0.08205324162195597,
   "p99": 0.33752613691559624,
   "faces": 680172,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 4
  },
  "vae/knot-source": {
   "rms": null,
   "p99": null,
   "faces": 1179648,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 0
  },
  "vae/knot-trellis": {
   "rms": 0.002790669311604719,
   "p99": 0.00831428156592238,
   "faces": 6369942,
   "boundary": 56902,
   "nonmanifold": 28798,
   "shells": null,
   "zero": 0
  },
  "vae/knot-hy-256": {
   "rms": 0.06445251368423445,
   "p99": 0.13266409760003414,
   "faces": 374792,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 2,
   "zero": 8
  },
  "vae/knot-hy-512": {
   "rms": 0.0617696972416083,
   "p99": 0.12820180983740911,
   "faces": 1509608,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 2,
   "zero": 14
  },
  "vae/knot-tripo-256": {
   "rms": 0.11473314293364682,
   "p99": 0.3643987208726442,
   "faces": 356472,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 2
  },
  "vae/knot-tripo-512": {
   "rms": 0.11484559213321807,
   "p99": 0.3648105374957791,
   "faces": 1429012,
   "boundary": 0,
   "nonmanifold": 0,
   "shells": 1,
   "zero": 14
  }
 }
};
