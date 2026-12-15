// Original local-only LVYOU.APP souvenir. No camera, network, account or identifying data.
const shore=[[-9,27],[-18,24],[-24,19],[-29,13],[-31,8],[-29,-4],[-27.5,-11.5],[-24,-17],[-19,-21],[-12,-23],[-4,-25],[3,-26],[12,-24],[19,-22],[23,-18],[27,-13],[31,-8],[31,-1],[30,7],[28,13],[24,19],[18,23],[10,27]];
const islet=(x,z,rx,rz,phase=0)=>Array.from({length:14},(_,i)=>{
  const a=(i/14+phase)*Math.PI*2,r=1+.065*Math.sin(a*4.0+.4);
  return [x+Math.cos(a)*rx*r,z+Math.sin(a)*rz*r];
});
const extras=[islet(-39.7,-12.3,8.8,8.1,.03),islet(39.7,-14.9,8.6,8.6),islet(.2,-58.1,11.7,10.4),islet(28.7,-40.8,8.9,8.3),islet(-15.1,-32,7.16,6.75)];
const links=[[[-25,-8],[-34.9,-11]],[[24,-11],[35,-14]],[[0,-21],[0,-53.8]],[[-12,-20],[-14,-30]],[[17,-18],[21.1,-24.8],[24.2,-32.4],[27,-39]]];
const stops=[['邮','往返邮局',0,-7,'#ae4d38'],['潮','收潮亭',-24,8,'#3a7e70'],['望','回声塔',26,2,'#436d8e']];
const W=1200,H=780,TAU=2*Math.PI;
export function renderPostcard(){
  const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
  const g=canvas.getContext('2d');if(!g)throw Error('Canvas unavailable');
  const noise=(()=>{let seed=12443904;return()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)})();
  const box=(x,y,w,h)=>g.rect(x,y,w,h);
  g.fillStyle='#efe1c3';g.fillRect(0,0,W,H);
  g.fillStyle='#f8ecd3';g.fillRect(25,25,W-50,H-50);
  for(let i=0;i<16700;i++){
    const a=noise();g.fillStyle=a>.5?'#8e74501a':'#fff8dc31';
    g.fillRect(26+noise()*(W-52),26+noise()*(H-52),.8+noise()*2,.5+noise()*2.2);
  }
  g.strokeStyle='#ad8765';g.lineWidth=1;g.strokeRect(25.5,25.5,W-51,H-51);
  g.strokeStyle='#a5886648';g.strokeRect(35.5,35.5,W-71,H-71);
  g.fillStyle='#3a5d61';g.font='700 18px system-ui,sans-serif';g.fillText('LVYOU.APP  /  TRAVEL BASE',74,93);
  g.fillStyle='#243f43';g.font='700 66px "Songti SC","Noto Serif CJK SC",SimSun,serif';g.fillText('潮汐驿港',70,175);
  g.fillStyle='#6a6552';g.font='24px "Songti SC","Noto Serif CJK SC",serif';g.fillText('寄一张明信片，从网上的海岸。',75,215);
  g.font='12px system-ui,sans-serif';g.fillText('LVYOU TRAVEL SOUVENIR · THREE STAMPS',77,696);
  g.lineWidth=.7;g.strokeStyle='#a88e72';g.beginPath();g.moveTo(75,656);g.lineTo(471,656);g.stroke();
  g.font='19px "Songti SC","Noto Serif CJK SC",serif';g.fillText('三处盖章 · 一次环港',76,630);
  function seal(x,y,angle,color,ch,name){
    g.save();g.translate(x,y);g.rotate(angle);g.strokeStyle=color;g.fillStyle=color;g.lineWidth=3;
    for(const r of [50,44]){
      g.beginPath();g.arc(0,0,r,0,TAU);g.stroke();
    }
    g.font='800 38px "Songti SC","Noto Serif CJK SC",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,0,0);
    g.font='17px "Songti SC","Noto Serif CJK SC",serif';g.fillText(name,0,69);g.restore();
  }
  for(let i=0;i<3;i++){const [ch,name,,,c]=stops[i];seal(128+139*i,458,[-.17,.09,-.06][i],c,ch,name);}
  g.save();g.translate(827,472);g.lineJoin='round';g.lineCap='round';
  const scale=5.02, tx=x=>x*scale,tz=z=>z*scale;
  function polygon(p,color,line){
    g.beginPath();p.forEach(([x,z],i)=>{(i?g.lineTo.bind(g):g.moveTo.bind(g))(tx(x),tz(z));});
    g.closePath();g.fillStyle=color;g.fill();g.strokeStyle=line;g.lineWidth=2;g.stroke();
  }
  g.fillStyle='#d8e5db';g.beginPath();g.ellipse(0,-43,278,265,0,0,TAU);g.fill();
  g.strokeStyle='#8fa7a049';
  for(let j=0;j<16;j++){g.beginPath();for(let i=0;i<=70;i++){const x=-270+i*7.7, y=-271+j*29+Math.sin(x*.026+j*.72)*4;
    if(x*x/280**2+(y+43)**2/264**2>1){continue}
    if(i===0)g.moveTo(x,y);else g.lineTo(x,y);
  }g.stroke();}
  for(const path of links){g.strokeStyle='#9a8e68';g.lineWidth=12;g.beginPath();path.forEach(([x,z],i)=>{if(i)g.lineTo(tx(x),tz(z));else g.moveTo(tx(x),tz(z));});g.stroke();}
  polygon(shore,'#91ad94','#4f887b');for(const m of extras)polygon(m,'#a4ba9e','#588d7c');
  g.strokeStyle='#e9e0be';g.lineWidth=7;g.beginPath();
  g.moveTo(tx(-23),tz(7));g.quadraticCurveTo(tx(-4),tz(10),0,tz(-6));g.quadraticCurveTo(tx(10),tz(2),tx(26),tz(2));g.stroke();
  for(const [ch,,x,z,c] of stops){g.fillStyle=c;g.beginPath();g.arc(tx(x),tz(z),13,0,TAU);g.fill();g.fillStyle='#fff1d3';g.font='bold 15px "Songti SC","Noto Serif CJK SC",serif';g.textAlign='center';g.textBaseline='middle';g.fillText(ch,tx(x),tz(z));}
  g.fillStyle='#536967';g.font='600 20px system-ui,sans-serif';g.textAlign='center';g.fillText('N',206,-218);
  g.beginPath();g.moveTo(206,-207);g.lineTo(198,-184);g.lineTo(206,-190);g.lineTo(214,-184);g.closePath();g.fill();
  g.restore();
  return canvas;
}
export async function downloadPostcard(){
  const canvas=renderPostcard();
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
  if(!blob)throw Error('Postcard unavailable');
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='潮汐驿港-环港明信片.png';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),12000);
}
