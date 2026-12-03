import { localFilesOnly, localViewUrl, readJson, registeredFileUrl } from './data-source.js';

const byId = id => document.getElementById(id);
const mediaUrl = id => registeredFileUrl({ id });
const english = {
  skip: 'Skip to content',
  navigation: 'Game overview',
  languages: 'Language',
  navTools: 'World tools',
  navCaptains: 'Captains',
  navVoyage: 'Voyage',
  genre: 'PC naval strategy RPG · In development',
  gameTitle: 'Uncharted Chronicle',
  heroLead: 'Trade by sea and invest your earnings in your port and fleet before the next expedition.',
  choose: 'Choose a captain',
  watch: 'Watch the voyage',
  systemsEyebrow: 'Presenting',
  systemsLead: 'We used these Celestial Cycle tools to light the Unity world map and assemble the ship seen leaving Hanyang.',
  systemsLink: 'Explore Celestial Cycle',
  skyDetail: 'Time of day, sky and lighting on the world map',
  shipName: 'Modular Ships',
  shipDetail: 'The hull and sails of the galleon leaving Hanyang',
  captainsTitle: 'Who will lead your voyage?',
  captainsLead: 'Select a captain to discover their home, crew and port of departure.',
  loading: 'Loading the captains.',
  loadError: 'The captain profiles could not load. Reconnect to Remake and try again.',
  retry: 'Reconnect',
  openLocal: 'Open on this PC',
  previous: 'Previous captain',
  next: 'Next captain',
  crew: 'Crew',
  departure: 'Port of departure',
  seaEyebrow: 'Departure from Hanyang',
  seaTitle: 'The next voyage starts in port',
  seaLead: 'Invest your trade earnings in your port, then assign captains to new ships for the next expedition.',
  fleetLink: 'Explore ships and sea creatures',
  play: 'Play the Hanyang departure',
  videoLoading: 'Loading the voyage video.',
  videoUnavailable: 'The voyage video is currently unavailable.',
  filmCaption: 'Staged footage from the Unity world map',
  youtube: 'Watch on YouTube',
  playerTitle: 'Uncharted Chronicle · Hanyang departure',
  archive: 'Remake development archive',
  title: 'Uncharted Chronicle · Genesis Frameworks',
  description: 'A PC naval strategy RPG about growing your port and fleet through trade. Meet four captains and watch a voyage from Hanyang.'
};

const copy = Array.from(document.querySelectorAll('[data-copy]'), element => [element, element.textContent]);
const labels = Array.from(document.querySelectorAll('[data-label]'), element => [element, element.getAttribute('aria-label')]);
const languages = Array.from(document.querySelectorAll('[data-language]'));
const description = document.querySelector('meta[name="description"]');
const koreanMetadata = { title: document.title, description: description.content };
const entries = [];
let activeCaptain = 0;
let language = 'ko';
let failed = false;
let availableVideo = null;
let player;

function phrase(key, korean) {
  return language === 'en' ? english[key] : korean;
}

function tag(name, className = '', text = '') {
  const element = document.createElement(name);
  element.className = className;
  element.textContent = text;
  return element;
}

function portrait(id) {
  const image = tag('img');
  const url = mediaUrl(id);
  if (url) image.src = url;
  image.alt = '';
  image.width = 44;
  image.height = 44;
  image.decoding = 'async';
  return image;
}

function captainName(captain) {
  return language === 'en' ? captain.latin || captain.name : captain.name;
}

function showImage(id, file, variant) {
  const image = byId(id);
  const source = mediaUrl(file);
  if (!source) return;
  const small = mediaUrl(variant);
  if (small) {
    image.srcset = small + ' 960w, ' + source + ' 1672w';
    image.sizes = '100vw';
  }
  image.addEventListener('error', () => { image.hidden = true; }, { once: true });
  image.src = source;
  image.hidden = false;
}

