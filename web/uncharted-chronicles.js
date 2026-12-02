import { registeredFileUrl as fileUrl, sourceUrl } from './data-source.js';
import { annoHref, annoNavigation } from './dk4-anno.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fits = { close: '형태 근접', partial: '부분 참고', role: '역할 참고', none: '대응 없음', incomplete: '불완전 자료' };
const link = (file, label, className = '') => fileUrl(file) ? `<a class="${className}" href="${escape(fileUrl(file))}" target="_blank" rel="noopener">${escape(label)} ↗</a>` : '<span>파일 연결 확인 필요</span>';
function media(file, alt, eager = false, frame = null) {
  const image = `<img crossorigin="anonymous" src="${escape(fileUrl(file))}" alt="${escape(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async"><span hidden>이미지를 불러오지 못했습니다.</span>`;
  return `<div class="uc-media">${fileUrl(file) ? `<a href="${escape(fileUrl(file))}" target="_blank" rel="noopener" aria-label="${escape(alt)} 크게 보기">${frame?.index === 0 && frame?.width === frame?.height ? `<span class="uc-first-frame">${image}</span>` : image}</a>` : '<span>연결된 이미지 없음</span>'}</div>`;
}
export function filterFleet(ships, route) {
  const q = (route.q || '').trim().toLocaleLowerCase();
  return ships.filter(ship => (!route.ship || ship.id === route.ship) && (!route.group || ship.family === route.group) &&
    (!q || `${ship.id} ${ship.name} ${ship.role} ${ship.skills.join(' ')} ${Object.values(ship.references).map(r => `${r.label} ${fits[r.fit]}`).join(' ')}`.toLocaleLowerCase().includes(q)));
}

