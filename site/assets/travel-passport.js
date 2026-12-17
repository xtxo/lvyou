/* LVYOU first-party passport. Numbers are issued by the server; the personal diary stays in this browser. */
(() => {
  'use strict';
  const labels=Object.freeze({base:'潮汐驿港',nanning:'网上南宁 · 基地入口',yuanmingyuan:'圆明园 · 基地入口',tianmen:'云上天门',song:'清明上河图',spring:'2000 年春节',garden:'大观园',future:'云海天港',xiangshan:'香山许愿树',eiffel:'埃菲尔铁塔',xian:'西安 · 永宁门'});
  const landmarkLabels=Object.freeze({post:'往返邮局',tide:'收潮亭',echo:'回声塔'});
  const origins=new Set(['https://lvyou.app','https://www.lvyou.app']);
  const stateKey='lvyou.passport.v1';
  const empty=()=>({version:1,places:{},landmarks:{},off:false});
  const read=()=>{try{const x=JSON.parse(localStorage.getItem(stateKey));return x?.version===1?x:empty()}catch{return empty()}};
  let memo=read(), activeId=null, ui=null, recent=null, closingTimer;
  const inflight=new Map(),arrivalsInView=new Set();
  const isRecord=(v)=>v&&typeof v==='object'&&!Array.isArray(v);
  const validInt=(v)=>Number.isSafeInteger(v)&&v>=0;
  const validUUID=(v)=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
  const safe=(x)=>({version:1,places:isRecord(x.places)?x.places:{},landmarks:isRecord(x.landmarks)?x.landmarks:{},off:x.off===true});
  memo=safe(memo);
  const node=(tag,cl,txt)=>{const n=document.createElement(tag);if(cl)n.className=cl;if(txt)n.textContent=txt;return n};
  function sync(){
    const stored=read();
    if(Object.keys(stored.places||{}).length||Object.keys(stored.landmarks||{}).length||stored.off)memo=safe(stored);
    return memo;
  }
  function write(change){
    const m=sync();change(m);memo=m;
    try{localStorage.setItem(stateKey,JSON.stringify(m));return true}catch{return false}
  }
  const optedOut=()=>sync().off||navigator.globalPrivacyControl===true||[navigator.doNotTrack,window.doNotTrack].includes('1');
  async function atom(work){
    if(!navigator.locks?.request)return work(false);
    let started=false;
    try{return await navigator.locks.request('lvyou.passport.v1',()=>{started=true;return work(true)});}
    catch(e){if(started)throw e;return work(false);}
  }
  function update(kind,id){
    window.dispatchEvent(new CustomEvent('lvyou:passport-updated',{detail:{kind,id}}));refresh();
  }
  function focus(id){if(Object.hasOwn(labels,id)){activeId=id;refresh();}}
  function arrive(id){
    if(!Object.hasOwn(labels,id))return Promise.resolve(null);
    arrivalsInView.add(id);focus(id);totals();
    if(inflight.has(id))return inflight.get(id);
    const phase=announce(id);
    const request=phase.finally(()=>inflight.delete(id));
    inflight.set(id,request);return request;
  }
  async function announce(id){
    const s=sync(), had=Boolean(s.places[id]?.at);
    let uuid=null;
    const lockAndRead=(locked)=>{
      const local=sync();
      if(!local.places[id]?.at){
        write(m=>{m.places[id]={at:new Date().toISOString()}});
        update('visit',id);
      }
      if(optedOut()||!origins.has(location.origin)||!globalThis.crypto?.randomUUID)return;
      const key='lvyou.passport.seed.'+id;
      try{
        let token=localStorage.getItem(key);
        if(!validUUID(token)&&locked){localStorage.setItem(key,crypto.randomUUID());token=localStorage.getItem(key)}
        if(validUUID(token))uuid=token;
      }catch{/* Without persistent storage, never silently create a new number at every page load. */}
    };
    await atom(lockAndRead);
    const existing=sync().places[id];
    if(!uuid||optedOut()||validInt(existing?.ordinal)&&existing.ordinal>0)return existing;
    let data;
    try {
      const response=await fetch('/api/visits',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({scene:id,visitId:uuid}),signal:AbortSignal.timeout?.(6500)});
      if(!response.ok)return existing;
      data=await response.json();
      if(data?.version!==1||data.scene!==id||!validInt(data.ordinal)||data.ordinal<1||!validInt(data.total)||data.total<data.ordinal)return existing;
    }catch{return existing}
    const accepted=await atom(()=>{
      try{if(localStorage.getItem('lvyou.passport.seed.'+id)!==uuid)return false}catch{return false}
      return write(m=>{m.places[id]={at:new Date().toISOString(),...m.places[id],ordinal:data.ordinal,total:data.total}});
    });
    if(!accepted)return null;
    totalsMemory={...totalsMemory,[id]:Math.max(totalsMemory[id]||0,data.total)};
    update('number',id);
    if(activeId===id&&!had&&!document.hidden){
      const remark=id==='nanning'||id==='yuanmingyuan'?'已到站 · 第 '+data.ordinal.toLocaleString('zh-CN')+' 位旅客':'你是这里第 '+data.ordinal.toLocaleString('zh-CN')+' 位旅客';
      toast(remark);
    }
    return sync().places[id];
  }
  function discover(id,quiet=false){
    if(!Object.hasOwn(landmarkLabels,id)||sync().landmarks[id])return false;
    atom(()=>{
      if(sync().landmarks[id])return;
      write(m=>{m.landmarks[id]=new Date().toISOString()});
      update('landmark',id);if(!quiet)toast('盖章：'+landmarkLabels[id]);
    });
    return true;
  }
  let totalsMemory={},totalsTime=0,totalFlight=null;
  async function totals(){
    if(!origins.has(location.origin)||Date.now()-totalsTime<35000)return totalsMemory;
    if(totalFlight)return totalFlight;
    totalFlight=(async()=>{
      try {
        const r=await fetch('/api/visits',{credentials:'omit',signal:AbortSignal.timeout?.(6000)});
        if(!r.ok)return totalsMemory;
        const data=await r.json();
        if(data?.version!==1||!isRecord(data.totals))return totalsMemory;
        for(const [id,n] of Object.entries(data.totals))if(Object.hasOwn(labels,id)&&validInt(n))totalsMemory[id]=Math.max(totalsMemory[id]||0,n);
        totalsTime=Date.now();update('totals',null);
      }catch{/* Public totals intentionally stay absent without actual data. */}
      return totalsMemory;
    })().finally(()=>{totalFlight=null;});
    return totalFlight;
  }
  function toast(text){
    if(!document.body)return;
    clearTimeout(closingTimer);
    if(!recent){recent=node('div','lv-pass-toast');recent.setAttribute('role','status');document.body.append(recent);}
    recent.textContent=text;recent.hidden=false;
    closingTimer=setTimeout(()=>{recent.hidden=true},3900);
  }
  function mount(){
    if(ui||!document.body)return;
    const dlg=node('dialog','lv-pass-dialog');dlg.id='lv-passport';dlg.setAttribute('aria-labelledby','lv-pass-title');
    const shell=node('div','lv-pass-shell'),h=node('header','lv-pass-head');
    const x=node('button','lv-pass-x','×');x.type='button';x.setAttribute('aria-label','合上旅行护照');x.onclick=()=>dlg.close();
    const eyebrow=node('p','lv-pass-eyebrow','LVYOU.APP / TRAVEL PASSPORT');
    const title=node('h2',null,'旅行护照');title.id='lv-pass-title';
    h.append(eyebrow,title,x);
    const summary=node('p','lv-pass-summary'),land=node('div','lv-pass-stamps'),rows=node('div','lv-pass-visits');
    const keepsake=node('button','lv-pass-postcard','下载环港明信片');keepsake.type='button';keepsake.hidden=true;
    keepsake.onclick=async()=>{
      keepsake.disabled=true;
      try{const m=await import('/assets/harbor-postcard.js?v=1');await m.downloadPostcard();}
      catch{toast('明信片暂时下载不了，稍后再试。');}
      finally{keepsake.disabled=false;}
    };
    const foot=node('footer','lv-pass-foot');
    const prefs=node('label','lv-pass-pref');const toggle=node('input');toggle.type='checkbox';
    prefs.append(toggle,node('span',null,'参与匿名旅客编号'));
    const hint=node('p',null,'记录留在这个浏览器。编号从功能上线起按浏览器护照计，同一站重访不重复领取。外站入口只统计 LVYOU.APP 里的到站。');
    const docs=node('a',null,'场景接入规范 ↗');docs.href='/scene-spec/';docs.target='_blank';docs.rel='noopener noreferrer';
    const wipe=node('button','lv-pass-wipe','清除本机记录');wipe.type='button';
    const confirmText=node('p','lv-pass-confirm','只清除这个浏览器里的印章和编号。公开累计数不变。');
    const cancel=node('button','lv-pass-wipe','取消'),yes=node('button','lv-pass-wipe','确认清除');
    cancel.type=yes.type='button';
    const confirm=node('div','lv-pass-confirm-box');confirm.hidden=true;confirm.append(confirmText,cancel,yes);
    wipe.onclick=()=>{confirm.hidden=false;cancel.focus();};
    cancel.onclick=()=>{confirm.hidden=true;wipe.focus()};
    yes.onclick=async()=>{
      await atom(()=>{
        const off=sync().off;
        try{for(const id of Object.keys(labels))localStorage.removeItem('lvyou.passport.seed.'+id);localStorage.setItem(stateKey,JSON.stringify({...empty(),off}));}catch{}
        memo={...empty(),off};
      });
      confirm.hidden=true;wipe.focus();update('clear',null);
    };
    foot.append(prefs,hint,docs,wipe,confirm);shell.append(h,summary,land,keepsake,rows,foot);dlg.append(shell);
    document.body.append(dlg);
    ui={dlg,summary,land,rows,toggle,keepsake};
    toggle.onchange=async()=>{
      const off=!toggle.checked;
      await atom(()=>write(m=>{m.off=off}));update('privacy',null);
      const justBrowsing=new URLSearchParams(location.search).get('view')==='map';
      if(!off&&!justBrowsing&&activeId&&arrivalsInView.has(activeId))arrive(activeId);
    };
    dlg.addEventListener('click',e=>{if(e.target===dlg)dlg.close()});
    refresh();
  }
  function entryUrl(id){
    if(id==='base')return '/world/';
    if(id==='song')return '/song/';
    if(['nanning','yuanmingyuan'].includes(id))return '/world/?site='+id;
    return '/era/?site='+id;
  }
  function renderRecord(row){
    const {id,entry}=row;
    const li=node('article','lv-pass-visit'),name=node('a',null,labels[id]);name.href=entryUrl(id);
    const idtext=entry?.ordinal>0?'第 '+entry.ordinal.toLocaleString('zh-CN')+' 位旅客':entry?.at?'已经到过':'还没到过';
    li.append(name,node('small',null,idtext));
    if(entry?.at){
      const date=new Date(entry.at);
      if(!Number.isNaN(+date)){const dateEl=node('time','lv-pass-date',new Intl.DateTimeFormat('zh-CN',{month:'numeric',day:'numeric'}).format(date)+' 到过');dateEl.dateTime=date.toISOString();li.append(dateEl);}
    }
    if(Object.hasOwn(totalsMemory,id))li.append(node('small','lv-pass-total','累计 '+totalsMemory[id].toLocaleString('zh-CN')));
    return li;
  }
  function refresh(){
    const data=sync();
    for(const host of document.querySelectorAll('[data-lv-number]')){
      const id=host.dataset.lvNumber==='active'?activeId:host.dataset.lvNumber;
      const record=data.places[id];const n=totalsMemory[id]??record?.total;
      const out=record?.ordinal>0?'第 '+record.ordinal.toLocaleString('zh-CN')+' 位旅客':'';
      const total=validInt(n)?'累计 '+n.toLocaleString('zh-CN'):'';
      host.textContent=[out,total].filter(Boolean).join(' · ');
      host.hidden=!host.textContent;
    }
    if(!ui)return;
    const {summary,land,rows,toggle,keepsake}=ui;
    const places=Object.keys(labels).map(id=>({id,entry:data.places[id]}));
    // A portal visit is not a visit to the external provider's world.
    const isPortal=v=>v.id==='nanning'||v.id==='yuanmingyuan';
    const portals=places.filter(isPortal),stops=places.filter(v=>!isPortal(v));
    const count=rows=>rows.filter(v=>v.entry?.at).length+' / '+rows.length;
    const stamped=Object.keys(landmarkLabels).filter(x=>data.landmarks[x]).length;
    keepsake.hidden=stamped!==3;
    summary.textContent='到过 '+count(stops)+' 站 · 外站入口 '+count(portals)+' · 驿港 '+stamped+' / 3 章';
    land.replaceChildren(...Object.entries(landmarkLabels).map(([id,name],i)=>{
      const item=node('span',data.landmarks[id]?'lv-pass-stamp collected':'lv-pass-stamp');
      item.append(node('b',null,['邮','潮','望'][i]),node('small',null,name));
      if(data.landmarks[id])item.setAttribute('aria-label',name+'，已盖章');
      return item;
    }));
    rows.replaceChildren(...places.sort((a,b)=>String(b.entry?.at||'').localeCompare(String(a.entry?.at||''))).map(renderRecord));
    const globalOptOut=navigator.globalPrivacyControl===true||[navigator.doNotTrack,window.doNotTrack].includes('1');
    toggle.disabled=globalOptOut;toggle.checked=!data.off&&!globalOptOut;
  }
  function open(){mount();if(!ui.dlg.open)ui.dlg.showModal();refresh();totals();}
  window.addEventListener('storage',e=>{if(!e.key||e.key===stateKey){memo=safe(read());refresh();}});
  document.addEventListener('click',e=>{const a=e.target.closest?.('[data-lv-passport]');if(a){e.preventDefault();open();}});
  window.lvPassport=Object.freeze({arrive,focus,discover,open,totals,labels,landmarkLabels,state:()=>structuredClone(sync())});
  // Non-base internal scene entries are recorded only after meaningful content is available.
  const epoch=new URL(location.href).searchParams.get('site');
  const era=['spring','xiangshan','eiffel','xian','garden','future','tianmen'];
  const scene=/^\/song(?:\/|$)/.test(location.pathname)?'song':(/^\/era(?:\/|$)/.test(location.pathname)&&era.includes(epoch)?epoch:null);
  if(scene){
    const ready=()=>{
      if(scene!=='song'&&document.body.dataset.era!==scene)return;
      if(document.body.matches('.ready,.lv-ready,.fallback')){observer.disconnect();arrive(scene);}
    };
    const observer=new MutationObserver(ready);
    observer.observe(document.body,{attributes:true,attributeFilter:['class','data-era']});ready();
  }
})();
