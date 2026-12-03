import {readJson,registeredFileUrl} from './data-source.js';

const el = id => document.getElementById(id);
const url = id => registeredFileUrl({id});
function node(tag, text = '') {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
}
function portrait(person, tag) {
  const box = node(tag);
  box.className = 'portrait';
  const image = node('img');
  image.src = url(person.face);
  image.alt = '';
  box.append(image);
  return box;
}
async function start() {
  await readJson('/api/contributions',60000);
  const data = await readJson('/files/a399bd86294df33e47ea32ea');
  for (const id of ['title','collection']) el(id).src = url(data[id]);
  for (const key of ['Rail','Start','Frame','Selected','Divider','Compass','Previous','Next','Scales','Ship']) {
    document.body.style.setProperty('--'+key, 'url("'+url(data[key])+'")');
  }
  const cast = data.cast;
  let selected = 0;
  function select(index) {
    selected = (index + cast.length) % cast.length;
    const person = cast[selected];
    el('cover').src = url(person.cover);
    const crew = node('div');
    crew.className = 'crew';
    for (const mate of person.crew) {
      const item = node('div');
      item.append(portrait(mate,'span'),node('strong',mate.name),node('small',mate.role));
      crew.append(item);
    }
    const traits = node('div');
    traits.className = 'traits';
    traits.append(...person.traits.map(label=>node('p',label)));
    el('profile').replaceChildren(node('h2','항해자 선택'),node('h3',person.name),
      node('i',person.latin),node('strong',person.land),node('p',person.intro),
      node('h4','특징'),traits,node('h4','주요 동료'),crew,node('h4','출항지 · '+person.port));
    buttons.forEach((button,i)=>button.setAttribute('aria-pressed',String(i===selected)));
  }
  const buttons = cast.map((person,index)=>{
    const button = portrait(person,'button');
    button.title = person.name;
    button.setAttribute('aria-label',person.name);
    button.onclick = ()=>select(index);
    return button;
  });
  el('faces').append(...buttons);
  el('prev').onclick = ()=>select(selected-1);
  el('next').onclick = ()=>select(selected+1);
  select(0);
  document.querySelector('main').hidden = false;
  el('status').hidden = true;
  el(location.hash.slice(1))?.scrollIntoView();
  if (/^[\w-]{11}$/.test(data.youtube || '')) {
    const video = node('iframe');
    video.referrerPolicy = 'strict-origin';
    video.src = 'https://www.youtube-nocookie.com/embed/'+data.youtube;
    video.title = 'Uncharted Chronicle 항해 영상';
    video.loading = 'lazy';
    video.allowFullscreen = true;
    const link = node('a','한양 출항 · YouTube에서 보기 ↗');
    link.href = 'https://youtu.be/'+data.youtube;
    const caption = node('figcaption');
    caption.append(link);
    el('voyage').append(video,caption);
  } else {
    const library = await readJson('/api/game/uncharted-chronicle',60000);
    const ship = library.fleet.items.find(item=>item.name==='로열 소버린');
    if (ship?.image) {
      const image = node('img');
      image.src = registeredFileUrl(ship.image.file);
      image.alt = ship.name;
      el('voyage').append(image,node('figcaption',ship.name+' · 함선 원화'));
    }
  }
}
start().catch(()=>{
  el('status').hidden = false;
  el('status').textContent = '자료를 불러오지 못했습니다. Remake 연결을 확인하고 새로고침해 주세요.';
});
