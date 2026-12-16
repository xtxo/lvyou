(() => {
  const globe=document.getElementById('globe');
  // One source of truth for card links, pin labels and the "random stop" route.
  const places=Array.from(document.querySelectorAll('.card[data-place]'),link=>{
    const data=link.dataset;
    return {
      id:data.place, city:link.querySelector('h3').textContent, url:link.getAttribute('href'),
      lat:Number(data.lat), lon:Number(data.lon), side:Number(data.side), row:Number(data.row), era:data.era
    };
  });
  const count=document.querySelector('.nav-dest small');
  if(count)count.textContent=String(document.querySelectorAll('#destinations .card[data-place]').length).padStart(2,'0');
  function visit(i){
    const p=places[i],url=p?.url||'./world/';
    if(typeof window.lvTravel==='function')window.lvTravel(url,p?.city||'网上旅游');
    else location.assign(url);
  }
  try{
    window.createTravelGlobe(globe,places,visit);
  }catch{
    globe.classList.add('no-texture');
    document.getElementById('dragHint').textContent='点击地球进入世界';
    globe.onclick=()=>visit();
  }

  // Paint the distant mountains and star field once per viewport change, not per frame.
  const sky=document.getElementById('sky'),ctx=sky.getContext('2d');
  if(!ctx)return;
  let paintedSize;
  function paint(){
    const w=sky.clientWidth,h=sky.clientHeight,scale=Math.min(1.65,devicePixelRatio,2450/w);
    const key=w+"/"+h+"/"+scale; if(!w||!h||key===paintedSize)return; paintedSize=key;
    sky.width=Math.round(w*scale);sky.height=Math.round(h*scale);ctx.scale(scale,scale);
    let seed=5179;
    const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296};
    for(let i=0;i<w*h/2100;i++){
      const x=rand()*w,y=rand()*h*.82,r=.25+rand()**3*1.11;
      ctx.globalAlpha=.2+rand()*.65;ctx.fillStyle=i%6?'#c9e4ff':'#fff8cf';
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
      if(i%17===0){
        ctx.globalAlpha*=.54;ctx.fillRect(x-.3,y-4,.6,8);ctx.fillRect(x-3.5,y-.35,7,.7);
      }
    }
    ctx.globalAlpha=1;
    const compact=w<=790, sunset=(compact?.1:.42)*w;
    const mist=ctx.createRadialGradient(sunset,.81*h,2,sunset,.81*h,h*.36);
    mist.addColorStop(0,'#ffd19476');mist.addColorStop(.37,'#8fbace3b');mist.addColorStop(1,'#7bb9f400');
    ctx.fillStyle=mist;ctx.fillRect(0,0,w,h);
    const levels=['#487093','#2a5279','#183c60','#0c2643','#06142b'];
    // Fractal paper-cut silhouettes. Every layer has its own skyline and atmospheric haze.
    for(let l=0;l<levels.length;l++){
      const peaks=new Float32Array(w+1),amplitude=(compact?.085:.096)*h;
      let amp=amplitude,span=172+l*71;
      for(let oct=0;oct<8&&span>=2;oct++,span*=.47,amp*=.55){
        let start=rand(),end=rand(),pos=rand()*span;
        for(let x=0;x<=w;x++){
          if(pos>=span){pos-=span;start=end;end=rand()}
          peaks[x]+=amp*(start+(end-start)*pos/span-.48);pos++;
        }
      }
      const horizon=.797*h+l*.046*h;
      const range=ctx.createLinearGradient(0,horizon-amplitude,0,horizon+amplitude);
      range.addColorStop(0,levels[l]);range.addColorStop(1,l<3?'#5484a1':'#132d4b');
      ctx.fillStyle=range;
      ctx.beginPath();ctx.moveTo(0,h);
      for(let x=0;x<=w;x++){
        const k=x/w, shoulder=Math.max(0,Math.cos((k-.4)*12));
        const fade=.32;
        const delta=(.5-Math.abs(.5-k))*h*fade;
        const y=horizon-.073*h+delta+peaks[x]-(!compact?shoulder:0)*.081*h;
        ctx.lineTo(x,y);
      }
      ctx.lineTo(w,h);ctx.closePath();ctx.fill();
    }
    if(!compact){
      // A tiny lit pavilion on the middle ridge hints at the Song river town.
      const floor=.89*h;
      ctx.save();ctx.translate(sunset,floor);ctx.scale(h/685,h/685);
      ctx.fillStyle='#0b233e';
      ctx.beginPath();ctx.moveTo(-167,85);ctx.lineTo(-83,12);ctx.lineTo(-34,-2);ctx.lineTo(-18,-6);ctx.lineTo(23,-4);ctx.lineTo(66,10);ctx.lineTo(154,85);ctx.fill();
      for(let i=0;i<3;i++){
        const b=-5-13*i, half=18-3*i;
        ctx.fillStyle='#0a213c';ctx.fillRect(-half,b-9,half*2,10);
        ctx.beginPath();ctx.moveTo(-half-9,b-13);ctx.quadraticCurveTo(-half-7,b-7,-half+2,b-12);
        ctx.lineTo(-2,b-20);ctx.lineTo(2,b-20);ctx.lineTo(half-2,b-12);
        ctx.quadraticCurveTo(half+7,b-7,half+9,b-13);ctx.lineTo(half+4,b-8);
        ctx.lineTo(-half-4,b-8);ctx.closePath();ctx.fill();
        ctx.fillStyle='#f9c784';for(let x=-half+3;x<half-1;x+=5)ctx.fillRect(x,b-7,2,3);
      }
      ctx.fillStyle='#0a213c';ctx.fillRect(-.85,-56,1.7,9);ctx.restore();
    }
  }
  paint();
  if(window.ResizeObserver)new ResizeObserver(paint).observe(sky);
  else addEventListener('resize',paint);
})();
