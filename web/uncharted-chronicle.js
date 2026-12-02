import { readJson, registeredFileUrl } from './data-source.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
export const chronicleHref = (section = 'ui', chapter = '') => '#game=uncharted-chronicle&section=' + (['direction','gdd'].includes(section) ? section : 'ui') + (section === 'gdd' && /^\d{1,2}$/.test(chapter) ? '&chapter=' + Number(chapter) : '');
export function chronicleRoute(params) {
  const section = ['direction','gdd'].includes(params.get('section')) ? params.get('section') : 'ui';
  return {game:'uncharted-chronicle', section, ...(section === 'gdd' ? {chapter:/^\d{1,2}$/.test(params.get('chapter') || '') ? String(Number(params.get('chapter'))) : ''} : {})};
}
export function chronicleCard(item) {
  const url = registeredFileUrl(item.image?.file);
  return `<article class="chronicle-card" id="chronicle-${escape(item.id)}"><header><p class="portrait-meta">${escape(item.group)} · 구성 후보</p><h2>${escape(item.name)}</h2></header>
    ${url ? `<a class="chronicle-image" href="${escape(url)}" target="_blank" rel="noopener" aria-label="${escape(item.name)} 원화 크게 보기"><img crossorigin="anonymous" src="${escape(url)}" width="${Number(item.image.width)}" height="${Number(item.image.height)}" alt="${escape(item.name)} · ${escape(item.image.label)}" loading="lazy" decoding="async"></a>` : '<p role="status">이미지 연결 확인 필요</p>'}
    <div class="chronicle-copy"><p>${escape(item.reason)}</p><h3>신작에 맞출 부분</h3><p>${escape(item.adaptation)}</p><p class="portrait-meta">${item.sourceSelected ? '기존 제작에서 선택한 배치' : '보존된 비교 시안'} · 신작 최종 채택은 별도</p></div></article>`;
}
const direction = () => `<section class="chronicle-direction"><h2>전세계 항로에서 성장하는 나의 함대</h2><p>항구 간 교역으로 자본을 만들고, 도시와 함대를 성장시켜 더 먼 해역과 사건에 도전합니다. 실제 역사·해양 문화와 자체 창작 인물·서사를 바탕으로 만드는 신작입니다.</p>
  <dl><dt>세계와 도시</dt><dd>전세계 항구를 잇는 항해·교역. 도시마다 생산·주민 수요·시설과 성장 단계를 설계합니다.</dd><dt>실시간 해상전</dt><dd>풍향·선회·사거리·현측 포격을 읽는 함대 기동. 함선마다 고유 액티브 스킬 2개를 둡니다.</dd><dt>함선 등급</dt><dd>C/B/A/S/SS/SSS 성장과 조합·합성. 같은 선체 모델에 셰이더·림·이펙트 차이로 등급을 표현합니다. 비용과 밸런스 수치는 별도 설계합니다.</dd><dt>접현과 백병전</dt><dd>접현 후 물리 기반 군중 전투 연출로 선원·사기·돌격대장의 개입을 보여 줍니다.</dd></dl>
  <h2>갑판 칸 대신, 지휘 역할이 보이는 보직</h2><p>함대 사령관·부관·항해장·포술장·돌격대장·보급장·측량/정찰장이 함대 전체를 지원합니다. 개별 함선은 함장 1명과 크기에 따른 전문가 0~2칸으로 구성합니다.</p><p>보직 UI는 참모 효과와 함선별 2개 스킬의 출처·대상·쿨타임을 구분해야 합니다. 원작 인물과 선실 칸을 담은 기존 배치 시안은 연결을 보류했습니다.</p>
  <h2>개발 순서</h2><p>현재 작업 이후의 차별화 기획입니다. 항해·교역·실시간 해전의 연결을 먼저 검증하고, 캐릭터 성장을 공유하는 유적·미로 탐험은 후속 모듈로 둡니다. 이 자료 분리가 게임 코드나 Unity 에셋을 변경하지는 않습니다.</p></section>`;

