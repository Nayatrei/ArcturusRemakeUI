import { registeredFileUrl as fileUrl } from './data-source.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pageSize = 24;
export function annoRoute(params) {
  return { anno: params.get('anno') === '1800' ? '1800' : '117', q: (params.get('q') || '').slice(0, 100),
    ...(['vision', 'fleet', 'gdd'].includes(params.get('view')) ? { view: params.get('view'), ship: /^\d{3}$/.test(params.get('ship')) ? params.get('ship') : '', chapter: /^\d{1,2}$/.test(params.get('chapter')) ? params.get('chapter') : '' } : {}),
    group: params.get('group') || '', page: Math.min(1000, Math.max(1, Number.parseInt(params.get('page'), 10) || 1)), item: params.get('item') || '' };
}
export function annoHref(route = {}) {
  const params = new URLSearchParams({ game: 'dk4', section: 'anno', anno: route.anno === '1800' ? '1800' : '117' });
  for (const key of ['view', 'ship', 'chapter', 'q', 'group', 'page', 'item']) if (route[key] && !(key === 'page' && route[key] === 1)) params.set(key, route[key]);
  return '#' + params;
}
export function annoNavigation(route) {
  const views = [['vision', '완성작 비전'], ['fleet', '35종 함선 비교'], ['gdd', '상세 GDD']];
  return `<nav class="anno-sources" aria-label="Uncharted Chronicles 기획과 Anno 자료">${views.map(([view, label]) => `<a href="${annoHref({ view })}"${route.view === view ? ' aria-current="page"' : ''}>${label}</a>`).join('')}${['117', '1800'].map(source => `<a href="${annoHref({ anno: source })}"${!route.view && route.anno === source ? ' aria-current="page"' : ''}>Anno ${source} 자료</a>`).join('')}</nav>`;
}
export function filterAnno(items, route) {
  const q = (route.q || '').trim().toLocaleLowerCase();
  return items.filter(item => (!route.group || item.group === route.group) &&
    (!q || `${item.name} ${item.id} ${item.groupName} ${item.sourcePath}`.toLocaleLowerCase().includes(q)));
}
const fileLink = (file, label) => fileUrl(file) ? `<a href="${escape(fileUrl(file))}" target="_blank" rel="noopener">${escape(label)}</a>` : '<span>파일 연결 확인 필요</span>';
const size = bytes => `${(Number(bytes || 0) / 1024 / 1024).toFixed(1)} MB`;

