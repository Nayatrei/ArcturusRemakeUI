import { attachArtworkChoices } from './artwork-selection.js';
import { registeredFileUrl } from './data-source.js';
import { unregisteredPane } from './dk4-portraits.js';

export const artworkSections = {
  cities: '도시 원화', scenes: '배경·이벤트', ships: '선박', items: '아이템', interface: 'UI·지도',
};
const states = { unregistered: '미등록', user_selected: '사용자 선택', pending_user_review: '검토 대기', historical_concept: '이전 시안', unavailable: '파일 확인 필요' };
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
const pageSize = 36;
const shipViews = { exterior: '외형', interior: '내부', sprites: '스프라이트', creatures: '해양괴수' };
const shipItemView = item => item.group === '해양괴수' ? 'creatures' : item.group === 'DeckShip' ? 'interior' : item.group === 'StlShip' ? 'exterior' : 'sprites';

export function artworkRoute(params) {
  return { q: (params.get('q') || '').slice(0, 100), group: (params.get('group') || '').slice(0, 100),
    status: Object.hasOwn(states, params.get('status')) ? params.get('status') : '',
    page: Math.min(1000, Math.max(1, Number.parseInt(params.get('page'), 10) || 1)),
    item: params.get('item') || '', version: params.get('version') || '',
    ...(params.get('section') === 'ships' && Object.hasOwn(shipViews, params.get('view')) ? { view: params.get('view') } : {}) };
}

export function artworkHref(route) {
  const params = new URLSearchParams({ game: 'dk4', section: route.section });
  if (route.section === 'ships' && Object.hasOwn(shipViews, route.view)) params.set('view', route.view);
  for (const key of ['q', 'group', 'status', 'page', 'item', 'version']) {
    if (route[key] && !(key === 'page' && route[key] === 1)) params.set(key, route[key]);
  }
  return '#' + params;
}

const isArtworkReview = item => Object.hasOwn(item, 'displayVersionKey');
const reviewCover = item => item.versions.find(v => v.key === (item.selectedVersionKey || item.displayVersionKey));

export function artworkState(item) {
  if (isArtworkReview(item)) {
    if (!registeredFileUrl(reviewCover(item)?.file)) return 'unavailable';
    return item.selectedVersionKey ? 'user_selected' : 'pending_user_review';
  }
  const original = item.versions.find(v => v.key === item.originalVersionKey);
  const current = item.versions.find(v => v.key === item.currentVersionKey);
  if ((item.originalVersionKey && !registeredFileUrl(original?.file)) || (item.currentVersionKey && !registeredFileUrl(current?.file))) return 'unavailable';
  return current ? current.acceptance : 'unregistered';
}

export function artworkView(route, items = []) {
  if (route.section !== 'ships') return '';
  const item = items.find(item => item.id === route.item);
  if (item) return shipItemView(item);
  if (Object.hasOwn(shipViews, route.view)) return route.view;
  return route.group ? shipItemView({ group: route.group }) : 'exterior';
}

export function filterArtwork(items, route) {
  const query = (route.q || '').trim().normalize('NFKC').toLowerCase();
  const view = artworkView(route, items);
  const matches = items.filter(item => (!view || shipItemView(item) === view) &&
    (!route.group || item.group === route.group) && (!route.status || artworkState(item) === route.status) &&
    [item.name, item.group, item.number, item.sourceLabel, ...item.versions.map(v => v.file?.name || v.label)].join(' ').normalize('NFKC').toLowerCase().includes(query));
  return view === 'exterior' ? matches.sort((a, b) => Number(b.group === 'StlShip') - Number(a.group === 'StlShip') ||
    (a.group === 'StlShip' && b.group === 'StlShip' ? String(a.number).localeCompare(String(b.number), 'en', { numeric: true }) : 0)) : matches;
}