export function createChroniclesBrowser() {
  let generation = 0;
  const viewers = new Map();
  function closeViewer(panel, restore = false) {
    viewers.get(panel)?.clear(); viewers.delete(panel);
    panel.querySelector('.uc-viewer').hidden = true;
    panel.querySelector('.uc-model-controls').hidden = true;
    panel.querySelector('.uc-media').hidden = false;
    const button = panel.querySelector('[data-model]');
    button.disabled = false; button.textContent = '3D 나란히 보기'; button.setAttribute('aria-expanded', 'false');
    panel.querySelector('[role="status"]').textContent = '정적 모델 · 선택하면 불러옵니다.';
    if (restore) button.focus();
  }
  function stop() { generation++; for (const panel of [...viewers.keys()]) closeViewer(panel); }
  function heading(data, route) {
    return `<header class="uc-heading"><p class="eyebrow">대항해시대4에서 시작한 항해 · 독자적인 신작의 설계</p><h1 tabindex="-1">${escape(data.title)}</h1><p>${escape(data.status)}</p>${annoNavigation(route)}</header>`;
  }
  function grades(ship) {
    return `<ol class="uc-variants" aria-label="${escape(ship.name)} 세 등급 버전">${ship.variants.map(v => `<li><b class="uc-grade" data-grade="${v.grade}">${v.grade}</b><span>${escape(v.name)}</span></li>`).join('')}</ol>`;
  }
  function vision(root, data) {
    root.insertAdjacentHTML('beforeend', `<section class="uc-intro" aria-labelledby="uc-vision-title"><div><p class="eyebrow">항해의 낭만, 내가 키우는 항구와 함대</p><h2 id="uc-vision-title">세계를 항해하고,<br>돌아올 항구를 키운다.</h2><p>교역으로 실어 온 곡물과 목재가 마을을 바꾸고, 성장한 항구가 더 강한 함대를 만듭니다. 바다에서는 진형과 두 스킬로 싸우고, 맞닿은 갑판에서는 선원들의 충돌을 가까이서 봅니다.</p><div class="uc-actions"><a class="game-action" href="${annoHref({ view: 'fleet' })}">35종 함선 비교하기</a><a href="${annoHref({ view: 'gdd' })}">전체 GDD 읽기 ↗</a></div></div><dl class="uc-numbers"><div><dt>기본 선종</dt><dd>${data.count}<small>일반 34 + 이벤트 1</small></dd></div><div><dt>성장 버전</dt><dd>${data.versionCount}<small>선종마다 세 등급</small></dd></div><div><dt>함선별 액티브</dt><dd>2<small>같은 선종은 같은 두 스킬</small></dd></div></dl></section>
      <section class="uc-origin-target" aria-label="원작에서 완성작의 방향으로"><figure>${media(data.vision.original, '대항해시대4 함부르크 원작 참고 화면', true)}<figcaption><p class="eyebrow">출발점 · 원작 참고</p><h2>항구를 찾아가는 세계</h2><p>전 세계 항로, 시세 차익, 동료와 함대. 항해와 귀항이 반복되는 모험의 흐름을 이어갑니다.</p></figcaption></figure><figure>${media(data.vision.target, '문명식 항구 성장을 위한 기존 함부르크 콘셉트', true)}<figcaption><p class="eyebrow">Uncharted Chronicles · 목표 방향</p><h2>항구와 함께 커지는 세계</h2><p>인구·식량·생산·조선소가 연결되고, 다음 원정을 준비하는 선택이 마을의 모습으로 드러납니다.</p><small>기존 항구 콘셉트 · 최종 채택 및 완성 게임 화면 아님</small></figcaption></figure></section>
      <section class="uc-section"><p class="eyebrow">한 원정으로 연결되는 다섯 가지 재미</p><h2>어디로 갈지, 무엇을 싣고 돌아올지.</h2><div class="uc-pillars">${[
        ['01', '세계 항해와 교역', '대항해시대4 참고', '실제 지리의 항구를 잇고, 거리·시세·보급·위험을 따져 항로를 고릅니다. 화물칸에는 이익과 마을의 필요가 함께 실립니다.'],
        ['02', '내가 키우는 항구', '문명 참고', '식량 잉여로 인구를 늘리고 작업 부지와 건설 순서를 정합니다. 정착촌에서 교역항, 거점 도시로 성장합니다.'],
        ['03', '실시간 함대 지휘', 'Anno 참고', '선회 반경, 바람과 현측 포격 각도를 읽습니다. 정찰·수송·호위·포격선의 배치가 결과를 바꿉니다.'],
        ['04', '함선마다 두 액티브', 'Seven Knights 참고', '같은 조작 안에서 함선의 스킬 조합을 선택합니다. 집중 사격, 이탈, 수리와 접현을 쿨타임에 맞춰 지휘합니다.'],
        ['05', '몸으로 느껴지는 갑판전', 'TABS 연출 참고', '충돌·밀림·균형·넘어짐으로 백병전의 힘을 보여줍니다. 지휘 결과는 포획, 손실과 다음 항해에 이어집니다.']
      ].map(([n, title, ref, copy]) => `<article><span class="uc-index">${n}</span><p class="eyebrow">${ref}</p><h3>${title}</h3><p>${copy}</p></article>`).join('')}</div></section>
      <section class="uc-section"><h2>원정의 결과가 다음 원정을 만든다</h2><ol class="uc-loop">${['항구 수요·건설 확인', '함대 편성·적재', '항해·교역·조우', '하역·판매·수리', '마을과 함대 성장'].map(t => `<li>${t}</li>`).join('')}</ol><p>목재를 팔면 다음 무역의 자금이 되고, 창고에 남기면 조선소가 자랍니다. 호위선을 늘리면 화물은 줄지만 위험한 항로를 통과할 여지가 생깁니다.</p></section>
      <section class="uc-section uc-growth"><div><p class="eyebrow">35개 선체 · 105개 성장 버전</p><h2>좋은 배는 역할이 선명하다.</h2><p>각 선종은 연속된 세 등급을 가집니다. C급 두 척을 합쳐 B급, B급 두 척을 합쳐 A급으로 성장시킵니다. 상위 선종은 설계도와 자재로 SS·SSS까지 발전합니다.</p><p>같은 선종은 모델을 공유하고 <strong>림·제한된 발광·짧은 이펙트</strong>로 등급을 표현합니다. 아래 색은 설명용 표기이며 실제 셰이더 결과는 아닙니다.</p></div><div><ol class="uc-grade-scale">${data.grades.map(g => `<li><b class="uc-grade" data-grade="${g.grade}">${g.grade}</b><span>${g.count}버전</span></li>`).join('')}</ol><p class="uc-small">C·B·A / B·A·S / A·S·SS / S·SS·SSS 중 한 구간을 사용합니다. SSS에는 전열함·바크·쉽·철갑선과 이벤트 유령선이 포함됩니다.</p></div></section>
      <section class="uc-section"><h2>현재 작업이 끝난 뒤, 순서대로 검증한다</h2><ol class="uc-phases"><li><b>1 · 항해와 귀항</b><p>한 해역의 세 항구, 교역·마을 성장, 세 가지 함선 역할과 두 액티브를 연결합니다.</p></li><li><b>2 · 함대와 갑판전</b><p>접현·백병전의 결과를 해전과 연결하고, 합체·등급 표현을 검증합니다.</p></li><li><b>3 · 더 넓은 세계</b><p>추가 해역과 상위 선종을 확장합니다. 같은 항해사로 떠나는 미로 유적은 선택형 후속 콘텐츠입니다.</p></li></ol><p class="uc-small">이 페이지는 제작 참고와 설계안입니다. 원작·Anno 자료는 내부 비교용이며 신작의 에셋 채택을 뜻하지 않습니다.</p><div class="uc-actions"><a href="${annoHref({ view: 'gdd' })}">규칙·스킬·검증 기준을 GDD에서 읽기 ↗</a><a href="https://gdg.genesisframeworks.com/analysis" target="_blank" rel="noopener">Genesis 게임 분석 ↗</a></div></section>`);
  }
  function referencePanel(ship, source) {
    const ref = ship.references[source], item = ref.item, key = `${ship.id}-${source}`;
    return `<section class="uc-panel" data-reference="${key}" aria-label="${escape(ship.name)} Anno ${source} 비교"><div class="uc-panel-heading"><span>Anno ${source}</span><b class="uc-fit" data-fit="${ref.fit}">${fits[ref.fit]}</b></div>${item ? media(item.preview, `${ref.label || item.name} 정적 모델 참고`) : '<div class="uc-media uc-absent"><span>직접 대응 선형 없음</span></div>'}<div class="uc-panel-copy"><h3>${escape(ref.label || '독자 선체 설계 필요')}</h3><p>${escape(ref.reason)}</p>${item ? `<p class="uc-small">${item.missingCount ? `누락 참조 ${item.missingCount}건 · ` : ''}정적 추출 모델${item.specialMaterial ? ' · 특수 재질 미복원' : ''}</p><div class="uc-reference-links"><a data-remember href="${annoHref({ anno: source, item: item.id })}">모델 상세·원본 근거 ↗</a>${item.model ? `<button type="button" data-model="${key}" aria-label="${escape(ship.name)} · Anno ${source} 3D 나란히 보기" aria-expanded="false" aria-controls="uc-viewer-${key}">3D 나란히 보기</button>` : ''}</div>` : ''}</div>${item?.model ? `<div id="uc-viewer-${key}" class="uc-viewer" hidden></div><div class="uc-model-controls" hidden><button type="button" data-camera="quarter">사선</button><button type="button" data-camera="top">탑뷰</button><button type="button" data-zoom="0.8">확대</button><button type="button" data-zoom="1.25">축소</button><label>재질<select><option value="lit">조명</option><option value="clay">형태</option><option value="wire">와이어</option></select></label><button type="button" data-close>3D 닫기</button></div><p class="uc-model-status" role="status">정적 모델 · 선택하면 불러옵니다.</p>` : ''}</section>`;
  }
  function fleet(root, data, route, previous) {
    root.insertAdjacentHTML('beforeend', `<section aria-labelledby="uc-fleet-title"><h2 id="uc-fleet-title">35종, 원작에서 새로운 함대로</h2><p>원작 → 기존 리메이크 원화 → Anno 117 → Anno 1800 순서로 비교합니다. 형태가 다른 후보는 부분·역할 참고로 표시하며, 같은 참고 모델을 여러 선종에 연결할 수 있습니다.</p><p class="uc-small">일반 34종 + 이벤트 유령선 038 · 031/032 소형범선은 서로 다른 선종 · 3D는 최대 두 개를 함께 열 수 있습니다.</p><search><form class="uc-filters" aria-label="함선 비교 검색"><label>선종·역할·스킬 검색<input name="q" type="search" maxlength="100" placeholder="갤리, 014, 수송, 급선회"></label><label>선박 계열<select name="group"><option value="">모든 계열</option>${data.families.map(f => `<option value="${escape(f)}">${escape(f)}</option>`).join('')}</select></label><label>선종 선택<select name="ship"><option value="">35종 전체</option>${data.ships.map(s => `<option value="${s.id}">${s.id} · ${escape(s.name)}</option>`).join('')}</select></label></form></search><div class="portrait-list-summary"><p id="uc-results" role="status"></p><button type="button" class="text-button" id="uc-reset">필터 초기화</button></div><div class="uc-fleet-list"></div></section>`);
    const form = root.querySelector('form'), list = root.querySelector('.uc-fleet-list');
    for (const key of ['q', 'group', 'ship']) form.elements[key].value = route[key] || '';
    function paint(filters) {
      stop();
      const ships = filterFleet(data.ships, filters);
      root.querySelector('#uc-results').textContent = `${ships.length}종 / 전체 35종 · ${ships.length * 3}개 등급 버전`;
      list.innerHTML = ships.map(ship => `<article class="uc-ship" id="uc-ship-${ship.id}" aria-labelledby="uc-name-${ship.id}"><header><div><p class="eyebrow">${escape(ship.family)} · ${escape(ship.role)}</p><h2 id="uc-name-${ship.id}"><span>${ship.id}</span> ${escape(ship.name)}</h2></div><a href="${annoHref({ view: 'fleet', ship: ship.id })}" aria-label="${escape(ship.name)} ${ship.id} 비교 고유 링크">이 선종만 보기 ↗</a></header><div class="uc-comparison"><section class="uc-panel" aria-label="${escape(ship.name)} 원작"><div class="uc-panel-heading"><span>대항해시대4</span><b>원작 이미지</b></div>${media(ship.original, `${ship.id} ${ship.name} 원작 이미지`, false, ship.originalFrame)}<div class="uc-panel-copy"><h3>원작의 선형과 비율</h3><p>${escape(ship.originalNote || '기존 35종 목록의 원작 정지화입니다. 이름이 같아도 선종 ID로 구분합니다.')}</p>${link(ship.original, '원작 크게 보기')}</div></section><section class="uc-panel uc-target" aria-label="${escape(ship.name)} 리메이크 원화"><div class="uc-panel-heading"><span>리메이크 방향</span><b>기존 원화</b></div>${media(ship.artwork, `${ship.id} ${ship.name} 기존 리메이크 원화`)}<div class="uc-panel-copy"><h3>이 선종이 향할 모습</h3><p>기존 제작 원화와 Anno의 구조를 비교합니다. 신작 최종 채택·게임 구현과는 구분합니다.</p>${link(ship.artwork, '원화 크게 보기')}</div></section>${referencePanel(ship, '117')}${referencePanel(ship, '1800')}</div><footer class="uc-ship-design"><div><p class="eyebrow">Uncharted Chronicles · 세 버전 설계</p>${grades(ship)}</div><div><p class="eyebrow">고유 액티브 2개</p><ol class="uc-skills">${ship.skills.map((s, i) => `<li><span>${i + 1}</span>${escape(s)}</li>`).join('')}</ol><a data-remember href="${annoHref({ view: 'gdd' })}">스킬 효과·합체 규칙 보기 ↗</a></div></footer></article>`).join('') || '<p class="portrait-notice">조건에 맞는 선종이 없습니다. 필터를 초기화해 주세요.</p>';
      bindImages(list);
    }
    function change() {
      const filters = { view: 'fleet', q: form.elements.q.value, group: form.elements.group.value, ship: form.elements.ship.value };
      history.replaceState(history.state, '', annoHref(filters)); paint(filters);
    }
    form.addEventListener('submit', e => { e.preventDefault(); change(); });
    form.elements.q.addEventListener('input', change);
    for (const key of ['group', 'ship']) form.elements[key].addEventListener('change', change);
    root.querySelector('#uc-reset').addEventListener('click', () => { form.reset(); change(); form.elements.q.focus(); });
    list.addEventListener('click', async event => {
      const button = event.target.closest('[data-model], [data-close], [data-camera], [data-zoom]');
      if (!button) return;
      const panel = button.closest('.uc-panel');
      if (button.hasAttribute('data-close')) { closeViewer(panel, true); return; }
      if (button.dataset.camera) { viewers.get(panel)?.view(button.dataset.camera === 'top'); return; }
      if (button.dataset.zoom) { viewers.get(panel)?.zoom(Number(button.dataset.zoom)); return; }
      if (viewers.has(panel)) { closeViewer(panel); return; }
      const current = generation, [id, source] = button.dataset.model.split('-');
      const item = data.ships.find(s => s.id === id).references[source].item;
      button.disabled = true;
      const status = panel.querySelector('[role="status"]');
      status.textContent = '3D 모델 불러오는 중…';
      try {
        const { ModelViewer } = await import('./viewer.js');
        if (current !== generation || !panel.isConnected) return;
        if (viewers.size >= 2) closeViewer(viewers.keys().next().value);
        const container = panel.querySelector('.uc-viewer');
        panel.querySelector('.uc-media').after(container);
        container.hidden = false; panel.querySelector('.uc-model-controls').hidden = false;
        panel.querySelector('.uc-media').hidden = true;
        const viewer = new ModelViewer(container, text => { status.textContent = text; });
        viewers.set(panel, viewer); viewer.setMaterial(panel.querySelector('select').value);
        button.setAttribute('aria-expanded', 'true'); button.textContent = '3D 접기';
        await viewer.load({ ...item.model, url: fileUrl(item.model) });
        if (viewers.get(panel) === viewer) {
          const canvas = container.querySelector('canvas');
          canvas?.setAttribute('aria-label', `${item.name} · 마우스로 회전, 사선·탑뷰 버튼으로 시점 변경`);
        }
      } catch { if (current === generation) { if (viewers.has(panel)) closeViewer(panel); status.textContent = '3D를 불러오지 못했습니다. 다시 열거나 모델 상세에서 확인하세요.'; } }
      finally { if (current === generation) button.disabled = false; }
    });
    list.addEventListener('change', event => { if (event.target.matches('.uc-model-controls select')) viewers.get(event.target.closest('.uc-panel'))?.setMaterial(event.target.value); });
    root.addEventListener('click', event => {
      const anchor = event.target.closest('a[data-remember]');
      if (anchor && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        anchor.id ||= 'uc-return-'+anchor.closest('.uc-ship').id+'-'+[...list.querySelectorAll('[data-remember]')].indexOf(anchor);
        history.replaceState({ ...history.state, chroniclesBrowse: { hash: location.hash, y: scrollY, id: anchor.id } }, '');
      }
    });
    paint(route);
    const saved = history.state?.chroniclesBrowse;
    if (saved?.hash === location.hash && (previous?.item || previous?.view === 'gdd')) requestAnimationFrame(() => {
      if (!root.isConnected) return;
      // Generated IDs are only needed for return focus, and don't change source identities.
      const anchors = [...list.querySelectorAll('[data-remember]')];
      anchors.forEach((a, i) => { a.id = 'uc-return-'+a.closest('.uc-ship').id+'-'+i; });
      (root.querySelector('#'+saved.id) || root.querySelector('h1')).focus({ preventScroll: true });
      window.scrollTo(0, saved.y);
    });
  }
  async function gdd(root, data, route) {
    const current = generation;
    const [{ marked }, { default: DOMPurify }] = await Promise.all([import('./vendor/marked/lib/marked.esm.js'), import('./vendor/dompurify/dist/purify.es.mjs')]);
    if (current !== generation || !root.isConnected) return;
    root.insertAdjacentHTML('beforeend', `<div class="uc-actions"><p>원작 비교용 기존 설계 · 현재 작업 이후의 차별화 설계</p><a href="#game=uncharted-chronicle&section=gdd">신작 초기 GDD v0.1 읽기 ↗</a>${link(data.gdd.file, '기존 GDD 원문 열기')}</div><div class="uc-gdd-layout"><nav class="uc-toc" aria-label="GDD 목차"></nav><article class="uc-gdd"></article></div>`);
    const article = root.querySelector('.uc-gdd');
    const content = DOMPurify.sanitize(marked.parse(data.gdd.markdown), { RETURN_DOM_FRAGMENT: true, FORBID_TAGS: ['style', 'iframe', 'form', 'input'] });
    content.querySelectorAll('img').forEach(img => {
      const registered = data.gdd.images?.find(row => row.file?.url === img.getAttribute('src'));
      if (!registered || !fileUrl(registered.file)) { img.replaceWith(document.createTextNode(img.alt)); return; }
      img.crossOrigin = 'anonymous'; img.loading = 'lazy'; img.decoding = 'async';
      img.width = registered.width; img.height = registered.height;
      img.src = fileUrl(registered.file);
      img.addEventListener('error', () => img.replaceWith(document.createTextNode(`${img.alt} · 이미지를 불러오지 못했습니다.`)), { once: true });
    });
    article.replaceChildren(content);
    const title = article.querySelector('h1'); if (title) title.remove();
    const headings = [...article.querySelectorAll('h2')];
    root.querySelector('.uc-toc').innerHTML = '<p class="eyebrow">설계 목차</p><ol>'+headings.map((h, i) => { h.id = 'uc-chapter-'+i; h.tabIndex = -1; return `<li><a href="${annoHref({ view: 'gdd', chapter: String(i) })}"${Number(route.chapter) === i && route.chapter !== '' ? ' aria-current="location"' : ''}>${escape(h.textContent)}</a></li>`; }).join('')+'</ol>';
    article.querySelectorAll('a').forEach(a => { if (a.getAttribute('href')?.startsWith('/files/')) a.href = sourceUrl(a.getAttribute('href')); if (/^https?:/.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; } });
    article.querySelectorAll('table').forEach((table, i) => { const wrap = document.createElement('div'); wrap.className = 'uc-table-scroll'; wrap.tabIndex = 0; wrap.setAttribute('role', 'region'); wrap.setAttribute('aria-label', `GDD 표 ${i + 1} · 가로 스크롤`); table.before(wrap); wrap.append(table); });
    if (route.chapter !== '') requestAnimationFrame(() => { if (root.isConnected) headings[Number(route.chapter)]?.focus(); });
  }
  function bindImages(root) {
    root.querySelectorAll('.uc-media img').forEach(img => img.addEventListener('error', () => { img.hidden = true; img.nextElementSibling.hidden = false; }, { once: true }));
  }
  async function show(root, data, route, previous, hadFocus) {
    root.className = 'uncharted-chronicles'; root.innerHTML = heading(data, route);
    if (route.view === 'fleet') fleet(root, data, route, previous);
    else if (route.view === 'gdd') await gdd(root, data, route);
    else vision(root, data);
    bindImages(root);
    if (hadFocus && route.chapter === '' && !history.state?.chroniclesBrowse) root.querySelector('h1')?.focus({ preventScroll: true });
  }
  return { show, stop };
}
