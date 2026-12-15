(() => {
  'use strict';
  const places=window.PLACES_DATA, credits=window.PHOTO_CREDITS;
  const find=id=>document.getElementById(id);
  const all=(selector,base=document)=>Array.from(base.querySelectorAll(selector));
  const element=(tag,cls,text)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(text!=null)node.textContent=text;
    return node;
  };
  const num=value=>(''+value).padStart(2,'0');
  const motionOff=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
  const rail=find('rail'), browser=find('browser'), viewer=find('lightbox'), creditPanel=find('credits');
  const image=find('lightboxImg'), search=find('searchInput'), filters=find('filterPills');
  const limit=places.length;
  const scenes=places.flatMap((p,city)=>p.scenes.map(([name,description],local)=>{
    const stem=p.slug+'-'+(local+1);
    return {city,local,stem,name,description,credit:credits[stem],url:'./images/'+stem+'.webp',thumb:'./images/'+stem+'-sm.webp'};
  }));
  const firstScene=places.map((_,i)=>scenes.findIndex(s=>s.city===i));
  const mode={region:'all',by:'city',saved:false};
  let index=0,current=0,fly,returnTo,noticeTimer;
  const storageKey='lvyou.favoriteCities.v1';
  const saved=new Set();
  let persistent=true;
  try{
    const prior=JSON.parse(localStorage.getItem(storageKey)||'[]');
    if(Array.isArray(prior))prior.filter(id=>places.some(p=>p.id===id)).forEach(id=>saved.add(id));
  } catch {persistent=false}

  function stars() {
    const canvas=find('stars'),ctx=canvas.getContext('2d');
    if(!ctx)return;
    const w=canvas.clientWidth,h=canvas.clientHeight,r=Math.min(devicePixelRatio,2);
    canvas.width=Math.round(w*r);canvas.height=Math.round(h*r);ctx.scale(r,r);
    let seed=932;
    function random(){seed=seed*16807%2147483647;return seed/2147483647}
    for(let i=0;i<w*h/1390;i++){
      const x=random()*w,y=random()*h,sz=.25+random()**4*1.1;
      ctx.globalAlpha=(.18+random()*.68)*(y<h*.74?1:.35);
      ctx.fillStyle=random()>.30?'#c3d9f9':'#fff3df';
      ctx.beginPath();ctx.arc(x,y,sz,0,Math.PI*2);ctx.fill();
      if(sz>1.26){ctx.globalAlpha*=.4;ctx.fillRect(x-.25,y-3.7,.5,7.4);ctx.fillRect(x-3.7,y-.25,7.4,.5)}
    }
  }
  function preview(scene,priority=false){
    const img=element('img');img.loading=priority?'eager':'lazy';img.decoding='async';img.alt='';img.src=scene.thumb;
    img.onerror=()=>{img.onerror=null;img.src=scene.url};
    return img;
  }
  const cards=places.map((p,i)=>{
    const card=element('button','card');
    card.dataset.id=p.id;
    const label=element('span','card-name',p.city);
    label.append(element('small','',p.country));
    const marker=element('span','sel');
    marker.innerHTML='<svg class="ico" aria-hidden="true"><use href="#i-plane"/></svg>';
    card.append(preview(scenes[firstScene[i]],i<3),label,marker);
    card.onclick=()=>{
      if(i===index){openScene(firstScene[i],card);return}
      choose(i);
      if(find('start').getBoundingClientRect().top<0){
        find('start').focus({preventScroll:true});
        window.scrollTo({top:0,behavior:motionOff()?'instant':'smooth'});
      }
    };
    rail.append(card);
    return card;
  });
  const coord=(x,p,n)=>Math.abs(x).toFixed(2)+'° '+(x>=0?p:n);
  function followRail(i,instant){
    const card=cards[i],gap=parseFloat(getComputedStyle(rail).gap)||0;
    const inset=parseFloat(getComputedStyle(rail).paddingLeft);
    const left=card.getBoundingClientRect().left-rail.getBoundingClientRect().left-inset;
    const width=rail.clientWidth-2*inset;
    const count=Math.max(1,Math.floor((width+gap+2)/(card.offsetWidth+gap)));
    if(left< -2||left+card.offsetWidth>width+2||i===0){
      rail.scrollTo({left:(card.getBoundingClientRect().width+gap)*Math.max(0,i-Math.floor((count-1)/2)),behavior:instant||motionOff()?'instant':'smooth'});
    }
  }
  function choose(i,instant=false) {
    index=(i+limit)%limit;
    const place=places[index],block=find('activePlace');
    const landscape=preview(scenes[firstScene[index]],true);
    if(!matchMedia('(max-width: 700px)').matches)landscape.src=scenes[firstScene[index]].url;
    find('sceneWash').replaceChildren(landscape);
    find('area').textContent=place.country+' · '+place.area;
    find('coordinates').textContent=coord(place.lat,'N','S')+'　'+coord(place.lon,'E','W');
    find('city').textContent=place.city;
    find('latin').textContent=place.name;
    find('summary').textContent=place.summary;
    block.classList.toggle('long',place.city.length>2);
    block.classList.remove('enter');
    if(!instant){void block.offsetWidth;block.classList.add('enter')}
    find('indexNo').textContent=num(index+1);
    cards.forEach((card,j)=>{
      card.setAttribute('aria-pressed',String(index===j));
      card.ariaLabel=places[j].city+'，'+(index===j?'开始漫游':'切换目的地');
    });
    followRail(index,instant);
    if(fly)fly(index,instant);
  }
  find('totalNo').textContent=num(limit);
  find('start').onclick=e=>openScene(firstScene[index],e.currentTarget);
  find('shuffle').onclick=()=>choose(index+1+Math.floor(Math.random()*(limit-1)));
  find('next').onclick=()=>choose(index+1);
  find('previous').onclick=()=>choose(index-1);
  rail.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
    e.preventDefault();
    choose(cards.indexOf(e.target)+(e.key==='ArrowRight'?1:-1));cards[index].focus({preventScroll:true});
  });

  // The static atlas and its albums remain usable when the review feed is offline.
  const curated=Array.isArray(window.LVYOU_WORKS)?window.LVYOU_WORKS:[];
  const entries=curated.slice(), experience=find('experience');
  const kinds=new Map([
    ['city-game','城市游戏'], ['landmark','景点'], ['virtual-tour','虚拟漫游'], ['other','旅行作品']
  ]);
  const categoryOf=w=>w.category==='city-game'?'city':w.category==='landmark'?'spot':'works';
  function icon(name){
    const svg=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const use=document.createElementNS(svg.namespaceURI,'use');
    use.setAttribute('href','#i-'+name);
    svg.setAttribute('class','ico');svg.setAttribute('aria-hidden','true');
    svg.append(use);
    return svg;
  }
  function secureUrl(value){
    if(typeof value!=='string'||value.length>2048||!/^\s*https:\/\//i.test(value))return '';
    try{
      const url=new URL(value);
      if(url.protocol!=='https:'||url.username||url.password||!url.hostname)return '';
      return url.href;
    }catch{return ''}
  }
  function approved(raw){
    if(!raw||!kinds.has(raw.category))return null;
    const field=(name,max)=>typeof raw[name]==='string'?raw[name].trim().slice(0,max):'';
    const url=secureUrl(raw.url),title=field('title',120),description=field('description',2000);
    if(!url||!description||!title)return null;
    return {
      url,title,description,creator:field('creator',100),location:field('location',100),
      coverUrl:secureUrl(raw.coverUrl),category:raw.category,label:kinds.get(raw.category),
      action:raw.category==='city-game'?'进入游戏原站':'访问作品原站',community:true
    };
  }
  function workCover(work,priority=false) {
    const media=element('span','work-art');
    const fallback=icon(work.category==='city-game'?'game':'world');
    media.append(fallback);
    if(work.coverUrl){
      const img=element('img');img.alt=work.alt||'';img.decoding='async';
      img.loading=priority?'eager':'lazy';img.referrerPolicy='no-referrer';
      img.style.objectPosition=work.position||'center';
      img.onerror=()=>img.remove();
      img.src=work.coverUrl;
      media.append(img);
    }
    return media;
  }
  function workBadge(work){
    const badge=element('span','work-badge',work.label);
    badge.prepend(icon(work.category==='city-game'?'game':work.id==='yuanmingyuan'?'film':'world'));
    return badge;
  }
  function workLink(work,cls){
    const url=secureUrl(work.url);
    if(!url)return null;
    const link=external(url,work.action,cls);
    link.setAttribute('aria-label',work.title+'，'+work.action+'（新标签页）');
    if(work.community)link.rel+=' ugc nofollow';
    link.append(icon('up'));
    return link;
  }
  function showWork(work) {
    const content=find('experienceBody'),article=element('div','work-copy');
    const title=element('h2','',work.title),text=element('p','',work.description);
    title.id='experienceTitle';text.id='experienceText';
    const eyebrow=element('div','work-meta');
    eyebrow.append(workBadge(work),element('span','',work.location));
    const cover=workCover(work,true);
    if(work.caption)cover.append(element('span','work-caption',work.caption));
    article.append(eyebrow,title,text);
    if(work.creator){
      article.append(element('div','work-creator',(work.community?'创作者：':'内容来源：')+work.creator));
    }
    const actions=element('div','work-actions'),link=workLink(work,'primary');
    if(link){
      actions.append(link);
      const host=element('span','host',new URL(link.href).hostname);
      host.dir='ltr';actions.append(host);
    }
    if(work.credit){
      const c=work.credit,credit=element('div','art-credit','封面摄影：');
      credit.append(external(c.source,c.author),' · ',external(c.licenseUrl,c.license));
      article.append(credit);
    }
    if(actions.childElementCount)article.append(actions);
    content.replaceChildren(cover,article);
    experience.showModal();
    experience.scrollTop=0;
    experience.querySelector('[data-close]').focus({preventScroll:true});
  }
  function workCard(work){
    const card=element('article','work-card');
    if(work.id)card.dataset.work=work.id;
    const button=element('button','work-intro');
    button.setAttribute('aria-label','查看'+work.title+(work.category==='city-game'?'游戏介绍':'作品介绍'));
    button.onclick=()=>showWork(work);
    const heading=element('span','work-heading',work.title);
    const intro=element('span','work-teaser');
    intro.append(heading,element('span','work-summary',work.summary||work.location));
    const hint=element('span','intro-hint',work.category==='city-game'?'游戏介绍':'作品介绍');
    hint.append(icon('arrow'));
    button.append(workCover(work,!work.community),workBadge(work),intro,hint);
    if(work.caption)button.append(element('span','work-caption',work.caption));
    const link=workLink(work,'work-direct');
    card.append(button);
    if(link)card.append(link);
    return card;
  }
  function workResult(work){
    const result=element('button','work-result');
    const name=element('span','work-result-title',work.title);
    name.append(element('small','',work.location||work.creator));
    result.append(workCover(work),workBadge(work),name);
    result.onclick=()=>showWork(work);
    return result;
  }
  for(const item of curated){
    find(categoryOf(item)==='city'?'cityFeature':'spotFeature').append(workCard(item));
  }
  async function fetchCommunity(){
    if(!/^https?:$/.test(location.protocol)||location.hostname.endsWith('.pages.dev'))return;
    try{
      const response=await fetch('/api/works',{headers:{'Accept':'application/json'},credentials:'omit'});
      if(!response.ok||!response.headers.get('content-type')?.includes('application/json'))return;
      const data=await response.json();
      if(!Array.isArray(data?.works))return;
      const additions=data.works.map(approved).filter(Boolean);
      if(!additions.length)return;
      entries.push(...additions);
      find('communityGrid').replaceChildren(...additions.slice(0,3).map(workCard));
      find('community').hidden=false;
      if(browser.open&&!mode.saved&&!experience.open&&!viewer.open&&!find('cardGrid').contains(document.activeElement)){
        const last=filters.value,scroll=find('cardGrid').scrollTop;
        filterOptions();filters.value=last;
        results();find('cardGrid').scrollTop=scroll;
      }
    }catch{/* The globe and editorial selections do not depend on the feed. */}
  }

  // Destination directory: region, exact selection and free text combine.
  const regionMatch=p=>(mode.region==='all'||p.region===mode.region)&&(!mode.saved||saved.has(p.id));
  const workMatches=w=>!mode.saved&&(mode.region==='all'||w.region===mode.region)
    &&(mode.by==='works'||mode.by==='all'||categoryOf(w)===mode.by);
  function filterOptions(){
    all('[data-region]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.region===mode.region)));
    all('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode.by)));
    const titles={city:'全部城市',spot:'全部景点',all:'全部目的地',works:'全部作品'};
    filters.replaceChildren(new Option(titles[mode.by],'all'));
    const values=places.filter(regionMatch).flatMap(p=>{
      if(mode.by==='city')return [p.city];
      if(mode.by==='spot')return p.scenes.map(s=>s[0]);
      if(mode.by==='works')return [];
      return [p.city,...p.scenes.map(s=>s[0])];
    });
    const unique=new Set(values);
    unique.forEach(name=>filters.add(new Option(name,'photo:'+name)));
    entries.filter(workMatches).forEach(w=>filters.add(new Option(w.title+' · '+w.label,'work:'+entries.indexOf(w))));
  }
  const norm=x=>x.toLowerCase().replace(/[\s'’·-]/gu,'');
  function results(){
    const q=norm(search.value),sel=filters.value,cityMode=mode.by!=='spot';
    const list=find('cardGrid'),items=[];
    const matches=entries.filter((work,i)=>workMatches(work)
      &&(sel==='all'||sel==='work:'+i)
      &&norm([work.title,work.location,work.creator,work.label,work.description,work.keywords].join(' ')).includes(q));
    places.forEach((p,i)=>{
      if(!regionMatch(p)||mode.by==='works')return;
      const base=norm([p.city,p.title,p.country,p.area,p.name,...p.tags].join(' '));
      const full=norm([p.summary,p.spot,...p.scenes.map(s=>s[1])].join(' '));
      const specificScene=sel!=='all'&&p.scenes.some(s=>'photo:'+s[0]===sel);
      if(cityMode&&!specificScene){
        if(sel!=='all'&&'photo:'+p.city!==sel)return;
        if(!base.includes(q)&&!full.includes(q))return;
        const matched=q?p.scenes.findIndex(s=>norm(s[0]).includes(q)):-1;
        items.push({title:p.city,sub:p.spot,country:p.country,n:firstScene[i]+Math.max(0,matched)});
      }else{
        p.scenes.forEach(([name,description],j)=>{
          if(sel!=='all'&&'photo:'+name!==sel)return;
          if(!norm([name,description,p.city,p.name,p.country,p.area].join(' ')).includes(q)&&!(!full.includes(q)&&base.includes(q)))return;
          items.push({title:name,sub:p.country+' · '+p.city,n:firstScene[i]+j});
        });
      }
    });
    find('resultCount').textContent='共 '+(items.length+matches.length)+' 项';
    list.replaceChildren(...matches.map(workResult));
    if(items.length+matches.length===0){
      const noSaves=mode.saved&&!saved.size;
      const empty=element('div','empty',noSaves?'还没有收藏。漫游时点右上角的爱心，就能把城市留在这里。':'没有找到匹配的目的地，试试其他关键词。');
      const reset=element('button','',noSaves?'去看全部目的地':'清空筛选');
      reset.onclick=()=>{resetBrowser(noSaves?false:mode.saved);search.focus()};
      empty.append(reset);list.append(empty);
    }
    for(const {title,sub,n,country} of items){
      const b=element('button','tile');
      const label=element('span','',title),details=element('small','',sub);
      if(country)details.prepend(element('b','tile-country',country+' · '));
      label.append(details);
      b.append(preview(scenes[n]),label);
      b.onclick=()=>openScene(n,b);
      list.append(b);
    }
    list.scrollTop=0;
  }
  function resetBrowser(onlySaved,by='all'){
    mode.saved=onlySaved;mode.by=onlySaved?'city':by;mode.region='all';search.value='';
    find('browseTitle').textContent=onlySaved?'我的收藏':'探索目的地';
    browser.classList.toggle('saved-only',onlySaved);
    find('deviceNote').hidden=!onlySaved;
    find('deviceNote').textContent=persistent?'收藏仅保存在这个浏览器。':'浏览器存储不可用，收藏只在本次打开的页面中有效。';
    filterOptions();results();
  }
  function browse(target){
    resetBrowser(target==='saved',['city','spot','works'].includes(target)?target:'all');
    browser.showModal();
    (target==='search'?search:browser.querySelector('[data-close]')).focus({preventScroll:true});
  }
  all('[data-browse]').forEach(b=>{b.onclick=()=>browse(b.dataset.browse)});
  all('[data-region]').forEach(b=>{b.onclick=()=>{mode.region=b.dataset.region;filterOptions();results()}});
  all('[data-mode]').forEach(b=>{b.onclick=()=>{mode.by=b.dataset.mode;filterOptions();results()}});
  filters.onchange=results;search.oninput=results;
  search.addEventListener('keydown',e=>{
    if(e.key==='Enter'&&!e.isComposing){e.preventDefault();find('cardGrid').querySelector('.tile,.work-result')?.click()}
  });

  function favoriteStatus() {
    const p=places[scenes[current].city],selected=saved.has(p.id);
    const b=find('favorite'); b.setAttribute('aria-pressed',String(selected));b.ariaLabel=(selected?'取消收藏':'收藏')+p.city;b.title=b.ariaLabel;
  }
  function notice(text,hold=2200){
    clearTimeout(noticeTimer);
    find('notice').textContent=text;
    find('notice').hidden=false;
    noticeTimer=setTimeout(()=>{find('notice').hidden=true},hold);
  }
  find('favorite').onclick=()=>{
    const p=places[scenes[current].city],adding=!saved.has(p.id);
    if(adding)saved.add(p.id);
    else saved.delete(p.id);
    try{localStorage.setItem(storageKey,JSON.stringify([...saved]));persistent=true}catch{persistent=false}
    favoriteStatus();
    notice((adding?'已收藏':'已取消收藏')+p.city+(persistent?'':'（仅本次浏览有效）'));
  };
  find('share').onclick=async()=>{
    const url=new URL(location.href);
    url.hash='view/'+scenes[current].stem;
    try{await navigator.clipboard.writeText(url.href);notice('已复制景点链接')}
    catch{notice('请复制链接：'+url.href,12000)}
  };
  function clean(value){
    viewer.classList.toggle('clean',value);find('unfit').hidden=!value;
    if(viewer.open)(value?find('unfit'):find('fit')).focus({preventScroll:true});
  }
  find('fit').onclick=()=>clean(true);find('unfit').onclick=()=>clean(false);
  image.onload=()=>{viewer.classList.remove('loading')};
  image.onerror=()=>{viewer.classList.remove('loading');find('photoError').hidden=false};
  find('retry').onclick=()=>setPhoto(current);
  function setPhoto(n) {
    current=(n+scenes.length)%scenes.length;
    const scene=scenes[current],p=places[scene.city];
    if(scene.city!==index)choose(scene.city,true);
    find('notice').hidden=true;find('photoError').hidden=true;
    const bg=viewer.querySelector('.back-photo');
    bg.style.backgroundImage='url("'+scene.thumb+'")';
    image.alt=p.city+' · '+scene.name+'，摄影：'+scene.credit.author;
    viewer.classList.add('loading');
    const focus={'paris-1':'64%','guilin-1':'57%','rio-1':'61%','new-york-1':'26%','guilin-2':'61%','tokyo-1':'42%'};
    image.style.setProperty('--focus',focus[scene.stem]||'50%');
    image.src=scene.url;
    if(image.complete&&image.naturalWidth)viewer.classList.remove('loading');
    find('chapter').textContent=num(current+1)+' / '+num(scenes.length);
    find('cityCountry').textContent=p.country+' · '+p.city;
    find('lightboxTitle').textContent=scene.name;
    find('lightboxDesc').textContent=scene.description;
    find('photographer').textContent='摄影：'+scene.credit.author+' · '+scene.credit.license;
    const switcher=find('sceneList'),hadFocus=switcher.contains(document.activeElement);
    switcher.replaceChildren();
    p.scenes.forEach(([name],j)=>{
      const target=firstScene[scene.city]+j,b=element('button');
      b.setAttribute('aria-current',String(j===scene.local));
      b.append(preview(scenes[target]),element('span','',name));
      b.onclick=()=>setPhoto(target);switcher.append(b);
    });
    if(hadFocus)switcher.children[scene.local].focus({preventScroll:true});
    favoriteStatus();
  }
  function openScene(n,opener) {
    returnTo=opener;clean(false);setPhoto(n);
    viewer.showModal();
    viewer.querySelector('[data-close]').focus({preventScroll:true});
  }
  function closeViewer(){
    viewer.close();
    if(browser.open&&mode.saved){
      const last=filters.value;filterOptions();
      if(all('option',filters).some(o=>o.value===last))filters.value=last;
      results();
    }
    if(location.hash.startsWith('#view/'))history.replaceState(null,'',location.pathname+location.search);
    (returnTo?.isConnected?returnTo:browser.open?browser.querySelector('[data-close]'):find('start')).focus({preventScroll:true});
  }
  viewer.addEventListener('cancel',e=>{
    e.preventDefault();
    if(viewer.classList.contains('clean'))clean(false);
    else closeViewer();
  });
  find('photoPrev').onclick=()=>setPhoto(current-1);
  find('photoNext').onclick=()=>setPhoto(current+1);
  let startX=0,startY=0,moved=false;
  const photoBox=find('photoBox');
  photoBox.addEventListener('touchstart',e=>{
    startX=e.touches[0].clientX;startY=e.touches[0].clientY;moved=e.touches.length!==1;
  },{passive:true});
  photoBox.addEventListener('touchend',e=>{
    if(e.touches.length||moved)return;
    const dx=e.changedTouches[0].clientX-startX,dy=e.changedTouches[0].clientY-startY;
    if(Math.abs(dx)>48&&Math.abs(dx)>Math.abs(dy)*1.35){
      moved=true;setPhoto(current+(dx<0?1:-1));
    }
  },{passive:true});
  photoBox.onclick=e=>{
    if(e.target.closest('button'))return;
    if(moved){moved=false;return}
    clean(!viewer.classList.contains('clean'));
  };

  function external(url,text,cls){
    const a=element('a',cls,text);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;
  }
  function displayCredits(){
    const list=find('creditList');list.replaceChildren();
    for(const s of scenes){
      const c=s.credit,row=element('div','credit');
      row.append(element('strong','',places[s.city].city+' · '+s.name+' / '+c.author),external(c.source,c.title,'work'),external(c.terms,c.license,'license'));
      list.append(row);
    }
    for(const w of curated){
      const c=w.credit;
      if(!c)continue;
      const row=element('div','credit');
      row.append(element('strong','',w.title+' · 精选封面 / '+c.author),external(c.source,w.alt,'work'),external(c.licenseUrl,c.license,'license'));
      list.append(row);
    }
    creditPanel.showModal();
    const body=creditPanel.querySelector('.credit-body');body.scrollTop=0;
    if(viewer.open){
      const active=list.children[current];active.classList.add('highlight');
      body.scrollTop=active.offsetTop-body.offsetTop;
    }
  }
  all('[data-credits]').forEach(b=>{b.onclick=displayCredits});
  all('[data-close]').forEach(b=>{b.onclick=()=>b.closest('dialog')===viewer?closeViewer():b.closest('dialog').close()});
  experience.addEventListener('close',()=>{
    if(location.hash.startsWith('#work/'))history.replaceState(null,'',location.pathname+location.search);
  });
  [creditPanel,browser,experience].forEach(panel=>{
    panel.onclick=e=>{
      if(e.target!==panel)return;
      const box=panel.getBoundingClientRect();
      if(e.clientX<box.left||e.clientX>box.right||e.clientY<box.top||e.clientY>box.bottom)panel.close();
    };
  });
  document.addEventListener('keydown',e=>{
    if(e.ctrlKey||e.altKey||e.metaKey||e.defaultPrevented||creditPanel.open||experience.open)return;
    if(viewer.open){
      if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();setPhoto(current+(e.key==='ArrowLeft'?-1:1))}
    }else if(!browser.open&&e.key==='/'){e.preventDefault();browse('search')}
  });
  function deepLink(){
    if(location.hash.startsWith('#work/')){
      const match=curated.find(w=>w.id===location.hash.slice(6));
      if(match&&!experience.open)showWork(match);
      return;
    }
    if(!location.hash.startsWith('#view/'))return;
    const n=scenes.findIndex(s=>s.stem===location.hash.slice(6));
    if(n<0)return;
    if(viewer.open)setPhoto(n);
    else openScene(n,find('start'));
  }
  addEventListener('hashchange',deepLink);
  choose(0,true);deepLink();fetchCommunity();
  stars();
  fly=window.createTravelGlobe(find('globe'),places,(i,cluster)=>{
    if(cluster){browse('all');mode.region='china';filterOptions();results()}
    else if(i===index)openScene(firstScene[i],find('start'));
    else choose(i);
  });
  if(index)fly(index,true);
  let resized;
  addEventListener('resize',()=>{
    clearTimeout(resized);resized=setTimeout(()=>{stars();followRail(index,true)},160);
  });
})();