export function createAnnoBrowser() {
  let remembered, viewer, generation = 0;
  function stop() { generation++; viewer?.clear(); viewer = null; }
  function heading(archive, route) {
    return `<header class="anno-heading"><p class="portrait-meta">대항해시대4 · 제작 참고 자료</p><h1 id="anno-title" tabindex="-1">Anno</h1>
      ${annoNavigation(route)}
      <p>${escape(archive.title)}의 ${archive.count.toLocaleString()}개 비교 자료입니다. 스킨·부품·수정판을 포함하며 서로 다른 선종이나 건물 수와는 다릅니다.</p>
      <p class="anno-scope">정적 레퍼런스 · 원작 애니메이션과 특수 셰이더는 재현하지 않았습니다.</p></header>`;
  }
  function documents(archive) {
    return `<details class="anno-documents"><summary>추출 안내·전체 색인·비교 시트</summary><ul>${archive.documents.map(row => `<li>${fileLink(row.file, row.label)}</li>`).join('')}</ul></details>`;
  }
  function list(root, archive, route, previous, hadFocus) {
    root.innerHTML = heading(archive, route) + documents(archive) + `<section aria-label="Anno 자료 목록">
      ${archive.unavailable ? '<p class="portrait-notice" role="status">일부 파일의 연결을 확인해야 합니다.</p>' : ''}
      <search><form class="portrait-filters anno-filters" aria-label="Anno 자료 검색"><label class="portrait-search">자료 검색<input name="q" type="search" maxlength="100" placeholder="이름·파일명·나무·바위"></label>
      <label>자료 분류<select name="group"><option value="">전체 분류</option>${archive.groups.map(group => `<option value="${escape(group.id)}">${escape(group.name)} (${group.count.toLocaleString()})</option>`).join('')}</select></label></form></search>
      <div class="portrait-list-summary"><p id="anno-results" role="status" tabindex="-1"></p><button class="text-button anno-reset" type="button">필터 초기화</button></div>
      <ul class="anno-grid" role="list"></ul><nav class="artwork-pages" aria-label="Anno 자료 페이지"></nav></section>`;
    const form = root.querySelector('form'), grid = root.querySelector('.anno-grid');
    form.elements.q.value = route.q; form.elements.group.value = route.group;
    function paint(filters) {
      const matches = filterAnno(archive.items, filters), pages = Math.max(1, Math.ceil(matches.length / pageSize));
      const page = Math.min(filters.page, pages); filters = { ...filters, page };
      root.querySelector('#anno-results').textContent = `${matches.length.toLocaleString()}개 / 전체 ${archive.count.toLocaleString()}개 · ${page}/${pages}페이지`;
      grid.innerHTML = matches.slice((page - 1) * pageSize, page * pageSize).map(item => `<li class="anno-card">
        <a data-anno="${escape(item.id)}" href="${escape(annoHref({ ...filters, item: item.id }))}">
        <div class="anno-thumb">${fileUrl(item.preview) ? `<img crossorigin="anonymous" src="${escape(fileUrl(item.preview))}" alt="" width="400" height="320" loading="lazy" decoding="async"><span hidden>이미지를 불러오지 못했습니다.</span>` : '<span>미리보기 연결 확인 필요</span>'}</div>
        <div class="anno-card-label"><p>${escape(item.groupName)}</p><h2>${escape(item.name)}</h2><p>${Number(item.triangles).toLocaleString()} triangles${item.missingCount ? ' · 일부 원본 미존재' : ''}${!item.available ? ' · 파일 확인 필요' : ''}</p><span>이미지·3D·자료 보기</span></div></a></li>`).join('') || '<li class="portrait-notice">조건에 맞는 자료가 없습니다.</li>';
      grid.querySelectorAll('img').forEach(img => img.addEventListener('error', () => { img.hidden = true; img.nextElementSibling.hidden = false; }, { once: true }));
      root.querySelector('.artwork-pages').innerHTML = `${page > 1 ? `<a href="${escape(annoHref({ ...filters, page: page - 1 }))}">이전</a>` : '<span>이전</span>'}<span>${page} / ${pages}</span>${page < pages ? `<a href="${escape(annoHref({ ...filters, page: page + 1 }))}">다음</a>` : '<span>다음</span>'}`;
    }
    function filters() {
      const next = { anno: route.anno, q: form.elements.q.value, group: form.elements.group.value, page: 1 };
      history.replaceState(history.state, '', annoHref(next)); paint(next);
    }
    form.addEventListener('submit', event => { event.preventDefault(); filters(); });
    form.elements.q.addEventListener('input', filters); form.elements.group.addEventListener('change', filters);
    root.querySelector('.anno-reset').addEventListener('click', () => { form.reset(); filters(); form.elements.q.focus(); });
    grid.addEventListener('click', event => {
      const link = event.target.closest('[data-anno]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      remembered = { hash: location.hash, y: window.scrollY, item: link.dataset.anno };
      history.replaceState({ ...history.state, annoBrowse: remembered }, '');
    });
    paint(route);
    const saved = [history.state?.annoBrowse, remembered].find(state => state?.hash === location.hash);
    if (saved && previous?.item) requestAnimationFrame(() => {
      if (location.hash !== saved.hash || !root.isConnected) return;
      const link = [...grid.querySelectorAll('[data-anno]')].find(a => a.dataset.anno === saved.item);
      (link || root.querySelector('h1')).focus({ preventScroll: true }); window.scrollTo(0, saved.y);
    });
    else if (hadFocus) root.querySelector(previous?.page !== route.page ? '#anno-results' : 'h1').focus();
  }
  function detail(root, archive, route, item, hadFocus) {
    const back = `<a class="portrait-link" href="${escape(annoHref({ ...route, item: '' }))}">${escape(archive.title)} 목록으로</a>`;
    if (!item) { root.innerHTML = heading(archive, route) + back + '<p role="status">해당 자료를 찾을 수 없습니다.</p>'; return; }
    const images = [{ label: '모델 미리보기', file: item.preview }, ...item.images].filter((row, i, all) => row.file && all.findIndex(r => r.file?.id === row.file.id) === i);
    const matches = archive.comparisons.filter(row => row.annoPreviewId === item.id);
    root.innerHTML = heading(archive, route) + `<article class="anno-detail">${back}<div><p class="portrait-meta">${escape(item.groupName)}</p><h2 id="anno-item-title" tabindex="-1">${escape(item.name)}</h2><p>${Number(item.triangles).toLocaleString()} triangles · ${size(item.model?.bytes)}</p></div>
      <div class="anno-image-controls"><label>비교 이미지<select id="anno-image">${images.map((image, i) => `<option value="${i}">${escape(image.label)}</option>`).join('')}</select></label><a id="anno-image-original" target="_blank" rel="noopener">이미지 원본 열기</a></div>
      <div class="anno-detail-image"><img crossorigin="anonymous" alt="" width="1600" height="1000"><p hidden role="status">이미지를 불러오지 못했습니다.</p></div>
      <section class="anno-model" aria-label="3D 모델"><div class="anno-model-actions"><button type="button" id="anno-load"${item.model ? '' : ' disabled'}>3D 모델 열기 (${size(item.model?.bytes)})</button>${fileUrl(item.model) ? `<a href="${escape(fileUrl(item.model))}?download=1">GLB 다운로드</a>` : ''}<span id="anno-model-status" role="status">선택하면 모델을 읽습니다.</span></div>
      <div id="anno-viewer" hidden></div><div class="anno-model-controls" hidden><button type="button" data-view="quarter">사선</button><button type="button" data-view="top">탑뷰</button><button type="button" data-zoom="0.8">확대</button><button type="button" data-zoom="1.25">축소</button><label>표현<select id="anno-material"><option value="original">원본 색</option><option value="lit" selected>조명</option><option value="clay">형태</option><option value="wire">와이어</option></select></label></div></section>
      ${item.notes.length ? `<ul class="anno-notes">${item.notes.map(note => `<li>${escape(note)}</li>`).join('')}</ul>` : ''}
      ${matches.length ? `<section><h3>대항해시대4 선박 비교</h3><ul>${matches.map(match => `<li><strong>${escape(match.name)} · ${escape(match.fit)}</strong><p>${escape(match.reason)}</p></li>`).join('')}</ul></section>` : ''}
      <details class="anno-documents"><summary>원본 경로·구성·관련 파일${item.missingCount ? ' · 일부 원본 미존재' : ''}</summary><p class="anno-path">${escape(item.sourcePath)}</p>
      <ul><li>${fileLink(item.spec, '구성·원본 참조 JSON')}</li>${item.sheet ? `<li>${fileLink(item.sheet, '비교 시트')}</li>` : ''}${item.files.map(row => `<li>${fileLink(row.file, row.label)}</li>`).join('')}</ul>
      ${item.missingCount ? `<p>설치본에 없는 참조 ${item.missingCount}건이 기록되어 있습니다. 전체 내용은 구성 JSON을 확인하세요.</p>` : ''}</details></article>`;
    const image = root.querySelector('.anno-detail-image img'), imageError = image.nextElementSibling, select = root.querySelector('#anno-image');
    function showImage() {
      const selected = images[Number(select.value)];
      image.hidden = !selected; imageError.hidden = !!selected;
      if (!selected) return;
      image.alt = `${item.name} · ${selected.label}`; image.src = fileUrl(selected.file);
      root.querySelector('#anno-image-original').href = fileUrl(selected.file);
    }
    image.addEventListener('error', () => { image.hidden = true; imageError.hidden = false; });
    select.addEventListener('change', showImage); showImage();
    root.querySelector('#anno-load').addEventListener('click', async event => {
      const button = event.currentTarget, current = generation;
      button.disabled = true;
      const status = root.querySelector('#anno-model-status'), container = root.querySelector('#anno-viewer');
      try {
        const { ModelViewer } = await import('./viewer.js');
        if (current !== generation || !root.isConnected) return;
        container.hidden = false; root.querySelector('.anno-model-controls').hidden = false;
        viewer?.clear();
        viewer = new ModelViewer(container, text => { status.textContent = text; });
        viewer.setMaterial(root.querySelector('#anno-material').value);
        await viewer.load({ ...item.model, url: fileUrl(item.model) });
      } catch { if (current === generation) status.textContent = '3D 도구를 불러오지 못했습니다. GLB 파일을 이용하거나 다시 시도하세요.'; }
      finally { if (current === generation) { button.disabled = false; button.textContent = '3D 다시 읽기'; } }
    });
    root.querySelectorAll('[data-view]').forEach(button => button.addEventListener('click', () => viewer?.view(button.dataset.view === 'top')));
    root.querySelectorAll('[data-zoom]').forEach(button => button.addEventListener('click', () => viewer?.zoom(Number(button.dataset.zoom))));
    root.querySelector('#anno-material').addEventListener('change', event => viewer?.setMaterial(event.target.value));
    if (hadFocus) root.querySelector('#anno-item-title').focus();
  }
  function show(root, archive, route, previous, hadFocus, item) {
    root.classList.add('dk4-anno');
    if (route.item) detail(root, archive, route, item, hadFocus);
    else list(root, archive, route, previous, hadFocus);
  }
  return { show, stop };
}
