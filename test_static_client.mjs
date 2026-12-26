import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { craftedWork, comparisonViews, inPropCategory } from './web/crafted-work.js';
const element=()=>({dataset:{},setAttribute(){},addEventListener(){},append(){},after(){},querySelector(){return {};}});
globalThis.location=new URL('https://nayatrei.github.io/ArcturusRemakeUI/');
globalThis.document={querySelector:()=>element(),createElement:element,querySelectorAll:()=>[],getElementById:()=>null};
const client=await import('./web/data-source.js');
const {gameRoute}=await import('./web/game-library.js');
test('glass app icons cover browser, Apple and maskable surfaces with stable relative identity',async()=>{
  const manifest=JSON.parse(await readFile('web/manifest.webmanifest','utf8'));
  assert.equal(manifest.id,'./');assert.equal(manifest.start_url,'./');assert.equal(manifest.scope,'./');
  assert.deepEqual(manifest.icons.map(x=>[x.sizes,x.purpose]),[['192x192','any'],['512x512','any'],['1024x1024','any'],['192x192','maskable'],['512x512','maskable']]);
  const files=['favicon.ico','favicon-16x16.png','favicon-32x32.png','favicon-48x48.png','apple-touch-icon.png',...manifest.icons.map(x=>x.src.slice(2).split('?')[0])];
  const build=await readFile('build-pages.mjs','utf8');
  for(const file of files){assert.ok(build.includes("'"+file+"'"));const bytes=await readFile('web/'+file);assert.ok(bytes.length>100);if(file.endsWith('.png')){const n=file==='apple-touch-icon.png'?180:Number(file.match(/(\d+)(?:x\d+)?\.png$/)[1]);assert.equal(bytes.readUInt32BE(16),n);assert.equal(bytes.readUInt32BE(20),n);}}
  for(const name of ['index.html','target-comparison.html','town-assets.html','uncharted.html']){const html=await readFile('web/'+name,'utf8');assert.match(html,/rel="apple-touch-icon"/);assert.match(html,/rel="manifest" href="\.\/manifest.webmanifest"/);assert.doesNotMatch(html,/rel="icon"[^>]+icon\.svg/);}
});
const {chronicleCard,chronicleHref,chronicleCategories,chronicleNavigation,chronicleCategoryAssets,characterRosterSummary,protagonistArtwork,chronicleDevelopmentLog,chroniclePage}=await import('./web/uncharted-chronicle.js');
test('the independent game has its own top-level routes and safe defaults',async()=>{
  assert.deepEqual(gameRoute(chronicleHref()),{game:'uncharted-chronicle',section:'overview'});
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=direction'),{game:'uncharted-chronicle',section:'overview'});
  assert.deepEqual(gameRoute(chronicleHref('gdd','7')),{game:'uncharted-chronicle',section:'gdd',chapter:'7'});
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=gdd&chapter=../../private'),{game:'uncharted-chronicle',section:'gdd',chapter:''});
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=portraits&item=original'),{game:'uncharted-chronicle',section:'overview'});
  assert.equal(gameRoute('#game=dk4&section=interface').game,'dk4');
  const html=await readFile(new URL('./web/index.html',import.meta.url),'utf8');
  assert.match(html,/id="chronicle-game"/);assert.match(html,/id="chronicle-categories"/);
});
test('project categories cover the GDD topics without changing canonical chapter links',()=>{
  const items=chronicleCategories.flatMap(group=>group.items);
  assert.equal(new Set(items.map(i=>i.id)).size,10);
  assert.deepEqual(items.flatMap(i=>i.chapters||[]).sort((a,b)=>a-b),Array.from({length:15},(_,i)=>i+1));
  assert.deepEqual(gameRoute(chronicleHref('city','6')),{game:'uncharted-chronicle',section:'city',chapter:'6'});
  assert.deepEqual(gameRoute(chronicleHref('ships')),{game:'uncharted-chronicle',section:'ships'});
  assert.deepEqual(gameRoute(chronicleHref('characters','2','cast-ab')),{game:'uncharted-chronicle',section:'characters',chapter:'2',doc:'cast-ab'});
  assert.deepEqual(gameRoute(chronicleHref('characters','','character-roster')),{game:'uncharted-chronicle',section:'characters',chapter:'',doc:'character-roster'});
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=characters&doc=../../secret'),{game:'uncharted-chronicle',section:'characters',chapter:''});
  const nav=chronicleNavigation('city');
  assert.equal((nav.match(/aria-current="page"/g)||[]).length,1);
  assert.match(nav,/도시·건물·투자/);assert.match(nav,/제작 자료/);
});
test('working character roster distinguishes local imports, references and remote integration',()=>{
  const html=characterRosterSummary({state:'ready',counts:{characters:194,regions:13,images:201,reviewOnlyImages:124,unassignedSourceCards:5},unityImportedImages:77,remoteStatus:'원격 체크인 대기',currentNames:[{nameKo:'메테 홀스트',nameLatin:'Mette Holst',roleKo:'함상 총병 분대장'}]});
  assert.match(html,/194명 \/ 13개 제작 지역/);assert.match(html,/이미지 77장/);assert.match(html,/재설계 비교용 124장/);
  assert.match(html,/원격 체크인 대기/);assert.match(html,/메테 홀스트/);
  assert.equal(characterRosterSummary(undefined),'');
  assert.doesNotMatch(characterRosterSummary({state:'changed',message:'등록 갱신 확인 필요'}),/194|77|체크인 완료/);
});
test('character part links preserve document routes and reject unrelated or conflicting targets',()=>{
  for(const part of ['joseon','china','castile','england']) assert.deepEqual(gameRoute(chronicleHref('characters','','',part)),{game:'uncharted-chronicle',section:'characters',chapter:'',part});
  for(const hash of ['#game=uncharted-chronicle&section=characters&part=../../private','#game=uncharted-chronicle&section=characters&part=joseon&chapter=10']) {
    assert.equal(gameRoute(hash).part,undefined);
  }
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=characters&part=china&doc=cast-ab'),{game:'uncharted-chronicle',section:'characters',chapter:'',doc:'cast-ab'});
  assert.equal(gameRoute(chronicleHref('gdd','','','china')).part,undefined);
});
test('protagonist artwork uses the registered current candidate and never falls back to history',()=>{
  const related={state:'ready',title:'정면 대화 초상 V06',description:'최신 제작본',caption:'정면',image:{file:{id:'e'.repeat(24)},width:1122,height:1402}};
  const art={state:'ready',title:'홍진 <최신 원화>',description:'여성 주인공',caption:'사용자 첨부 · V02 탈락',image:{file:{id:'d'.repeat(24)},width:1280,height:720},related:[related]};
  const html=protagonistArtwork(art);
  assert.equal((html.match(/<img /g)||[]).length,2);assert.match(html,/홍진 &lt;최신 원화&gt;/);
  assert.match(html,/여성 주인공/);assert.match(html,/V02 탈락/);assert.match(html,/정면 대화 초상 V06/);
  assert.match(html,/width="1280" height="720"/);assert.match(html,/width="1122" height="1402"/);
  assert.match(html,/aria-label=".+크게 보기"/);assert.doesNotMatch(html,/alt="[^"]*V02/);
  assert.equal((protagonistArtwork({...art,related:[{state:'changed',message:'원본 변경'}]}).match(/<img /g)||[]).length,1);
  assert.doesNotMatch(protagonistArtwork({...art,state:'changed',message:'확인 필요'}),/<img/);
  assert.doesNotMatch(protagonistArtwork({...art,image:{file:{id:'../../source'}}}),/<img/);
  assert.equal(protagonistArtwork(undefined),'');
});
test('country character pages show art while their story pages retain biography and labeled drafts',()=>{
  const image={file:{id:'a'.repeat(24)},status:'user-accepted',usage:'poster',width:1672,height:941};
  const portrait={...image,usage:'dialogue-bust',width:1122,height:1402};
  const person=(id,nameKo,chapter,images)=>({id,nameKo,nameLatin:nameKo,chapter,roleKo:'배역',backgroundKo:'인물 배경',artworkStatusCounts:{},images});
  const lore={state:'ready',counts:{characters:6,publishedImages:5,currentWebImages:2},background:{confirmedKo:'공동 추방',hongJinAndJeonJiKo:'서로 다른 성격',draftSceneBeatsKo:['장면 초안'],draftDialogueKo:'대사 초안'},cast:[
    person('uc-hong-jin','홍진','조선 편',[{...image,status:'current-web-art'},{...portrait,status:'current-web-art'}]),
    {...person('uc-port-017','전지','조선 편',[image,{...image,status:'candidate'}]),backgroundKo:'<script>draft</script>',nameAliases:['나옥선','나월'],artworkStatusCounts:{'user-accepted':1,delivered:1},story:{temperamentKo:'신중한 지력가',sceneDraftKo:'가짜 돛불',dialogueDraftKo:{홍진:'등불을 속이면',전지:'배가 들어올 시간'}}},
    {...person('uc-foreign-vice-captain','Christine J Gale','조선 편',[]),roleKo:'외국인 부두목',artworkStatusCounts:{candidate:2}},
    person('uc-juel','주엘','중국 편',[image,portrait]),person('uc-gam-jong','감종','중국 편',[image]),person('uc-yeo-yul','여율','중국 편',[image])],supersededCharacters:[{id:'old',formerNameKo:'고구',replacedBy:'uc-foreign-vice-captain'}]};
  const page = part=>chroniclePage({characterLore:lore},gameRoute(chronicleHref('characters','','',part)));
  const index = page('').content;
  const yuldo = page('joseon');
  const ming = page('china');
  const story = chroniclePage({characterLore:lore},gameRoute(chronicleHref('story','','','joseon')));
  const mingStory = chroniclePage({characterLore:lore},gameRoute(chronicleHref('story','','','china')));
  assert.match(index,/part=joseon/);assert.match(index,/part=china/);
  assert.doesNotMatch(index,/<img|data-character-id|공동 추방|가짜 돛불/);
  assert.equal(yuldo.title,'율도국 편');assert.equal(ming.title,'명나라 편');
  assert.match(yuldo.content,/data-character-part="joseon"/);
  assert.match(ming.content,/data-character-part="china"/);
  assert.match(ming.content,/part=china" aria-current="page">명나라 편/);
  assert.doesNotMatch(yuldo.content,/data-character-part="china"|data-character-id="uc-juel"/);
  assert.doesNotMatch(ming.content,/data-character-id="uc-hong-jin"|공동 추방|가짜 돛불|고구/);
  assert.equal((yuldo.content.match(/data-character-id=/g)||[]).length,3);
  assert.equal((ming.content.match(/data-character-id=/g)||[]).length,3);
  assert.equal((yuldo.content.match(/<img /g)||[]).length,3);
  assert.equal((ming.content.match(/<img /g)||[]).length,4);
  assert.match(yuldo.content,/사용자 채택|선택 미확인/);assert.match(yuldo.content,/나옥선 → 나월 → 전지/);
  assert.doesNotMatch(yuldo.content,/이름 미정|Christine J Gale \(Christine J Gale\)|role="tab"/);
  assert.doesNotMatch(yuldo.content,/공동 추방|개별 장면·대사|가짜 돛불|고구|&lt;script&gt;/);
  assert.match(yuldo.content,/section=story&part=joseon/);
  assert.equal(story.title,'율도국 편 · 서사');
  assert.match(story.content,/section=characters&part=joseon/);
  assert.doesNotMatch(story.content,/<img |data-character-id=|원화 크게 보기/);
  assert.match(story.content,/<h4>개별 장면·대사 · 초안<\/h4>/);
  for(const text of ['신중한 지력가','가짜 돛불','배가 들어올 시간','장면·대사 구상 · 초안','고구 → Christine J Gale']) assert.ok(story.content.includes(text));
  assert.match(story.content,/<strong>전지<\/strong>: 배가 들어올 시간/);
  assert.match(story.content,/&lt;script&gt;/);assert.doesNotMatch(story.content,/<script>|undefined|\[object Object\]/);
  assert.doesNotMatch(mingStory.content,/공동 추방|가짜 돛불|고구|<img /);
  assert.match(yuldo.content,/width="1672" height="941"/);assert.match(yuldo.content,/loading="lazy"/);
  assert.equal(yuldo.hasDocument,undefined);
  const changed = chroniclePage({characterLore:{state:'changed',message:'정본 확인 필요'}},gameRoute(chronicleHref('characters','','','joseon')));
  assert.match(changed.content,/정본 확인 필요/);assert.doesNotMatch(changed.content,/<img|data-character-id/);
});
test('curated UI displays only its exact candidate image and keeps selection separate',()=>{
  const item={id:'battle',name:'Battle <script>',group:'Combat',reason:'Layout',adaptation:'Two skills',sourceSelected:false,image:{file:{id:'c'.repeat(24)},width:1672,height:941,label:'A'}};
  const html=chronicleCard(item);
  assert.equal((html.match(/<img /g)||[]).length,1);
  assert.match(html,/구성 후보/);assert.match(html,/신작 최종 채택은 별도/);
  assert.match(html,/&lt;script&gt;/);assert.doesNotMatch(html,/<script>|원작 이미지/);
  assert.doesNotMatch(chronicleCard({...item,image:{}}),/src=/);
});
test('voyage prioritizes town and market UI while fleet links every registered capture',()=>{
  const ids=['battle','sea-trade','town','shipyard','chart','market-ledger','sailing','fleet-dock','battle-result'];
  const data={items:ids.map(id=>({id,name:id,reason:'Layout',adaptation:'Adapt',sourceSelected:false,newProjectUseApproved:['town','market-ledger'].includes(id)})),fleet:{count:39,models:37,captures:118}};
  const voyage=chronicleCategoryAssets(data,'voyage');
  assert.ok(voyage.indexOf('id="chronicle-town"')<voyage.indexOf('id="chronicle-market-ledger"'));
  assert.ok(voyage.indexOf('id="chronicle-market-ledger"')<voyage.indexOf('id="chronicle-sailing"'));
  assert.match(voyage,/사용자 사용 허용/);assert.equal(data.items.find(i=>i.id==='town').sourceSelected,false);
  assert.match(chronicleCategoryAssets(data,'fleet'),/캡처 118장 전체 보기/);
  assert.match(chronicleCategoryAssets(data,'fleet'),/section=ships/);
  assert.equal(chronicleCategoryAssets(data,'city'),'');
});
const {filterPortraits,portraitVersions,portraitPair}=await import('./web/dk4-portraits.js');
const {artworkHref,artworkView,filterArtwork,artworkPair,artworkState}=await import('./web/dk4-artwork.js');
test('Unity captures appear beside concept art without replacing its selection',()=>{
  const concept={key:'concept',label:'Selected concept',acceptance:'user_selected',file:{id:'a'.repeat(24)},width:1536,height:1024};
  const model={key:'unity-quarter',label:'Unity quarter',acceptance:'unity_capture',file:{id:'b'.repeat(24)},width:1600,height:1000};
  const item={name:'Ship',originalGameCounterpart:false,currentVersionKey:'concept',versions:[concept,model]};
  const html=artworkPair(item);
  assert.match(html,/새 원화/);assert.match(html,/Unity 모델/);
  assert.equal((html.match(/<img /g)||[]).length,2);
  assert.equal(item.currentVersionKey,'concept');
  const selected=artworkPair(item,'unity-quarter',true);
  assert.equal((selected.match(/<img /g)||[]).length,1);
  assert.match(selected,/Unity 모델/);assert.doesNotMatch(selected,/새 원화/);
});
const {annoHref,filterAnno}=await import('./web/dk4-anno.js');
const {filterFleet}=await import('./web/uncharted-chronicles.js');

test('Chronicles deep links retain ship IDs, GDD chapters and source archives',()=>{
  for(const view of ['vision','fleet','gdd']) {
    const route=gameRoute(annoHref({view,ship:'038',chapter:'0',q:'소형 & 범선',group:'서양 범선'}));
    assert.equal(route.view,view);assert.equal(route.ship,'038');assert.equal(route.chapter,'0');
    assert.equal(route.q,'소형 & 범선');assert.equal(route.group,'서양 범선');
  }
  assert.equal(gameRoute('#game=dk4&section=anno&view=fleet&ship=../../private&chapter=bad').ship,'');
  assert.equal(gameRoute('#game=dk4&section=anno&view=unknown').view,undefined);
  assert.equal(gameRoute(annoHref({anno:'1800',item:'ships_example'})).item,'ships_example');
});

test('fleet filters preserve same-name hulls and explicit absent versus role references',()=>{
  const base={name:'소형범선',family:'서양 범선',role:'수송',skills:['보수','급선회'],references:{117:{label:'',fit:'none'},1800:{label:'기함',fit:'role'}}};
  const ships=[{...base,id:'031'},{...base,id:'032'}];
  assert.equal(filterFleet(ships,{q:'소형범선'}).length,2);
  assert.deepEqual(filterFleet(ships,{ship:'032'}).map(s=>s.id),['032']);
  assert.equal(filterFleet(ships,{q:'대응 없음'}).length,2);
  assert.equal(filterFleet(ships,{q:'형태 근접'}).length,0);
  assert.equal(filterFleet(ships,{q:'급선회',group:'서양 범선'}).length,2);
  assert.equal(filterFleet(ships,{group:'노선·갤리'}).length,0);
});

test('Anno routes preserve source, filter, page and detail without taking over artwork routes',()=>{
  for(const anno of ['117','1800']) {
    const route={anno,q:'나무 & fir',group:'trees',page:4,item:'trees_abc'};
    assert.deepEqual(gameRoute(annoHref(route)),{game:'dk4',section:'anno',...route});
  }
  assert.equal(gameRoute('#game=dk4&section=anno&anno=unknown').anno,'117');
  assert.equal(gameRoute('#game=dk4&section=anno&page=-3').page,1);
  assert.equal(gameRoute('#game=dk4&section=anno&page=99999').page,1000);
  assert.equal(gameRoute('#game=dk4&section=ships').section,'ships');
});

test('Anno source names, categories and paths remain searchable with explicit empty results',()=>{
  const items=[{id:'tree',name:'Fir_02',group:'trees',groupName:'나무',sourcePath:'data/forest/fir.cfg'},
    {id:'rock',name:'Cliff',group:'rocks',groupName:'돌·바위',sourcePath:'data/terrain/cliff.cfg'}];
  assert.deepEqual(filterAnno(items,{q:'FIR',group:'trees'}),[items[0]]);
  assert.deepEqual(filterAnno(items,{q:'바위'}),[items[1]]);
  assert.deepEqual(filterAnno(items,{q:'data/forest'}),[items[0]]);
  assert.deepEqual(filterAnno(items,{q:'fir',group:'rocks'}),[]);
});

test('unregistered NPCs show an explicit empty remake pane, never a duplicate original',()=>{
  const original={key:'original',acceptance:'reference',file:{id:'a'.repeat(24)},width:4,height:8};
  const person={name:'NPC',originalVersionKey:'original',currentVersionKey:null,versions:[original]};
  const html=portraitPair(person,original,original,false);
  assert.equal((html.match(/<img /g)||[]).length,1);
  assert.match(html,/portrait-unregistered/);assert.match(html,/미등록/);
  assert.equal((html.match(/<figure /g)||[]).length,2);
  const generic={...person,originalVersionKey:null,currentVersionKey:'original'};
  assert.doesNotMatch(portraitPair(generic,undefined,original,true),/미등록/);
});

test('artwork category routes preserve filtering, page, item and version on reload',()=>{
  for(const section of ['cities','scenes','ships','items','interface']){
    const route=gameRoute(artworkHref({section,q:'항구',group:'도시',status:'unregistered',page:3,item:'abc',version:'v2'}));
    assert.deepEqual(route,{game:'dk4',section,q:'항구',group:'도시',status:'unregistered',page:3,item:'abc',version:'v2'});
  }
  assert.equal(gameRoute('#game=dk4&section=cities&page=-5').page,1);
  assert.equal(gameRoute('#game=dk4&section=cities&page=999999').page,1000);
  assert.equal(gameRoute('#game=dk4&section=cities&status=unknown').status,'');
  assert.equal(gameRoute('#game=dk4&section=ships&status=user_selected').status,'user_selected');
});

test('ship views partition every source without hiding names or size metadata',()=>{
  const items=[
    {id:'deck',group:'DeckShip',name:'갈레온',shipSize:'대형',versions:[]},
    {id:'gun',group:'Gun',name:'함포',versions:[]},
    {id:'sprite',group:'ship',name:'스프라이트',versions:[]},
    {id:'hull',group:'StlShip',name:'갈레온',shipSize:'대형',versions:[]},
    {id:'kraken',group:'해양괴수',name:'크라켄',versions:[]},
  ];
  const exterior=filterArtwork(items,{section:'ships',view:'exterior'});
  const interior=filterArtwork(items,{section:'ships',view:'interior'});
  const sprites=filterArtwork(items,{section:'ships',view:'sprites'});
  const creatures=filterArtwork(items,{section:'ships',view:'creatures'});
  assert.deepEqual(exterior.map(i=>i.id),['hull']);
  assert.deepEqual(interior.map(i=>i.id),['deck']);
  assert.deepEqual(sprites.map(i=>i.id),['gun','sprite']);
  assert.deepEqual(creatures.map(i=>i.id),['kraken']);
  assert.equal(new Set([...exterior,...interior,...sprites,...creatures]).size,items.length);
  assert.deepEqual(items.map(i=>i.id),['deck','gun','sprite','hull','kraken']);
  assert.equal(exterior[0].shipSize,'대형');
  assert.deepEqual(filterArtwork(items,{section:'ships',view:'interior',q:'갈레온',status:'unregistered'}),interior);
  assert.deepEqual(filterArtwork(items,{section:'ships',view:'sprites',group:'Gun'}),[items[1]]);
  assert.deepEqual(filterArtwork(items,{section:'ships',view:'exterior',group:'Gun'}),[]);
  assert.deepEqual(filterArtwork(items,{section:'ships',view:'interior',q:'함포'}),[]);
});

test('UI review cover and user selection remain independent',()=>{
  const fileA={id:'a'.repeat(24)},fileB={id:'b'.repeat(24)};
  const item={name:'Main menu',originalGameCounterpart:false,originalVersionKey:null,currentVersionKey:null,
    displayVersionKey:'a',selectedVersionKey:null,versions:[
      {key:'a',label:'A',file:fileA,width:1672,height:941,acceptance:'pending_user_review'},
      {key:'b',label:'B',file:fileB,width:1672,height:941,acceptance:'pending_user_review'}
    ]};
  assert.equal(artworkState(item),'pending_user_review');
  assert.match(artworkPair(item),/artwork-single/);
  assert.ok(artworkPair(item).includes(fileA.id));
  assert.ok(artworkPair(item,'b').includes(fileB.id));
  const chosen={...item,selectedVersionKey:'b'};
  assert.equal(artworkState(chosen),'user_selected');
  assert.ok(artworkPair(chosen).includes(fileB.id));
  assert.equal(artworkState({...item,displayVersionKey:'missing'}),'unavailable');
});

test('additional ship artwork has one full-width pane without a fabricated original',()=>{
  const version={key:'proposal',label:'EX-R01',acceptance:'pending_user_review',width:1536,height:1024,file:{id:'b'.repeat(24)}};
  const item={name:'뗏목',originalGameCounterpart:false,originalVersionKey:null,currentVersionKey:'proposal',versions:[version]};
  for(const detail of [false,true]) {
    const html=artworkPair(item,'proposal',detail);
    assert.equal((html.match(/<figure /g)||[]).length,1);
    assert.equal((html.match(/<img /g)||[]).length,1);
    assert.match(html,/artwork-single/);assert.match(html,/새 원화/);
    assert.doesNotMatch(html,/원작|미등록/);
  }
  assert.match(artworkPair({...item,originalGameCounterpart:undefined}),/원작 연결 미확인/);
});

test('suffixed ship numbers stay beside their base ship on the first exterior page',()=>{
  const ships=Array.from({length:40},(_,number)=>({id:`ship-${number}`,name:'Ship',group:'StlShip',number,versions:[]}));
  const raft={id:'raft',name:'뗏목',group:'StlShip',number:'0000_B',sourceLabel:'StlShip #0000_B',versions:[]};
  const input=[raft,...ships];
  const result=filterArtwork(input,{section:'ships',view:'exterior'});
  assert.deepEqual(result.slice(0,3).map(i=>i.id),['ship-0','raft','ship-1']);
  assert.equal(result.slice(0,36).filter(i=>i.id==='raft').length,1);
  assert.deepEqual(filterArtwork(input,{section:'ships',view:'exterior',q:'StlShip #0000_B'}),[raft]);
  assert.equal(filterArtwork(input,{section:'ships',view:'interior'}).length,0);
  assert.equal(input[0],raft);
});

test('ship view persists through detail, version, pagination and return routes',()=>{
  for(const view of ['exterior','interior','sprites','creatures']) {
    const filters={section:'ships',view,q:'소형 & 범선',group:({interior:'DeckShip',exterior:'StlShip',sprites:'ship',creatures:'해양괴수'})[view],status:'unregistered',page:2};
    const detail=gameRoute(artworkHref({...filters,item:'ship-one',version:'original'}));
    assert.deepEqual(detail,{game:'dk4',...filters,item:'ship-one',version:'original'});
    const back=gameRoute(artworkHref({...detail,item:'',version:''}));
    assert.deepEqual(back,{game:'dk4',...filters,item:'',version:''});
  }
  assert.equal(gameRoute('#game=dk4&section=cities&view=interior').view,undefined);
  assert.doesNotMatch(artworkHref({section:'cities',view:'interior'}),/view=/);
});

test('old ship links resolve to the correct view and invalid views use exterior',()=>{
  const items=[{id:'old-deck',group:'DeckShip'},{id:'old-sprite',group:'ship'}];
  assert.equal(artworkView(gameRoute('#game=dk4&section=ships')), 'exterior');
  assert.equal(artworkView(gameRoute('#game=dk4&section=ships&view=invalid')), 'exterior');
  assert.equal(artworkView(gameRoute('#game=dk4&section=ships&group=DeckShip')), 'interior');
  assert.equal(artworkView(gameRoute('#game=dk4&section=ships&item=old-deck'),items), 'interior');
  assert.equal(artworkView(gameRoute('#game=dk4&section=ships&group=Gun')), 'sprites');
  assert.equal(artworkView(gameRoute('#game=dk4&section=ships&view=exterior&item=old-sprite'),items), 'sprites');
  assert.equal(artworkView({section:'cities',group:'DeckShip'}), '');
});

test('artwork comparison separates missing registration from broken files and original variants',()=>{
  const v={key:'original',acceptance:'reference',file:{id:'a'.repeat(24)},width:512,height:256};
  const item={id:'one',name:'TownGrp #0000',group:'도시',originalVersionKey:'original',currentVersionKey:null,versions:[v]};
  const broken={...item,id:'broken',versions:[{...v,file:null}]};
  assert.deepEqual(filterArtwork([item,broken],{status:'unregistered'}).map(x=>x.id),['one']);
  assert.deepEqual(filterArtwork([item,broken],{status:'unavailable'}).map(x=>x.id),['broken']);
  assert.deepEqual(filterArtwork([item],{q:'TownGrp',group:'도시'}),[item]);
  const html=artworkPair(item,'original',true);
  assert.equal((html.match(/<img /g)||[]).length,1);assert.match(html,/width="512" height="256"/);
  assert.match(html,/미등록/);assert.doesNotMatch(html,/src="undefined"/);
  const concept={...item,originalVersionKey:null,currentVersionKey:'v2',versions:[{...v,key:'v2',acceptance:'pending_user_review'}]};
  assert.match(artworkPair(concept),/원작 연결 미확인/);
});

test('generic naval art keeps its own current portrait without a missing-original status',()=>{
  const current={key:'portrait-eastern-v01',file:{id:'b'.repeat(24)},acceptance:'pending_user_review'};
  const rejected={key:'rejected-royalcourt-v2',file:{id:'c'.repeat(24)},acceptance:'rejected_by_user'};
  const person={id:'dk4-naval-001',group:'navy',number:1,name:'Admiral',region:'유럽',side:'해군',originalVersionKey:null,currentVersionKey:current.key,versions:[current,rejected]};
  assert.equal(gameRoute('#game=dk4&section=portraits&group=navy').group,'navy');
  assert.equal(gameRoute('#game=dk4&section=portraits&group=pirates').group,'pirates');
  assert.deepEqual(filterPortraits([person],{status:'pending_user_review'}),[person]);
  assert.deepEqual(filterPortraits([person],{status:'unavailable'}),[]);
  assert.deepEqual(filterPortraits([person],{q:'유럽'}),[person]);
  assert.equal(portraitVersions(person).original,undefined);
  assert.equal(portraitVersions(person).selected,current);
  assert.equal(portraitVersions(person,rejected.key).selected,rejected);
});

test('fullbody selection preserves current bust and its reloadable route',()=>{
  const original={key:'original'},current={key:'current'},body={key:'fullbody-royalcourt-v2',artType:'fullbody'};
  const person={originalVersionKey:'original',currentVersionKey:'current',versions:[original,current,body]};
  const route=gameRoute('#game=dk4&section=portraits&group=enemies&person=enemy&version=fullbody-royalcourt-v2');
  assert.equal(route.version,body.key);
  assert.equal(portraitVersions(person,route.version).selected,body);
  assert.equal(portraitVersions(person,route.version).current,current);
});

test('all NPC groups retain deep links, faction search and original-only state',()=>{
  const file={id:'a'.repeat(24)};
  const original={key:'original',file,acceptance:'reference'};
  const people=[
    {id:'enemy',group:'enemies',name:'Enemy',faction:'Merchant Fleet',actorIndex:67,sourceActorIndices:[67,25],originalVersionKey:'original',currentVersionKey:null,versions:[original]},
    {id:'npc',group:'npcs',name:'NPC',actorIndex:90,originalVersionKey:'original',currentVersionKey:null,versions:[original]},
    {id:'unknown',group:'others',name:'미확정',actorIndex:211,originalVersionKey:'original',currentVersionKey:null,versions:[{...original,file:null}]},
  ];
  for(const group of ['npcs','enemies','others'])assert.equal(gameRoute('#game=dk4&section=portraits&group='+group).group,group);
  assert.equal(gameRoute('#game=dk4&section=portraits&status=original_only').status,'original_only');
  assert.deepEqual(filterPortraits(people,{status:'original_only'}).map(p=>p.id),['enemy','npc']);
  assert.deepEqual(filterPortraits(people,{group:'enemies',q:'Merchant Fleet'}).map(p=>p.id),['enemy']);
  assert.deepEqual(filterPortraits(people,{q:'25'}).map(p=>p.id),['enemy']);
  assert.deepEqual(filterPortraits(people,{status:'unavailable'}).map(p=>p.id),['unknown']);
  assert.equal(portraitVersions(people[0]).selected,original);
});

test('game routes keep existing Arcturus deep links and bound DK4 sections',()=>{
  assert.deepEqual(gameRoute('#collection=remake&category=crafted&item=original-id'),{game:'arcturus',section:'guides',guide:''});
  assert.deepEqual(gameRoute('#game=dk4&guide=raphael'),{game:'dk4',section:'guides',guide:'raphael'});
  assert.equal(gameRoute('#game=dk4&section=resources').section,'resources');
  assert.equal(gameRoute('#game=unknown&section=unknown').game,'arcturus');
});

test('PDF reads use registered IDs, a cancellation signal and private source options',async()=>{
  const cancel=new AbortController(),id='a'.repeat(24),pdf=new Blob(['%PDF-1.4'],{type:'application/pdf'});
  globalThis.fetch=async(url,options)=>{
    assert.equal(url,'http://127.0.0.1:8899/files/'+id);
    assert.equal(options.credentials,'omit');assert.equal(options.targetAddressSpace,'loopback');
    assert.equal(options.cache,'no-store');assert.ok(options.signal);
    cancel.abort();assert.equal(options.signal.aborted,true);
    return {ok:true,blob:async()=>pdf};
  };
  assert.equal(await client.readBlob('/files/'+id,cancel.signal),pdf);
  globalThis.fetch=()=>{throw Error('Invalid path must not be fetched');};
  await assert.rejects(client.readBlob('/files/../../private/config.json'));
  globalThis.fetch=async()=>({ok:false,status:401});
  await assert.rejects(client.readBlob('/files/'+id));
});
test('direct local opening keeps the selected subject or map and stays on the companion',()=>{
  assert.equal(client.localViewUrl('https://nayatrei.github.io/ArcturusRemakeUI/target-comparison.html?set=ragnie-buildings&cell=RGN-06'),'http://127.0.0.1:8899/target-comparison.html?set=ragnie-buildings&cell=RGN-06');
  assert.equal(client.localViewUrl('https://nayatrei.github.io/ArcturusRemakeUI/uncharted.html?lang=en#captains'),'http://127.0.0.1:8899/uncharted.html?lang=en#captains');
  assert.equal(client.localViewUrl('https://remake.genesisframeworks.com/#collection=original&category=maps'),'http://127.0.0.1:8899/#collection=original&category=maps');
  assert.equal(client.localViewUrl('https://example.org/files/unknown'),'http://127.0.0.1:8899/');
});
test('published shell resolves only registered data URLs to loopback',()=>{
  assert.equal(client.sourceUrl('/api/catalog'),'http://127.0.0.1:8899/api/catalog');
  const input={model:{url:'/files/abc'},path:'K:/private/source',note:'local record',link:'/target-comparison.html?set=test'};
  const output=client.connectUrls(input);
  assert.equal(output.model.url,'http://127.0.0.1:8899/files/abc');
  assert.equal(output.path,input.path);assert.equal(input.model.url,'/files/abc');
  assert.ok(output.link.endsWith('/web/target-comparison.html?set=test'));
  assert.equal(client.sourceUrl('https://example.com/file'),'https://example.com/file');
});
test('JSON success maps source URLs without credentials or persistent cache',async()=>{
  globalThis.fetch=async(url,options)=>{assert.equal(url,'http://127.0.0.1:8899/api/catalog');assert.equal(options.credentials,'omit');assert.equal(options.cache,'no-store');assert.ok(options.signal);return {ok:true,status:200,json:async()=>({image:{url:'/files/one'}})};};
  assert.equal((await client.readJson('/api/catalog')).image.url,'http://127.0.0.1:8899/files/one');
});
test('missing source rejects and a later retry can recover',async()=>{
  globalThis.fetch=async()=>{throw new TypeError('Unavailable');};
  await assert.rejects(client.readJson('/api/catalog'));
  globalThis.fetch=async()=>({ok:false,status:404});await assert.rejects(client.readJson('/api/catalog'));
  globalThis.fetch=async()=>({ok:true,status:200,json:async()=>({ready:true})});assert.deepEqual(await client.readJson('/api/catalog'),{ready:true});
});
test('build allowlist excludes private metadata and login; paths support Pages subfolders',async()=>{
  const build=await readFile('build-pages.mjs','utf8');
  assert.ok(!build.includes("'config.json'"));assert.ok(!build.includes("'login.html'"));assert.ok(!build.includes("'catalog.py'"));
  for(const name of ['index.html','target-comparison.html','town-assets.html']){
    const html=await readFile('web/'+name,'utf8');assert.doesNotMatch(html,/(?:src|href)="\/(?!\/)/);assert.doesNotMatch(html,/":"\/vendor/);
  }
});
test('crafted cards show all directly linked artwork without duplicating their original images',async()=>{
  const item={id:'asset',kind:'crafted',images:[{id:'original'}],related:['art']};
  const work={id:'art',status:'concept',related:['asset'],images:[{id:'original'},...['A','B','C','D'].map(id=>({id,caption:id}))]};
  const byId=new Map([['asset',item],['art',{id:'art',kind:'work',status:'concept'}]]);
  const result=await craftedWork(item,byId,async()=>work);
  assert.deepEqual(result.records[0].images.map(image=>image.id),['A','B','C','D']);
  assert.equal(result.records[0].work.status,'concept');
  assert.equal(work.images.length,5);assert.equal(item.images.length,1);
});
test('shared audits, archived candidates and non-work backlinks do not become an asset target',async()=>{
  const item={id:'asset',kind:'crafted',images:[],related:['audit','archive','model','stale']};
  const byId=new Map([['asset',item],['other',{kind:'crafted'}],['audit',{id:'audit',kind:'work'}],['archive',{id:'archive',kind:'work',status:'archive'}],['model',{id:'model',kind:'models'}],['stale',{id:'stale',kind:'work',status:'concept'}]]);
  const calls=[];
  const result=await craftedWork(item,byId,async id=>{calls.push(id);return {status:id==='stale'?'archive':'review',related:['asset','other'],images:[{id:'image'}]};});
  assert.deepEqual(calls,['audit','stale']);assert.deepEqual(result,{records:[],failed:[]});
});
test('one failed linked record keeps the other artwork visible and reports the missing preview',async()=>{
  const item={id:'asset',kind:'crafted',image:{url:'/original'},related:['missing','ready']};
  const byId=new Map([['asset',item],['missing',{id:'missing',kind:'work',title:'Missing art'}],['ready',{id:'ready',kind:'work'}]]);
  const result=await craftedWork(item,byId,async id=>{if(id==='missing')throw new TypeError('Offline');return {id,related:['asset'],images:[{url:'/original'},{url:'/target'}]};});
  assert.deepEqual(result.failed,['Missing art']);assert.deepEqual(result.records[0].images,[{url:'/target'}]);
});
test('work records are not recursively expanded and the Pages build includes the new UI module',async()=>{
  const result=await craftedWork({kind:'work',related:['source']},new Map(),()=>{throw new Error('Must not fetch');});
  assert.deepEqual(result,{records:[],failed:[]});
  assert.ok((await readFile('build-pages.mjs','utf8')).includes("'crafted-work.js'"));
});

test('stage membership includes registered production without turning original atlas records into new output',()=>{
  const source={kind:'crafted'},work={kind:'work',stageGroup:'Mesh review'},legacy={kind:'stages'};
  assert.equal(inPropCategory(source,'stages'),false);
  assert.equal(inPropCategory(work,'stages'),true);
  assert.equal(inPropCategory(legacy,'stages'),true);
  assert.equal(inPropCategory({kind:'work'},'stages'),false);
  assert.equal(inPropCategory(source,'crafted'),true);
  assert.equal(inPropCategory(work,'crafted'),false);
  assert.equal(inPropCategory({...work,standaloneModel:true},'crafted'),true);
  assert.equal(inPropCategory({...source,productionSource:'source'},'crafted'),false);
});
test('comparisons use registered result and build reference, preserving the producing record for feedback',()=>{
  const result={url:'/files/result'},art={url:'/files/used'},original={url:'/files/original'};
  const work={id:'review',productionViews:[{label:'First',result,art,original},{label:'Second',result:{url:'/files/second'},original}],
    images:[{url:'/files/old-board'},{url:'/files/rear'}]};
  const shown=comparisonViews([{images:work.images},work,{productionViews:[{result:{}}]}]);
  assert.equal(shown.length,2);
  assert.deepEqual(shown.map(x=>x.result.url),['/files/result','/files/second']);
  assert.equal(shown[0].art,art);assert.equal(shown[0].original,original);assert.equal(shown[0].work.id,work.id);
  assert.equal(shown[1].art,undefined);
});


test('DK4 portrait routing keeps selected history and validated filters', () => {
  const hash = '#game=dk4&section=portraits&group=companions&status=pending_user_review&q=190&person=companion&version=legacy';
  assert.deepEqual(gameRoute(hash), {
    game: 'dk4', section: 'portraits', group: 'companions', status: 'pending_user_review',
    q: '190', person: 'companion', version: 'legacy',
  });
  assert.equal(gameRoute('#game=dk4&section=portraits&group=all').group, '');
});

test('portrait comparison keeps the original and defaults to the declared current file', () => {
  const id = '1234567890abcdef12345678';
  const original = { key: 'original', file: { id } };
  const current = { key: 'current', file: { id }, acceptance: 'pending_user_review' };
  const legacy = { key: 'last-file', file: { id }, acceptance: 'historical_concept' };
  const person = {
    id: 'companion', name: 'Sample', actorIndex: 190, group: 'companions',
    originalVersionKey: 'original', currentVersionKey: 'current', versions: [original, current, legacy],
  };
  assert.deepEqual(portraitVersions(person), { original, current, selected: current });
  assert.deepEqual(portraitVersions(person, legacy.key), { original, current, selected: legacy });
  assert.equal(portraitVersions(person, original.key).selected, current);
  assert.deepEqual(filterPortraits([person], { q: '190', status: 'pending_user_review' }), [person]);
  assert.deepEqual(filterPortraits([person], { status: 'approved' }), []);
  assert.equal(client.registeredFileUrl({ url: 'https://example.com/portrait.png' }), '');
  assert.equal(client.registeredFileUrl({ id }), 'http://127.0.0.1:8899/files/' + id);
});


test('development records escape text and keep capture captions and verification states',()=>{
  assert.equal(chronicleDevelopmentLog(null),'');
  const html=chronicleDevelopmentLog({title:'Hong Jin',updated:'2026-12-02',entries:[{title:'<img onerror=bad>',date:'2026-12-02',status:'Play pending',decisions:['A & B'],implementation:'Not verified',verification:['compile only'],images:[{caption:'Trade <new>',width:1920,height:1080,file:{id:'a'.repeat(24)}}]}]});
  assert.ok(!html.includes('<img onerror=bad>'));
  assert.match(html,/&lt;img onerror=bad&gt;/);
  assert.match(html,/<figcaption>Trade &lt;new&gt;<\/figcaption>/);
  assert.match(html,/width="1920" height="1080" loading="lazy"/);
  assert.match(html,/Play pending/);assert.match(html,/Not verified/);assert.match(html,/compile only/);
});


test('period country labels retain existing part links and match old or updated chapter data',()=>{
  const base={state:'ready',counts:{characters:2,publishedImages:0,currentWebImages:0},background:{},supersededCharacters:[]};
  for(const [yuldo,ming] of [['조선 편','중국 편'],['율도국 편','명나라 편']]) {
    const lore = {...base,cast:[{id:'uc-hong-jin',nameKo:'홍진',nameLatin:'Jean Hong',chapter:yuldo,roleKo:'활빈당',backgroundKo:'항해',artworkStatusCounts:{},images:[]},{id:'uc-juel',nameKo:'주엘',nameLatin:'Juel',chapter:ming,roleKo:'책사',backgroundKo:'교역',artworkStatusCounts:{},images:[]}]};
    for (const [part, title, only] of [['joseon','율도국 편','uc-hong-jin'],['china','명나라 편','uc-juel']]) {
      const page = chroniclePage({characterLore:lore},gameRoute(chronicleHref('characters','','',part)));
      assert.equal(page.title,title);
      assert.deepEqual([...page.content.matchAll(/data-character-id="([^"]+)"/g)].map(match=>match[1]),[only]);
      assert.doesNotMatch(page.content,/>조선 편|>중국 편/);
    }
  }
});


test('Castile combines provisional names, retouch previews and scene drafts without approving artwork',()=>{
  const names=['알론소 데 라만차','산초 판사','루시아 데 라 크루스'];
  const cast=names.map((nameKo,index)=>({id:'web-castile-0'+(index+1),nameKo,nameLatin:'',chapter:'카스티야 편',roleKo:'배역',backgroundKo:'인물 배경',artworkStatusCounts:{'retouch-unconfirmed':1},images:[{file:{id:['d','e','f'][index].repeat(24)},status:'retouch-unconfirmed',usage:'poster',width:1672,height:941},{file:{id:'b'.repeat(24)},status:'candidate',usage:'poster',width:1672,height:941}]}));
  cast[0].nameStatus='가칭';cast[0].shortNameKo='돈 알론소';
  const lore = {state:'ready',background:{},cast,chapterStories:{castile:{settingKo:'15세기 카스티야 창작 배경',settingStatus:'사용자 제안',draftScenes:[{title:'도입 · 초안',text:'구조와 보급'},{title:'홍진과의 조우 · 초안',text:'<script>bad</script>'}]}},supersededCharacters:[]};
  const {title,content:html} = chroniclePage({characterLore:lore},gameRoute(chronicleHref('characters','','','castile')));
  assert.equal(title,'카스티야 편');assert.match(html,/part=castile" aria-current="page"/);
  assert.equal((html.match(/data-character-part=/g)||[]).length,1);
  assert.equal((html.match(/data-character-id=/g)||[]).length,3);assert.equal((html.match(/<img /g)||[]).length,3);
  assert.match(html,/이름 상태 · 가칭/);assert.match(html,/별칭 · 돈 알론소/);
  assert.match(html,/<figcaption>[^<]+리터치 시안 · 외형 채택 미확인<\/figcaption>/);assert.doesNotMatch(html,/포스터 · 사용자 채택|이름 미정|part=joseon|part=china|<script>/);
  const story = chroniclePage({characterLore:lore},gameRoute(chronicleHref('story','','','castile')));
  assert.doesNotMatch(html,/시대·배경 제안|홍진과의 조우|&lt;script&gt;/);
  assert.doesNotMatch(story.content,/<img /);
  for(const text of ['시대·배경 제안','도입 · 초안','홍진과의 조우 · 초안','&lt;script&gt;']) assert.ok(story.content.includes(text));
});

test('England keeps cover and delivered bust together without promoting production to adoption',()=>{
  const names=['엘리자베스 후드','렌 마사무네','존 터틀','시스터 안나'];
  const cast=names.map((nameKo,index)=>({id:'web-eng-'+index,nameKo,nameLatin:'',chapter:index===0?'영국 편':'잉글랜드 편',roleKo:'선단원',backgroundKo:'인물 배경',artworkStatusCounts:{delivered:2},images:[
    {file:{id:'a'.repeat(24)},status:'delivered',usage:'poster',width:1672,height:941},
    {file:{id:'b'.repeat(24)},status:'delivered',usage:'dialogue-bust',width:1122,height:1402},
    {file:{id:'c'.repeat(24)},status:'candidate',usage:'poster',width:1672,height:941},
  ]}));
  const lore = {state:'ready',background:{},cast};
  const {title,content:html} = chroniclePage({characterLore:lore},gameRoute(chronicleHref('characters','','','england')));
  assert.equal(title,'잉글랜드 편');assert.match(html,/part=england" aria-current="page"/);
  assert.equal((html.match(/data-character-id=/g)||[]).length,4);assert.equal((html.match(/<img /g)||[]).length,8);
  assert.match(html,/제작 전달 · 선택 미확인 2장/);assert.match(html,/정면 대화 초상 · 제작 전달 · 선택 미확인/);
  assert.match(html,/width="1672" height="941"/);assert.match(html,/width="1122" height="1402"/);
  assert.doesNotMatch(html,/<figcaption>[^<]*사용자 채택|<img[^>]+cccccccccccccccccccccccc/);
});


test('new countries and reference documents have independent pages through the existing route',()=>{
  const document = {id:'regional-cast',title:'지역별 캐스팅',markdown:'## 문서 내용'};
  const data = {documents:[document],characterReview:['캐스팅 검토 기록'],gdd:{markdown:'## 독립 장'},characterLore:{state:'ready',cast:[],chapterStories:{
    portugal:{nameKo:'포르투갈 편',settingKo:'대서양 항구 배경'},
    '../../private':{nameKo:'허용되지 않는 편'},
  }}};
  const index = chroniclePage(data,gameRoute(chronicleHref('characters')));
  assert.match(index.content,/part=portugal/);
  assert.match(index.content,/doc=regional-cast/);
  assert.doesNotMatch(index.content,/대서양 항구 배경|data-character-part|허용되지 않는 편|캐스팅 검토 기록/);
  const country = chroniclePage(data,gameRoute(chronicleHref('characters','','','portugal')));
  assert.equal(country.title,'포르투갈 편');assert.doesNotMatch(country.content,/대서양 항구 배경/);
  const countryStory = chroniclePage(data,gameRoute(chronicleHref('story','','','portugal')));
  assert.equal(countryStory.title,'포르투갈 편 · 서사');assert.match(countryStory.content,/대서양 항구 배경/);
  assert.doesNotMatch(country.content,/doc=regional-cast|지역별 캐스팅/);
  const reference = chroniclePage(data,gameRoute(chronicleHref('characters','','regional-cast')));
  assert.equal(reference.title,document.title);assert.equal(reference.document,document);
  assert.equal(reference.parent.href,chronicleHref('characters'));
  assert.match(reference.content,/캐스팅 검토 기록/);
  assert.doesNotMatch(reference.content,/포르투갈 편|data-character-part/);
  const missing = chroniclePage(data,gameRoute(chronicleHref('characters','','','unregistered')));
  assert.equal(missing.title,'편을 찾을 수 없습니다');assert.doesNotMatch(missing.content,/data-character-part/);
});

test('faction stories and portrait rosters open separate pages',()=>{
  const cast=[
    {id:'hero',nameKo:'주인공',chapter:'율도국 편',roleKo:'선장',backgroundKo:'항해'},
    {id:'naval-officer',nameKo:'함대 장교',chapter:'해군',roleKo:'지중해',backgroundKo:'',images:[
      {file:{id:'d'.repeat(24)},status:'delivered',usage:'portrait',width:1122,height:1402},
    ]},
  ];
  const data={characterLore:{state:'ready',cast,chapterStories:{navy:{nameKo:'해군',kind:'faction',summaryKo:'해역별 호송과 항구 경비'}}}};
  const href=chronicleHref('characters','','','navy');
  const index=chroniclePage(data,gameRoute(chronicleHref('characters')));
  assert.match(index.content,/>세력별 캐릭터<\/h2>[\s\S]*section=characters&part=navy"/);
  assert.doesNotMatch(index.content,/data-character-id=|해역별 호송/);
  assert.equal(index.hasDocument,undefined);
  const storyIndex=chroniclePage(data,gameRoute(chronicleHref('story')));
  assert.match(storyIndex.content,/>세력<\/h2>[\s\S]*section=story&part=navy"/);
  assert.doesNotMatch(storyIndex.content,/<img |해역별 호송/);
  const faction=chroniclePage(data,gameRoute(href));
  assert.equal(faction.title,'해군');
  assert.match(faction.content,/part=navy" aria-current="page"/);
  assert.match(faction.content,/chronicle-faction-roster/);
  assert.match(faction.content,/함대 장교 · 흉상 원화/);
  assert.doesNotMatch(faction.content,/해역별 호송/);
  assert.deepEqual([...faction.content.matchAll(/data-character-id="([^"]+)"/g)].map(match=>match[1]),['naval-officer']);
  const story=chroniclePage(data,gameRoute(chronicleHref('story','','','navy')));
  assert.equal(story.title,'해군 · 서사');
  assert.match(story.content,/해역별 호송과 항구 경비/);
  assert.match(story.content,/함대 장교 · 지중해/);
  assert.match(story.content,/section=characters&part=navy/);
  assert.doesNotMatch(story.content,/<img |data-character-id=/);
  const country=chroniclePage(data,gameRoute(chronicleHref('characters','','','joseon')));
  assert.doesNotMatch(country.content,/data-character-id="naval-officer"/);
});

test('story routes preserve former chapter links and keep character reference documents',()=>{
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=characters&chapter=10'),
    {game:'uncharted-chronicle',section:'story',chapter:'10'});
  assert.deepEqual(gameRoute(chronicleHref('story','','','navy')),
    {game:'uncharted-chronicle',section:'story',chapter:'',part:'navy'});
  assert.deepEqual(gameRoute(chronicleHref('characters','0','character-roster')),
    {game:'uncharted-chronicle',section:'characters',chapter:'0',doc:'character-roster'});
  assert.deepEqual(gameRoute('#game=uncharted-chronicle&section=story&part=navy&chapter=11'),
    {game:'uncharted-chronicle',section:'story',chapter:'11'});
  const navigation=chronicleNavigation('story');
  assert.match(navigation,/>캐릭터<\/a>/);
  assert.match(navigation,/aria-current="page">서사<\/a>/);
});
