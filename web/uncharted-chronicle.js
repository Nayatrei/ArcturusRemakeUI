import { readJson, registeredFileUrl, sourceUrl } from './data-source.js';

const escape = value => String(value ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
export const chronicleCategories = [
  {group:'프로젝트',items:[{id:'overview',name:'프로젝트 개요',description:'PC 패키지 · 3D 항해와 2D 도시'},{id:'gdd',name:'초기 GDD',description:'16개 장으로 정리한 설계 원문'}]},
  {group:'게임 기획',items:[{id:'city',name:'도시·건물·투자',description:'육각 자동 성장과 건물 10종',chapters:[3,4,5,6,7]},{id:'voyage',name:'항해·교역',description:'원정 루프와 세계 항로망',chapters:[1,2,8]},{id:'fleet',name:'함대·해전',description:'함선 2스킬과 참모·함장 구조',chapters:[9]},{id:'characters',name:'캐릭터',description:'인물, 역할과 원화'},{id:'story',name:'서사',description:'국가별 이야기와 세력',chapters:[10,11]}]},
  {group:'제작 자료',items:[{id:'ui',name:'UI 원화',description:'선별한 신작 화면 구성 후보'},{id:'ships',name:'함선·해양괴수',description:'새 원화와 Unity 모델 캡처'},{id:'production',name:'제작·검증 계획',description:'제작 단계·데이터 기준·개발 기록',chapters:[12,13,14,15]}]}
];
const categories = chronicleCategories.flatMap(group => group.items);
const category = section => categories.find(item => item.id === section);
const isDocument = section => section === 'gdd' || Boolean(category(section)?.chapters);
const hasParts = section => section === 'characters' || section === 'story';
const characterDocuments = ['character-roster','regional-cast','cast-ab'];
const legacyCharacterParts = [
  {id:'joseon', name:'율도국 편', chapters:['율도국 편','조선 편']},
  {id:'china', name:'명나라 편', chapters:['명나라 편','중국 편']},
  {id:'castile', name:'카스티야 편', chapters:['카스티야 편','스페인 편 · 카스티야']},
  {id:'england', name:'잉글랜드 편', chapters:['잉글랜드 편','영국 편']},
];
const validPartId = id => typeof id === 'string' && id.length <= 64 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id);
const hasCharacterLore = lore => ['ready','partial'].includes(lore?.state);

function characterParts(data) {
  const lore = data.characterLore;
  if (!hasCharacterLore(lore)) {
    return !lore && data.protagonistArtwork ? [{...legacyCharacterParts[0], cast:[]}] : [];
  }
  const stories = lore.chapterStories || {};
  const parts = [...legacyCharacterParts];
  for (const [id, story] of Object.entries(stories)) {
    if (validPartId(id) && typeof story?.nameKo === 'string' && story.nameKo.trim() && !parts.some(part => part.id === id || part.chapters.includes(story.nameKo))) {
      parts.push({id, name:story.nameKo, chapters:[story.nameKo], kind:story.kind});
    }
  }
  return parts.map(part => ({...part, cast:lore.cast.filter(person => part.chapters.includes(person.chapter))}))
    .filter(part => part.cast.length || Object.hasOwn(stories, part.id));
}

