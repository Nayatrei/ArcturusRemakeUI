import { registeredFileUrl } from './data-source.js';

const groups = { protagonists: '주인공', companions: '동료', npcs: '일반 NPC', enemies: '적군·세력', navy: '해군', pirates: '해적·사략선', others: '기타·미확정' };
const acceptance = {
  reference: '원작 자료',
  pending_user_review: '검토 대기',
  historical_concept: '이전 시안',
  revision_requested_by_user: '수정 요청',
  rejected_by_user: '반려',
  accepted_as_style_direction_for_transfer: '스타일 기준 채택',
  approved: '승인',
  unavailable: '파일 확인 필요',
  original_only: '미등록',
};
const filterStates = ['pending_user_review', 'approved', 'original_only', 'unavailable'];
const escape = value => String(value ?? '').replace(/[&<>"']/g, char => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]
));

export function portraitRoute(params) {
  const group = params.get('group') || '';
  const status = params.get('status') || '';
  return {
    q: (params.get('q') || '').slice(0, 100),
    group: Object.hasOwn(groups, group) ? group : '',
    status: filterStates.includes(status) ? status : '',
    person: params.get('person') || '',
    version: params.get('version') || '',
  };
}

function portraitHref(route = {}) {
  const params = new URLSearchParams({ game: 'dk4', section: 'portraits' });
  for (const key of ['q', 'group', 'status', 'person', 'version']) {
    if (route[key]) params.set(key, route[key]);
  }
  return '#' + params;
}

export function portraitVersions(person, key = '') {
  const original = person.versions.find(row => row.key === person.originalVersionKey);
  const current = person.versions.find(row => row.key === person.currentVersionKey);
  const selected = person.versions.find(row => row.key === key && (row !== original || !current)) || current || original;
  return { original, current, selected };
}

function personLabel(person) {
  const number = person.group === 'protagonists' ? person.heroNumber : (person.actorIndex ?? person.number);
  return [groups[person.group], Number.isInteger(number) ? ('#' + number) : '', person.faction, person.region].filter(Boolean).join(' · ');
}

function fixedCompanionLabel(person, heroes) {
  if (person.group !== 'companions' || !Number.isInteger(person.heroNumber)) return '';
  const hero = heroes.get(person.heroNumber);
  const label = hero ? `주인공 ${person.heroNumber} · ${hero} 고정 동료` : `주인공 ${person.heroNumber} 고정 동료`;
  return `<p class="portrait-affiliation">${escape(label)}</p>`;
}

function statusLabel(version) {
  return Object.hasOwn(acceptance, version?.acceptance) ? acceptance[version.acceptance] : '기록 확인 필요';
}

function portraitState(person) {
  const { original, current } = portraitVersions(person);
  if (person.originalVersionKey && !registeredFileUrl(original?.file)) return 'unavailable';
  if (!person.currentVersionKey) return registeredFileUrl(original?.file) ? 'original_only' : 'unavailable';
  return registeredFileUrl(current?.file) ? current.acceptance : 'unavailable';
}

export function filterPortraits(people, route) {
  const query = (route.q || '').trim().normalize('NFKC').toLowerCase();
  return people.filter(person => {
    if (route.group && person.group !== route.group) return false;
    if (route.status) {
      if (portraitState(person) !== route.status) return false;
    }
    const terms = [person.name, person.folderName, personLabel(person), person.side, ...(person.sourceActorIndices || [])].join(' ').normalize('NFKC').toLowerCase();
    return terms.includes(query);
  });
}

function portraitPane(person, version, title, { detail = false, eager = false } = {}) {
  const url = registeredFileUrl(version?.file);
  const label = version?.label || title;
  const width = Number.isInteger(version?.width) && version.width > 0 ? version.width : '';
  const height = Number.isInteger(version?.height) && version.height > 0 ? version.height : '';
  const dimensions = width && height ? ` width="${width}" height="${height}"` : '';
  const versionLabel = label.startsWith(title + ' · ') ? label.slice(title.length + 3) : label;
  const metadata = [title === '원작' ? '' : versionLabel, title === '원작' ? '' : statusLabel(version),
    width && height ? `${width}×${height}` : ''].filter(Boolean).join(' · ');
  return `<figure class="portrait-pane">
    <figcaption>
      <strong>${escape(title)}</strong>
      ${detail && version && metadata ? `<span>${escape(metadata)}</span>` : ''}
    </figcaption>
    <div class="portrait-media">
      ${url ? `<img crossorigin="anonymous" src="${escape(url)}" alt="${escape(person.name + ' ' + label)}"${dimensions} loading="${eager ? 'eager' : 'lazy'}" decoding="async">
        <span class="portrait-missing" hidden>이미지를 불러오지 못했습니다.</span>` : '<span class="portrait-missing">연결된 이미지가 없습니다.</span>'}
    </div>
  </figure>`;
}

