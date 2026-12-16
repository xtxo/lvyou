// Hand-painted enamel above the post office display, not an overlay.
// The three punched brass seals mirror only this browser's souvenir collection.
import {watchSound,setSoundEnabled,isSoundEnabled} from '../assets/scene-sound.js?v=1';
export function buildPostSign(T,scene){
  const root=new T.Group();root.name='往返邮局 · 环岛集章牌';root.position.set(4.17,1.87,-2.59);scene.add(root);
  const board=document.createElement('canvas');board.width=1200;board.height=520;
  const ctx=board.getContext('2d'),map=new T.CanvasTexture(board);
  map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  const wood=new T.MeshStandardMaterial({color:'#553522',roughness:.9});
  const brass=new T.MeshStandardMaterial({color:'#dfb978',metalness:.35,roughness:.6});
  function fit(g,m,x,y,z){const o=new T.Mesh(g,m);o.position.set(x,y,z);root.add(o);return o;}
  fit(new T.BoxGeometry(3.17,1.42,.14),wood,0,0,0);
  fit(new T.BoxGeometry(3.11,1.36,.08),brass,0,0,.048);
  const face=fit(new T.PlaneGeometry(3.04,1.318),new T.MeshBasicMaterial({map,toneMapped:false}),0,0,.091);
  for(const s of [-1,1]){
    fit(new T.BoxGeometry(.064,.54,.09),brass,s*1.21,.74,-.134);
    fit(new T.BoxGeometry(.22,.102,.304),wood,s*1.21,.96,-.108);
  }
  const ink='#ffefd3',gold='#efc27f',jade='#163f3e',mint='#8ce1c4',coral='#dd6e43';
  function text(x,y,phrase,size,color,weight=700){
    ctx.font=weight+' '+size+'px "Songti SC","Noto Serif CJK SC","Microsoft YaHei",serif';
    ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;ctx.fillText(phrase,x,y);
  }
  function line(points,color,width=4,fill=false){
    ctx.beginPath();
    for(let i=0;i<points.length;i+=2)ctx.lineTo(points[i],points[i+1]);
    if(fill){ctx.closePath();ctx.fillStyle=color;ctx.fill();}
    else{ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke();}
  }
  function ring(x,y,r,color,w,fill){
    ctx.beginPath();ctx.arc(x,y,r,0,2*Math.PI);
    if(fill){ctx.fillStyle=fill;ctx.fill();}
    ctx.strokeStyle=color;ctx.lineWidth=w;ctx.stroke();
  }
  const ids=['post','tide','echo'];
  let lastKey=null;
  function paint(state={}){
    const key=ids.map(id=>state[id]?1:0).join('');
    if(lastKey===key)return;
    lastKey=key;
    const wash=ctx.createLinearGradient(0,0,0,board.height);
    wash.addColorStop(0,'#285951');wash.addColorStop(1,'#123432');
    ctx.fillStyle=wash;ctx.fillRect(0,0,board.width,board.height);
    ctx.strokeStyle='#c5a968';ctx.lineWidth=3;
    ctx.strokeRect(15,15,1170,490);
    for(const x of [31,1169])for(const y of [31,489])ring(x,y,7,gold,2,'#b88652');
    ctx.lineJoin='round';ctx.lineCap='round';
    text(600,75,key==='111'?'三枚印章已齐 · 可以印明信片了':'集齐三枚印章 · 在这里印明信片',56,ink);
    for(const x of [206,600,994]){
      const index=x===206?0:x===600?1:2,known=key[index]==='1';
      const hue=[gold,mint,'#ffaf80'][index];
      ctx.save();ctx.translate(x,247);
      if(index<2){ctx.setLineDash([9,14]);line([119,0,265,0],'#bbac83',5);ctx.setLineDash([]);}
      ring(0,0,93,known?hue:'#71978a',5,known?'#2a5a4c':'#254b44');
      ring(0,0,81,known?hue:'#5b8074',2);
      if(index===0){
        line([-68,-4,-27,-38,0,-27,25,-38,65,-4,0,24],ink,0,true);
        line([-68,-4,0,12,66,-4,32,35,-33,35],gold,0,true);
        line([-46,-9,-5,-47,27,-10],ink,0,true);
        line([-45,-9,-6,-49,0,11],jade,4);
      }else if(index===1){
        line([-54,0,-25,-45,22,-53,54,-10,40,29,-4,54,-47,30],mint,0,true);
        line([-54,0,-25,-45,22,-53,4,-15],ink,0,true);
        line([-54,0,4,-15,-4,54,-47,30],'#52ae9f',0,true);
        line([4,-15,54,-10,40,29,-4,54],'#399486',0,true);
        line([-18,-2,4,-15,21,-10],ink,3);
      }else{
        ring(0,-48,10,gold,8);ring(0,34,13,coral,2,gold);
        ctx.beginPath();ctx.moveTo(-50,28);ctx.quadraticCurveTo(-34,12,-33,-12);
        ctx.bezierCurveTo(-31,-55,31,-55,33,-12);ctx.quadraticCurveTo(34,12,50,28);
        ctx.closePath();ctx.fillStyle=gold;ctx.fill();
        line([-47,18,47,18],'#b3713c',7);
        line([-19,-9,-17,-19,-11,-26],ink,7);
      }
      if(known){ring(68,63,30,ink,4,'#ac3a22');line([53,64,65,74,84,52],ink,7);}
      text(0,140,['往返邮局','收潮亭','回声塔'][index],51,ink);
      text(0,201,['放纸船','看潮汐计','敲钟望海'][index],42,hue,600);
      ctx.restore();
    }
    map.needsUpdate=true;
  }
  paint();
  function hit(ray){
    const uv=ray.intersectObject(face,false)[0]?.uv;
    return uv?ids[Math.min(2,Math.floor(uv.x*3))]:null;
  }
  return {hit,paint};
}