export function chronicleHref(section = 'overview', chapter = '', doc = '', part = '') {
  const route = chronicleRoute(new URLSearchParams({section,chapter,doc,part}));
  return '#' + new URLSearchParams(Object.entries(route).filter(([,value])=>value !== ''));
}
export function chronicleNavigation(section) {
  return chronicleCategories.map(group=>`<div class="chronicle-nav-group"><p class="eyebrow">${escape(group.group)}</p><ul class="navigation-list">${group.items.map(item=>`<li><a class="nav-button" data-section="${item.id}" href="${chronicleHref(item.id)}"${section === item.id ? ' aria-current="page"' : ''}>${escape(item.name)}</a></li>`).join('')}</ul></div>`).join('');
}
export function chronicleRoute(params) {
  const requestedSection = params.get('section');
  let section = category(requestedSection) ? requestedSection : 'overview';
  const chapter = /^\d{1,2}$/.test(params.get('chapter') || '') ? String(Number(params.get('chapter'))) : '';
  const doc = section === 'characters' && characterDocuments.includes(params.get('doc')) ? params.get('doc') : '';
  // Older links to the narrative GDD chapters used the combined character category.
  if (section === 'characters' && chapter && !doc) section = 'story';
  const part = params.get('part');
  return {game:'uncharted-chronicle', section, ...((isDocument(section) || section === 'characters') ? {chapter} : {}), ...(doc ? {doc} : {}), ...(hasParts(section) && !doc && !chapter && validPartId(part) ? {part} : {})};
}
export function characterRosterSummary(roster) {
  if (!roster) return '';
  if (roster.state !== 'ready') return `<p role="status">${escape(roster.message)}</p>`;
  return `<section><h2>제작 명단 · ${roster.counts.characters}명 / ${roster.counts.regions}개 제작 지역</h2><p>아래 제작 명단과 인물별 Character.json은 캐릭터팀이 전달한 작업 기록입니다. 후속 확정 설정은 GDD를 기준으로 확인하고, 기존 지역 검토안은 제안 이력으로 보존합니다.</p><p>캐릭터팀 로컬 Unity 검증 기록: 이미지 ${roster.unityImportedImages}장 가져오기 · 재설계 비교용 ${roster.counts.reviewOnlyImages}장 · 원화 전체 ${roster.counts.images}장. 정체 미정 원자료 카드 ${roster.counts.unassignedSourceCards}개는 이름·배역을 비워 둡니다.</p><p>${escape(roster.remoteStatus)} · 원격 통합 완료와 구분합니다.</p><p>${roster.currentNames.map(person=>`${escape(person.nameKo)} (${escape(person.nameLatin)}) · ${escape(person.roleKo)}`).join(' / ')}</p><div class="uc-actions">${registeredFileUrl(roster.catalogFile)?`<a href="${escape(registeredFileUrl(roster.catalogFile))}" target="_blank" rel="noopener">제작 카탈로그 JSON ↗</a>`:''}${registeredFileUrl(roster.verificationFile)?`<a href="${escape(registeredFileUrl(roster.verificationFile))}" target="_blank" rel="noopener">캐릭터팀 검증 기록 ↗</a>`:''}</div></section>`;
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
function partIndex(data, section) {
  const parts = characterParts(data);
  const lore = data.characterLore;
  const isStory = section === 'story';
  const factions = parts.filter(part=>part.kind === 'faction');
  const source = isStory ? registeredFileUrl(lore?.file) : '';
  const links = items=>`<ul class="chronicle-category-grid">${items.map(part=>`<li><a href="${chronicleHref(section,'','',part.id)}">
      <h3>${escape(part.name)}</h3>${!isStory && part.kind !== 'faction' && part.cast.length ? `<p>${part.cast.map(person=>escape(person.nameKo)).join(' · ')}</p>` : ''}
      ${part.cast.length ? `<span>${part.cast.length}명</span>` : ''}</a></li>`).join('')}</ul>`;
  return `<section aria-labelledby="chronicle-parts-heading">
    <h2 id="chronicle-parts-heading">${isStory ? '국가별 이야기' : '국가별 캐릭터'}</h2>
    ${lore && !hasCharacterLore(lore) ? `<p role="status">${escape(lore.message)}</p>` : ''}
    ${links(parts.filter(part=>part.kind !== 'faction'))}
    </section>${factions.length ? `<section aria-labelledby="chronicle-factions-heading">
    <h2 id="chronicle-factions-heading">${isStory ? '세력' : '세력별 캐릭터'}</h2>${links(factions)}
    </section>` : ''}
    ${source ? `<p class="uc-actions"><a href="${escape(source)}" target="_blank" rel="noopener">캐릭터·서사 자료 JSON ↗</a></p>` : ''}
    ${!isStory && data.documents?.length ? `<section aria-labelledby="chronicle-character-references">
    <h2 id="chronicle-character-references">캐릭터팀 지역·명단 검토</h2>
    <ul class="chronicle-category-grid">${data.documents.map(doc=>`<li><a href="${chronicleHref('characters','',doc.id)}">
      <h3>${escape(doc.title)}</h3><p>${escape(doc.summary)}</p><span>${escape(doc.status)}</span></a></li>`).join('')}</ul>
    </section>` : ''}`;
}

function characterRoster(part, lore) {
  const labels = {'user-accepted':'사용자 채택','current-web-art':'현행 원화','candidate':'미선택 시안','delivered':'제작 전달 · 선택 미확인','retouch-unconfirmed':'리터치 시안 · 외형 채택 미확인'};
  const usage = {'poster':'포스터','dialogue-bust':'정면 대화 초상','portrait':'흉상 원화'};
  const profile = person => {
    const images = (person.images || []).filter(image =>
      ['user-accepted','current-web-art','retouch-unconfirmed','delivered'].includes(image.status) && registeredFileUrl(image.file));
    const figures = images.map(image => {
      const url = escape(registeredFileUrl(image.file));
      const title = escape(person.nameKo) + ' · ' + escape(usage[image.usage] || image.usage);
      return `<figure><a class="chronicle-image" href="${url}" target="_blank" rel="noopener" aria-label="${escape(person.nameKo)} ${escape(usage[image.usage] || image.usage)} 크게 보기">
        <img crossorigin="anonymous" src="${url}" width="${Number(image.width)}" height="${Number(image.height)}" alt="${title}" loading="lazy" decoding="async">
        </a><figcaption>${title} · ${escape(labels[image.status])}</figcaption></figure>`;
    }).join('');
    const name = escape(person.nameKo);
    const latin = person.nameLatin && person.nameLatin !== person.nameKo ? ` (${escape(person.nameLatin)})` : '';
    const characterCard = registeredFileUrl(person.characterCardFile);
    const statuses = Object.entries(person.artworkStatusCounts || {})
      .map(([status,count])=>`${escape(labels[status] || status)} ${Number(count)}장`).join(' · ');
    return `<article class="chronicle-protagonist" data-character-id="${escape(person.id)}">
      <h3>${name}${latin}</h3><p class="portrait-meta">${escape(person.roleKo)}</p>
      <div class="chronicle-character-content${figures ? ' has-art' : ''}">
        ${figures ? `<div class="chronicle-character-images">${figures}</div>` : ''}
        <div class="chronicle-character-copy">
          ${person.nameStatus ? `<p>이름 상태 · ${escape(person.nameStatus)}</p>` : ''}
          ${person.shortNameKo ? `<p>별칭 · ${escape(person.shortNameKo)}</p>` : ''}
          ${person.nameAliases?.length ? `<p>이전 표시명 · ${person.nameAliases.map(escape).join(' → ')} → ${name}</p>` : ''}
          ${statuses && part.kind !== 'faction' ? `<p class="portrait-meta">${statuses}</p>` : ''}
          ${figures ? '' : '<p>표시할 원화가 아직 없습니다.</p>'}
          ${characterCard ? `<p><a href="${escape(characterCard)}" target="_blank" rel="noopener">${name} 캐릭터 기록 ↗</a></p>` : ''}
        </div>
      </div>
      </article>`;
  };
  const ids = new Set(part.cast.map(person=>person.id));
  const profiles = part.cast.map(profile).join('') || '<p>등록된 인물이 없습니다.</p>';
  return `<section class="chronicle-character-part" data-character-part="${escape(part.id)}" aria-labelledby="chronicle-page-title">
    ${(lore.issues || []).filter(issue=>ids.has(issue.id)).map(issue=>`<p role="status">${escape(issue.message)}</p>`).join('')}
    <h2>인물${part.cast.length ? ` · ${part.cast.length}명` : ''}</h2>
    ${part.kind === 'faction' ? `<div class="chronicle-faction-roster">${profiles}</div>` : profiles}
    </section>`;
}

function storyContent(part, lore) {
  const paragraph = value=>value ? `<p>${escape(value)}</p>` : '';
  const background = lore.background || {};
  const story = lore.chapterStories?.[part.id];
  const isYuldo = part.id === 'joseon';
  const viceCaptain = part.cast.find(person=>person.id==='uc-foreign-vice-captain')?.nameKo || '부두목';
  const people = new Map(part.cast.map(person=>[person.id,person]));
  const replacements = (lore.supersededCharacters || []).filter(row=>people.has(row.replacedBy));
  const draftBeats = background.draftSceneBeatsKo || [];
  const biographies = part.cast.map(person=>{
    const {temperamentKo,contrastWithHongJinKo,sceneDraftKo,dialogueDraftKo} = person.story || {};
    const paragraphs = [person.backgroundKo,temperamentKo,contrastWithHongJinKo].map(paragraph).join('');
    const draft = sceneDraftKo || dialogueDraftKo;
    if (!paragraphs && !draft) return '';
    return `<article><h3>${escape(person.nameKo)}</h3>${paragraphs}
      ${draft ? '<h4>개별 장면·대사 · 초안</h4>' : ''}
      ${paragraph(sceneDraftKo)}
      ${dialogueDraftKo ? `<blockquote>${Object.entries(dialogueDraftKo).map(([speaker,line])=>`<p><strong>${escape(speaker)}</strong>: ${escape(line)}</p>`).join('')}</blockquote>` : ''}
      </article>`;
  }).join('');
  return `<section class="chronicle-character-part chronicle-story-part" data-story-part="${escape(part.id)}" aria-labelledby="chronicle-page-title">
    ${paragraph(story?.summaryKo)}
    ${story?.settingKo ? `<h2>시대·배경 제안</h2><p>${escape(story.settingKo)}${story.settingStatus ? ` · ${escape(story.settingStatus)}` : ''}</p>` : ''}
    ${isYuldo && background.confirmedKo ? `<h2>홍진과 ${escape(viceCaptain)}의 출발</h2><p>${escape(background.confirmedKo)}</p>` : ''}
    ${isYuldo && background.hongJinAndJeonJiKo ? `<h2>홍진과 전지의 성격</h2><p>${escape(background.hongJinAndJeonJiKo)}</p>` : ''}
    ${part.kind === 'faction' && part.cast.length ? `<h2>소속 인물 · ${part.cast.length}명</h2>
      <ul>${part.cast.map(person=>`<li>${escape(person.nameKo)}${person.roleKo ? ` · ${escape(person.roleKo)}` : ''}</li>`).join('')}</ul>` : ''}
    ${biographies ? `<h2>등장인물의 배경</h2>${biographies}` : ''}
    ${isYuldo && (draftBeats.length || background.draftDialogueKo) ? `<h2>장면·대사 구상 · 초안</h2>
      ${draftBeats.length ? `<ol>${draftBeats.map(beat=>`<li>${escape(beat)}</li>`).join('')}</ol>` : ''}
      ${background.draftDialogueKo ? `<blockquote>${escape(background.draftDialogueKo)}</blockquote>` : ''}` : ''}
    ${(story?.draftScenes || []).map(scene=>`<h2>${escape(scene.title)}</h2><p>${escape(scene.text)}</p>`).join('')}
    ${replacements.length ? `<p>교체 이력 · ${replacements.map(row=>`${escape(row.formerNameKo)} → ${escape(people.get(row.replacedBy).nameKo)}`).join(' · ')}</p>` : ''}
    </section>`;
}

function partPage(data, section, partId) {
  const parts = characterParts(data);
  const part = parts.find(item=>item.id===partId);
  const name = part?.name || legacyCharacterParts.find(item=>item.id===partId)?.name;
  const isStory = section === 'story';
  const title = name ? name + (isStory ? ' · 서사' : '') : '편을 찾을 수 없습니다';
  const sectionName = category(section).name;
  const counterpart = isStory ? 'characters' : 'story';
  const navigation = `<nav class="chronicle-part-nav" aria-label="${sectionName} 페이지"><ul>
    <li><a href="${chronicleHref(section)}">${sectionName} 목록</a></li>
    ${parts.map(item=>`<li><a href="${chronicleHref(section,'','',item.id)}"${item===part ? ' aria-current="page"' : ''}>${escape(item.name)}</a></li>`).join('')}
    </ul></nav>`;
  const lore = data.characterLore;
  if (part && hasCharacterLore(lore)) {
    const related = `<p class="uc-actions"><a href="${chronicleHref(counterpart,'','',part.id)}">${escape(part.name)} ${category(counterpart).name} 보기 ↗</a></p>`;
    return {title, content:navigation + related + (isStory ? storyContent(part,lore) : characterRoster(part,lore))};
  }
  const content = part && !isStory ? protagonistArtwork(data.protagonistArtwork) :
    `<p role="status">${escape(lore?.message || '목록에서 열 수 있는 페이지를 확인하세요.')}</p>`;
  return {title, content:navigation + content};
}

export function chronicleDevelopmentLog(log) {
  if (!log?.entries?.length) return '';
  const list = values => `<ul>${(values || []).map(value=>`<li>${escape(value)}</li>`).join('')}</ul>`;
  return `<section aria-labelledby="chronicle-development-heading"><h2 id="chronicle-development-heading">개발 기록 · ${escape(log.title)}</h2><p>계획·구현·검증을 구분해 기록합니다. 갱신 ${escape(log.updated)}</p>${log.entries.map(entry=>`<article><h3>${escape(entry.title)}</h3><p><time datetime="${escape(entry.date)}">${escape(entry.date)}</time> · ${escape(entry.status)}</p>${list(entry.decisions)}<p>${escape(entry.implementation)}</p>${list(entry.verification)}<div class="chronicle-gallery">${(entry.images || []).map(image=>`<figure><a href="${escape(registeredFileUrl(image.file))}" target="_blank" rel="noopener"><img src="${escape(registeredFileUrl(image.file))}" alt="${escape(image.caption)}" width="${Number(image.width)}" height="${Number(image.height)}" loading="lazy" decoding="async"></a><figcaption>${escape(image.caption)}</figcaption></figure>`).join('')}</div></article>`).join('')}</section>`;
}
export function chronicleOverview(data) {
  const poster = name => data.characterLore?.cast?.find(person => person.nameKo === name)
    ?.images?.find(image => image.usage === 'poster' && ['current-web-art','user-accepted'].includes(image.status));
  function artwork(image, label, hero = false) {
    const url = registeredFileUrl(image?.file);
    return url ? `<img crossorigin="anonymous" src="${escape(url)}" alt="${escape(label)} 원화" ${hero ? 'fetchpriority="high"' : 'loading="lazy"'}>` : '';
  }
  const ship = data.fleet?.items?.find(item => item.name === '로열 소버린');
  return `<article class="uc-launch">
    <header class="uc-key">
      ${artwork(poster('홍진'), '홍진', true)}
      <div>
        <small>PC 해양 전략 RPG · 개발 중</small>
        <h1 id="chronicle-page-title" tabindex="-1"><span lang="en">Uncharted<br>Chronicle</span>언차티드 크로니클</h1>
        <p>항해로 얻은 부를 항구에 투자하고,<br>더 큰 함대를 이끌어라.</p>
        <button type="button" data-uc-jump="uc-sea">항해 살펴보기 ↓</button>
      </div>
    </header>
    <nav aria-label="게임 소개">
      <button data-uc-jump="uc-story">이야기와 인물</button>
      <button data-uc-jump="uc-sea">항해와 도시</button>
      <a href="${chronicleHref('ships')}">함선 갤러리 ↗</a>
      <button data-uc-jump="uc-archive">개발 자료</button>
    </nav>
    <section class="uc-chapter">
      <div><small>율도국 연안</small>
        <h2 id="uc-story" tabindex="-1">홍진의 첫 선단</h2>
        <p>홍길동의 후예 홍진이 율도국 연안에서 동료를 모은다. 그 곁에는 전우치의 후예이자 도술을 쓰는 책사 전지가 있다.</p>
        <a href="${chronicleHref('characters')}">인물 만나기 ↗</a>
      </div>
      ${poster('전지') ? `<figure>${artwork(poster('전지'),'전지')}<figcaption>전지 · 인물 원화</figcaption></figure>` : ''}
    </section>
    <section class="uc-chapter uc-sea">
      <div><small>항해와 도시</small>
        <h2 id="uc-sea" tabindex="-1">다음 항해는 항구에서 시작된다</h2>
        <p>항로를 골라 교역품을 싣고 바다를 건너라. 돌아와 어느 분야에 투자하느냐에 따라 항구에 들어서는 건물이 달라진다. 새 함선에 함장을 배치하고 다음 원정에 나서라.</p>
        <a href="${chronicleHref('voyage')}">항해와 교역 ↗</a>
        <a href="${chronicleHref('city')}">항구 투자 ↗</a>
        <a href="${chronicleHref('fleet')}">함대 편성 ↗</a>
      </div>
      ${ship?.image ? `<figure>${artwork(ship.image,ship.name)}<figcaption>로열 소버린 · 함선 원화</figcaption></figure>` : ''}
    </section>
  </article>
  <details class="uc-archive"><summary id="uc-archive">개발 자료와 기획서</summary>${chronicleArchive(data)}</details>`;
}

function chronicleArchive(data) {
  return `<section class="chronicle-direction"><h2>항해의 성과가 항구와 함대를 키우는 게임</h2><p>PC 패키지 해양 전략 RPG. 3D 바다·함선과 2D 아이소메트릭 도시를 연결합니다. 건물 위치를 직접 지정하기보다 투자 분야를 골라 빈 육각 도시가 성장하는 모습을 만듭니다.</p><p>첫 주인공은 여성 홍진(Jean Hong), 홍길동의 후예입니다. 율도국 연안에서 선단을 꾸리는 이야기와 동료부터 구체화합니다. 주인공 10명·전체 인물 200~300명은 확장 목표이며, 현재 작업 이후의 차별화 기획입니다.</p></section><div class="chronicle-category-groups">${chronicleCategories.map(group=>`<section><h2>${escape(group.group)}</h2><ul class="chronicle-category-grid">${group.items.filter(item=>item.id!=='overview').map(item=>`<li><a href="${chronicleHref(item.id)}"><h3>${escape(item.name)}</h3><p>${escape(item.description)}</p>${item.id==='ui'?`<span>${data.counts.included}개 화면 후보</span>`:item.id==='ships'?`<span>원화 ${data.fleet?.count||0}개 · 모델 ${data.fleet?.models||0}개</span>`:item.id==='gdd'?'<span>v0.1 · 전체 16장</span>':''}</a></li>`).join('')}</ul></section>`).join('')}</div>`;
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
function chronicleUiPage(data) {
  return `<section aria-label="신작 UI 시안">
    <p>신작에 사용할 화면 구성 후보 ${data.counts.included}개입니다.</p>
    ${data.state === 'partial' ? '<p role="status">일부 이미지의 연결을 확인해야 합니다.</p>' : ''}
    <div class="chronicle-gallery">${data.items.map(chronicleCard).join('')}</div>
    </section><section class="chronicle-deferred"><h2>수정 후 다시 검토할 ${data.counts.deferred}개 화면</h2>
    <dl>${data.deferred.map(item=>`<dt>${escape(item.name)}</dt><dd>${escape(item.reason)}</dd>`).join('')}</dl></section>`;
}

function parentPage(section, doc) {
  return {
    title:doc?.title || category(section).name,
    href:chronicleHref(section, '', doc?.id),
  };
}

export function chroniclePage(data, route) {
  const {section, chapter, doc, part} = route;
  const title = category(section).name;
  if (section === 'overview') return {title:'언차티드 크로니클', content:chronicleOverview(data)};
  if (section === 'ui') return {title, content:chronicleUiPage(data)};
  if (section === 'ships') return {title, content:fleetCards(data)};
  if (part) return partPage(data, section, part);

  const isChapterPage = Boolean(chapter);
  if (doc) {
    const document = (data.documents || []).find(item=>item.id===doc);
    let content = '';
    if (!isChapterPage && doc === 'character-roster') content = characterRosterSummary(data.characterRoster);
    if (!isChapterPage && doc === 'regional-cast' && data.characterReview?.length) {
      content = `<section><h2>캐릭터팀 검토 기록</h2>
        <ul>${data.characterReview.map(note=>`<li>${escape(note)}</li>`).join('')}</ul></section>`;
    }
    return {
      title:document?.title || '캐릭터팀 자료',
      parent:isChapterPage && document ? parentPage(section, document) : parentPage(section),
      content,
      document,
      hasDocument:true,
    };
  }
  if (isChapterPage) return {title, parent:parentPage(section), content:'', document:data.gdd, hasDocument:true};
  if (section === 'characters') return {title, content:partIndex(data,section)};

  let content = '';
  if (section === 'story') content = partIndex(data,section);
  if (section === 'production') content = chronicleDevelopmentLog(data.developmentLog);
  if (section === 'voyage' || section === 'fleet') content = chronicleCategoryAssets(data, section);
  return {title, content, document:data.gdd, hasDocument:section !== 'story' || Boolean(data.gdd)};
}

function internalChronicleLink(href) {
  const hash = href.replace(/^https:\/\/remake\.genesisframeworks\.com\//, '');
  return hash.startsWith('#') && new URLSearchParams(hash.slice(1)).get('game') === 'uncharted-chronicle' ? hash : '';
}

async function renderChronicleGdd(root, gdd, route, current) {
  if (!gdd) {
    root.innerHTML = '<p role="status">문서 파일을 확인할 수 없습니다.</p>';
    return;
  }

  const { marked } = await import('./vendor/marked/lib/marked.esm.js');
  if (!current()) return;
  const sourceFile = registeredFileUrl(gdd.file);
  const sourceRoute = gdd.source && internalChronicleLink(gdd.source);
  const isChapterPage = route.chapter !== '';
  const tocMarkup = '<nav class="uc-toc" aria-label="문서 목차"></nav>';
  const articleMarkup = '<article class="uc-gdd" aria-label="기획 문서"></article>';
  root.classList.toggle('chronicle-chapter', isChapterPage);
  const showDocumentActions = route.section === 'gdd' || route.doc;
  root.innerHTML = `${showDocumentActions ? `<div class="uc-actions chronicle-document-actions">
    <p>${escape(gdd.version)} · ${escape(gdd.status)}</p>
    ${sourceFile ? `<a href="${escape(sourceFile)}" target="_blank" rel="noopener">전체 문서 원문 ↗</a>` : ''}
    ${gdd.source ? `<a href="${escape(sourceRoute || gdd.source)}"${sourceRoute ? '' : ' target="_blank" rel="noopener"'}>${escape(gdd.sourceLabel || '공유 기획 출처')} ↗</a>` : ''}
    </div>` : ''}
    <div class="uc-gdd-layout">${isChapterPage ? articleMarkup + tocMarkup : tocMarkup + articleMarkup}</div>`;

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
  const headings = [...article.children].filter(node=>node.tagName==='H2');
  const allowed = route.doc ? undefined : category(route.section).chapters;
  const entries = headings.map((heading, index)=>({heading,index,title:heading.textContent}))
    .filter(entry=>!allowed || allowed.includes(entry.index));
  const selected = entries.find(entry=>String(entry.index)===route.chapter);
  const indexOnly = !route.doc && ['gdd','story'].includes(route.section);
  const toc = root.querySelector('.uc-toc');
  toc.hidden = entries.length === 0;
  const tocTitle = route.section === 'story' && route.chapter === '' ? '설계 문서' : '문서 목차';
  toc.innerHTML = `<h2>${tocTitle}</h2><ol>${entries.map(entry=>`<li><a href="${chronicleHref(route.section,String(entry.index),route.doc)}"${entry===selected ? ' aria-current="page"' : ''}>${escape(entry.title)}</a></li>`).join('')}</ol>`;

  if (route.chapter !== '' && !selected) {
    article.innerHTML = '<p role="status">이 페이지에서 요청한 장을 찾을 수 없습니다.</p>';
    return;
  }

  // Keep the requested chapter body or the current category's local document.
  const visibleHeadings = new Set((selected ? [selected] : indexOnly ? [] : entries).map(entry=>entry.heading));
  let visible = !selected && (route.doc || route.section === 'gdd');
  for (const node of [...article.childNodes]) {
    if (node.nodeName === 'H2') visible = visibleHeadings.has(node);
    if (!visible || node === selected?.heading) node.remove();
  }
  if (selected) {
    article.querySelectorAll('h3').forEach(heading=>{
      const subheading = document.createElement('h2');
      subheading.append(...heading.childNodes);
      heading.replaceWith(subheading);
    });
  }

  article.hidden = article.children.length === 0;
  root.classList.toggle('chronicle-document-single-column', article.hidden || toc.hidden);
  article.querySelectorAll('table').forEach((table,index)=>{
    const wrapper = document.createElement('div');
    wrapper.className = 'uc-table-scroll';
    wrapper.tabIndex = 0;
    wrapper.setAttribute('role','region');
    wrapper.setAttribute('aria-label',`문서 표 ${index+1} · 가로 스크롤`);
    table.before(wrapper);
    wrapper.append(table);
  });
  article.querySelectorAll('a').forEach(link=>{
    const href = link.getAttribute('href');
    if (!href) return;
    const internal = internalChronicleLink(href);
    if (internal) {
      link.href = internal;
    } else if (/^\/files\/[a-f0-9]{24}$/.test(href)) {
      link.href = sourceUrl(href);
      link.target = '_blank';
      link.rel = 'noopener';
    } else if (/^https?:/.test(href)) {
      link.target = '_blank';
      link.rel = 'noopener';
    }
  });
  return selected?.title;
}

export function createChronicleProject() {
  let cached, pending, generation = 0;

  async function show(root, route, enteringPage = false) {
    const token = ++generation;
    const current = () => token === generation && root.isConnected;
    if (!cached) root.innerHTML = '<div class="game-loading"><progress aria-label="신작 자료 불러오는 중"></progress></div>';
    try {
      const data = cached || await (pending ??= readJson('/api/game/uncharted-chronicle', 60000));
      if (!current()) return;
      cached = data;
      const page = chroniclePage(data, route);
      root.innerHTML = `<div class="chronicle-project" data-chronicle-page="${escape(route.part || route.doc || route.section)}">
        ${route.section === 'overview' ? '' : `<header class="chronicle-page-heading">
          ${page.parent ? `<a class="chronicle-parent" href="${page.parent.href}">← ${escape(page.parent.title)}</a>` : ''}
          <h1 id="chronicle-page-title" tabindex="-1">${escape(page.title)}</h1>
        </header>`}
        ${page.content}
        ${page.hasDocument ? '<section class="chronicle-gdd"></section>' : ''}
      </div>`;
      const chapterTitle = page.hasDocument && await renderChronicleGdd(root.querySelector('.chronicle-gdd'),page.document,route,current);
      if (!current()) return;
      const heading = root.querySelector('#chronicle-page-title');
      if (chapterTitle) heading.textContent = chapterTitle;
      document.title = route.section === 'overview' ? '언차티드 크로니클 · Remake' : `${heading.textContent} · 언차티드 크로니클 · Remake`;
      if (enteringPage) heading.focus({preventScroll:true});
      root.querySelectorAll('[data-uc-jump]').forEach(button => button.addEventListener('click', () => {
        const target = root.querySelector('#' + button.dataset.ucJump);
        if (target.tagName === 'SUMMARY') target.parentElement.open = true;
        target.focus({preventScroll:true});
        target.scrollIntoView({block:'center'});
      }));
      root.querySelectorAll('img').forEach(image=>image.addEventListener('error',()=>{
        image.replaceWith(Object.assign(document.createElement('span'),{textContent:'이미지를 불러오지 못했습니다.'}));
      }));
    } catch {
      if (!current()) return;
      pending = null;
      root.innerHTML = '<h1>언차티드 크로니클</h1><p role="status">신작 자료를 불러오지 못했습니다.</p><button type="button">다시 연결</button>';
      root.querySelector('button').onclick = () => show(root, route, enteringPage);
    }
  }

  return {show, stop(){ generation++; }, refresh(){ cached = pending = null; }};
}
