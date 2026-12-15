(() => {
  const section=document.getElementById('community-works');
  const list=section?.querySelector('[data-works]');
  if(!list||!['https:','http:'].includes(location.protocol))return;
  const names=new Map([['city-game','城市游戏'],['landmark','数字景点'],['virtual-tour','在线漫游'],['other','原创体验']]);
  const field=(v,n)=>typeof v==='string'?v.trim().slice(0,n):'';
  const node=(tag,value)=>Object.assign(document.createElement(tag),{textContent:value});
  const secure=v=>{
    if(typeof v!=='string'||v.length>2048)return null;
    try{const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password&&!!u.hostname?u:null}catch{return null}
  };
  (async()=>{
    try{
      const r=await fetch('/api/works',{headers:{Accept:'application/json'},credentials:'omit'});
      if(!r.ok||!r.headers.get('Content-Type')?.includes('application/json'))return;
      const data=await r.json();
      if(!Array.isArray(data?.works))return;
      const cards=[];
      // The server returns approved rows only. Never interpret submission fields as HTML.
      for(const w of data.works.slice(0,30)){
        if(!w||typeof w!=='object')continue;
        const type=names.get(w.category),title=field(w.title,120),description=field(w.description,400),url=secure(w.url);
        if(!type||!title||!description||!url)continue;
        const a=document.createElement('a');a.href=url.href;a.target='_blank';a.rel='noopener noreferrer';
        const by=[field(w.location,100),field(w.creator,100)].filter(Boolean).join(' · ');
        a.append(node('small',[type,by].filter(Boolean).join(' / ')),node('h3',title),node('p',description),node('span','打开作品原站 ↗'));
        cards.push(a);
      }
      if(!cards.length)return;
      list.replaceChildren(...cards);section.hidden=false;
    }catch{/* The rest of the homepage works when the catalog is unreachable. */}
  })();
})();