export function unregisteredPane(title = '새 원화', message = '미등록') {
  return `<figure class="portrait-pane"><figcaption><strong>${escape(title)}</strong></figcaption>
    <div class="portrait-media portrait-unregistered"><span class="portrait-missing">${escape(message)}</span></div></figure>`;
}

export function portraitPair(person, original, selected, isCurrent, options) {
  const selectedTitle = selected?.artType === 'fullbody' ? '전신 콘셉트'
    : selected?.acceptance === 'rejected_by_user' ? '반려 시안'
      : isCurrent ? '최신 검토본' : selected?.label || '이전 버전';
  if (!person.originalVersionKey) {
    return `<div class="portrait-pair portrait-pair-single">${portraitPane(person, selected || original,
      selectedTitle, options)}</div>`;
  }
  if (!person.currentVersionKey && (!selected || selected.acceptance === 'reference')) {
    return `<div class="portrait-pair">${portraitPane(person, selected || original, '원작', options)}${unregisteredPane()}</div>`;
  }
  return `<div class="portrait-pair">
    ${portraitPane(person, original, '원작', options)}
    ${portraitPane(person, selected, selectedTitle, options)}
  </div>`;
}

function portraitCard(person, route, heroes) {
  const { original, current } = portraitVersions(person);
  const historyCount = person.versions.filter(row => row !== original && row !== current).length;
  const fullbodyCount = person.versions.filter(row => row.artType === 'fullbody').length;
  const state = acceptance[portraitState(person)] || statusLabel(current);
  const href = portraitHref({ ...route, person: person.id, version: '' });
  return `<li class="portrait-card">
    <div class="portrait-card-head">
      <div><p>${escape(personLabel(person))}</p><h4>${escape(person.name)}</h4>${fixedCompanionLabel(person, heroes)}</div>
      <span class="portrait-status">${escape(state)}</span>
    </div>
    ${portraitPair(person, original, current, true)}
    <div class="portrait-card-foot">
      ${historyCount ? `<span>${fullbodyCount ? `전신 ${fullbodyCount}장 · ` : ''}관련 이미지 ${historyCount}개</span>` : ''}
      <a class="portrait-link" data-person="${escape(person.id)}" href="${escape(href)}" aria-label="${escape(person.name)} 원화 상세">원화 상세 <span aria-hidden="true">↗</span></a>
    </div>
  </li>`;
}

function portraitNote(person, selected, current) {
  const analysis = person.analysis;
  if (!analysis || selected !== current || (!analysis.preserveSummaryKo && !analysis.renderChangeKo)) return '';
  return `<section class="portrait-note" aria-labelledby="portrait-note-title">
    <h3 id="portrait-note-title">원화 비교 메모</h3>
    ${analysis.preserveSummaryKo ? `<p>${escape(analysis.preserveSummaryKo)}</p>` : ''}
    ${analysis.renderChangeKo ? `<p>${escape(analysis.renderChangeKo)}</p>` : ''}
    ${analysis.framingNote ? `<p class="portrait-meta">${escape(analysis.framingNote)}</p>` : ''}
  </section>`;
}

