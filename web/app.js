import { marked } from './vendor/marked/lib/marked.esm.js';
import DOMPurify from './vendor/dompurify/dist/purify.es.mjs';
import { readJson, sourceUrl, localFilesOnly, connectionState } from './data-source.js';
import { createComparison } from './target-comparison.js';
import { craftedWork, comparisonViews, inPropCategory } from './crafted-work.js';
import { attachArtworkChoices, resetArtworkSelections, sourceArtwork } from './artwork-selection.js';
import { attachModelFeedback } from './model-feedback.js';
import { createGameLibrary, gameRoute } from './game-library.js';
import { chronicleNavigation } from './uncharted-chronicle.js';

const $=id=>document.getElementById(id);
const categories={
  maps:['마을과 세계','MAPS','원작의 공간을 열고, 배치와 제작 자료를 함께 살펴보세요.','M3 19l6-3 6 3 6-3V5l-6 3-6-3-6 3zm6-14v11m6-8v11'],
  models:['건물과 소품','MODELS','원본 모델의 형태와 사용된 맵을 확인하세요.','M3 10l9-7 9 7v11H3zm6 11v-7h6v7'],
  terrain:['지형과 높이','TERRAIN','지형, 높이, 텍스처와 원본 격자를 함께 살펴보세요.','M2 20L9 5l4 8 3-5 6 12zm5-11l2 2 2-2'],
  portraits:['캐릭터와 표정','PORTRAITS','원작 초상과 새 표정 원화를 나란히 비교하세요.','M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-3a8 8 0 0116 0v3'],
  actors:['3D 액터','3D ACTORS','원작 3D 캐릭터의 초기 자세와 전체 프레임 자료입니다.','M12 2l9 5v10l-9 5-9-5V7zm0 10v10m-9-15l9 5 9-5'],
  creatures:['크리처','CREATURES','동물·필드 몬스터·비인간형 크리처의 원본 파일과 이미지 프레임·3D 자료를 확인하세요.','M12 2l9 5v10l-9 5-9-5V7zm0 10v10m-9-15l9 5 9-5'],
  sprites:['스프라이트','SPRITES','캐릭터, 몬스터, 이펙트와 UI의 이미지 프레임을 탐색하세요.','M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'],
  characters:['캐릭터','CHARACTERS','캐릭터별 원화·표정·3D 제작을 한 묶음으로 봅니다. 인물 설명과 제작 순위 제안은 한 번만 표시합니다.','M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-3a8 8 0 0116 0v3'],
  art:['원화 비교','CONCEPT ART','같은 인물을 새롭게 해석한 원작과 리메이크 원화입니다.','M3 4h18v16H3zm0 12l6-6 5 5 3-3 4 4M16 7h1'],
  docs:['개발 자료','DEVELOPMENT','장별 흐름, 이벤트, 데이터와 재현 근거를 읽어보세요.','M4 3h12l4 4v14H4zm11 0v5h5M8 12h8M8 16h8'],
  work:['작업 한눈에','WORK IN PROGRESS','원화, 배역, 모델과 제작 과정을 한곳에서 비교합니다.','M4 4h16v16H4zm4 4h8M8 12h8M8 16h5'],
  worlds:['월드·마을 원화','WORLD TARGETS','기억 속 마을을 다시 그린 방향과 버전별 목표 원화입니다.','M3 19l6-3 6 3 6-3V5l-6 3-6-3-6 3zm6-14v11m6-8v11'],
  rooms:['실내·건축 원화','ROOM CONCEPTS','원작 공간, 조립 중간본, 새 목표 원화를 구분해 비교합니다.','M3 10l9-7 9 7v11H3zm6 11v-7h6v7'],
  stages:['TA 제작 과정','PRODUCTION STAGES','원화 선택 · High/Low · UV · 베이크 · PBR · Unity의 실제 제작 기록입니다.','M3 3h7v7H3zm11 0h7v7h-7zM3 14h7v7H3zm11 0h7v7h-7z'],
  crafted:['리메이크 모델','REMADE ASSETS','제작된 부품을 원본과 비교하고 실제 모델·편집 소스를 확인하세요.','M12 2l9 5v10l-9 5-9-5V7zm0 10v10m-9-15l9 5 9-5'],
  buildings:['건물 원화 비교','ENVIRONMENT / TARGET ART','건물의 앞뒤를 함께 보며 원작에서 목표 원화로 달라진 형태와 재질을 살펴보세요.','M3 10l9-7 9 7v11H3zm6 11v-7h6v7'],
  expressions:['표정 리메이크','EXPRESSION ART','원작의 감정을 새 원화로 이어가는 34종의 비교입니다.','M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-3a8 8 0 0116 0v3'],
  terrainwork:['지형·길 제작','TERRAIN WORK','Heightmap · Splatmap · 도로 배치와 엔진 검토 기록을 살펴보세요.','M2 20L9 5l4 8 3-5 6 12zm5-11l2 2 2-2'],
  records:['개발·제작 일지','WORK RECORDS','당시 상태와 실제 검증 범위를 날짜별로 남긴 기록입니다.','M4 3h12l4 4v14H4zm11 0v5h5M8 12h8M8 16h8'],
  characterwork:['캐릭터 3D 제작','CHARACTER PRODUCTION','HQ/SQ 버전별 원화·중간 모델·편집 소스와 납품 파일을 확인하세요.','M16 7a4 4 0 11-8 0 4 4 0 018 0M4 21v-3a8 8 0 0116 0v3']
};
const collections={original:['maps','models','terrain','portraits','creatures','actors','sprites','docs'],remake:['work','characters','worlds','rooms','stages','crafted','art','expressions','characterwork','terrainwork','buildings','records']};
const navigation=[...new Set(['work','characters','creatures',...collections.remake,...collections.original])].filter(key=>!['art','expressions','characterwork'].includes(key));
const statusNames={active:'진행 중 · 기록 기준',verified:'단계 검증 완료',concept:'원화 제작',review:'검토·후속 작업',archive:'이전 작업 기록'};
const icon=(path,cls='')=>`<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true"><path d="${path}"/></svg>`;
let catalog=[],byId=new Map(),counts={},state={collection:'remake',category:'work',status:'',q:'',group:'',chapter:'',page:1,item:''};
let current=null,requestToken=0,filterTimer,observer;
let catalogScope,catalogRequest,guideDocumentId;
const perPage=36;
const detailsCache=new Map();
const gameLibrary=createGameLibrary($('game-library'));
let activeGame='arcturus',arcturusScroll=0;
function fetchItem(id){
  if(!detailsCache.has(id))detailsCache.set(id,readJson('/api/item/'+id).catch(error=>{detailsCache.delete(id);throw error;}));
  return detailsCache.get(id);
}
function clearLinked(){
  $('linked-board').hidden=true;
  $('linked-board').replaceChildren();
}
function mediaFigure(file,caption){
  const label=escape(caption||file.caption||file.name);
  return `<figure><a href="${escape(file.url)}" target="_blank" rel="noopener"><img loading="lazy" decoding="async" crossorigin="anonymous" src="${escape(file.url)}" alt="${label}"></a><figcaption>${label}</figcaption></figure>`;
}
function reviewCard(row,nested=false){
  const card=document.createElement('article');
  card.className='review-card';card.dataset.id=row.id;
  const inCharacters=state.category==='characters';
  const category=inCharacters?'characters':['stages','crafted'].includes(state.category)&&inPropCategory(row,state.category)?state.category:row.kind;
  const url='#'+new URLSearchParams({collection:row.collection,category,item:row.id,...(state.q?{q:state.q}:{}),...(state.group?{group:state.group}:{}),...(state.status?{status:state.status}:{})});
  const heading=nested?'h4':'h3',expression=row.kind==='expressions';
  const title=expression&&row.title.includes(' · ')?row.title.split(' · ').slice(1).join(' · '):row.productionTitle||row.title;
  card.innerHTML=`<header><small>${escape(expression?'표정':row.group||categories[row.kind][0])}${row.status?' · '+escape(statusNames[browseStatus(row)]||row.status):''}</small><${heading}>${escape(title)}</${heading}></header><div class="review-media" aria-busy="true"></div><p class="review-summary">${escape(row.subtitle)}</p><a class="review-source" href="${url}" target="_blank" rel="noopener">${expression?'표정 원본·파일':'상세·원본 파일'} ↗</a>`;
  if(inCharacters){
    const source=card.querySelector('.review-source');source.removeAttribute('target');
    source.onclick=event=>{
      if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
      event.preventDefault();history.replaceState({browse:{hash:location.hash,count:$('cards').querySelectorAll('.review-card').length,y:window.scrollY}},'');
      state.item=row.id;urlState();$('main').scrollIntoView({block:'start'});
    };
  }
  observer.observe(card);
  return card;
}
async function fillReview(card){
  const media=card.querySelector('.review-media');
  try{
    const item=await fetchItem(card.dataset.id);
    if(!card.isConnected)return;
    const pics=item.images?.length?item.images:item.image?[item.image]:[];
    const summary=card.querySelector('.review-summary');
    summary.textContent=item.summary||item.subtitle;
    if(item.kind==='crafted'||((state.category==='stages'||state.category==='crafted')&&item.productionViews)){
      await showPropReview(card,item);
      return;
    }
    const character=card.closest('.character-group');
    if(character&&item.characterProfile){
      character.querySelector('.character-heading').textContent=item.characterProfile.name;
      const overview=character.querySelector('.character-overview');
      if(!overview.childElementCount)overview.innerHTML=characterMarkup(item.characterProfile,false);
      summary.hidden=summary.textContent===item.characterProfile.description;
    }else if(item.characterProfile&&item.kind!=='expressions'){
      const context=document.createElement('div');context.innerHTML=characterMarkup(item.characterProfile);
      summary.after(context);summary.hidden=summary.textContent===item.characterProfile.description;
    }
    if(item.key.startsWith('npc-casting/')&&pics.length>1){
      const [first,target,...others]=pics;
      card.classList.add('casting-card');
      const originals=[first,...others];
      const roleName=file=>file.caption.replace(/^원작\s*·\s*/,'');
      media.innerHTML=`<div class="casting-originals casting-lead"><h4>원작 NPC</h4>${mediaFigure(first,roleName(first))}</div><div class="casting-target"><h4>대체 후보 원화</h4>${mediaFigure(target,item.key.split('/').at(-1))}</div>`;
      if(others.length){
        const strip=document.createElement('div');strip.className='casting-originals casting-alternates';
        strip.innerHTML=`<h4>같은 모델을 쓸 배역 · ${others.length}</h4><div>${others.map(file=>mediaFigure(file,roleName(file))).join('')}</div>`;
        media.append(strip);
      }
      const fit=document.createElement('details');fit.className='review-fit';
      fit.innerHTML='<summary>배역별 배색·제작 메모</summary>'+item.notes.filter(note=>!note.startsWith('RGBA 설계안')).map(note=>`<p>${escape(note)}</p>`).join('');
      summary.after(fit);
    }else{
      const preview=item.kind==='stages'?pics.slice(0,1):pics;
      media.innerHTML=preview.map(f=>mediaFigure(f,f.caption||item.title)).join('');
      if(!pics.length&&item.model){
        const label=document.createElement('small');label.textContent=item.model.format.toUpperCase()+' 모델 · 등록된 이미지 없음';media.append(label);
      }
    }
    media.hidden=!media.childElementCount;
    if(item.kind==='work')attachArtworkChoices(media,item,pics);
    attachModelFeedback(card,item);
  }catch{if(card.isConnected)media.textContent='미리보기를 읽지 못했습니다. 상세에서 다시 확인하세요.';}
  finally{media.setAttribute('aria-busy','false');}
}
function labeledSelect(labelText,options){
  const label=document.createElement('label'),select=document.createElement('select');
  label.append(labelText,select);
  for(const [value,text] of options)select.add(new Option(text,value));
  return {label,select};
}
function productionLink(work){
  const link=document.createElement('a');
  link.className='review-source';link.textContent='제작 파일·기록 ↗';
  link.href='#'+new URLSearchParams({collection:'remake',category:work.kind,item:work.id});
  link.target='_blank';link.rel='noopener';return link;
}
function showComparison(card,views){
  const media=card.querySelector('.review-media'),summary=card.querySelector('.review-summary');
  const controls=document.createElement('div');controls.className='prop-controls';media.before(controls);
  const version=labeledSelect('제작본',views.map((v,i)=>[String(i),v.label]));
  if(views.length>1)controls.append(version.label);
  const reference=labeledSelect('비교 대상',[]);
  controls.append(reference.label);
  const captionNode=document.createElement('span');summary.replaceChildren(captionNode);
  let activeWork,link,feedback;
  function paint(){
    const view=views[Number(version.select.value)];
    const ref=view[reference.select.value];
    media.innerHTML=mediaFigure(view.result,view.result.caption||view.label)+(ref?mediaFigure(ref,reference.select.selectedOptions[0].text):'');
  }
  function selectVersion(){
    const view=views[Number(version.select.value)],work=view.work,previous=reference.select.value;
    const pairs=[['art','제작 원화'],['original','게임 원본']].filter(([key])=>view[key]);
    reference.select.replaceChildren(...pairs.map(([key,label])=>new Option(label,key)));
    if(pairs.some(([key])=>key===previous))reference.select.value=previous;
    reference.label.hidden=pairs.length<2;
    if(work!==activeWork){
      activeWork=work;
      card.querySelector('header small').textContent=work.stageGroup+' · '+(statusNames[work.status]||work.status);
      if(card.dataset.id!==work.id)card.querySelector('header :is(h3,h4)').textContent=work.title;
      captionNode.textContent=work.productionLabel;
      link?.remove();link=productionLink(work);
      if(card.dataset.id!==work.id)summary.append(' ',link);
      feedback?.remove();feedback=null;
      if(work.modelReviewRevision){feedback=document.createElement('div');summary.after(feedback);attachModelFeedback(feedback,work);}
    }
    paint();
  }
  version.select.onchange=selectVersion;reference.select.onchange=paint;selectVersion();
}
async function addPropChoices(card,item,hasResult){
  const media=card.querySelector('.review-media'),original=item.images?.[0]||item.image;
  let choices;
  try{choices=await sourceArtwork(item.id);}catch{
    const notice=document.createElement('p');notice.textContent='원화 선택 정보를 읽지 못했습니다. 자료 새로고침으로 다시 확인하세요.';card.append(notice);return;
  }
  if(!card.isConnected)return;
  if(!choices.length&&!hasResult){
    const {records}=await craftedWork(item,byId,fetchItem);
    if(!card.isConnected)return;
    // Older signed-off references sometimes predate the choice registry.
    const confirmed=records.flatMap(r=>r.images).filter(f=>/사용자 (확정|승인|선택)/.test(f.caption));
    if(confirmed.length===1&&confirmed[0].id!==original?.id)media.insertAdjacentHTML('beforeend',mediaFigure(confirmed[0],confirmed[0].caption));
  }
  for(const choice of choices){
    let work;
    try{work=await fetchItem(choice.workId);}catch{
      const notice=document.createElement('p');notice.textContent='원화 후보를 읽지 못했습니다. 자료 새로고침으로 다시 확인하세요.';card.append(notice);continue;
    }
    if(!card.isConnected)return;
    const panel=document.createElement('details'),toggle=document.createElement('summary');
    panel.className='prop-choices';panel.dataset.choiceSource=work.id;panel.append(toggle);card.append(panel);
    const files=work.images.filter(f=>choice.options?.some(option=>option.imageId===f.id));
    function update(state){
      const selected=state.selectionValid&&state.selection;
      toggle.textContent=state.skipped?'진행 안 함 · 다시 검토':selected?selected.label+' 선택됨 · 원화 변경':'원화 후보 보기·선택';
      if(hasResult)return;
      const selectedFile=selected&&files.find(f=>f.id===selected.imageId);
      const shared=selectedFile&&state.options.filter(o=>o.imageId===selectedFile.id).length>1;
      media.innerHTML=(original?mediaFigure(original,'게임 원본'):'')+(selectedFile?mediaFigure(selectedFile,(shared?'원화 시트 · ':'선택 원화 · ')+selected.label):'');
      card.querySelector('header small').textContent=state.skipped?'진행 안 함':selected?'원화 선택됨':'원화 선택 대기';
    }
    update(choice);panel.addEventListener('choice-updated',event=>update(event.detail));
    panel.addEventListener('toggle',()=>{
      if(!panel.open||panel.querySelector('.review-media'))return;
      const gallery=document.createElement('div');gallery.className='review-media';
      gallery.innerHTML=files.map(f=>mediaFigure(f,f.caption)).join('');panel.append(gallery);
      attachArtworkChoices(gallery,work,files);
    });
  }
}
async function showPropReview(card,item){
  const media=card.querySelector('.review-media');
  const records=item.productionViews?[{status:'fulfilled',value:item}]:await Promise.allSettled((item.productionIds||[]).map(fetchItem));
  if(!card.isConnected)return;
  const views=comparisonViews(records.filter(r=>r.status==='fulfilled').map(r=>r.value));
  if(views.length)showComparison(card,views);
  else{
    const original=item.images?.[0]||item.image;
    if(original)media.innerHTML=mediaFigure(original,'게임 원본');
    card.querySelector('.review-summary').textContent=item.subtitle;
  }
  if(records.some(r=>r.status==='rejected')){
    const message=document.createElement('p');message.textContent='일부 제작본을 읽지 못했습니다. 자료 새로고침으로 다시 확인하세요.';card.append(message);
  }
  if(item.kind==='crafted'&&!item.productionViews)await addPropChoices(card,item,views.length>0);
}
const chapterNames={prologue:'서장','chapter-1':'1장','chapter-2':'2장','chapter-3':'3장',finale:'종장'};
const appearanceNames={appearance:'등장',conditional:'조건부',flashback:'회상',dream:'몽환',mention:'언급',transition:'장 전환'};
function characterMarkup(profile,showName=true){
  const first=profile.firstVerified;
  const firstLabel=first?chapterNames[first.chapter]+' · '+appearanceNames[first.mode]:'장 확인 중';
  const appearances=profile.appearances.map(p=>`<span class="chapter-chip">${escape(p.chapter?chapterNames[p.chapter]:'장 확인 중')} · ${escape(appearanceNames[p.mode]||p.mode)}</span>`).join('');
  const unresolved=profile.unverifiedChapters?.length?'추가 확인할 장 · '+profile.unverifiedChapters.map(x=>chapterNames[x]).join(' · '):'';
  const sources=profile.evidence.map(e=>`<li><p>${e.url?`<a href="${escape(e.url)}" target="_blank" rel="noopener">${escape(e.source)} · ${escape(e.location)}</a>`:`${escape(e.source)} · ${escape(e.location)}`}</p><p>${escape(e.purpose)}</p>${e.frame!=null?`<small>프레임 ${escape(e.frame)} · 채널 ${escape(e.channel)}${e.actor?` · 배우 ${escape(e.actor)}`:""}</small>`:""}<blockquote>${escape(e.excerpt)}</blockquote>${e.chapterAnchor?`<small>장 연결 · ${escape(e.chapterAnchor.owner)} / ${escape(e.chapterAnchor.source)}${e.chapterAnchor.line?' L'+escape(e.chapterAnchor.line):''}</small>`:''}</li>`).join('');
  return `<section class="character-context" aria-label="${escape(profile.name)} 원작과 제작 정보">${showName?`<p class="character-name"><strong>${escape(profile.name)}</strong><small>${profile.kind==='replacement'?'범용 대체 후보':profile.kind==='unmapped'?'인물 대응 확인 중':'원작 인물'}</small></p>`:''}<p>${escape(profile.description)}</p>${profile.identityNote?`<p class="identity-note">${escape(profile.identityNote)}</p>`:''}<dl><dt>조사 내 첫 장</dt><dd>${profile.kind==='replacement'?'원작 배역 미확정':escape(firstLabel)}</dd><dt>등장 근거</dt><dd><div class="chapter-chips">${appearances||'장별 대응 확인 중'}</div>${unresolved?`<p class="profile-pending">${escape(unresolved)}</p>`:''}</dd><dt>서사 비중 평가</dt><dd><b>${escape(profile.importance.label)}</b><p>${escape(profile.importance.reason)}</p></dd><dt>제작 제안</dt><dd><b>${escape(profile.priority.rank)}</b><p>${escape(profile.priority.reason)}</p></dd></dl>${profile.pendingReason?`<p class="profile-pending">${escape(profile.pendingReason)}</p>`:''}<details class="character-sources"><summary>원작·배역 근거 ${profile.evidence.length}건</summary><p>${escape(profile.verificationNote||'원작 배역 후보와 모델 대응 기록입니다.')}</p><ul>${sources}</ul></details></section>`;
}
function reviewCharacters(rows,parent){
  const characters=new Map();
  for(const row of rows){const id=row.characterId||row.id;if(!characters.has(id))characters.set(id,[]);characters.get(id).push(row);}
  for(const [id,materials] of characters){
    const section=document.createElement('section');section.className='character-group review-section';section.dataset.character=id;
    const heading=document.createElement('h2');heading.className='character-heading';heading.textContent=materials[0].title;
    const count=document.createElement('p');count.className='character-material-count';count.textContent=(materials[0].profileKind==='replacement'?'범용 대체 후보':materials[0].profileKind==='original'?'원작 인물':'인물 대응 확인 중')+' · 자료 '+materials.length+'건';
    const overview=document.createElement('div');overview.className='character-overview';
    section.append(heading,count);
    for(const kind of ['art','work','expressions','characterwork']){
      const children=materials.filter(row=>row.kind===kind);if(!children.length)continue;
      const block=document.createElement('section');block.className='character-materials';
      const title=document.createElement('h3');title.textContent=({art:'캐릭터 원화',work:'원화·작업 기록',expressions:'표정',characterwork:'3D 제작·배역 자료'})[kind]+' · '+children.length;
      const grid=document.createElement('div');grid.className='review-grid';grid.append(...children.map(row=>reviewCard(row,true)));
      block.append(title,grid);section.append(block);
      if(!overview.parentElement)section.append(overview);
    }
    parent.append(section);
  }
  return characters.size;
}
function reviewGroup(title,rows,parent){
  const section=document.createElement('section');section.className='review-section';
  const heading=document.createElement('h2');heading.textContent=title+' · '+rows.length;
  const grid=document.createElement('div');grid.className='review-grid';grid.append(...rows.map(row=>reviewCard(row)));
  section.append(heading,grid);parent.append(section);
}
function showLinked(item,rows){
  const board=$('linked-board');board.replaceChildren();
  const title=document.createElement('h2');title.textContent=item.title;board.append(title);
  const desc=document.createElement('p');desc.textContent=item.summary||item.subtitle;board.append(desc);
  if(item.key==='npc-casting-4head'){
    const legend=document.createElement('p');legend.textContent='배색 계획 · R 머리 / G 주 의상 / B 피부 / A 보조 부위';board.append(legend);
  }
  for(const group of new Set(rows.map(row=>row.group))){
    reviewGroup(group||'연결 자료',rows.filter(row=>row.group===group),board);
  }
  board.hidden=false;
}
let viewer, viewerModule, viewerPromise, previewRevision=0;
function loadViewer(){
  return viewerPromise??=import('./viewer.js').then(module=>viewerModule=module).catch(error=>{
    viewerPromise=null;
    throw error;
  });
}
function clearPreview(){
  previewRevision++;
  if(viewer)viewer.clear();
  else $('preview').replaceChildren();
}
function resetThumbnails(){viewerModule?.resetThumbnails();}
function showThumbnail(file,img){
  void loadViewer().then(module=>{
    if(img.isConnected&&!$('arcturus-content').hidden)module.thumbnail(file,img);
  },()=>{if(img.isConnected)img.remove();});
}
async function loadModelPreview(file){
  const revision=previewRevision;
  $('preview-status').textContent='3D 준비 중';
  try{
    const {ModelViewer}=await loadViewer();
    if(revision!==previewRevision)return;
    viewer??=new ModelViewer($('preview'),message=>$('preview-status').textContent=message);
    viewer.setMaterial($('material').value);
    await viewer.load(file);
  }catch{
    if(revision===previewRevision)$('preview-status').textContent='3D를 불러오지 못했습니다. 관련 파일에서 원본을 다운로드할 수 있습니다.';
  }
}
let gallery,homeGallery;
function buildingView(offline=false){
  clearLinked();homeGallery?.clear();homeGallery=null;
  const buildings=state.category==='buildings',compare=buildings&&state.view!=='materials';
  $('building-views').hidden=!buildings;$('building-gallery').hidden=!compare;
  document.querySelector('.inspect').hidden=compare;document.querySelector('.browse').hidden=compare;
  document.querySelector('.searchbox').hidden=compare;
  $('target-view').setAttribute('aria-current',compare?'page':'false');
  $('materials-view').setAttribute('aria-current',buildings&&!compare?'page':'false');
  if(!compare)return false;
  $('title').textContent='원작에서, 새로운 풍경으로.';$('total').textContent='';
  requestToken++;observer?.disconnect();clearPreview();current=null;
  gallery??=createComparison($('building-gallery'),{onChoose:(set,cell)=>{
    const params=new URLSearchParams(location.hash.slice(1));params.set('set',set);params.set('cell',cell);
    history.replaceState(null,'','#'+params);
  }});
  const p=new URLSearchParams(location.hash.slice(1));
  if(offline)gallery.clear();else gallery.show(p.get('set')||'ragnie-buildings',p.get('cell'));
  return true;
}
const escape=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const size=n=>n>1048576?(n/1048576).toFixed(1)+' MB':n>1024?Math.ceil(n/1024)+' KB':n+' B';
function urlState(replace=false){
  const p=new URLSearchParams();for(const key of ['collection','category','view','item','q','group','chapter','status'])if(state[key])p.set(key,state[key]);if(state.page>1)p.set('page',state.page);
  const hash='#'+p.toString();if(activeGame==='arcturus')$('arcturus-game').href=hash;if(replace)history.replaceState(null,'',hash);else if(location.hash!==hash)location.hash=hash;
}
function readRoute(){
  const game=gameRoute(location.hash),dk4=game.game==='dk4',chronicle=game.game==='uncharted-chronicle',library=dk4||chronicle,returning=!library&&activeGame!=='arcturus';
  if (chronicle && game.section === 'overview' && !new URLSearchParams(location.search).has('library')) {
    location.replace('./uncharted.html');
    return;
  }
  if(library&&activeGame==='arcturus'){
    clearTimeout(filterTimer);
    arcturusScroll=window.scrollY;requestToken++;observer?.disconnect();resetThumbnails();clearPreview();
    clearLinked();gallery?.clear();homeGallery?.clear();homeGallery=null;
    window.scrollTo(0,0);
  }
  $('arcturus-content').hidden=library;$('game-library').hidden=!library;$('categories').hidden=library;$('game-categories').hidden=!dk4;$('chronicle-categories').hidden=!chronicle;
  $('guide').hidden=library;$('catalog-updated').hidden=library;
  $('arcturus-game').setAttribute('aria-current',library?'false':'page');$('dk4-game').setAttribute('aria-current',dk4?'page':'false');$('chronicle-game').setAttribute('aria-current',chronicle?'page':'false');
  const tabs=document.querySelector('.game-tabs'),selectedTab=tabs.querySelector('[aria-current="page"]');
  if(selectedTab&&tabs.scrollWidth>tabs.clientWidth){
    const selectedBox=selectedTab.getBoundingClientRect(),tabsBox=tabs.getBoundingClientRect();
    tabs.scrollLeft+=selectedBox.left-tabsBox.left-(tabs.clientWidth-selectedBox.width)/2;
  }
  activeGame=game.game;
  document.body.dataset.activeGame=activeGame;
  if(library){
    const arcturusLink=$('arcturus-game'),browse=history.state?.arcturusReturn;
    if(browse?.hash?.startsWith('#')){
      arcturusLink.href=browse.hash;
      arcturusScroll=browse.y;
    } else {
      history.replaceState({...history.state,arcturusReturn:{hash:arcturusLink.hash,y:arcturusScroll}},'');
    }
    document.querySelector('.searchbox').hidden=true;document.title=(chronicle?'언차티드 크로니클':'대항해시대4')+' · Remake';
    $('game-categories').querySelectorAll('a').forEach(link=>link.setAttribute('aria-current',link.dataset.section===game.section?'page':'false'));
    if(chronicle){
      const navigation=$('chronicle-categories');navigation.innerHTML=chronicleNavigation(game.section);
      const selected=navigation.querySelector('[aria-current="page"]');
      if(selected&&navigation.scrollWidth>navigation.clientWidth){
        const selectedBox=selected.getBoundingClientRect(),navBox=navigation.getBoundingClientRect();
        navigation.scrollLeft+=selectedBox.left-navBox.left-(navigation.clientWidth-selectedBox.width)/2;
      }
    }
    gameLibrary.show(game);return;
  }
  gameLibrary.hide();document.title='악튜러스 · Remake';
  $('arcturus-game').href=location.hash||'#collection=remake&category=work';
  if(returning)requestAnimationFrame(()=>window.scrollTo(0,arcturusScroll));
  const p=new URLSearchParams(location.hash.slice(1)),documentId=p.get('document');
  const requested=documentId!==null?'docs':p.get('category');
  const collection=collections.remake.includes(requested)?'remake':collections.original.includes(requested)?'original':p.get('collection')==='original'?'original':'remake';
  const category=collections[collection].includes(requested)?requested:collections[collection][0];
  const legacy=category==='buildings'&&(p.get('view')==='materials'||['item','q','status','group','page'].some(key=>p.get(key)));
  state={collection,category,view:legacy?'materials':'',status:p.get('status')||'',q:p.get('q')||'',group:p.get('group')||'',chapter:p.get('chapter')||'',page:Math.max(1,Number(p.get('page'))||1),item:documentId!==null?'':p.get('item')||''};
  if(documentId!==null){
    renderCategory();
    return openDocument(documentId);
  }
  if(catalogScope!==requiredCatalogScope()){
    void refreshLibrary();
    renderCategory();
    return;
  }
  renderCategory();
  const saved=history.state?.browse;
  if(!state.item&&saved?.hash===location.hash){
    requestAnimationFrame(()=>{if(location.hash===saved.hash)window.scrollTo(0,saved.y);});
  }
}
function makeNavigation(){
  const nav=$('categories');
  if(!nav.firstElementChild)nav.innerHTML='<ul class="navigation-list">'+navigation.map(key=>{
    const c=categories[key],collection=collections.original.includes(key)?'original':'remake';
    return `<li><a class="nav-button" data-category="${key}" href="#collection=${collection}&amp;category=${key}">${icon(c[3],'nav-icon')}<span>${c[0]}</span>${key==='buildings'?'':'<span class="count"></span>'}</a></li>`;
  }).join('')+'</ul>';
  nav.querySelectorAll('a').forEach(link=>{
    const key=link.dataset.category;
    link.setAttribute('aria-current',(key===state.category||key==='characters'&&['art','expressions','characterwork'].includes(state.category))?'page':'false');
    const count=link.querySelector('.count');
    if(count)count.textContent=(key==='characters'?new Set(catalog.filter(x=>x.collection==='remake'&&isCharacter(x)).map(x=>x.characterId||x.id)).size:counts[key]||0).toLocaleString();
  });
}
function isCharacter(row){return ['art','expressions','characterwork'].includes(row.kind)||row.kind==='work'&&row.group==='Arcturus NPC';}
function inCategory(row){
  if(state.category==='characters')return isCharacter(row);
  if(state.category==='crafted'||state.category==='stages')return inPropCategory(row,state.category);
  return state.category==='work'&&!state.item||row.kind===state.category;
}
function browseGroup(row){return state.category==='stages'?row.stageGroup||row.group:state.category==='crafted'&&row.standaloneModel?'독립 제작 모델':row.group;}
function browseStatus(row){return state.category==='crafted'&&row.kind==='crafted'?(row.productionStatus||'concept'):row.status;}
function filtered(){const words=state.q.toLowerCase().trim().split(/\s+/).filter(Boolean);const rows=catalog.filter(x=>x.collection===state.collection&&inCategory(x)&&(!state.group||browseGroup(x)===state.group)&&(!state.chapter||x.chapters.includes(state.chapter))&&(!state.status||browseStatus(x)===state.status)&&words.every(w=>x.search.includes(w)));return state.collection==='remake'?rows.sort((a,b)=>b.date.localeCompare(a.date)||a.title.localeCompare(b.title,'ko')):rows;}
function renderCategory(){
  makeNavigation();const c=categories[state.category];$('title').textContent=c[0];$('breadcrumb').textContent=(state.collection==='original'?'원작 자료':'리메이크 작업')+' / '+c[1];$('description').textContent=c[2];$('total').textContent=(counts[state.category]||0).toLocaleString()+'개 자료';
  $('character-reference')?.toggleAttribute('hidden',state.category!=='characters');
  if(catalogRequest&&catalogScope!==requiredCatalogScope()){
    requestToken++;observer?.disconnect();resetThumbnails();clearPreview();clearLinked();current=null;
    document.querySelector('.inspect').hidden=true;
    $('cards').replaceChildren();$('more-results').parentElement.hidden=true;
    $('result-count').textContent='자료 목록을 읽고 있습니다.';
    return;
  }
  if(buildingView(!catalog.length))return;
  if(state.category==='buildings'){$('title').textContent='이전 재질 기록';$('description').textContent='원작 건물에 새 재질을 적용해 보았던 초기 작업입니다.';}
  $('search').value=state.q;$('chapter').value=state.chapter;$('status-filter').value=state.status;
  for(const id of ['status-filter','status-label'])$(id).hidden=state.collection!=='remake';for(const id of ['chapter','chapter-label'])$(id).hidden=state.collection==='remake'&&state.category!=='characters';
  $('chapter-label').textContent=state.category==='characters'?'등장 장 근거':'장별 근거';
  const groups=[...new Set(catalog.filter(x=>x.collection===state.collection&&inCategory(x)).map(browseGroup).filter(Boolean))].sort((a,b)=>a.localeCompare(b,'ko'));
  $('group').replaceChildren(new Option('전체',''),...groups.map(g=>new Option(g,g)));$('group').value=state.group;
  $('chapter').disabled=!['maps','models','terrain','characters'].includes(state.category);
  $('browse-title').textContent=$('title').textContent+' 둘러보기';renderCards();
  const selected=byId.get(state.item);
  document.querySelector('.inspect').hidden=!selected;
  if(selected&&inCategory(selected))selectItem(selected.id,false);
  else {requestToken++;clearPreview();current=null;}
}
function renderCards(){
  observer?.disconnect();resetThumbnails();homeGallery?.clear();homeGallery=null;
  const allWork=state.category==='work'&&!state.item;
  const characterView=state.category==='characters',sectioned=allWork||characterView;
  const list=filtered();
  const remake=state.collection==='remake',cards=$('cards'),pager=$('more-results').parentElement;
  cards.replaceChildren();cards.classList.toggle('review-list',remake);
  pager.hidden=true;
  $('result-count').textContent=`${list.length.toLocaleString()}개 결과`;
  if(allWork){$('total').textContent=list.length+'개 자료';$('browse-title').textContent='전체 리메이크 작업';}
  let end=0;
  observer=new IntersectionObserver(entries=>{
    for(const entry of entries){
      if(!entry.isIntersecting)continue;
      const el=entry.target;observer.unobserve(el);
      if(el===pager){appendOriginal();continue;}
      if(el.matches('.review-card')){fillReview(el);continue;}
      const row=byId.get(el.dataset.id);
      const sprite=el.querySelector('canvas');
      if(sprite)drawSprite(sprite,row.image.url,row.crop);
      const img=el.querySelector('img[data-file]');if(img)showThumbnail(row.model,img);
    }
  },{rootMargin:'260px'});
  if(!list.length){cards.innerHTML='<p class="empty">일치하는 자료가 없습니다.</p>';return;}
  if(remake){
    if(state.category==='crafted'){
      const built=row=>row.productionStatus||row.standaloneModel||row.stageGroup;
      const sections=[['제작본',list.filter(built)],['원화·원본',list.filter(row=>!built(row))]];
      for(const [title,rows] of sections){
        rows.sort((a,b)=>(a.productionTitle||a.title).localeCompare(b.productionTitle||b.title,'ko',{numeric:true}));
        if(rows.length)reviewGroup(title,rows,cards);
      }
      return;
    }
    if(['characters','art','expressions','characterwork'].includes(state.category)){
      const people=reviewCharacters(list,cards);
      $('result-count').textContent=`${people}명 · 자료 ${list.length}건`;
      return;
    }
    const groups=sectioned?collections.remake.filter(kind=>list.some(r=>r.kind===kind)):[...new Set(list.map(browseGroup))];
    const characterRows=allWork?list.filter(isCharacter):[];let charactersShown=false;
    for(const group of groups){
      if(characterRows.length&&!charactersShown&&['work','art','expressions','characterwork'].includes(group)){reviewCharacters(characterRows,cards);charactersShown=true;}
      const rows=list.filter(row=>(sectioned?row.kind:browseGroup(row))===group&&(!allWork||!isCharacter(row)));
      if(!rows.length)continue;
      if(allWork&&group==='buildings'&&!state.q&&!state.group&&!state.status){
        const section=document.createElement('section');section.className='review-section';
        const title=document.createElement('h2');title.textContent='마을 건물 · 원작과 목표 원화';
        const galleryRoot=document.createElement('div');section.append(title,galleryRoot);cards.append(section);
        homeGallery=createComparison(galleryRoot,{onChoose:()=>{}});
        homeGallery.show('ragnie-buildings');
      }
      reviewGroup(allWork&&group==='buildings'?'건물 재질 연구':sectioned?categories[group][0]:group||categories[state.category][0],rows,cards);
    }
    return;
  }
  function appendOriginal(){
    const saved=history.state?.browse;
    const restoreCount=!state.item&&saved?.hash===location.hash?saved.count:0;
    const limit=Math.min(list.length,Math.max(state.page*perPage,end+perPage,restoreCount));
    for(const row of list.slice(end,limit))appendCard(row);
    end=limit;pager.hidden=end>=list.length;
    if(!pager.hidden)observer.observe(pager);
  }
  $('more-results').onclick=appendOriginal;
  appendOriginal();
  function appendCard(row){
    const button=document.createElement('button');button.className='card';button.dataset.id=row.id;button.dataset.kind=row.kind;button.setAttribute('aria-pressed',String(row.id===state.item));
    const media=document.createElement('span');media.className='card-media';media.innerHTML=icon(categories[row.kind][3],'placeholder');
    if(row.image){
      if(row.crop){const canvas=document.createElement('canvas');canvas.width=240;canvas.height=180;canvas.setAttribute('aria-label',row.title+' 원본 프레임');media.replaceChildren(canvas);button.dataset.thumbnail="true";}
      else{const image=document.createElement('img');image.crossOrigin='anonymous';image.src=row.image.url;image.alt=row.title;image.loading='lazy';image.onerror=()=>{media.replaceChildren();};media.replaceChildren(image);}
    } else if(row.model){const image=document.createElement('img');image.alt=row.title+' 3D 미리보기';image.dataset.file=row.model.id;image.hidden=true;image.onload=()=>{image.hidden=false;media.querySelector('svg')?.remove();};media.append(image);button.dataset.thumbnail='true';}
    if(row.model){const tag=document.createElement('span');tag.className='tag';tag.textContent='3D';media.append(tag);}
    const info=document.createElement('span');info.className='card-info';info.innerHTML=`${row.status?`<span class="work-meta"><span class="status-dot ${row.status}">${escape(statusNames[row.status])}</span><time>${escape(row.date)}</time></span>`:''}<strong>${escape(row.title)}</strong><small>${escape(row.subtitle)}</small>`;
    button.append(media,info);button.onclick=()=>{
      history.replaceState({browse:{hash:location.hash,count:cards.childElementCount,y:window.scrollY}},'');
      state.item=row.id;urlState();$('main').scrollIntoView({block:'start'});
    };cards.append(button);if(button.dataset.thumbnail)observer.observe(button);
  }

}
async function drawSprite(canvas,url,rect){
  const drawToken=String(Number(canvas.dataset.drawToken||0)+1);canvas.dataset.drawToken=drawToken;
  const image=new Image();image.crossOrigin='anonymous';image.src=url;
  try{await image.decode();if(!canvas.isConnected||canvas.dataset.drawToken!==drawToken)return;const context=canvas.getContext('2d');context.clearRect(0,0,canvas.width,canvas.height);context.imageSmoothingEnabled=false;const [x,y,w,h]=rect;if(!w||!h)return;const scale=Math.min((canvas.width-16)/w,(canvas.height-16)/h);const dw=w*scale,dh=h*scale;context.drawImage(image,x,y,w,h,(canvas.width-dw)/2,(canvas.height-dh)/2,dw,dh);}catch{canvas.setAttribute('aria-label','원본 프레임을 읽을 수 없습니다.');}
}
async function selectItem(id,updateRoute=true){
  const token=++requestToken;clearPreview();state.item=id;if(updateRoute)urlState(true);
  document.querySelector('.inspect').hidden=false;clearLinked();
  $('cards').querySelectorAll('.card').forEach(c=>c.setAttribute('aria-pressed',String(c.dataset.id===id)));
  try{const item=await fetchItem(id);if(token!==requestToken)return;
    current=item;showDetails(item,token);if(updateRoute)$('main').scrollIntoView({block:'start',behavior:'instant'});$('preview-label').textContent=item.key;$('preview-caption').textContent=item.model?'드래그로 회전 · 휠로 확대':'보존된 실제 자료';$('preview-status').textContent='';$('media-controls').hidden=true;$('asset-views').hidden=true;$('full-image').hidden=true;$('preview').className='preview';
    $('viewer-controls').hidden=!item.model;
    if(item.document){await renderDocument(item.document.id,token);}
    else if(item.collection==='remake'&&(item.image||item.images.length)){showRemakeMedia(item);}
    else if(item.model){$('orbit').setAttribute('aria-pressed','true');$('top').setAttribute('aria-pressed','false');await loadModelPreview(item.model);}
    else if(item.spriteMetadata){await renderSprite(item,token);}
    else{if(item.images.length>1)showImages(item.images);else if(item.image)showImages([item.image]);else $('preview').innerHTML='<p class="empty">이 항목은 원문과 구조 자료를 제공합니다.<br>오른쪽 관련 파일에서 확인하세요.</p>';}
  }catch(e){if(token!==requestToken)return;$('preview-status').textContent='자료를 읽지 못했습니다.';console.error(e);}
}
function showDetails(item,token){
  $('character-context').hidden=!item.characterProfile;
  $('character-context').innerHTML=item.characterProfile?(item.kind==='expressions'?`<p>${escape(item.characterProfile.name)}의 표정 자료</p>`:characterMarkup(item.characterProfile)):'';
  $('detail-kind').textContent=categories[item.kind]?.[1]||'DOCUMENT';$('detail-title').textContent=item.title;$('detail-subtitle').textContent=item.subtitle;
  $('detail-state').innerHTML=item.status?`<span class="status-dot ${item.status}">${escape(statusNames[item.status])}</span><time>${escape(item.date)}</time>`:'';$('detail-summary').textContent=item.summary!==item.subtitle?item.summary||'':'';
  $('stats').innerHTML=Object.entries(item.stats||{}).filter(([,v])=>v!==null).map(([k,v])=>`<dt>${escape(k)}</dt><dd>${escape(Array.isArray(v)?v.join(' × '):v)}</dd>`).join('');
  $('notes').innerHTML=(item.notes||[]).map(n=>`<p class="note">${escape(n)}</p>`).join('');
  attachModelFeedback($('notes'),item);
  const links=(item.files||[]).map(f=>`<a class="file-link" href="${f.url}?download=1" title="${escape(f.path)}"><b class="format">${escape(f.format)}</b><span>${escape(f.name)}</span><small>${size(f.bytes)} ↓</small></a>`);
  $('files').innerHTML=`<div class="files-title"><span>관련 파일</span><span>${links.length}</span></div>${links.slice(0,5).join('')}${links.length>5?`<details><summary>파일 ${links.length-5}개 더 보기</summary>${links.slice(5).join('')}</details>`:''}`;
  $('related').innerHTML=(item.targetComparison?`<a class="asset-board-link" href="${item.targetComparison}">Original ↔ Target 비교 ↗</a>`:'')+(item.assetBoard?`<a class="asset-board-link" href="${item.assetBoard}">건물·다리·공원 에셋 목록 ↗</a>`:'');
  const relatedIds=item.related||[];
  const renderRelated=rows=>{
    if(token!==requestToken||!rows.length)return;
    showLinked(item,rows);
    if(item.kind!=='work')document.querySelector('.inspect').after($('linked-board'));
    else document.querySelector('.inspect').before($('linked-board'));
    if(item.kind==='work')document.querySelector('.browse').hidden=true;
  };
  if(relatedIds.every(id=>byId.has(id)))renderRelated(relatedIds.map(id=>byId.get(id)));
  else void Promise.all(relatedIds.map(id=>byId.get(id)||fetchItem(id).catch(()=>null)))
    .then(rows=>renderRelated(rows.filter(Boolean)));
  $('copy-reference').hidden=false;$('copy-status').textContent='';
}
function showImages(images){
  if(images.length>1){const pair=document.createElement('div');pair.className='comparison';for(const f of images.slice(0,2)){const figure=document.createElement('figure');const img=document.createElement('img');img.crossOrigin='anonymous';img.onerror=()=>img.hidden=true;img.src=f.url;img.alt=f.caption+' · '+current.title;const caption=document.createElement('figcaption');caption.textContent=f.caption;figure.append(img,caption);pair.append(figure);}$('preview').replaceChildren(pair);}
  else{const img=document.createElement('img');img.className='single-image';img.crossOrigin='anonymous';img.onerror=()=>img.hidden=true;img.src=images[0].url;img.alt=current.title;$('preview').replaceChildren(img);}
}
function showRemakeMedia(item){
  const pictures=item.images.length?item.images:[{...item.image,caption:'결과 이미지'}];
  const videos=new Map((item.videos||[]).map((clip,i)=>['video-'+i,clip]));
  const views=[...(item.pair&&pictures.length>1?[{id:'pair',label:item.modelReviewRevision?'제작 원화 / 3D':'원작 / 리메이크'}]:[]),...pictures.map((f,i)=>({id:String(i),label:f.caption})),...(item.model?[{id:'3d',label:'3D 모델'}]:[]),...Array.from(videos,([id,clip])=>({id,label:clip.caption}))];
  $('asset-views').hidden=views.length<2;$('asset-views').innerHTML=views.map(v=>`<button data-view="${v.id}" aria-pressed="false">${escape(v.label)}</button>`).join('');
  const change=async id=>{clearPreview();$('viewer-controls').hidden=id!=='3d';$('full-image').hidden=id==='3d';$('preview-status').textContent='';
    $('asset-views').querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.view===id)));
    if(id==='3d'){$('preview-caption').textContent='드래그로 회전 · 휠로 확대';await loadModelPreview(item.model);return;}
    if(videos.has(id)){
      const clip=videos.get(id),video=document.createElement('video');
      video.controls=true;video.playsInline=true;video.preload='metadata';
      video.width=800;video.height=450;video.setAttribute('aria-label',clip.caption);video.src=clip.url;
      $('preview').replaceChildren(video);$('full-image').hidden=true;$('preview-caption').textContent=clip.caption;
      return;
    }
    const selected=id==='pair'?pictures.slice(0,2):[pictures[Number(id)]];showImages(selected);$('full-image').href=selected.at(-1).url;$('preview-caption').textContent=selected.map(x=>x.caption).join(' / ');
  };
  $('asset-views').querySelectorAll('button').forEach(b=>b.onclick=()=>change(b.dataset.view));change(views[0].id);
}
async function renderSprite(item,token){
  const response=await fetch(item.spriteMetadata.url);if(!response.ok)throw Error('sprite metadata');const meta=await response.json();if(token!==requestToken)return;
  const canvas=document.createElement('canvas');canvas.width=720;canvas.height=400;canvas.className='frame-canvas';canvas.setAttribute('aria-label',item.title+' 이미지 프레임');$('preview').replaceChildren(canvas);
  const imageRecord=item.image;
  // This corpus has one atlas page per sprite; page coordinates are preserved metadata.
  $('media-controls').hidden=false;$('media-controls').innerHTML=`<label for="sprite-frame">이미지 프레임</label><input id="sprite-frame" type="range" min="0" max="${meta.frames.length-1}" value="0"><output id="frame-index" for="sprite-frame"></output>`;
  const render=()=>{const i=Number($('sprite-frame').value);const f=meta.frames[i];$('frame-index').textContent=`${i+1} / ${meta.frames.length}`;if(f.atlasPage!==0||!imageRecord){$('preview-status').textContent='빈 프레임';canvas.getContext('2d').clearRect(0,0,720,400);return;}drawSprite(canvas,imageRecord.url,f.atlasRect);$('preview-status').textContent=f.blank?'빈 프레임':'원본 이미지';};
  $('sprite-frame').oninput=render;render();$('preview-caption').textContent='이미지 순서 탐색 · ACT 동작 재생 아님';
}
async function renderDocument(id,token){
  $('viewer-controls').hidden=true;$('media-controls').hidden=true;$('asset-views').hidden=true;$('full-image').hidden=true;$('preview').className='preview document-preview';$('preview').innerHTML='<div class="loading-state"><span></span><p>문서를 읽고 있습니다.</p></div>';
  const doc=await readJson('/api/document/'+id);if(token!==requestToken)return;
  const article=document.createElement('article');article.innerHTML=DOMPurify.sanitize(marked.parse(doc.markdown));
  article.querySelectorAll('a').forEach(a=>{const href=a.getAttribute('href');if(href?.startsWith('/files/'))a.href=sourceUrl(href);if(a.href.startsWith('http')&&!a.href.startsWith(location.origin)){a.target='_blank';a.rel='noopener';}});
  $('preview').replaceChildren(article);$('preview-caption').textContent=doc.path;$('preview-status').textContent='원문 연결';
}
async function openDocument(id){
  $('character-context').hidden=true;$('character-context').replaceChildren();
  document.querySelector('.inspect').hidden=false;
  const token=++requestToken;clearPreview();
  $('preview-label').textContent='개발 자료';$('detail-kind').textContent='DOCUMENT';$('detail-title').textContent='연결된 문서';$('detail-subtitle').textContent='원문과 근거를 따라 읽습니다.';
  for(const name of ['stats','notes','related','detail-state','detail-summary'])$(name).replaceChildren();$('files').innerHTML=`<a class="file-link" href="${sourceUrl('/files/'+encodeURIComponent(id))}?download=1">원문 다운로드 ↓</a>`;
  $('copy-reference').hidden=true;current=null;
  try{await renderDocument(id,token);}catch{$('preview').innerHTML='<p class="error">문서를 읽지 못했습니다. 원문 다운로드를 이용하세요.</p>';}
}
function filtersChanged(){state.q=$('search').value;state.group=$('group').value;state.chapter=state.collection==='original'||state.category==='characters'?$('chapter').value:'';state.status=state.collection==='remake'?$('status-filter').value:'';state.page=1;state.item='';urlState(true);renderCategory();}
$('search').oninput=()=>{clearTimeout(filterTimer);filterTimer=setTimeout(filtersChanged,200);};$('group').onchange=filtersChanged;$('chapter').onchange=filtersChanged;
$('status-filter').onchange=filtersChanged;
$('clear').onclick=()=>{state.q='';state.group='';state.chapter='';state.status='';state.page=1;state.item='';urlState(true);renderCategory();};
$('orbit').onclick=()=>{viewer?.view(false);$('orbit').setAttribute('aria-pressed','true');$('top').setAttribute('aria-pressed','false');};
$('top').onclick=()=>{viewer?.view(true);$('top').setAttribute('aria-pressed','true');$('orbit').setAttribute('aria-pressed','false');};$('reset').onclick=()=>viewer?.view(false);$('material').onchange=()=>viewer?.setMaterial($('material').value);
$('zoom-in').onclick=()=>viewer?.zoom(.8);$('zoom-out').onclick=()=>viewer?.zoom(1.25);
document.querySelector('.skip').onclick=e=>{e.preventDefault();$('main').focus();};
$('copy-reference').onclick=async()=>{if(!current)return;const text=[current.title,location.href,...current.files.map(f=>f.path)].join('\n');try{await navigator.clipboard.writeText(text);$('copy-status').textContent='자료 링크와 원본 경로를 복사했습니다.';}catch{$('copy-status').textContent='복사를 허용하지 않았습니다. 관련 파일 링크를 이용하세요.';}};
$('guide').onclick=async()=>{
  const source=location.hash;
  if(catalogRequest)await catalogRequest.promise;
  if(location.hash!==source)return;
  if(guideDocumentId){
    location.hash='#'+new URLSearchParams({document:guideDocumentId});
    return;
  }
  if(catalogScope!=='full')await refreshLibrary('full');
  if(location.hash!==source)return;
  const row=catalog.find(x=>x.kind==='docs'&&x.key==='README.ko.md');if(!row)return;
  state={collection:'original',category:'docs',status:'',q:'',group:'',chapter:'',page:1,item:row.id};urlState();
};
document.addEventListener('keydown',e=>{if(e.key==='/'&&!document.querySelector('.searchbox').hidden&&!['INPUT','TEXTAREA','SELECT'].includes(document.activeElement.tagName)){e.preventDefault();$('search').focus();}});
window.addEventListener('hashchange',readRoute);
function requiredCatalogScope(){
  return catalogScope==='full'||state.collection==='original'?'full':'remake';
}
function refreshLibrary(scope=requiredCatalogScope()){
  if(catalogRequest?.scope==='full'||catalogRequest?.scope===scope)return catalogRequest.promise;
  const request={scope};
  catalogRequest=request;
  const button=$('refresh-library');button.disabled=true;button.textContent='자료 확인 중…';
  detailsCache.clear();
  resetArtworkSelections();
  request.promise=(async()=>{
    try{
      const data=await readJson(scope==='remake'?'/api/catalog?collection=remake':'/api/catalog');
      if(catalogRequest!==request)return;
      catalogScope=data.collection==='remake'?'remake':'full';
      guideDocumentId=data.guideDocumentId;
      catalog=data.items;
      counts={...data.counts,characters:catalog.filter(row=>row.collection==='remake'&&isCharacter(row)).length};
      byId=new Map(catalog.map(row=>[row.id,row]));
      if(gameRoute(location.hash).game!=='arcturus')return;
      current=null;gallery?.clear();readRoute();connectionState(true);
      $('catalog-updated').textContent=new Date(data.updated).toLocaleDateString('ko-KR');$('catalog-updated').dateTime=data.updated;
      document.querySelector('.connection').textContent=data.contributionErrors.length?`기록 ${data.contributionErrors.length}개 확인 필요`:'최신 기록 연결됨';
    }catch{
      if(catalogRequest!==request)return;
      catalogScope=undefined;guideDocumentId=undefined;catalog=[];counts={};byId.clear();
      if(gameRoute(location.hash).game!=='arcturus')return;
      requestToken++;current=null;observer?.disconnect();resetThumbnails();clearPreview();
      for(const id of ['preview','cards','stats','notes','files','related','character-context','detail-state','detail-summary','detail-subtitle','preview-caption','catalog-updated'])$(id).replaceChildren();
      for(const id of ['viewer-controls','media-controls','asset-views','full-image','copy-reference'])$(id).hidden=true;
      makeNavigation();buildingView(true);
      $('total').textContent='';$('result-count').textContent='';$('detail-title').textContent='자료 연결 대기';$('more-results').parentElement.hidden=true;clearLinked();
      document.querySelector('.connection').textContent='자료 연결 없음';$('preview-status').textContent='이 PC의 원본이 연결되면 자료를 표시합니다.';connectionState(false);
    }finally{
      if(catalogRequest===request){catalogRequest=undefined;button.disabled=false;button.textContent='자료 새로고침';}
    }
  })();
  return request.promise;
}
$('refresh-library').onclick=()=>gameRoute(location.hash).game!=='arcturus'?gameLibrary.refresh():refreshLibrary();$('logout').hidden=localFilesOnly||location.hostname!=='remake.genesisframeworks.com';
readRoute();