function renderProfile(entry) {
  if (entry.renderedLanguage === language) return;
  const { captain, panel } = entry;
  const details = language === 'en' && captain.en ? captain.en : captain;
  const cover = tag('img', 'captain-cover');
  cover.src = mediaUrl(captain.cover);
  cover.alt = '';
  cover.loading = 'lazy';
  cover.decoding = 'async';
  cover.width = 1280;
  cover.height = 720;
  const content = tag('div', 'captain-profile');
  const traits = tag('ul', 'captain-traits');
  for (const trait of details.traits || []) traits.append(tag('li', '', trait));
  const crew = tag('ul', 'crew');
  for (const member of captain.crew || []) {
    const localized = language === 'en' && member.en ? member.en : member;
    const item = tag('li');
    const details = tag('div');
    const name = language === 'ko' ? localized.displayName || localized.name : localized.name;
    details.append(tag('strong', '', name), tag('small', '', localized.role));
    item.append(portrait(member.face), details);
    crew.append(item);
  }
  const departure = tag('dl', 'departure');
  departure.append(tag('dt', '', phrase('departure', '출항지')), tag('dd', '', details.port));
  const voyageLink = tag('a', 'text-link captain-voyage');
  voyageLink.href = '#sea';
  const arrow = tag('span', 'arrow', '↓');
  arrow.setAttribute('aria-hidden', 'true');
  voyageLink.append(tag('span', '', phrase('watch', '출항 영상 보기')), arrow);
  content.append(
    tag('p', 'captain-origin', details.land),
    tag('h3', '', captainName(captain)),
    tag('p', 'captain-intro', details.intro),
    traits,
    tag('h4', '', phrase('crew', '주요 동료')),
    crew,
    departure,
    voyageLink
  );
  panel.replaceChildren(cover, content);
  entry.renderedLanguage = language;
}

function selectCaptain(index, focus = false) {
  activeCaptain = (index + entries.length) % entries.length;
  for (const [position, entry] of entries.entries()) {
    const selected = position === activeCaptain;
    entry.tab.setAttribute('aria-selected', String(selected));
    entry.tab.tabIndex = selected ? 0 : -1;
    entry.panel.hidden = !selected;
    if (selected) renderProfile(entry);
  }
  if (focus) entries[activeCaptain].tab.focus({ preventScroll: true });
}

function setupCaptains(cast) {
  const tabs = byId('captain-tabs');
  const panels = byId('captain-panels');
  for (const [index, captain] of cast.entries()) {
    const tab = tag('button', 'captain-tab');
    tab.type = 'button';
    tab.id = 'captain-tab-' + index;
    tab.setAttribute('role', 'tab');
    const label = tag('span', '', captainName(captain));
    tab.append(portrait(captain.face), label);
    const panel = tag('article', 'captain-panel');
    panel.id = 'captain-profile-' + index;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    panel.tabIndex = 0;
    panel.hidden = true;
    tab.setAttribute('aria-controls', panel.id);
    tab.addEventListener('click', () => selectCaptain(index));
    tab.addEventListener('keydown', event => {
      const offsets = { ArrowLeft: index - 1, ArrowRight: index + 1, Home: 0, End: cast.length - 1 };
      if (!Object.hasOwn(offsets, event.key)) return;
      event.preventDefault();
      const next = (offsets[event.key] + entries.length) % entries.length;
      entries[next].tab.focus({ preventScroll: true });
    });
    entries.push({ captain, tab, label, panel });
    tabs.append(tab);
    panels.append(panel);
  }
  byId('prev').addEventListener('click', () => selectCaptain(activeCaptain - 1, true));
  byId('next').addEventListener('click', () => selectCaptain(activeCaptain + 1, true));
  selectCaptain(0);
  byId('captain-picker').hidden = false;
  byId('captain-loading').hidden = true;
}

function refreshStatus() {
  if (failed) byId('load-status').textContent = phrase('loadError', '항해자 정보를 불러오지 못했습니다. Remake에 다시 연결해 주세요.');
  if (failed || availableVideo === '') {
    byId('video-status').textContent = phrase('videoUnavailable', '현재 출항 영상을 불러올 수 없습니다.');
  }
}