function pane(item, version, title, detail, controls = '') {
  const url = registeredFileUrl(version?.file);
  if (!version) return unregisteredPane(title);
  return `<figure class="artwork-pane"><figcaption><strong>${escape(title)}</strong>${detail ? `<span>${escape(version.label)} · ${version.width || '?'}×${version.height || '?'}</span>` : ''}</figcaption>
    <div class="artwork-media">${url ? `<img crossorigin="anonymous" src="${escape(url)}" alt="${escape(item.name + ' ' + version.label)}" width="${Number(version.width)}" height="${Number(version.height)}" loading="${detail ? 'eager' : 'lazy'}" decoding="async"><span hidden class="portrait-missing">이미지를 불러오지 못했습니다.</span>` : '<span class="portrait-missing">파일 확인 필요</span>'}</div>${controls}</figure>`;
}

export function artworkPair(item, key = '', detail = false) {
  if (isArtworkReview(item)) {
    const view = item.versions.find(v => v.key === key) || reviewCover(item);
    return `<div class="artwork-pair artwork-single">${pane(item, view, view?.label, false)}</div>`;
  }
  const original = item.versions.find(v => v.key === item.originalVersionKey);
  const current = item.versions.find(v => v.key === item.currentVersionKey);
  const requested = item.versions.find(v => v.key === key);
  const source = requested?.acceptance === 'reference' ? requested : original;
  const target = requested && requested.acceptance !== 'reference' ? requested : current;
  const model = item.versions.find(v => v.acceptance === 'unity_capture');
  const modelPane = model && target?.acceptance !== 'unity_capture' ? `<div class="artwork-pair artwork-single">${pane(item, model, 'Unity 모델', detail)}</div>` : '';
  const targetTitle = target?.acceptance === 'unity_capture' ? 'Unity 모델' : target?.acceptance === 'historical_concept' ? '이전 시안' : '새 원화';
  if (item.originalGameCounterpart === false) return `<div class="artwork-pair artwork-single">${target ? pane(item, target, targetTitle, detail) : unregisteredPane()}</div>${modelPane}`;
  return `<div class="artwork-pair">${source ? pane(item, source, '원작', detail) : unregisteredPane('원작', '원작 연결 미확인')}
    ${target ? pane(item, target, targetTitle, detail) : unregisteredPane()}</div>${modelPane}`;
}

function reviewDetail(root, item, route, previous, hadFocus, backLink) {
  const candidates = item.versions.filter(v => v.stage !== 'history');
  const past = item.versions.filter(v => v.stage === 'history');
  const requested = item.versions.find(v => v.key === route.version);
  const historyOpen = past.some(v => v.key === (requested?.key || item.selectedVersionKey));
  const reviewPane = version => pane(item, version, version.label, false,
    `${version.runtimeApplied === true ? '<span class="artwork-review-applied">게임 적용</span>' : ''}
    <div class="artwork-review-actions" data-artwork-actions>${registeredFileUrl(version.file)
      ? `<button class="portrait-link" type="button" data-review-zoom="${escape(version.key)}" aria-label="${escape(version.label)} 크게 보기">크게 보기</button>` : ''}</div>`);
  root.innerHTML = `<article class="artwork-detail artwork-review"><div>${backLink}</div>
    <div class="portrait-person-head"><p class="portrait-meta">Uncharted Chronicle UI 시안</p>
      <h1 id="artwork-title" tabindex="-1">${escape(item.name)}</h1></div>
    ${route.version && !requested ? '<p class="portrait-notice" role="status">요청한 시안을 찾을 수 없습니다.</p>' : ''}
    <div class="artwork-review-gallery" data-choice-review>
      <h2>후보 비교</h2><div class="artwork-review-grid">${candidates.map(reviewPane).join('')}</div>
      ${past.length ? `<details class="artwork-review-history"${historyOpen ? ' open' : ''}><summary>과정본 ${past.length}장</summary>
        <div class="artwork-review-grid">${past.map(reviewPane).join('')}</div></details>` : ''}
    </div><dialog class="portrait-zoom artwork-zoom" aria-labelledby="artwork-zoom-title"></dialog></article>`;
  const gallery = root.querySelector('.artwork-review-gallery');
  gallery.addEventListener('choice-updated', ({ detail }) => {
    item.selectedVersionKey = detail.selectionValid ? detail.selection?.key || null : null;
  });
  void attachArtworkChoices(gallery, item, [...candidates, ...past].map(v => ({ id: v.file?.id, optionKey: v.key })));
  gallery.addEventListener('click', event => {
    const trigger = event.target.closest('[data-review-zoom]');
    if (!trigger) return;
    const version = item.versions.find(v => v.key === trigger.dataset.reviewZoom);
    if (!version) return;
    const dialog = root.querySelector('dialog');
    dialog.innerHTML = `<header><h2 id="artwork-zoom-title">${escape(item.name)} · ${escape(version.label)}</h2>
      <form method="dialog"><button autofocus>닫기</button></form></header>${artworkPair(item, version.key)}`;
    dialog.showModal();
  });
  document.title = item.name + ' · UI·지도 · Remake';
  const sameItem = previous?.section === route.section && previous?.item === route.item;
  if (!sameItem) window.scrollTo(0, 0);
  if (hadFocus) root.querySelector('h1').focus({ preventScroll: sameItem });
}

