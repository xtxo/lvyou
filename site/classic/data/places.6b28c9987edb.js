// Coordinates are city centres, not camera positions. Each scene has a small preview
// and a full-size WebP. See data/credits.js for the original photographers and terms.
window.PLACES_DATA = [
  {
    id:'cn-guilin-01', slug:'guilin', city:'桂林', name:'Guilin', country:'中国', area:'广西', lat:25.27, lon:110.29,
    summary:'江水拐过一道弯，山就多了一重。', tags:['喀斯特','山水','竹筏','广西'],
    scenes:[
      ['阳朔','沿着左岸的石堤往远处看，几条船泊在山脚。水里还藏着一道倒过来的山脊。'],
      ['漓江','一队小船经过浅滩，绕向右岸的石壁。再往前，江水会从哪两座山之间穿过去？']
    ]
  },{
    id:'global-tokyo-01', slug:'tokyo', city:'东京', name:'Tokyo', country:'日本', area:'关东', lat:35.68, lon:139.69,
    summary:'从涩谷的霓虹，走到浅草的一盏红灯。', tags:['亚洲','街头','夜景','城市街景','日本','霓虹','十字路口','雷门'],
    scenes:[
      ['涩谷','从高处望向十字路口，灯箱把街道映成蓝绿色。低头看，人群正在斑马线上交错。'],
      ['浅草寺','雷门正中悬着一盏大红灯笼。视线越过门下的人群，还能看到仲见世商店街的灯火。']
    ]
  },{
    id:'global-paris-01', slug:'paris', city:'巴黎', name:'Paris', country:'法国', area:'法兰西岛', lat:48.86, lon:2.35,
    summary:'在蒙帕纳斯高处，等铁塔旁的日落。', tags:['法国','欧洲','日落','黄昏','夕阳','城市风光'],
    scenes:[
      ['埃菲尔铁塔','从蒙帕纳斯大厦望出去，夕阳染红了屋顶。铁塔背后，远处的高楼已经淡成了剪影。'],
      ['塞纳河','河道斜穿巴黎东南部。一座座桥把两岸连起来，右岸的铁路线在高处看起来像一把折扇。']
    ]
  },{
    id:'cn-xian-01', slug:'xian', city:'西安', name:"Xi'an", country:'中国', area:'陕西', lat:34.26, lon:108.94,
    summary:'城墙还留着白昼的颜色，大雁塔下已亮灯。', tags:['古都夜景','长安','大雁塔','城楼','陕西','历史'],
    scenes:[
      ['大唐不夜城','一圈又一圈的灯架在长街上排开。透过中间的圆框，还能看见远处的灯火。'],
      ['西安城墙','青砖从树梢上方露出来，沿着城垣望过去，两座城楼的翘角一前一后。']
    ]
  },{
    id:'global-sydney-01', slug:'sydney', city:'悉尼', name:'Sydney', country:'澳大利亚', area:'新南威尔士州', lat:-33.87, lon:151.21,
    summary:'白天追着浪跑，入夜回港湾看灯。', tags:['大洋洲','澳洲','冲浪','海滩','海边','沙滩','夜景','海港大桥'],
    scenes:[
      ['邦迪海滩','沿着弧形海岸线，从蓝绿色的浪尖看到白沙上的人群。再往上，是一排排朝海的房子。'],
      ['悉尼海港大桥','从环形码头望向对岸，海港大桥弯成一道光。船过之后，灯影被水面揉成了碎金。']
    ]
  },{
    id:'cn-nanning-01', slug:'nanning', city:'南宁', name:'Nanning', country:'中国', area:'广西', lat:22.82, lon:108.32,
    summary:'从青秀山的树荫里，走进挂满灯笼的老街。', tags:['绿城','广西','城市风光','观音禅寺','历史街区','老城'],
    scenes:[
      ['青秀山','观音禅寺前，树影落在两边，蓝天从圆形重檐上方露出来。'],
      ['三街两巷','门楼下挂着一串串红黄灯笼。往上看，灰瓦屋檐后面探出一片浓绿的树冠。']
    ]
  },{
    id:'global-rio-01', slug:'rio', city:'里约', name:'Rio', country:'巴西', area:'里约热内卢', lat:-22.91, lon:-43.17,
    summary:'太阳翻过山脊，海湾一点点亮起来。', tags:['南美洲','里约热内卢','面包山','日出','沙滩','海滩','海边','Rio de Janeiro'],
    scenes:[
      ['糖面包山','从蒂茹卡山林的高处看日出，海湾里露出一座圆顶的山，山脚下停满了小船。'],
      ['科帕卡巴纳海滩','白沙在楼群和大西洋之间画出一道弧。顺着海滩走到视线尽头，就又遇见了山。']
    ]
  },{
    id:'cn-zhangjiajie-01', slug:'zhangjiajie', city:'张家界', name:'Zhangjiajie', country:'中国', area:'湖南', lat:29.12, lon:110.48,
    summary:'等山谷里的雾，慢慢露出一片石林。', tags:['湖南','武陵源','天门山','峰林','自然','山水','森林','云雾'],
    scenes:[
      ['天子山','从天子山向武陵源的峰林望去，近处的树木清清楚楚，远处只剩下一排排淡青色的山影。'],
      ['天门洞','目光顺着石阶往上爬。两面峭壁越靠越近，直到山体中央，忽然透出一块亮白的天。']
    ]
  },{
    id:'global-new-york-01', slug:'new-york', city:'纽约', name:'New York', country:'美国', area:'纽约州', lat:40.71, lon:-74.01,
    summary:'穿过桥上的钢索，去高楼之间找一片森林。', tags:['北美洲','曼哈顿','公园','城市风光','天际线','大桥','NYC'],
    scenes:[
      ['布鲁克林大桥','站在东河的布鲁克林一侧。视线穿过大桥垂下来的细索，对岸就是曼哈顿下城。'],
      ['中央公园','从空中俯看，树冠在城市中间拼出一块长方形。高楼的影子一直伸到了公园里。']
    ]
  },{
    id:'global-cape-town-01', slug:'cape-town', city:'开普敦', name:'Cape Town', country:'南非', area:'西开普省', lat:-33.92, lon:18.42,
    summary:'在云海上看日出，到彩色的街角散步。', tags:['非洲','日出','彩色','南非','云海','波卡普','马来区'],
    scenes:[
      ['桌山','从狮头山回看，桌山平平的山顶浮在云海上。太阳刚升起来，云层的边缘镶着金色。'],
      ['波卡普街区','一路数过去，红、橙、黄、绿，房子一栋接着一栋。白色的窗框把这些颜色衬得更亮。']
    ]
  }
].map(p => ({
  ...p, region:p.country==='中国'?'china':'global', title:'网上'+p.city,
  spot:p.scenes.map(s=>s[0]).join(' · '), image:'./images/'+p.slug+'-1-sm.webp'
}));