function setLanguage(value) {
  language = value === 'en' ? 'en' : 'ko';
  document.documentElement.lang = language;
  for (const [element, text] of copy) element.textContent = phrase(element.dataset.copy, text);
  for (const [element, text] of labels) element.setAttribute('aria-label', phrase(element.dataset.label, text));
  for (const link of languages) {
    const target = new URL(location.href);
    target.searchParams.set('lang', link.dataset.language);
    link.href = target.href;
    if (link.dataset.language === language) link.setAttribute('aria-current', 'true');
    else link.removeAttribute('aria-current');
  }
  document.title = phrase('title', koreanMetadata.title);
  description.content = phrase('description', koreanMetadata.description);
  for (const entry of entries) entry.label.textContent = captainName(entry.captain);
  if (entries.length) renderProfile(entries[activeCaptain]);
  if (player) player.title = phrase('playerTitle', '언차티드 크로니클 · 한양 출항');
  if (localFilesOnly) byId('open-local').href = localViewUrl(location.href);
  refreshStatus();
}

function setupVideo(id, poster) {
  showImage('voyage-poster', poster);
  if (!/^[\w-]{11}$/.test(id || '')) {
    availableVideo = '';
    refreshStatus();
    return;
  }
  availableVideo = id;
  const watch = byId('watch-youtube');
  watch.href = 'https://youtu.be/' + id;
  watch.hidden = false;
  byId('video-status').hidden = true;
  const play = byId('play');
  play.hidden = false;
  play.addEventListener('click', () => {
    const embed = new URL('https://www.youtube-nocookie.com/embed/' + id);
    embed.search = new URLSearchParams({ autoplay: '1', playsinline: '1', hl: language });
    player = tag('iframe');
    player.src = embed.href;
    player.title = phrase('playerTitle', '언차티드 크로니클 · 한양 출항');
    player.referrerPolicy = 'strict-origin';
    player.allow = 'autoplay; encrypted-media; picture-in-picture';
    player.allowFullscreen = true;
    byId('voyage-stage').append(player);
    play.hidden = true;
    player.focus({ preventScroll: true });
  }, { once: true });
}

async function loadPage() {
  const loading = byId('captain-loading');
  const retry = byId('retry');
  loading.setAttribute('aria-busy', 'true');
  failed = false;
  retry.hidden = true;
  byId('open-local').hidden = true;
  byId('load-status').textContent = phrase('loading', '항해자 정보를 불러오는 중입니다.');
  byId('video-status').textContent = phrase('videoLoading', '출항 영상을 불러오는 중입니다.');
  try {
    // Refresh the archive registration before resolving media by file ID.
    await readJson('/api/contributions', 60000);
    const data = await readJson('/files/a399bd86294df33e47ea32ea');
    if (!Array.isArray(data.cast) || !data.cast.length) throw Error('No captain profiles');
    const media = data.media || {};
    showImage('hero-art', media.hero, media.heroSmall);
    showImage('wordmark', media.mark);
    showImage('compass', data.Compass);
    showImage('system-sky', data.Compass);
    showImage('system-ship', data.Ship);
    setupVideo(data.youtube, media.voyagePoster);
    setupCaptains(data.cast);
    const anchor = document.getElementById(location.hash.slice(1));
    if (anchor) anchor.scrollIntoView({ behavior: 'instant' });
  } catch {
    failed = true;
    retry.hidden = false;
    byId('open-local').hidden = !localFilesOnly;
    refreshStatus();
  } finally {
    loading.setAttribute('aria-busy', 'false');
  }
}

setLanguage(new URLSearchParams(location.search).get('lang'));
for (const link of languages) {
  link.addEventListener('click', event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const target = new URL(location.href);
    target.searchParams.set('lang', link.dataset.language);
    history.replaceState(null, '', target);
    setLanguage(link.dataset.language);
  });
}
window.addEventListener('hashchange', () => setLanguage(language));
byId('retry').addEventListener('click', loadPage);
loadPage();
