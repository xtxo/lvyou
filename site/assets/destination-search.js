(() => {
  const host = document.querySelector('#destinations');
  const form = host?.querySelector('#destination-search');
  if (!form) return;
  const input = form.querySelector('#destination-query');
  const clear = form.querySelector('#destination-clear');
  const info = form.querySelector('#destination-results');
  const rows = [...host.querySelectorAll('.cards')];
  const clean = value => String(value ?? '').normalize('NFKC').toLocaleLowerCase().trim();
  const cards = rows.flatMap(row => [...row.children]).filter(card => card.matches('.card, .destination-entry'))
    .map(card => ({card, terms: clean([card.dataset.city, card.dataset.spot, card.dataset.category, card.dataset.originalTitle, card.querySelector('h3')?.textContent].join(' '))}));
  function filter() {
    const query = clean(input.value);
    const queryTerms = query.split(/\s+/);
    let total = 0;
    for (const {card, terms} of cards) {
      card.hidden = Boolean(query) && !queryTerms.every(term => terms.includes(term));
      if (!card.hidden) total++;
    }
    for (const row of rows) row.hidden = ![...row.children].some(card => !card.hidden);
    clear.hidden = !query;
    info.textContent = query ? (total ? `找到 ${total} 个地点` : '没有找到，试试别的城市或景点。') : '';
  }
  input.addEventListener('input', filter);
  input.addEventListener('search', filter);
  clear.addEventListener('click', () => { input.value = ''; filter(); input.focus(); });
  document.querySelector('.community-recommendation')?.addEventListener('click', () => { if (input.value) { input.value = ''; filter(); } });
  form.hidden = false;
})();