export function createArtworkBrowser() {
  let remembered;
  function list(root, archive, route, previous, hadFocus) {
    const items = filterArtwork(archive.items, { section: route.section, view: route.view });
    const groupNames = [...new Set(items.map(i => i.group))];
    const reviewGroup = route.section === 'interface' ? items.find(isArtworkReview)?.group : '';
    root.innerHTML = `<section class="artwork-browser"><div class="portrait-list-head"><p class="portrait-meta">대항해시대4</p><h1 id="artwork-title" tabindex="-1">${escape(archive.title)}</h1>
      <p class="portrait-meta">원작을 고르고 새 원화와 비교하세요. 빈칸은 미등록입니다.</p>
      ${reviewGroup ? `<a class="portrait-link artwork-review-entry" href="${escape(artworkHref({ section: route.section, group: reviewGroup }))}">Uncharted Chronicle UI 시안</a>` : ''}</div>
      ${route.section === 'ships' ? '<nav class="artwork-ship-tabs" aria-label="선박 보기"></nav>' : ''}
      ${archive.state === 'partial' ? '<p class="portrait-notice" role="status">일부 원화 파일의 연결을 확인해야 합니다.</p>' : ''}
      <search><form class="portrait-filters" aria-label="원화 검색 및 필터"><label class="portrait-search">자료 검색<input name="q" type="search" maxlength="100" placeholder="이름·번호·파일명"></label>
      <label>자료 구분<select name="group"><option value="">모든 자료</option>${groupNames.map(g => `<option>${escape(g)}</option>`).join('')}</select></label>
      <label>새 원화 상태<select name="status"><option value="">모든 상태</option>${Object.entries(states).map(([k, v]) => `<option value="${k}">${v}</option>`).join('')}</select></label></form></search>
      <div class="portrait-list-summary"><p class="portrait-results" role="status"></p><button class="text-button portrait-reset" type="button">필터 초기화</button></div>
      <ul class="artwork-grid" role="list"></ul><nav class="artwork-pages" aria-label="원화 목록 페이지"></nav></section>`;
    const form = root.querySelector('form');
    form.elements.q.value = route.q; form.elements.group.value = route.group; form.elements.status.value = route.status;
    const grid = root.querySelector('.artwork-grid');
    function paint(filters) {
      const matches = filterArtwork(items, filters);
      const pages = Math.max(1, Math.ceil(matches.length / pageSize));
      const page = Math.min(filters.page, pages);
      filters = { ...filters, page };
      root.querySelector('.portrait-results').textContent = `${matches.length}개 / ${route.view ? shipViews[route.view] + ' ' : ''}전체 ${items.length}개 · ${page}/${pages}페이지`;
      if (route.section === 'ships') root.querySelector('.artwork-ship-tabs').innerHTML = Object.entries(shipViews).map(([view, label]) => {
        const count = filterArtwork(archive.items, { section: 'ships', view }).length;
        const href = artworkHref({ ...filters, view, group: '', page: 1, item: '', version: '' });
        return `<a href="${escape(href)}"${view === route.view ? ' aria-current="page"' : ''}>${label}<span>${count}</span></a>`;
      }).join('');
      grid.innerHTML = matches.slice((page - 1) * pageSize, page * pageSize).map(item => `<li class="portrait-card artwork-card"><div class="portrait-card-head"><div><p>${escape(item.sourceLabel || item.group)}</p><h2>${escape(item.name)}</h2></div><div class="artwork-card-badges">${item.shipSize ? `<span class="ship-size-pill">${escape(item.shipSize)}</span>` : ''}<span class="portrait-status">${escape(states[artworkState(item)] || '기록 확인 필요')}</span></div></div>
        ${artworkPair(item)}<div class="portrait-card-foot"><span>${item.versions.length}개 이미지</span><a class="portrait-link" data-artwork="${escape(item.id)}" href="${escape(artworkHref({ ...filters, item: item.id }))}">${isArtworkReview(item) ? '시안 비교' : '원화 상세'} ↗</a></div></li>`).join('') || '<li class="portrait-notice">조건에 맞는 자료가 없습니다.</li>';
      root.querySelector('.artwork-pages').innerHTML = `${page > 1 ? `<a href="${escape(artworkHref({ ...filters, page: page - 1 }))}">← 이전</a>` : ''}<span>${page} / ${pages}</span>${page < pages ? `<a href="${escape(artworkHref({ ...filters, page: page + 1 }))}">다음 →</a>` : ''}`;
    }
    function filters() {
      const next = { section: route.section, view: route.view, q: form.elements.q.value, group: form.elements.group.value, status: form.elements.status.value, page: 1 };
      history.replaceState(history.state, '', artworkHref(next)); paint(next);
    }
    form.addEventListener('submit', e => e.preventDefault());
    form.elements.q.addEventListener('input', filters);
    form.elements.group.addEventListener('change', filters);
    form.elements.status.addEventListener('change', filters);
    root.querySelector('.portrait-reset').addEventListener('click', () => { form.reset(); filters(); form.elements.q.focus(); });
    grid.addEventListener('click', event => {
      const link = event.target.closest('[data-artwork]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      remembered = { hash: location.hash, y: window.scrollY, item: link.dataset.artwork };
      history.replaceState({ ...history.state, artworkBrowse: remembered }, '');
    });
    paint(route);
    const saved = [history.state?.artworkBrowse, remembered].find(s => s?.hash === location.hash);
    if (saved && (previous?.item || history.state?.artworkBrowse?.hash === location.hash)) {
      requestAnimationFrame(() => {
        if (location.hash !== saved.hash || !root.isConnected) return;
        const link = [...grid.querySelectorAll('[data-artwork]')].find(a => a.dataset.artwork === saved.item);
        (link || root.querySelector('h1')).focus({ preventScroll: true }); window.scrollTo(0, saved.y);
      });
    } else if (hadFocus) {
      const switchedView = route.section === 'ships' && previous?.section === 'ships' && !previous.item && previous.view !== route.view;
      (switchedView ? root.querySelector('.artwork-ship-tabs [aria-current]') : root.querySelector('h1')).focus();
    }
  }

  function detail(root, archive, route, previous, hadFocus) {
    const item = archive.items.find(i => i.id === route.item);
    const back = artworkHref({ ...route, item: '', version: '' });
    const backLink = `<a class="portrait-link" href="${escape(back)}">← ${escape(archive.title)}${route.view ? ' ' + shipViews[route.view] : ''} 목록</a>`;
    if (!item) { root.innerHTML = `<h1>자료를 찾을 수 없습니다</h1>${backLink}`; return; }
    if (isArtworkReview(item)) {
      const saved = history.state?.artworkBrowse;
      if (saved?.hash === back) remembered = saved;
      else if (remembered?.hash === back) {
        history.replaceState({ ...history.state, artworkBrowse: remembered }, '');
      }
      reviewDetail(root, item, route, previous, hadFocus, backLink);
      return;
    }
    const selected = item.versions.find(v => v.key === route.version) || item.versions.find(v => v.key === item.currentVersionKey) || item.versions.find(v => v.key === item.originalVersionKey);
    root.innerHTML = `<article class="artwork-detail"><div>${backLink}</div><div class="portrait-person-head"><p class="portrait-meta">${escape(item.sourceLabel || item.group)}</p><h1 id="artwork-title" tabindex="-1">${escape(item.name)}</h1></div>
      <div class="portrait-detail-controls"><label>원화·크기·이력 선택<select name="version">${item.versions.map(v => `<option value="${escape(v.key)}"${v === selected ? ' selected' : ''}>${escape(v.label)} · ${escape(v.acceptance === 'reference' ? '원작' : v.acceptance === 'unity_capture' ? 'Unity 모델 캡처' : states[v.acceptance] || '기록 확인 필요')}</option>`).join('')}</select></label><button class="portrait-zoom-open" type="button">크게 보기</button></div>
      ${route.version && route.version !== selected?.key ? '<p class="portrait-notice" role="status">요청한 이미지 이력을 찾을 수 없습니다.</p>' : ''}
      ${artworkPair(item, selected?.key, true)}${item.note ? `<p class="portrait-notice">${escape(item.note)}</p>` : ''}
      <details class="artwork-files"><summary>원본·교체 경로 및 파일</summary><p>아래 교체 위치에 새 PNG를 저장하고 자료 새로고침을 누르면 연결됩니다. 원작과 같은 복사본은 미등록으로 유지합니다.</p>
        ${item.targets.length ? `<h2>교체 위치</h2>${item.targets.map(path => `<p class="resource-path">${escape(path)}</p>`).join('')}<button type="button" data-copy>교체 경로 복사</button><p role="status" data-copy-status></p>` : '<p>이 시안의 원작 교체 슬롯은 미지정입니다.</p>'}
        <ul class="resource-links">${item.versions.map(v => `<li><strong>${escape(v.label)}</strong><p class="resource-path">${escape(v.path)}</p>${registeredFileUrl(v.file) ? `<a href="${escape(registeredFileUrl(v.file))}" target="_blank" rel="noopener">원본 열기 ↗</a> · <a href="${escape(registeredFileUrl(v.file))}?download=1">다운로드 ↓</a>` : '<p>파일 확인 필요</p>'}</li>`).join('')}</ul></details>
      <dialog class="portrait-zoom artwork-zoom" aria-labelledby="artwork-zoom-title"></dialog></article>`;
    document.title = item.name + ' · ' + archive.title + ' · Remake';
    const select = root.querySelector('select');
    select.addEventListener('change', () => { location.hash = artworkHref({ ...route, version: select.value }); });
    root.querySelector('[data-copy]')?.addEventListener('click', async () => {
      const status = root.querySelector('[data-copy-status]');
      try { await navigator.clipboard.writeText(item.targets.join('\n')); status.textContent = '교체 경로를 복사했습니다.'; }
      catch { status.textContent = '복사하지 못했습니다. 위 경로를 선택해 복사하세요.'; }
    });
    root.querySelector('.portrait-zoom-open').addEventListener('click', () => {
      const dialog = root.querySelector('dialog');
      dialog.innerHTML = `<header><h2 id="artwork-zoom-title">${escape(item.name)}</h2><form method="dialog"><button autofocus>닫기</button></form></header>${artworkPair(item, selected?.key, true)}`;
      dialog.showModal();
    });
    const sameItem = previous?.section === route.section && previous?.item === route.item;
    if (!sameItem) window.scrollTo(0, 0);
    if (hadFocus) (sameItem ? select : root.querySelector('h1')).focus({ preventScroll: sameItem });
  }
  return { show(root, archive, route, previous, hadFocus) {
    if (route.section === 'ships' && route.view !== artworkView(route, archive.items)) {
      route = { ...route, view: artworkView(route, archive.items) };
      history.replaceState(history.state, '', artworkHref(route));
    }
    root.classList.add('dk4-artwork');
    root.addEventListener('error', e => { if (e.target instanceof HTMLImageElement) { e.target.hidden = true; e.target.nextElementSibling.hidden = false; } }, true);
    if (route.item) detail(root, archive, route, previous, hadFocus); else list(root, archive, route, previous, hadFocus);
  } };
}
