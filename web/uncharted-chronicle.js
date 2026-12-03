import { readJson, registeredFileUrl, sourceUrl } from './data-source.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
export const chronicleCategories = [
  {group:'프로젝트',items:[{id:'overview',name:'프로젝트 개요',description:'PC 패키지 · 3D 항해와 2D 도시'},{id:'gdd',name:'초기 GDD',description:'16개 장으로 정리한 설계 원문'}]},
  {group:'게임 기획',items:[{id:'city',name:'도시·건물·투자',description:'육각 자동 성장과 건물 10종',chapters:[3,4,5,6,7]},{id:'voyage',name:'항해·교역',description:'원정 루프와 세계 항로망',chapters:[1,2,8]},{id:'fleet',name:'함대·해전',description:'함선 2스킬과 참모·함장 구조',chapters:[9]},{id:'characters',name:'캐릭터·서사',description:'홍진·동료와 전세계 인물 계획',chapters:[10,11]}]},
  {group:'제작 자료',items:[{id:'ui',name:'UI 원화',description:'선별한 신작 화면 구성 후보'},{id:'ships',name:'함선·해양괴수',description:'새 원화와 Unity 모델 캡처'},{id:'production',name:'제작·검증 계획',description:'UI 연결·단계별 제작·데이터 기준',chapters:[12,13,14,15]}]}
];
const categories = chronicleCategories.flatMap(group => group.items);
const category = section => categories.find(item => item.id === section);
const isDocument = section => section === 'gdd' || Boolean(category(section)?.chapters);
const characterDocuments = ['character-roster','regional-cast','cast-ab'];
const characterParts = [{id:'joseon',name:'율도국 편',chapters:['율도국 편','조선 편']},{id:'china',name:'명나라 편',chapters:['명나라 편','중국 편']},{id:'castile',name:'카스티야 편',chapters:['카스티야 편','스페인 편 · 카스티야']},{id:'england',name:'잉글랜드 편',chapters:['잉글랜드 편','영국 편']}];
const inCharacterPart = (person, part) => part.chapters.includes(person.chapter);
const characterChapterName = chapter => characterParts.find(part=>part.chapters.includes(chapter))?.name || chapter;
export const chronicleHref = (section = 'overview', chapter = '', doc = '', part = '') => '#game=uncharted-chronicle&section=' + (category(section) ? section : 'overview') + (isDocument(section) && /^\d{1,2}$/.test(chapter) ? '&chapter=' + Number(chapter) : '') + (section === 'characters' && characterDocuments.includes(doc) ? '&doc=' + doc : '') + (section === 'characters' && !doc && chapter === '' && characterParts.some(item=>item.id===part) ? '&part=' + part : '');
export function chronicleNavigation(section) {
  return chronicleCategories.map(group=>`<div class="chronicle-nav-group"><p class="eyebrow">${escape(group.group)}</p><ul class="navigation-list">${group.items.map(item=>`<li><a class="nav-button" data-section="${item.id}" href="${chronicleHref(item.id)}"${section === item.id ? ' aria-current="page"' : ''}>${escape(item.name)}</a></li>`).join('')}</ul></div>`).join('');
}
export function chronicleRoute(params) {
  const section = category(params.get('section')) ? params.get('section') : 'overview';
  const chapter = /^\d{1,2}$/.test(params.get('chapter') || '') ? String(Number(params.get('chapter'))) : '';
  const doc = section === 'characters' && characterDocuments.includes(params.get('doc')) ? params.get('doc') : '';
  return {game:'uncharted-chronicle', section, ...(isDocument(section) ? {chapter} : {}), ...(doc ? {doc} : {}), ...(section === 'characters' && !doc && chapter === '' && characterParts.some(item=>item.id===params.get('part')) ? {part:params.get('part')} : {})};
}
export function characterRosterSummary(roster) {
  if (!roster) return '';
  if (roster.state !== 'ready') return `<p role="status">${escape(roster.message)}</p>`;
  return `<section><h2>제작 명단 · ${roster.counts.characters}명 / ${roster.counts.regions}개 제작 지역</h2><p>아래 제작 명단과 인물별 Character.json은 캐릭터팀이 전달한 작업 기록입니다. 후속 확정 설정은 GDD를 기준으로 확인하고, 기존 지역 검토안은 제안 이력으로 보존합니다.</p><p>캐릭터팀 로컬 Unity 검증 기록: 이미지 ${roster.unityImportedImages}장 가져오기 · 재설계 비교용 ${roster.counts.reviewOnlyImages}장 · 원화 전체 ${roster.counts.images}장. 정체 미정 원자료 카드 ${roster.counts.unassignedSourceCards}개는 이름·배역을 비워 둡니다.</p><p>${escape(roster.remoteStatus)} · 원격 통합 완료와 구분합니다.</p><p>${roster.currentNames.map(person=>`${escape(person.nameKo)} (${escape(person.nameLatin)}) · ${escape(person.roleKo)}`).join(' / ')}</p><div class="uc-actions"><a href="${chronicleHref('characters','','character-roster')}">한·영 작업 명단 읽기 ↗</a>${registeredFileUrl(roster.catalogFile)?`<a href="${escape(registeredFileUrl(roster.catalogFile))}" target="_blank" rel="noopener">제작 카탈로그 JSON ↗</a>`:''}${registeredFileUrl(roster.verificationFile)?`<a href="${escape(registeredFileUrl(roster.verificationFile))}" target="_blank" rel="noopener">캐릭터팀 검증 기록 ↗</a>`:''}</div></section>`;
}
export function protagonistArtwork(art) {
  if (!art) return '';
  if (art.state !== 'ready' || !registeredFileUrl(art.image?.file)) return `<p role="status">${escape(art.message || '주인공 원화 연결 확인 필요')}</p>`;
  const figure=(item,secondary=false)=>{
    const url=registeredFileUrl(item.image?.file);
    if (item.state!=='ready' || !url) return `<p role="status">${escape(item.message || '관련 원화 연결 확인 필요')}</p>`;
    return `<figure><a class="chronicle-image" href="${escape(url)}" target="_blank" rel="noopener" aria-label="${escape(item.title)} 크게 보기"><img crossorigin="anonymous" src="${escape(url)}" width="${Number(item.image.width)}" height="${Number(item.image.height)}" alt="${escape(item.title)}"${secondary?' loading="lazy"':''} decoding="async"></a><figcaption>${escape(item.caption)}</figcaption></figure>`;
  };
  return `<section class="chronicle-protagonist"><h2>${escape(art.title)}</h2><p>${escape(art.description)}</p>${figure(art)}${(art.related || []).map(item=>`<h3>${escape(item.title || '관련 원화')}</h3>${item.description?`<p>${escape(item.description)}</p>`:''}${figure(item,true)}`).join('')}</section>`;
}
function characterReferences(data, route) {
  const lore = route.doc ? '' : chronicleCharacterLore(data.characterLore);
  return `${lore || protagonistArtwork(data.protagonistArtwork)}${characterRosterSummary(data.characterRoster)}<section><h2>캐릭터팀 지역·명단 검토</h2><p>지역과 배역의 기획 초안입니다. 기존 자료 카드·배역 자리·신작 고유 인물 수와 원화 채택은 구분합니다.</p><ul>${(data.characterReview || []).map(note=>`<li>${escape(note)}</li>`).join('')}</ul><ul class="chronicle-category-grid">${(data.documents || []).map(doc=>`<li><a href="${chronicleHref('characters','',doc.id)}"${route.doc===doc.id?' aria-current="page"':''}><h3>${escape(doc.title)}</h3><p>${escape(doc.summary)}</p><span>${escape(doc.status)}</span></a></li>`).join('')}</ul>${route.doc?`<p><a href="${chronicleHref('characters')}">각 편의 캐릭터와 서사로 ↗</a></p>`:''}</section>`;
}
export function chronicleCharacterLore(lore) {
  if (!lore) return '';
  if (!['ready','partial'].includes(lore.state)) return `<p role="status">${escape(lore.message)}</p>`;
  const labels={'user-accepted':'사용자 채택','current-web-art':'현행 원화','candidate':'미선택 시안','delivered':'제작 전달 · 선택 미확인','retouch-unconfirmed':'리터치 시안 · 외형 채택 미확인'};
  const usage={'poster':'포스터','dialogue-bust':'정면 대화 초상'};
  const background=lore.background;
  const viceCaptain=lore.cast.find(person=>person.id==='uc-foreign-vice-captain')?.nameKo||'부두목';
  const parts=characterParts.filter(part=>lore.cast.some(person=>inCharacterPart(person,part)));
  const profile = person => {
    const images=(person.images||[]).filter(image=>['user-accepted','current-web-art','retouch-unconfirmed','delivered'].includes(image.status)&&registeredFileUrl(image.file));
    const story=person.story||{};
    return `<article class="chronicle-protagonist" data-character-id="${escape(person.id)}"><h3>${escape(person.nameKo)}${person.nameLatin&&person.nameLatin!==person.nameKo?` (${escape(person.nameLatin)})`:''}</h3><p class="portrait-meta">${escape(person.roleKo)}</p><div class="chronicle-character-content${images.length?' has-art':''}">${images.length?`<div class="chronicle-character-images">${images.map(image=>`<figure><a class="chronicle-image" href="${escape(registeredFileUrl(image.file))}" target="_blank" rel="noopener" aria-label="${escape(person.nameKo)} ${escape(usage[image.usage]||image.usage)} 크게 보기"><img crossorigin="anonymous" src="${escape(registeredFileUrl(image.file))}" width="${Number(image.width)}" height="${Number(image.height)}" alt="${escape(person.nameKo)} · ${escape(usage[image.usage]||image.usage)}" loading="lazy" decoding="async"></a><figcaption>${escape(person.nameKo)} · ${escape(usage[image.usage]||image.usage)} · ${escape(labels[image.status])}</figcaption></figure>`).join('')}</div>`:''}<div class="chronicle-character-copy">${person.nameStatus?`<p>이름 상태: ${escape(person.nameStatus)}</p>`:''}${person.shortNameKo?`<p>별칭: ${escape(person.shortNameKo)}</p>`:''}<p>${escape(person.backgroundKo)}</p>${person.nameAliases?.length?`<p>이전 표시명: ${person.nameAliases.map(escape).join(' → ')} → ${escape(person.nameKo)}</p>`:''}${story.temperamentKo?`<p>${escape(story.temperamentKo)}</p>`:''}${story.contrastWithHongJinKo?`<p>${escape(story.contrastWithHongJinKo)}</p>`:''}${story.sceneDraftKo||story.dialogueDraftKo?`<h4>개별 장면·대사 · 초안</h4>${story.sceneDraftKo?`<p>${escape(story.sceneDraftKo)}</p>`:''}${story.dialogueDraftKo?`<blockquote>${Object.entries(story.dialogueDraftKo).map(([speaker,line])=>`<p><strong>${escape(speaker)}</strong>: ${escape(line)}</p>`).join('')}</blockquote>`:''}`:''}<p class="portrait-meta">${Object.entries(person.artworkStatusCounts||{}).map(([status,count])=>`${escape(labels[status]||status)} ${Number(count)}장`).join(' · ')}</p>${!images.length?'<p>현행으로 연결할 채택 원화가 아직 없습니다.</p>':''}${registeredFileUrl(person.characterCardFile)?`<p><a href="${escape(registeredFileUrl(person.characterCardFile))}" target="_blank" rel="noopener">${escape(person.nameKo)} 캐릭터 기록 ↗</a></p>`:''}</div></div></article>`;
  };
  return `<div class="chronicle-character-lore"><p>서사 캐스팅 ${lore.counts.characters}명 · 채택 원화 ${lore.counts.publishedImages}장 + 현행 홍진 원화 ${lore.counts.currentWebImages}장${lore.counts.deliveredImages?` · 제작 전달 ${Number(lore.counts.deliveredImages)}장 (채택 미확인)`:""}${lore.counts.retouchImages?` · 별도 리터치 시안 ${Number(lore.counts.retouchImages)}장 (외형 채택 미확인)`:""}</p><p>각 편에서 인물 원화·역할·배경과 서사 초안을 함께 봅니다. 기존 제작 명단은 아래 참고 자료로 연결합니다.</p><nav class="uc-actions chronicle-part-nav" aria-label="캐릭터 이야기 편 바로가기">${parts.map(part=>`<a href="${chronicleHref('characters','','',part.id)}">${part.name} · ${lore.cast.filter(person=>inCharacterPart(person,part)).map(person=>escape(person.nameKo)).join(' · ')}</a>`).join('')}</nav>${(lore.issues||[]).map(issue=>`<p role="status">${escape(issue.message)}</p>`).join('')}
    ${parts.map(part=>{const story=lore.chapterStories?.[part.id];return `<section class="chronicle-character-part" data-character-part="${part.id}"><h2 id="chronicle-part-${part.id}" tabindex="-1">${part.name}</h2>${story?`<h3>시대·배경 제안</h3><p>${escape(story.settingKo)} · ${escape(story.settingStatus)}</p>`:''}${part.id==='joseon'?`<h3>홍진과 ${escape(viceCaptain)}의 출발</h3><p>${escape(background.confirmedKo)}</p><h3>홍진과 전지의 성격</h3><p>${escape(background.hongJinAndJeonJiKo)}</p>`:''}${lore.cast.filter(person=>inCharacterPart(person,part)).map(profile).join('')}${part.id==='joseon'?`<h3>장면·대사 구상 · 초안</h3><p>아래 장면 순서와 대사는 구상용 초안입니다.</p><ol>${(background.draftSceneBeatsKo||[]).map(beat=>`<li>${escape(beat)}</li>`).join('')}</ol><blockquote>${escape(background.draftDialogueKo)}</blockquote><p>교체 이력: ${(lore.supersededCharacters||[]).map(row=>`${escape(row.formerNameKo)} → ${escape(lore.cast.find(person=>person.id===row.replacedBy)?.nameKo||row.replacedBy)}`).join(' · ')}</p>`:''}${(story?.draftScenes||[]).map(scene=>`<h3>${escape(scene.title)}</h3><p>${escape(scene.text)}</p>`).join('')}</section>`;}).join('')}
    <p>원화 채택과 게임 적용 상태는 별도로 기록합니다.</p>${registeredFileUrl(lore.file)?`<p><a href="${escape(registeredFileUrl(lore.file))}" target="_blank" rel="noopener">캐릭터·서사 통합 자료 JSON ↗</a></p>`:''}</div>`;
}
export function chronicleDevelopmentLog(log) {
  if (!log?.entries?.length) return '';
  const list = values => `<ul>${(values || []).map(value=>`<li>${escape(value)}</li>`).join('')}</ul>`;
  return `<section aria-labelledby="chronicle-development-heading"><h2 id="chronicle-development-heading">개발 기록 · ${escape(log.title)}</h2><p>계획·구현·검증을 구분해 기록합니다. 갱신 ${escape(log.updated)}</p>${log.entries.map(entry=>`<article><h3>${escape(entry.title)}</h3><p><time datetime="${escape(entry.date)}">${escape(entry.date)}</time> · ${escape(entry.status)}</p>${list(entry.decisions)}<p>${escape(entry.implementation)}</p>${list(entry.verification)}<div class="chronicle-gallery">${(entry.images || []).map(image=>`<figure><a href="${escape(registeredFileUrl(image.file))}" target="_blank" rel="noopener"><img src="${escape(registeredFileUrl(image.file))}" alt="${escape(image.caption)}" width="${Number(image.width)}" height="${Number(image.height)}" loading="lazy" decoding="async"></a><figcaption>${escape(image.caption)}</figcaption></figure>`).join('')}</div></article>`).join('')}</section>`;
}
export function chronicleOverview(data) {
  return `${chronicleDevelopmentLog(data.developmentLog)}<section class="chronicle-direction"><h2>항해의 성과가 항구와 함대를 키우는 게임</h2><p>PC 패키지 해양 전략 RPG. 3D 바다·함선과 2D 아이소메트릭 도시를 연결합니다. 건물 위치를 직접 지정하기보다 투자 분야를 골라 빈 육각 도시가 성장하는 모습을 만듭니다.</p><p>첫 주인공은 여성 홍진(Jean Hong), 홍길동의 후예입니다. 율도국 연안에서 선단을 꾸리는 이야기와 동료부터 구체화합니다. 주인공 10명·전체 인물 200~300명은 확장 목표이며, 현재 작업 이후의 차별화 기획입니다.</p></section><div class="chronicle-category-groups">${chronicleCategories.map(group=>`<section><h2>${escape(group.group)}</h2><ul class="chronicle-category-grid">${group.items.filter(item=>item.id!=='overview').map(item=>`<li><a href="${chronicleHref(item.id)}"><h3>${escape(item.name)}</h3><p>${escape(item.description)}</p>${item.id==='ui'?`<span>${data.counts.included}개 화면 후보</span>`:item.id==='ships'?`<span>원화 ${data.fleet?.count||0}개 · 모델 ${data.fleet?.models||0}개</span>`:item.id==='gdd'?'<span>v0.1 · 전체 16장</span>':''}</a></li>`).join('')}</ul></section>`).join('')}</div>`;
}
function fleetCards(data) {
  const pane = (image,name,label) => image ? `<figure><figcaption>${label}</figcaption><a class="chronicle-image" href="${escape(registeredFileUrl(image.file))}" target="_blank" rel="noopener"><img crossorigin="anonymous" src="${escape(registeredFileUrl(image.file))}" width="${image.width}" height="${image.height}" alt="${escape(name+' '+label)}" loading="lazy" decoding="async"></a></figure>` : '';
  return `<section><h2>함선과 해양괴수 제작 자료</h2><p>새로 만든 원화 ${data.fleet.count}개와 Unity 모델 캡처 ${data.fleet.models}개를 연결했습니다. 제작한 함대 자료는 사용자 신작 사용 허용 기준으로 연결하며, 모델·게임 적용 상태는 별도로 봅니다.</p><div class="chronicle-gallery">${data.fleet.items.map(item=>`<article class="chronicle-card"><header class="chronicle-fleet-head"><div><p class="portrait-meta">${escape(item.kind)}</p><h2>${escape(item.name)}</h2></div>${item.size ? `<span class="ship-size-pill">${escape(item.size)}</span>` : ""}</header>${pane(item.image,item.name,'새 원화')}${pane(item.model,item.name,'Unity 모델 캡처')}${item.captures?.length>1?`<details class="chronicle-captures"><summary>Unity 캡처 ${item.captures.length}장 모두 보기</summary>${item.captures.slice(1).map(image=>pane(image,item.name,image.label)).join('')}</details>`:''}</article>`).join('')}</div></section>`;
}
export function chronicleCard(item) {
  const url = registeredFileUrl(item.image?.file);
  return `<article class="chronicle-card" id="chronicle-${escape(item.id)}"><header><p class="portrait-meta">${escape(item.group)} · ${item.newProjectUseApproved?'사용자 사용 허용':'구성 후보'}</p><h2>${escape(item.name)}</h2></header>
    ${url ? `<a class="chronicle-image" href="${escape(url)}" target="_blank" rel="noopener" aria-label="${escape(item.name)} 원화 크게 보기"><img crossorigin="anonymous" src="${escape(url)}" width="${Number(item.image.width)}" height="${Number(item.image.height)}" alt="${escape(item.name)} · ${escape(item.image.label)}" loading="lazy" decoding="async"></a>` : '<p role="status">이미지 연결 확인 필요</p>'}
    <div class="chronicle-copy"><p>${escape(item.reason)}</p><h3>신작에 맞출 부분</h3><p>${escape(item.adaptation)}</p><p class="portrait-meta">${item.newProjectUseApproved ? '신작 사용 허용 · 게임 적용 상태는 별도' : (item.sourceSelected ? '기존 제작에서 선택한 배치' : '보존된 비교 시안') + ' · 신작 최종 채택은 별도'}</p></div></article>`;
}
export function chronicleCategoryAssets(data, section) {
  if (!['voyage','fleet'].includes(section)) return '';
  const ids = section === 'voyage' ? ['town','market-ledger','sailing','chart','sea-trade'] : ['fleet-dock','shipyard','battle','battle-result'];
  const items = ids.map(id=>data.items.find(item=>item.id===id)).filter(Boolean);
  return `<section><h2>${section==='voyage'?'항해·교역에 사용할 UI':'제작한 함대·해전 자료'}</h2><p>${section==='voyage'?'제작한 마을 UI와 교역소 UI를 먼저 배치했습니다. 항해 HUD·항로도·해상 교역 시안도 함께 봅니다.':'제작한 함선 자료는 신작 사용 허용 기준으로 연결했습니다. 함대 편성과 해전 UI를 함께 봅니다.'}</p>${section==='fleet'?`<p><a href="${chronicleHref('ships')}">함선·해양괴수 원화 ${data.fleet.count}개 · Unity 모델 ${data.fleet.models}개 · 캡처 ${data.fleet.captures}장 전체 보기 ↗</a></p>`:''}<div class="chronicle-gallery">${items.map(chronicleCard).join('')}</div></section>`;
}
export async function renderChronicleGdd(root, gdd, route, current) {
  if (!gdd) { root.textContent = '초기 GDD가 아직 연결되지 않았습니다.'; return; }
  const { marked } = await import('./vendor/marked/lib/marked.esm.js');
  if (!current()) return;
  root.innerHTML = `<div class="uc-actions"><p>${escape(gdd.version)} · ${escape(gdd.status)}</p>${registeredFileUrl(gdd.file) ? `<a href="${escape(registeredFileUrl(gdd.file))}" target="_blank" rel="noopener">문서 원문 열기 ↗</a>` : ''}<a href="${escape(gdd.source)}" target="_blank" rel="noopener">${escape(gdd.sourceLabel || '공유 기획 출처')} ↗</a></div><div class="uc-gdd-layout"><nav class="uc-toc" aria-label="문서 목차"></nav><article class="uc-gdd" aria-label="기획 문서"></article></div>`;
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
  const chosen = route.doc ? undefined : category(route.section)?.chapters;
  if (chosen) {
    while (article.firstChild && article.firstChild !== headings[0]) article.firstChild.remove();
    headings.forEach((h,i) => { if (chosen.includes(i)) return; let node=h.nextSibling; while(node && node.nodeName!=='H2'){const next=node.nextSibling;node.remove();node=next;} h.remove(); });
  }
  root.querySelector('.uc-toc').innerHTML = '<p class="eyebrow">설계 목차</p><ol>' + headings.map((h,i) => {
    if (h.parentElement !== article) return '';
    h.id = 'chronicle-' + (route.doc || 'chapter') + '-' + i; h.tabIndex = -1;
    return `<li><a href="${chronicleHref(route.section, String(i), route.doc)}"${route.chapter === String(i) ? ' aria-current="location"' : ''}>${escape(h.textContent)}</a></li>`;
  }).join('') + '</ol>';
  article.querySelectorAll('table').forEach((table,i) => {
    const wrapper = document.createElement('div'); wrapper.className = 'uc-table-scroll'; wrapper.tabIndex = 0;
    wrapper.setAttribute('role','region'); wrapper.setAttribute('aria-label',`GDD 표 ${i+1} · 가로 스크롤`);
    table.before(wrapper); wrapper.append(table);
  });
  article.querySelectorAll('a').forEach(a => { if (/^\/files\/[a-f0-9]{24}$/.test(a.getAttribute('href')||'')) a.href=sourceUrl(a.getAttribute('href')); if (/^https?:/.test(a.href)) { a.target = '_blank'; a.rel = 'noopener'; } });
  if (route.chapter !== '' && headings[Number(route.chapter)]?.parentElement === article) requestAnimationFrame(() => {
    if (!current()) return;
    headings[Number(route.chapter)].scrollIntoView({block:'start'}); headings[Number(route.chapter)].focus({preventScroll:true});
  });
}

