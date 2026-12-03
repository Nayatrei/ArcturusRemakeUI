import { readJson, readBlob, registeredFileUrl as fileUrl } from './data-source.js';
import { createPortraitBrowser, portraitRoute } from './dk4-portraits.js';
import { createVoyageSkin } from './dk4-voyage.js';
import { artworkSections, artworkRoute, createArtworkBrowser } from './dk4-artwork.js';
import { annoRoute, createAnnoBrowser } from './dk4-anno.js';
import { createChroniclesBrowser } from './uncharted-chronicles.js';
import { createChronicleProject, chronicleRoute } from './uncharted-chronicle.js';

const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const routeUrl=(values={})=>'#'+new URLSearchParams({game:'dk4',...values});
export function gameRoute(hash){
  const params=new URLSearchParams(hash.replace(/^#/,''));
  if(params.get('game')==='uncharted-chronicle')return chronicleRoute(params);
  const game=params.get('game')==='dk4'?'dk4':'arcturus';
  const section=params.get('section');
  if(game==='dk4'&&section==='anno')return {game,section,...annoRoute(params)};
  if(game==='dk4'&&section==='portraits')return {game,section,...portraitRoute(params)};
  if(game==='dk4'&&Object.hasOwn(artworkSections,section))return {game,section,...artworkRoute(params)};
  return {game,section:section==='resources'?'resources':'guides',guide:params.get('guide')||''};
}

export function createGameLibrary(root){
  let data,pending,revision=0,controller,pdfReader,route;
  const portraits=createPortraitBrowser();
  const artwork=createArtworkBrowser(),artworkCache=new Map();
  const anno=createAnnoBrowser(),annoCache=new Map();
  const chronicles=createChroniclesBrowser();let chroniclesPending;
  const chronicleProject=createChronicleProject();
  const applyVoyageSkin=createVoyageSkin(document.body);
  function stop(){
    revision++;controller?.abort();controller=null;
    pdfReader?.destroy();pdfReader=null;
    anno.stop();
    chronicles.stop();
    chronicleProject.stop();
  }
  function load(){
    return data?Promise.resolve(data):(pending??=readJson('/api/game/dk4'));
  }
  function header(){
    return '<div class="heading"><div><p class="eyebrow">REMAKE / UNCHARTED WATERS IV</p><h1>대항해시대4</h1><p>캐릭터별 공략을 읽고, 리메이크 제작 자료를 함께 살펴보세요.</p></div></div>';
  }
  function guideCard(guide,character){
    const portrait=fileUrl(character?.portrait);
    return `<li><a class="guide-card" href="${escape(routeUrl({guide:guide.id}))}">${portrait?`<img crossorigin="anonymous" src="${escape(portrait)}" alt="" loading="lazy" decoding="async">`:''}<span><small>${escape(guide.group)}</small><strong>${escape(guide.title)}</strong><span>공략 읽기 <span aria-hidden="true">↗</span></span></span></a></li>`;
  }
  function guideList(){
    return '<div id="dk4-guide-list">'+['캐릭터별 공략','공통 공략'].map(group=>`<section class="guide-group"><h2>${group}</h2><ul class="guide-grid" role="list">${data.guides.filter(x=>x.group===group).map(guide=>guideCard(guide,data.characters.find(x=>x.id===guide.id))).join('')}</ul></section>`).join('')+'</div>';
  }
  function resources(){
    return `<section class="game-resources"><h2>리메이크 제작 자료</h2><p>연결된 프로젝트의 추출 색인과 사용 안내입니다. 게임 구현·검증의 최신 내용은 담당 작업 채팅에서 확인하세요.</p><dl><dt>이미지</dt><dd>${Number(data.counts.images).toLocaleString()}개</dd><dt>오디오</dt><dd>${Number(data.counts.audio).toLocaleString()}개</dd><dt>Unity 프로젝트</dt><dd>${escape(data.project)}</dd><dt>원본 대응 자료</dt><dd>${escape(data.reference)}</dd></dl><ul class="resource-links" role="list">${data.resources.map(row=>`<li><h3>${escape(row.title)}</h3><p>${escape(row.description)}</p>${fileUrl(row.file)?`<a href="${escape(fileUrl(row.file))}" target="_blank" rel="noopener">원문 열기 ↗</a><p class="resource-path">${escape(row.file.path)}</p>`:'<p>현재 파일 연결을 확인할 수 없습니다.</p>'}</li>`).join('')}</ul><a class="game-action" href="${escape(data.thread)}">대항해시대4 에셋 추출과 유니티 구현 채팅 ↗</a></section>`;
  }
  function refresh(){data=null;pending=null;artworkCache.clear();annoCache.clear();chroniclesPending=null;chronicleProject.refresh();return show(gameRoute(location.hash));}
  async function show(next){
    const previous=route;
    const focused=root.contains(document.activeElement),restoreSelector=focused&&document.activeElement.id==='dk4-document';
    stop();route=next;const current=revision;
    if(next.game==='uncharted-chronicle'){
      void applyVoyageSkin(undefined);
      const enteringPage=['game','section','part','doc','chapter'].some(key=>previous?.[key]!==next[key]);
      if(enteringPage)window.scrollTo({top:0,left:0,behavior:'instant'});
      await chronicleProject.show(root,next,enteringPage && Boolean(previous));return;
    }
    if(!data)root.innerHTML=header()+'<div class="game-loading"><progress aria-label="대항해시대4 자료 불러오는 중"></progress></div>';
    try{
      if(next.section==='anno'){
        if(next.view){
          document.title='Uncharted Chronicles · '+({vision:'완성작 비전',fleet:'35종 함선 비교',gdd:'상세 GDD'}[next.view])+' · Remake';
          root.innerHTML='<div class="game-loading"><progress aria-label="함선 기획 불러오는 중"></progress><p>Uncharted Chronicles의 기획과 비교 자료를 연결하고 있습니다.</p></div>';
          chroniclesPending??=readJson('/api/game/dk4/chronicles',60000).catch(error=>{chroniclesPending=null;throw error;});
          const design=await chroniclesPending;
          if(current!==revision)return;
          root.innerHTML='<div id="uncharted-chronicles"></div>';
          if(previous?.view!==next.view||previous?.ship!==next.ship)window.scrollTo(0,0);
          await chronicles.show(root.firstElementChild,design,next,previous,focused);
          if(current!==revision)return;
          const navigation=document.querySelector('#game-categories'),selected=navigation?.querySelector('[data-section="anno"]');
          if(selected&&navigation.scrollWidth>navigation.clientWidth){
            const linkBox=selected.getBoundingClientRect(),navBox=navigation.getBoundingClientRect();
            navigation.scrollLeft+=linkBox.left-navBox.left-(navigation.clientWidth-linkBox.width)/2;
          }
          return;
        }
        document.title='Anno '+next.anno+' · 대항해시대4 · Remake';
        root.innerHTML='<div class="game-loading"><progress aria-label="Anno 자료 불러오는 중"></progress><p>Anno 자료를 연결하고 있습니다.</p></div>';
        if(!annoCache.has(next.anno))annoCache.set(next.anno,readJson('/api/game/dk4/anno/'+next.anno,60000).catch(error=>{annoCache.delete(next.anno);throw error;}));
        const archive=await annoCache.get(next.anno);
        if(current!==revision)return;
        const found=next.item&&archive.items.some(item=>item.id===next.item);
        const item=found?await readJson('/api/game/dk4/anno/'+next.anno+'/'+encodeURIComponent(next.item),60000):null;
        if(current!==revision)return;
        root.innerHTML='<div id="dk4-anno"></div>';
        if(previous?.section!==next.section||previous?.anno!==next.anno||next.item!==previous?.item)window.scrollTo(0,0);
        anno.show(root.firstElementChild,archive,next,previous,focused,item);
        const navigation=document.querySelector('#game-categories'),selected=navigation?.querySelector('[data-section="anno"]');
        if(selected&&navigation.scrollWidth>navigation.clientWidth){
          const linkBox=selected.getBoundingClientRect(),navBox=navigation.getBoundingClientRect();
          navigation.scrollLeft+=linkBox.left-navBox.left-(navigation.clientWidth-linkBox.width)/2;
        }
        return;
      }
      const loaded=await load();if(current!==revision)return;data=loaded;
      void applyVoyageSkin(data.uiSkin);
      if(previous?.section!==next.section)window.scrollTo(0,0);
      if(Object.hasOwn(artworkSections,next.section)){
        document.title=artworkSections[next.section]+' · 대항해시대4 · Remake';
        root.innerHTML='<div class="game-loading"><progress aria-label="원화 목록 불러오는 중"></progress><p>원화 목록을 연결하고 있습니다.</p></div>';
        const section=next.section;
        if(!artworkCache.has(section))artworkCache.set(section,readJson('/api/game/dk4/artwork/'+section,60000).catch(error=>{artworkCache.delete(section);throw error;}));
        const archive=await artworkCache.get(section);
        if(current!==revision)return;
        root.innerHTML='<div id="dk4-artwork"></div>';
        artwork.show(root.firstElementChild,archive,next,previous,focused);
        return;
      }
      if(next.section==='portraits'){
        document.title='원화 비교 · 대항해시대4 · Remake';
        root.innerHTML='<div id="dk4-portraits"></div>';
        portraits.show(root.firstElementChild,data.artComparison,next,previous,focused,refresh);
        return;
      }
      const source=data.source;
      const attribution=`<p class="guide-attribution">출처: <a href="${escape(source.url)}" target="_blank" rel="noopener noreferrer">${escape(source.title)} · ${escape(source.author)} ↗</a> · ${escape(source.published)}<br>2011년 첨부 공략입니다. HD판과의 차이는 별도 확인이 필요합니다.</p>`;
      root.innerHTML=header()+(next.section==='resources'?resources():`${attribution}<div id="dk4-reader"></div>${guideList()}`);
      if(next.section==='resources')return;
      const guide=next.guide&&data.guides.find(x=>x.id===next.guide);
      const reader=root.querySelector('#dk4-reader');
      if(next.guide&&!guide){reader.innerHTML='<p role="status">해당 공략을 찾을 수 없습니다. 아래 목록에서 공략을 선택하세요.</p>';return;}
      if(!guide)return;
      document.title=guide.title+' 공략 · 대항해시대4 · Remake';
      const url=fileUrl(guide.file);
      reader.innerHTML=`<article class="guide-reader"><div class="guide-reader-head"><div><p class="eyebrow">${escape(guide.group)}</p><h2>${escape(guide.title)}</h2></div><a href="${escape(routeUrl())}">공략 목록으로</a></div><label for="dk4-document">다른 공략 선택</label><select id="dk4-document">${['캐릭터별 공략','공통 공략'].map(group=>`<optgroup label="${group}">${data.guides.filter(x=>x.group===group).map(row=>`<option value="${escape(row.id)}"${row.id===guide.id?' selected':''}>${escape(row.title)}</option>`).join('')}</optgroup>`).join('')}</select><div class="guide-actions">${url?`<a href="${escape(url)}" target="_blank" rel="noopener">PDF 원본 열기 ↗</a><a href="${escape(url)}?download=1">PDF 다운로드 ↓</a>`:''}</div><p class="guide-fallback">문서가 표시되지 않거나 모바일에서 잘리지 않는 전체 화면이 필요하면 PDF 원본 열기를 이용하세요.</p><div id="dk4-document-status"><progress aria-label="공략 PDF 불러오는 중"></progress><p>공략 PDF를 읽고 있습니다.</p></div><div id="dk4-pdf"></div></article>`;
      root.querySelector('#dk4-document').onchange=event=>{location.hash=routeUrl({guide:event.target.value});};
      if(focused){
        const target=restoreSelector?root.querySelector('#dk4-document'):root.querySelector('.guide-reader h2');
        if(!restoreSelector)target.tabIndex=-1;
        target.focus({preventScroll:restoreSelector});
      }
      if(!url){root.querySelector('#dk4-document-status').textContent='PDF 원본 파일을 찾지 못했습니다. 자료 새로고침 후 다시 확인하세요.';return;}
      controller=new AbortController();
      try{
        const blob=await readBlob('/files/'+guide.file.id,controller.signal);
        if(current!==revision)return;
        const {createPdfReader}=await import('./pdf-reader.js');
        if(current!==revision)return;
        pdfReader=createPdfReader(root.querySelector('#dk4-pdf'));await pdfReader.open(blob);
        if(current!==revision)return;
        root.querySelector('#dk4-document-status').textContent='원본 PDF · '+guide.file.name;
      }catch(error){
        if(current!==revision||error.name==='AbortError')return;
        root.querySelector('#dk4-document-status').innerHTML='<p role="status">공략을 불러오지 못했습니다. PDF 원본 열기를 이용하거나 다시 시도하세요.</p><button type="button">다시 시도</button>';
        root.querySelector('#dk4-document-status button').onclick=()=>show(next);
      }
    }catch{
      if(current!==revision)return;
      pending=null;
      void applyVoyageSkin(undefined);
      const label=next.section==='anno'?'Anno 자료':artworkSections[next.section]||(next.section==='portraits'?'원화 비교':'대항해시대4 자료');
      const guideSource=next.section==='guides'?'<a href="https://m.blog.naver.com/chokwangshik/70109516468" target="_blank" rel="noopener noreferrer">네이버 공략 출처 열기 ↗</a>':'';
      root.innerHTML=header()+`<div class="game-unavailable"><h2>${label}에 연결하지 못했습니다</h2><p>이 PC의 자료 연결이나 로그인 상태를 확인한 뒤 다시 시도하세요.</p><button type="button">다시 연결</button>${guideSource}</div>`;
      root.querySelector('button').onclick=refresh;
    }
  }
  return {show,hide:stop,refresh};
}