export function createPortraitBrowser() {
  let remembered;

  function renderList(root, archive, route, previous, heroes) {
    const returning = previous?.section === 'portraits' && previous.person;
    const partial = archive.state === 'partial'
      ? '<p class="portrait-notice" role="status">일부 원화 파일의 연결을 확인해야 합니다.</p>'
      : '';
    root.innerHTML = `<section aria-labelledby="portrait-list-title">
      <div class="portrait-list-head">
        <p class="portrait-meta">대항해시대4</p>
        <h1 id="portrait-list-title" tabindex="-1">원화 비교</h1>
      </div>
      ${partial}
      <form class="portrait-filters" aria-label="원화 비교 검색 및 필터">
        <label class="portrait-search">인물 검색 <input name="q" type="search" maxlength="100" placeholder="이름 또는 번호" autocomplete="off"></label>
        <label>인물 구분 <select name="group"><option value="">모든 인물</option>${Object.entries(groups).map(([key, label]) => `<option value="${key}">${label}</option>`).join('')}</select></label>
        <label>최신 원화 상태 <select name="status"><option value="">모든 상태</option>${filterStates.map(state => `<option value="${state}">${acceptance[state]}</option>`).join('')}</select></label>
      </form>
      <div class="portrait-list-summary">
        <p class="portrait-results" role="status"></p>
        <button class="text-button portrait-reset" type="button">필터 초기화</button>
      </div>
      <div class="portrait-list"></div>
    </section>`;
    const form = root.querySelector('form');
    const search = form.elements.q;
    const group = form.elements.group;
    const status = form.elements.status;
    const list = root.querySelector('.portrait-list');
    search.value = route.q;
    group.value = route.group;
    status.value = route.status;

    function paint(filters) {
      const matches = filterPortraits(archive.people, filters);
      const grouped = Object.groupBy(matches, person => person.group);
      root.querySelector('.portrait-results').textContent = `${matches.length}명${matches.length !== archive.people.length ? ` / 전체 ${archive.people.length}명` : ''}`;
      list.innerHTML = matches.length ? Object.entries(groups).map(([key, name]) => {
        const people = grouped[key] || [];
        return people.length ? `<section class="portrait-group" aria-labelledby="portraits-${key}">
          <h3 id="portraits-${key}">${name} <span>${people.length}명</span></h3>
          <ul class="portrait-grid" role="list">${people.map(person => portraitCard(person, filters, heroes)).join('')}</ul>
        </section>` : '';
      }).join('') : '<p class="portrait-notice">조건에 맞는 인물이 없습니다.</p>';
    }

    function applyFilters() {
      const filters = { q: search.value, group: group.value, status: status.value };
      const hash = portraitHref(filters);
      if (hash === location.hash) return;
      history.replaceState(history.state, '', hash);
      paint(filters);
    }

    form.addEventListener('submit', event => event.preventDefault());
    search.addEventListener('input', applyFilters);
    group.addEventListener('change', applyFilters);
    status.addEventListener('change', applyFilters);
    root.querySelector('.portrait-reset').addEventListener('click', () => {
      search.value = group.value = status.value = '';
      applyFilters();
      search.focus();
    });
    list.addEventListener('click', event => {
      const link = event.target.closest('[data-person]');
      if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      remembered = { hash: location.hash, y: window.scrollY, person: link.dataset.person };
      history.replaceState({ ...history.state, portraitBrowse: remembered }, '');
    });
    paint(route);
    const savedHistory = history.state?.portraitBrowse;
    const saved = [savedHistory, remembered].find(item => item?.hash === location.hash);
    if (returning || savedHistory?.hash === location.hash) {
      const currentHash = location.hash;
      requestAnimationFrame(() => {
        if (location.hash !== currentHash || !root.isConnected) return;
        const link = saved && [...list.querySelectorAll('[data-person]')].find(item => item.dataset.person === saved.person);
        (link || root.querySelector('#portrait-list-title')).focus({ preventScroll: true });
        window.scrollTo(0, saved?.y || 0);
      });
    }
  }

  function renderDetail(root, archive, route, previous, hadFocus, heroes) {
    const person = archive.people.find(row => row.id === route.person);
    const back = portraitHref({ ...route, person: '', version: '' });
    const saved = history.state?.portraitBrowse;
    if (saved?.hash === back) remembered = saved;
    else if (remembered?.hash === back) {
      history.replaceState({ ...history.state, portraitBrowse: remembered }, '');
    }
    const backLink = `<a class="portrait-link" href="${escape(back)}"><span aria-hidden="true">←</span> 비교 목록</a>`;
    if (!person) {
      root.innerHTML = `<section class="portrait-notice"><h1>인물을 찾을 수 없습니다</h1>${backLink}</section>`;
      return;
    }

    const { original, current, selected } = portraitVersions(person, route.version);
    const samePerson = previous?.section === 'portraits' && previous.person === person.id;
    const isCurrent = !selected || selected === current;
    const versions = current ? [...person.versions.filter(row => row === current),
      ...person.versions.filter(row => row !== current && row !== original)] : person.versions;
    const options = versions.map(row => {
      const title = row === current ? '최신 검토본' : row.label;
      return `<option value="${escape(row.key)}"${row === selected ? ' selected' : ''}>${escape(title)} · ${escape(statusLabel(row))}</option>`;
    }).join('');
    const pair = portraitPair(person, original, selected, isCurrent, { detail: true, eager: true });
    const zoomable = registeredFileUrl(original?.file) || registeredFileUrl(selected?.file);
    root.innerHTML = `<article class="portrait-detail" aria-labelledby="portrait-person">
      <div class="portrait-detail-head">${backLink}</div>
      <div class="portrait-person-head"><p class="portrait-meta">${escape(personLabel(person))}</p><h1 id="portrait-person" tabindex="-1">${escape(person.name)}</h1>${fixedCompanionLabel(person, heroes)}</div>
      <div class="portrait-detail-controls">
        ${options ? `<label for="portrait-version">${person.originalVersionKey ? (current ? '흉상·전신·이력 선택' : '원작 이미지') : '원화·이력 선택'}<select id="portrait-version" name="version">${options}</select></label>` : ''}
        ${zoomable ? '<button class="portrait-zoom-open" type="button">원화 크게 보기</button>' : ''}
      </div>
      ${route.version && route.version !== selected?.key ? '<p class="portrait-notice" role="status">요청한 이력을 찾을 수 없습니다.</p>' : ''}
      ${pair}
      ${!person.currentVersionKey ? '<p class="portrait-notice">새 원화 미등록 · 오른쪽 빈칸은 아직 제작·연결된 새 원화가 없다는 뜻입니다.</p>' : ''}
      ${!person.originalVersionKey ? '<p class="portrait-notice">새로 제작한 범용 전투원 원화입니다. 원작 게임의 특정 인물과 대응하지 않습니다.</p>' : ''}
      ${portraitNote(person, selected, current)}
      ${zoomable ? '<dialog class="portrait-zoom" aria-labelledby="portrait-zoom-heading"></dialog>' : ''}
    </article>`;
    document.title = person.name + ' 원화 비교 · 대항해시대4 · Remake';
    const select = root.querySelector('#portrait-version');
    select?.addEventListener('change', () => {
      location.hash = portraitHref({ ...route, version: select.value === person.currentVersionKey ? '' : select.value });
    });
    root.querySelector('.portrait-zoom-open')?.addEventListener('click', () => {
      const dialog = root.querySelector('dialog');
      dialog.innerHTML = `<header>
        <h2 id="portrait-zoom-heading">${escape(person.name)} 원화 비교</h2>
        <form method="dialog"><button type="submit" autofocus>닫기</button></form>
      </header>${pair}`;
      const images = dialog.querySelector('.portrait-pair');
      images.tabIndex = 0;
      images.setAttribute('role', 'region');
      images.setAttribute('aria-label', '원작과 비교 원화');
      dialog.showModal();
    });
    if (!samePerson) window.scrollTo(0, 0);
    if (hadFocus) (samePerson && select ? select : root.querySelector('#portrait-person')).focus({ preventScroll: true });
  }

  return {
    show(root, archive, route, previous, hadFocus, refresh) {
      root.addEventListener('error', event => {
        if (!(event.target instanceof HTMLImageElement)) return;
        event.target.hidden = true;
        event.target.nextElementSibling.hidden = false;
      }, true);
      if (archive?.schemaVersion !== 1 || archive.state === 'unavailable' || !Array.isArray(archive.people)) {
        root.innerHTML = '<section class="game-unavailable"><h1>원화 비교를 연결하지 못했습니다</h1><p>이 PC의 자료 연결을 확인한 뒤 다시 시도하세요.</p><button type="button">다시 연결</button></section>';
        root.querySelector('button').onclick = refresh;
        return;
      }
      const heroes = new Map(archive.people.filter(person => person.group === 'protagonists')
        .map(person => [person.heroNumber, person.name]));
      if (route.person) renderDetail(root, archive, route, previous, hadFocus, heroes);
      else renderList(root, archive, route, previous, heroes);
    },
  };
}
