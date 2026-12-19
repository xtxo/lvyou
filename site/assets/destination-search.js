(() => {
  const host = document.querySelector('#destinations');
  const form = host?.querySelector('#destination-search');
  if (!form) return;
  const input = form.querySelector('#destination-query');
  const clear = form.querySelector('#destination-clear');
  const info = form.querySelector('#destination-results');
  const list = form.querySelector('#destination-suggestions');
  const rows = [...document.querySelectorAll('#destinations .cards, #eras .cards')];
  const eras = document.querySelector('#eras');
  // Local catalogue pronunciation: the source of options remains the actual cards.
  // Extend this small map for new names, with per-card data-pinyin as an alias escape hatch.
  const sounds = Object.fromEntries(`北 bei 京 jing 西 xi 安 an 杭 hang 州 zhou 苏 su 姑 gu 武 wu 汉 han 法 fa 国 guo 诺 nuo 曼 man 底 di 勒 le 蒙 meng 圣 sheng 米 mi 歇 xie 尔 er 山 shan 湾 wan 桂 gui 林 lin 广 guang 巴 ba 黎 li 南 nan 宁 ning 开 kai 封 feng 汴 bian 香 xiang 永 yong 门 men 城 cheng 墙 qiang 湖 hu 初 chu 雪 xue 圆 yuan 明 ming 园 yuan 游 you 夜 ye 水 shui 月 yue 间 jian 式 shi 洞 dong 镜 jing 池 chi 拱 gong 桥 qiao 江 jiang 路 lu 关 guan 黄 huang 鹤 he 楼 lou 长 chang 大 da 象 xiang 鼻 bi 王 wang 正 zheng 阳 yang 解 jie 放 fang 漓 li 埃 ai 菲 fei 铁 tie 塔 ta 邕 yong 云 yun 上 shang 天 tian 虹 hong 清 qing 河 he 图 tu 修 xiu 道 dao 院 yuan 潮 chao 汐 xi 观 guan 年 nian 春 chun 节 jie 海 hai 港 gang 网 wang 喂 wei 鱼 yu 煮 zhu 茶 cha 红 hong 叶 ye 有 you 信 xin 记 ji 未 wei 忘 wang 陕 shan 西 xi 花 hua 井 jing`.match(/[^ ]+ [^ ]+/g).map(pair => pair.split(' ')));
  const clean = value => String(value ?? '').normalize('NFKC').toLowerCase().trim().replace(/\s+/g, ' ');
  const parts = value => String(value ?? '').trim().split(/\s+/).filter(Boolean);
  const splitTitles = value => String(value ?? '').split(/[·•｜|]/).map(x => x.trim()).filter(Boolean);
  const unique = values => [...new Set(values.filter(Boolean))];
  function keysFor(values) {
    const result = [];
    for (const value of unique(values.map(clean))) {
      result.push({ text:value, initials:false });
      for (const group of value.match(/[\p{Script=Han}]+/gu) ?? []) {
        const syllables = [...group].map(c => sounds[c]);
        if (!syllables.every(Boolean)) continue;
        result.push({ text:syllables.join(''), initials:true }, { text:syllables.map(p => p[0]).join(''), initials:true });
      }
    }
    return result;
  }
  function score(needle, keys) {
    let best = 0;
    for (const key of keys) {
      let current = 0;
      if (key.text === needle) current = key.initials ? 5 : 6;
      else if (key.text.startsWith(needle)) current = key.initials ? 3 : 4;
      else if (!key.initials && key.text.includes(needle)) current = 2;
      if (current > best) best = current;
    }
    return best;
  }
  const options = new Map();
  const cards = [];
  function addOption(kind, label, values, entry) {
    if (!label) return null;
    const key = kind + ':' + clean(label);
    let candidate = options.get(key);
    if (!candidate) {
      candidate = { id:'destination-option-' + options.size, kind, label, keys:[], entries:new Set(), order:options.size };
      options.set(key, candidate);
    }
    candidate.keys.push(...keysFor([label, ...values]));
    candidate.entries.add(entry);
    return candidate;
  }
  for (const card of rows.flatMap(row => [...row.children])) {
    if (!card.matches('.card, .destination-entry')) continue;
    const meta = card.dataset;
    const title = card.querySelector('h3')?.textContent.trim() ?? '';
    const city = meta.searchCity ?? parts(meta.city)[0];
    const locales = parts(meta.city);
    const spotTerms = parts(meta.spot);
    const places = meta.searchPlaces ? meta.searchPlaces.split('|').filter(Boolean) : [spotTerms[0] ?? title];
    const extra = parts(meta.pinyin);
    const entry = { card, keys:keysFor([meta.city, ...locales, city, meta.spot, ...spotTerms, ...places, title, ...splitTitles(title), meta.originalTitle, ...splitTitles(meta.originalTitle), meta.category, meta.place, ...extra]) };
    cards.push(entry);
    addOption('城市', city, locales, entry);
    places.forEach((place, i) => {
      const context = i === 0 ? [title, ...splitTitles(title), meta.originalTitle, ...splitTitles(meta.originalTitle), meta.place, ...extra] : [];
      addOption('景点', place, context, entry);
    });
  }
  const choices = [...options.values()];
  const cityChoices = choices.filter(choice => choice.kind === '城市');
  const placeChoices = choices.filter(choice => choice.kind === '景点');
  const defaults = Array.from({length:5}, (_, i) => [cityChoices[i], placeChoices[i]]).flat().filter(Boolean);
  const defaultIds = new Set(defaults.map(choice => choice.id));
  const defaultChoices = [...defaults, ...choices.filter(choice => !defaultIds.has(choice.id))].slice(0, 10);

  let visibleChoices = [], active = -1, composing = false, selected = null, suppressFocus = false, dismissedByOutside = false;
  function filter() {
    const query = clean(input.value);
    const needles = query.split(' ');
    let total = 0;
    for (const entry of cards) {
      const hit = selected && clean(selected.label) === query ? selected.entries.has(entry) : !query || needles.every(term => score(term, entry.keys));
      entry.card.hidden = !hit;
      if (hit) total++;
    }
    for (const row of rows) row.hidden = ![...row.children].some(card => !card.hidden);
    if (eras) eras.hidden = !eras.querySelector('.cards:not([hidden])');
    clear.hidden = !query;
    info.textContent = query ? (total ? `找到 ${total} 个地点` : '没有找到，试试别的城市或景点。') : '';
  }
  function suggestions() {
    const query = clean(input.value);
    if (!query) return defaultChoices;
    const needles = query.split(' ');
    const ranks = choices.map(choice => {
      const scores = needles.map(term => score(term, choice.keys));
      if (scores.every(Boolean)) return { choice, rank:scores.reduce((sum, value) => sum + value, 0) };
      const context = choice.kind === '景点' &&
        [...choice.entries].some(entry => !entry.card.hidden && needles.every(term => score(term, entry.keys)));
      return { choice, rank:context && needles.length > 1 ? 1 : 0 };
    });
    return ranks.filter(x => x.rank)
      .sort((a,b) => b.rank - a.rank || a.choice.order - b.choice.order)
      .slice(0, 10).map(x => x.choice);
  }
  function close() {
    active = -1;
    visibleChoices = [];
    list.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    input.removeAttribute('aria-activedescendant');
  }
  function position() {
    if (list.hidden) return;
    const rect = input.getBoundingClientRect();
    const vp = window.visualViewport;
    const top = vp?.offsetTop ?? 0;
    const bottom = top + (vp?.height ?? window.innerHeight);
    const below = bottom - rect.bottom - 10;
    const above = rect.top - top - 10;
    const openAbove = below < 138 && above > below;
    list.dataset.side = openAbove ? 'above' : 'below';
    list.style.setProperty('--available-space', Math.max(104, Math.min(374, Math.floor(openAbove ? above : below))) + 'px');
  }
  function show() {
    if (composing) return;
    visibleChoices = suggestions();
    active = -1;
    input.removeAttribute('aria-activedescendant');
    if (!visibleChoices.length) { close(); return; }
    const children = visibleChoices.map((choice, i) => {
      const element = document.createElement('li');
      element.id = choice.id;
      element.dataset.index = String(i);
      element.setAttribute('role','option');
      element.setAttribute('aria-selected','false');
      const label = document.createElement('span');
      label.textContent = choice.label;
      const kind = document.createElement('small');
      kind.textContent = choice.kind;
      element.append(label,kind);
      return element;
    });
    list.replaceChildren(...children);
    list.scrollTop = 0;
    list.hidden = false;
    input.setAttribute('aria-expanded','true');
    position();
  }
  function choose(choice) {
    if (!choice) return;
    selected = choice;
    input.value = choice.label;
    filter();
    close();
    focusInputSilently();
  }
  function focusInputSilently() {
    suppressFocus = true;
    input.focus({preventScroll:true});
    suppressFocus = false;
  }
  function onOutsidePress(event) {
    if (event.target === input || list.contains(event.target)) return;
    dismissedByOutside = true;
    close();
  }
  function move(by) {
    if (list.hidden) show();
    if (!visibleChoices.length) return;
    active = active < 0 ? (by > 0 ? 0 : visibleChoices.length - 1) : (active + by + visibleChoices.length) % visibleChoices.length;
    const element = list.children[active];
    for (const option of list.children) option.setAttribute('aria-selected',String(option === element));
    input.setAttribute('aria-activedescendant', element.id);
    const top = element.offsetTop, bottom = top + element.offsetHeight;
    if (top < list.scrollTop) list.scrollTop = top;
    else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight;
  }
  function onInput() {
    if (composing) return;
    selected = null;
    filter();
    // A touch/click outside can commit an in-progress IME value before focus changes.
    if (!dismissedByOutside && document.activeElement === input) show();
  }
  input.addEventListener('focus', () => {
    if (!suppressFocus) { dismissedByOutside = false; show(); }
  });
  input.addEventListener('click', () => {
    dismissedByOutside = false;
    if (list.hidden) show();
  });
  input.addEventListener('compositionstart', () => { composing = true; close(); });
  input.addEventListener('compositionend', () => { composing = false; onInput(); });
  input.addEventListener('input', e => { if (!e.isComposing) onInput(); });
  input.addEventListener('search', onInput);
  input.addEventListener('keydown', e => {
    if (composing || e.isComposing || e.keyCode === 229) return;
    if (e.key !== 'Tab' && e.key !== 'Escape') dismissedByOutside = false;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); move(e.key === 'ArrowDown' ? 1 : -1); }
    else if (e.key === 'Enter' && !list.hidden) { e.preventDefault(); if (active >= 0) choose(visibleChoices[active]); else close(); }
    else if (e.key === 'Escape' && !list.hidden) { e.preventDefault(); close(); }
    else if (e.key === 'Tab') close();
  });
  list.addEventListener('mousedown', e => { if (e.target.closest('[role="option"]')) e.preventDefault(); });
  list.addEventListener('click', e => { const choice = e.target.closest('[role="option"]'); if (choice) choose(visibleChoices[Number(choice.dataset.index)]); });
  // The search bar stretches across the row; only the actual input and list are inside.
  document.addEventListener('pointerdown', onOutsidePress, true);
  document.addEventListener('click', onOutsidePress, true);
  input.addEventListener('focusout', e => {
    if (e.relatedTarget && !list.contains(e.relatedTarget)) {
      dismissedByOutside = true;
      close();
    }
  });
  window.addEventListener('resize', position, {passive:true});
  window.addEventListener('scroll', position, {passive:true});
  window.visualViewport?.addEventListener('resize', position, {passive:true});
  clear.addEventListener('click', () => {
    input.value = '';
    selected = null;
    filter();
    close();
    focusInputSilently();
  });
  document.querySelector('.community-recommendation')?.addEventListener('click', () => { if (input.value) { input.value = ''; selected = null; filter(); close(); } });
  form.hidden = false;
})();
