const title=document.querySelector('#tag');
const fr=document.createElement('p');fr.lang='fr';fr.className='paris-french';fr.textContent='Paris, à l’heure bleue';title.append(fr);
const dock=document.createElement('div');
dock.className='paris-side';
dock.innerHTML=`
<button type="button" class="paris-go" aria-label="乘电梯登上二层观景台"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3h14v18H5zM12 17V7m-3 3 3-3 3 3"/></svg><span>登塔</span></button>
<button type="button" class="paris-card" aria-label="下载巴黎明信片"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5h18v14H3zM15 8h3v3h-3zM6 15h6m-6 2h4"/></svg><span>明信片</span></button>
<a href="https://www.toureiffel.paris/en/explore" target="_blank" rel="noopener noreferrer" aria-label="查看埃菲尔铁塔官网介绍"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 5h11a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2V6a1 1 0 0 1 1-1Zm0 12h12M9 9h6m-6 4h4"/></svg><span>资料</span></a>
`;
const toast=document.createElement('div');toast.hidden=true;toast.className='paris-card-status';toast.setAttribute('role','status');
document.body.append(dock,toast);
const go=dock.querySelector('.paris-go');
const card=dock.querySelector('.paris-card');
let current=-1,night=false,notify;
function button(){
 go.classList.toggle('paris-lit',night&&current===2);
 go.querySelector('span').textContent=current===2?(night?'回看黄昏':'看巴黎亮灯'):'登塔';
 go.setAttribute('aria-label',current===2?(night?'回看黄昏':'等巴黎两岸亮灯'):'乘电梯登上二层观景台');
}
window.addEventListener('lvyou:eiffel-stop',e=>{
 current=e.detail.index;
 fr.textContent=current===2?'115 m · Deuxième étage':'Paris, à l’heure bleue';
 button();
});
window.addEventListener('lvyou:eiffel-lights',e=>{
 night=!!e.detail?.on;button();
 const inter=document.querySelector('#interact');
 if(!inter.hidden)inter.textContent=night?'回看黄昏':'等巴黎亮灯';
});
go.addEventListener('click',()=>{
 const cur=document.querySelector('#interact');
 if(current===2&&cur.onclick){cur.click();return;}
 const target=document.querySelectorAll('#stops button')[2];if(target)target.click();
});
const show=text=>{toast.textContent=text;toast.hidden=false;clearTimeout(notify);notify=setTimeout(()=>{toast.hidden=true},2600)};
function renderCard(canvas){
 // Copy while the WebGL drawing buffer is still live, on the same frame.
 const out=document.createElement('canvas');
 const ratio=Math.min(1,1600/Math.max(canvas.width,canvas.height));
 out.width=Math.max(1,Math.floor(canvas.width*ratio));out.height=Math.max(1,Math.floor(canvas.height*ratio));
 const ctx=out.getContext('2d');ctx.drawImage(canvas,0,0,out.width,out.height);
 const {width:w,height:h}=out;
 const edge=Math.max(11,Math.round(w*.025));
 const grad=ctx.createLinearGradient(0,h*.65,0,h);
 grad.addColorStop(0,'#0b132500');grad.addColorStop(1,'#0b1325eb');ctx.fillStyle=grad;ctx.fillRect(0,0,w,h);
 ctx.strokeStyle='#ffe4b3b2';ctx.lineWidth=1.5;ctx.strokeRect(edge,edge,w-edge*2,h-edge*2);
 ctx.fillStyle='#ffe7c6';ctx.font='italic '+Math.max(16,Math.round(w*.036))+'px Georgia, serif';
 ctx.fillText('Paris, à l’heure bleue',edge*1.65,h-edge*3.2);
 ctx.fillStyle='#f8d8a4';ctx.font='700 '+Math.max(9,Math.round(w*.013))+'px system-ui, sans-serif';
 ctx.fillText('LVYOU.APP   /   PARIS',edge*1.66,h-edge*1.75);
 out.toBlob(blob=>{
  card.disabled=false;
  if(!blob){show('还没拍到，试一次');return;}
  const url=URL.createObjectURL(blob),a=document.createElement('a');
  a.href=url;a.download='LVYOU-巴黎蓝调.jpg';a.click();
  setTimeout(()=>URL.revokeObjectURL(url),30000);
  show('巴黎明信片已生成');
 },'image/jpeg',.9);
}
card.addEventListener('click',()=>{
 if(card.disabled)return;
 card.disabled=true;
 window.lvEiffelCapture=renderCard;
 setTimeout(()=>{if(card.disabled){window.lvEiffelCapture=null;card.disabled=false;}},2500);
});