// Short original bronze partials, never started on page load. A muted browser
// still sees the physical bell move without creating or resuming audio.
export function bellChime(button){
  let audio,bus,last=-Infinity;
  const voices=new Set();
  function silence(){
    for(const node of voices){try{node.stop();}catch{}}
    voices.clear();
  }
  watchSound(enabled=>{
    if(!enabled)silence();
    button.setAttribute('aria-pressed',String(enabled));
    button.setAttribute('aria-label',enabled?'关闭音效':'开启音效');
    button.title=button.getAttribute('aria-label');
  });
  button.onclick=()=>setSoundEnabled(!isSoundEnabled());
  document.addEventListener('visibilitychange',()=>{if(document.hidden)silence()});
  window.addEventListener('pagehide',silence);
  // A brief paper-on-water pluck, sea glass and the two brass lens clicks
  // all use this same mute-aware bus. Never start sound by merely visiting.
  const sounds={
    boat:[[524,.21,.34],[784,.096,.39,.082],[1048,.045,.22,.155]],
    tide:[[988,.152,.51],[1318,.091,.54,.09],[1976,.065,.28]],
    scope:[[343,.17,.075],[490,.091,.085,.073]],
    bell:[[346,.42,2.56],[691,.23,1.73],[834,.13,1.19],[1413,.073,.73],[2299,.047,.43]]
  };
  return function play(kind='bell'){
    if(!isSoundEnabled()||document.hidden||performance.now()-last<260)return;
    last=performance.now();
    const Audio=window.AudioContext||window.webkitAudioContext;
    if(!Audio)return;
    try{
      if(!audio){audio=new Audio();bus=audio.createGain();bus.gain.value=.27;bus.connect(audio.destination);}
      if(audio.state==='suspended')audio.resume().catch(()=>{});
      const now=audio.currentTime;
      for(const [hz,vol,duration,lag=0] of sounds[kind]){
        const start=now+lag;
        const osc=audio.createOscillator(),gain=audio.createGain();
        osc.frequency.value=hz;
        gain.gain.setValueAtTime(.0001,start);
        gain.gain.exponentialRampToValueAtTime(vol,start+.012);
        gain.gain.exponentialRampToValueAtTime(.0001,start+duration);
        osc.connect(gain);gain.connect(bus);
        osc.onended=()=>{voices.delete(osc);osc.disconnect();gain.disconnect()};
        voices.add(osc);osc.start(start);osc.stop(start+duration+.05);
      }
    }catch{/* Keep visual play usable when Web Audio isn't available. */}
  };
}