export async function renderChronicleGdd(root, gdd, route, current) {
  if (!gdd) { root.textContent = '초기 GDD가 아직 연결되지 않았습니다.'; return; }
  const { marked } = await import('./vendor/marked/lib/marked.esm.js');
  if (!current()) return;
  root.innerHTML = `<div class="uc-actions"><p>${escape(gdd.version)} · ${escape(gdd.status)}</p>${registeredFileUrl(gdd.file) ? `<a href="${escape(registeredFileUrl(gdd.file))}" target="_blank" rel="noopener">GDD 원문 열기 ↗</a>` : ''}<a href="${escape(gdd.source)}" target="_blank" rel="noopener">공유 기획 출처 ↗</a></div><div class="uc-gdd-layout"><nav class="uc-toc" aria-label="초기 GDD 목차"></nav><article class="uc-gdd" aria-label="초기 게임 설계 문서"></article></div>`;
  const article = root.querySelector('.uc-gdd');
  const tags = ['h1','h2','h3','p','strong','em','ul','ol','li','table','thead','tbody','tr','th','td','blockquote','hr','pre','code','a','br'];
  const html = marked.parse(gdd.markdown);
  if ('setHTML' in article) article.setHTML(html, {sanitizer:{elements:tags,attributes:['href','title']}});
  else {
    const { default: DOMPurify } = await import('./vendor/dompurify/dist/purify.es.mjs');
    if (!current()) return;
    article.replaceChildren(DOMPurify.sanitize(html, {RETURN_DOM_FRAGMENT:true,ALLOWED_TAGS:[...tags,'#text'],ALLOWED_ATTR:['href','title'],ALLOW_ARIA_ATTR:false,ALLOW_DATA_ATTR:false,KEEP_CONTENT:false}));
  }
  article.querySelector('h1')?.remove();
  const headings = [...article.querySelectorAll('h2')];
  root.querySelector('.uc-toc').innerHTML = '<p class="eyebrow">초기 GDD 목차</p><ol>' + headings.map((h,i) => {
    h.id = 'chronicle-chapter-' + i; h.tabIndex = -1;
    return `<li><a href="${chronicleHref('gdd', String(i))}"${route.chapter === String(i) ? ' aria-current="location"' : ''}>${escape(h.textContent)}</a></li>`;
  }).join('') + '</ol>';
  article.querySelectorAll('table').forEach((table,i) => {
    const wrapper = document.createElement('div'); wrapper.className = 'uc-table-scroll'; wrapper.tabIndex = 0;
    wrapper.setAttribute('role','region'); wrapper.setAttribute('aria-label',`GDD 표 ${i+1} · 가로 스크롤`);
    table.before(wrapper); wrapper.append(table);
  });
  article.querySelectorAll('a').forEach(a => { if (/^https?:/.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; } });
  if (route.chapter !== '' && headings[Number(route.chapter)]) requestAnimationFrame(() => {
    if (!current()) return;
    headings[Number(route.chapter)].scrollIntoView({block:'start'}); headings[Number(route.chapter)].focus({preventScroll:true});
  });
}

export function createChronicleProject() {
  let cached, pending, generation = 0;
  async function show(root, route) {
    const token = ++generation;
    document.title = 'Uncharted Chronicle · ' + ({direction:'기획 방향',gdd:'초기 GDD'}[route.section] || 'UI 원화') + ' · Remake';
    root.innerHTML = '<div class="game-loading"><progress aria-label="신작 UI 자료 불러오는 중"></progress></div>';
    try {
      const data = cached || await (pending ??= readJson('/api/game/uncharted-chronicle', 60000));
      if (token !== generation) return;
      cached = data;
      root.innerHTML = `<div class="chronicle-project"><header class="uc-heading"><p class="eyebrow">독자 신작 · 해양 전략 RPG</p><h1>Uncharted Chronicle</h1><p>세계를 항해하고, 도시를 키우고, 함대를 지휘하는 여정.</p><nav class="anno-sources" aria-label="신작 자료 보기"><a href="${chronicleHref()}"${route.section === 'ui' ? ' aria-current="page"' : ''}>UI 원화 ${data.counts.included}</a><a href="${chronicleHref('gdd')}"${route.section === 'gdd' ? ' aria-current="page"' : ''}>초기 GDD</a><a href="${chronicleHref('direction')}"${route.section === 'direction' ? ' aria-current="page"' : ''}>기획 방향</a></nav></header>
        ${route.section === 'gdd' ? '<section class="chronicle-gdd"></section>' : route.section === 'direction' ? `<p><a href="${chronicleHref('gdd')}">공유 기획을 반영한 초기 GDD v0.1 읽기 ↗</a></p>` + direction() : `<section><h2>신작에 이어갈 UI</h2><p>기존 제작 시안에서 독자적인 구성으로 발전시킬 ${data.counts.included}개 화면을 골랐습니다. 각 이미지의 선택 이력을 보존하며, 새 게임의 최종 채택과 구분합니다.</p>${data.state === 'partial' ? '<p role="status">일부 이미지의 연결을 확인해야 합니다.</p>' : ''}<div class="chronicle-gallery">${data.items.map(chronicleCard).join('')}</div></section><section class="chronicle-deferred"><h2>수정 후 다시 검토할 ${data.counts.deferred}개 화면</h2><p>이미지는 이 페이지에 연결하지 않았습니다. 기존 자료와 선택 이력은 대항해시대4 탭에 보존합니다.</p><dl>${data.deferred.map(item => `<dt>${escape(item.name)}</dt><dd>${escape(item.reason)}</dd>`).join('')}</dl></section>`}
        <p class="portrait-notice">구성 후보·사용자 최종 채택·게임 적용은 별도 상태입니다. 출시용 아트·인물·텍스트와 출처는 제작 단계에서 다시 확인합니다.</p></div>`;
      if (route.section === 'gdd') await renderChronicleGdd(root.querySelector('.chronicle-gdd'), data.gdd, route, () => token === generation && root.isConnected);
      root.querySelectorAll('img').forEach(image => image.addEventListener('error', () => { image.replaceWith(Object.assign(document.createElement('span'), {textContent:'이미지를 불러오지 못했습니다.'})); }));
    } catch {
      if (token !== generation) return;
      pending = null;
      root.innerHTML = '<h1>Uncharted Chronicle</h1><p role="status">신작 UI 자료를 불러오지 못했습니다.</p><button type="button">다시 연결</button>';
      root.querySelector('button').onclick = () => show(root, route);
    }
  }
  return {show, stop(){ generation++; }, refresh(){ cached = pending = null; }};
}