export function createChronicleProject() {
  let cached, pending, generation = 0;
  async function show(root, route) {
    const token = ++generation;
    document.title = '언차티드 크로니클 · ' + (category(route.section)?.name || '프로젝트 개요') + ' · Remake';
    root.innerHTML = '<div class="game-loading"><progress aria-label="신작 자료 불러오는 중"></progress></div>';
    try {
      const data = cached || await (pending ??= readJson('/api/game/uncharted-chronicle', 60000));
      if (token !== generation) return;
      cached = data;
      root.innerHTML = `<div class="chronicle-project"><header class="uc-heading"><p class="eyebrow">Uncharted Chronicle · 독자 신작</p><h1>언차티드 크로니클</h1><p>세계를 항해하고, 도시를 키우고, 함대를 지휘하는 여정.</p><nav class="anno-sources" aria-label="신작 자료 보기">${['overview','gdd','ui'].map(section=>`<a href="${chronicleHref(section)}"${route.section===section?' aria-current="page"':''}>${escape(category(section).name)}</a>`).join('')}</nav></header>
        ${isDocument(route.section) ? `<h2>${escape(category(route.section).name)}</h2>${route.section==='characters'?characterReferences(data,route):''}${chronicleCategoryAssets(data,route.section)}<section class="chronicle-gdd"></section>` : route.section === 'ships' ? fleetCards(data) : route.section === 'overview' ? chronicleOverview(data) : `<section><h2>신작에 이어갈 UI</h2><p>기존 제작 시안에서 독자적인 구성으로 발전시킬 ${data.counts.included}개 화면을 골랐습니다. 각 이미지의 선택 이력을 보존하며, 새 게임의 최종 채택과 구분합니다.</p>${data.state === 'partial' ? '<p role="status">일부 이미지의 연결을 확인해야 합니다.</p>' : ''}<div class="chronicle-gallery">${data.items.map(chronicleCard).join('')}</div></section><section class="chronicle-deferred"><h2>수정 후 다시 검토할 ${data.counts.deferred}개 화면</h2><p>이미지는 이 페이지에 연결하지 않았습니다. 기존 자료와 선택 이력은 대항해시대4 탭에 보존합니다.</p><dl>${data.deferred.map(item => `<dt>${escape(item.name)}</dt><dd>${escape(item.reason)}</dd>`).join('')}</dl></section>`}
        <p class="portrait-notice">구성 후보·사용자 최종 채택·게임 적용은 별도 상태입니다. 출시용 아트·인물·텍스트와 출처는 제작 단계에서 다시 확인합니다.</p></div>`;
      if (isDocument(route.section)) {
        const doc = route.doc ? data.documents.find(doc=>doc.id===route.doc) : data.gdd;
        if(route.doc&&doc)document.title='언차티드 크로니클 · '+doc.title+' · Remake';
        await renderChronicleGdd(root.querySelector('.chronicle-gdd'), doc, route, () => token === generation && root.isConnected);
      }
      if (route.part) requestAnimationFrame(() => {
        if (token !== generation || !root.isConnected) return;
        const heading = root.querySelector('#chronicle-part-' + route.part);
        heading?.scrollIntoView({block:'start'}); heading?.focus({preventScroll:true});
      });
      root.querySelectorAll('img').forEach(image => image.addEventListener('error', () => { image.replaceWith(Object.assign(document.createElement('span'), {textContent:'이미지를 불러오지 못했습니다.'})); }));
    } catch {
      if (token !== generation) return;
      pending = null;
      root.innerHTML = '<h1>언차티드 크로니클</h1><p role="status">신작 자료를 불러오지 못했습니다.</p><button type="button">다시 연결</button>';
      root.querySelector('button').onclick = () => show(root, route);
    }
  }
  return {show, stop(){ generation++; }, refresh(){ cached = pending = null; }};
}
