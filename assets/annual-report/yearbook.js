import { initOrbit } from './yearbook-orbit.js';
import { initTwin } from './yearbook-twin.js';
import { creatorPersonality, monthName, numberOrNull, resolvePersona, timeline, visibleMetric } from './yearbook-model.js';
import { initPoster } from './yearbook-poster.js';

const byId = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
const slides = all('.slide');
const params = new URLSearchParams(location.search);
const preview = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && params.get('preview') === '1';
const projectKey = params.get('project') || 'mlt-global';
const year = 2026;
const apiOrigin = 'https://rryzofimrehmkijkckrm.supabase.co';
const publishableKey = 'sb_publishable_oyewqnQ8AnitAOD94Qg0nA_v6Zqkr7r';
const snail = 'assets/yoyo-snail-logo.webp';
const music = byId('yearbook-bgm');
const roomPage = slides.findIndex(slide => slide.classList.contains('rooms'));
const identityPage = slides.findIndex(slide => slide.classList.contains('identity'));
const finalPage = slides.length - 1;
const stamps = [
  ['letter', 'Open your letter', 0],
  ['album', 'Explore a memory', 1],
  ['room', 'Choose a room', roomPage],
  ['portrait', 'Reveal your creator type', identityPage],
  ['seal', 'Break the final seal', finalPage - 1]
];
const collected = new Set();
let current = 0;
let roomIndex = null;
let answers = [];
let persona = null;
let favorite = '';
let report;
let twin;
let personality;
let musicEnabled = true;
let musicPlaying = false;
let toastTimer;
let completion;
let saved = false;
let storageKey = '';
const poster = initPoster();

const creatorRooms = {
  builder: [
    { name: 'Butterfly Conservatory', image: 'assets/annual-report/room-butterfly.webp', mobileImage: 'assets/annual-report/mobile-rooms/butterfly.webp', copy: 'For creators who turn small details into places people want to save.' },
    { name: 'Wonder Museum', image: 'assets/annual-report/room-museum.webp', mobileImage: 'assets/annual-report/mobile-rooms/museum.webp', copy: 'For collectors of details, references, and beautifully organized ideas.' },
    { name: 'Midnight Workshop', image: 'assets/annual-report/room-magic.webp', mobileImage: 'assets/annual-report/mobile-rooms/midnight-workshop.webp', copy: 'For world builders who keep experimenting until an idea feels complete.' }
  ],
  story: [
    { name: 'Starlight Garden', image: 'assets/annual-report/room-starlight.webp', mobileImage: 'assets/annual-report/mobile-rooms/starlight.webp', copy: 'For creators who make a quiet scene feel like a remembered story.' },
    { name: 'Dreamsea Chamber', image: 'assets/annual-report/room-dreamsea.webp', mobileImage: 'assets/annual-report/mobile-rooms/dreamsea.webp', copy: 'For creators who remix formats, moods, and trends into something personal.' },
    { name: 'Black Gold Stage', image: 'assets/annual-report/room-blackgold.webp', mobileImage: 'assets/annual-report/mobile-rooms/blackgold.webp', copy: 'For cinematic creators who think in pacing, reveals, and dramatic moments.' }
  ],
  community: [
    { name: 'Wonderland Tea Room', image: 'assets/annual-report/room-wonderland.webp', mobileImage: 'assets/annual-report/mobile-rooms/wonderland.webp', copy: 'For creators whose work naturally invites people to gather and respond.' },
    { name: 'Warm Winter Lounge', image: 'assets/annual-report/room-winter.webp', mobileImage: 'assets/annual-report/mobile-rooms/winter.webp', copy: 'For steady creators who make the community feel familiar and welcoming.' },
    { name: 'Western Pathfinder Inn', image: 'assets/annual-report/room-western.webp', mobileImage: 'assets/annual-report/mobile-rooms/western.webp', copy: 'For explorers who learn the language of every platform they visit.' }
  ]
};
const allCreatorRooms = Object.values(creatorRooms).flat();

function preloadImage(url) {
  const image = new Image();
  image.decoding = 'async';
  image.src = url;
}

function preloadArt() {
  const mobileArt = matchMedia('(max-width: 760px), (max-aspect-ratio: 4/5)').matches;
  const fixed = [
    'assets/annual-report/game-logo.webp',
    'assets/annual-report/anniversary-letter.webp',
    'assets/annual-report/anniversary-memories.webp',
    'assets/annual-report/anniversary-carnival.webp',
    'assets/annual-report/ui/flower-sticker.png',
    'assets/annual-report/ui/ribbon-sticker.png',
    'assets/annual-report/ui/shooting-star-sticker.png',
    'assets/annual-report/ui/annual-resident-badge.png',
    'assets/rewards/annual-creator-badge.jpg'
  ];
  fixed.forEach(preloadImage);
  allCreatorRooms.forEach(room => preloadImage(mobileArt ? room.mobileImage : room.image));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function bind(key, value) {
  all('[data-bind="' + key + '"]').forEach(node => { node.textContent = value; });
}

function format(value) {
  return numberOrNull(value) === null ? '—' : new Intl.NumberFormat('en', { maximumFractionDigits: 2 }).format(value);
}

function amount(value, noun) {
  return format(value) + ' ' + noun + (value === 1 ? '' : 's');
}

function monthFacts(month) {
  return [amount(month.valid_links, 'approved work'), month.points == null ? null : amount(month.points, 'content point')].filter(Boolean).join(' · ');
}

function choices(parent, items, render, onChoose, selectedIndex = 0) {
  const buttons = items.map((item, index) => {
    const button = render(item, index);
    button.type = 'button';
    button.addEventListener('click', () => {
      buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      onChoose(item, index);
      collect('album');
    });
    button.setAttribute('aria-pressed', String(index === selectedIndex));
    return button;
  });
  parent.replaceChildren(...buttons);
  if (items.length) onChoose(items[selectedIndex], selectedIndex);
}

function playSound(id, volume = .45) {
  if (!musicEnabled) return;
  const source = byId(id);
  source.volume = volume;
  source.currentTime = 0;
  source.play().catch(() => {});
}

function updateMusicLabel() {
  byId('sound-label').textContent = musicEnabled ? (musicPlaying ? 'On' : 'Tap for music') : 'Off';
}

function startMusic() {
  if (!musicEnabled) return Promise.resolve(false);
  music.volume = .18;
  return music.play().then(() => {
    musicPlaying = true;
    updateMusicLabel();
    return true;
  }).catch(() => {
    musicPlaying = false;
    updateMusicLabel();
    window.addEventListener('pointerdown', startMusic, { once: true, passive: true });
    window.addEventListener('keydown', startMusic, { once: true, passive: true });
    return false;
  });
}

function toggleMusic(enabled) {
  musicEnabled = enabled;
  byId('sound-toggle').setAttribute('aria-label', enabled ? 'Turn music off' : 'Turn music on');
  byId('sound-toggle').setAttribute('aria-pressed', String(enabled));
  if (enabled) startMusic();
  else {
    music.pause();
    musicPlaying = false;
    updateMusicLabel();
  }
}

function notify(message) {
  const toast = byId('stamp-toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 1600);
}

function updateStamps() {
  byId('stamp-count').textContent = collected.size + ' / ' + stamps.length;
  byId('stamp-counter').classList.toggle('complete', collected.size === stamps.length);
  byId('stamp-counter').setAttribute('aria-label', 'Memories collected ' + byId('stamp-count').textContent);
}

function collect(key) {
  if (collected.has(key)) return;
  collected.add(key);
  updateStamps();
  playSound('sfx-stamp');
  byId('stamp-counter').classList.remove('collected');
  void byId('stamp-counter').offsetWidth;
  byId('stamp-counter').classList.add('collected');
}

byId('stamp-counter').onclick = () => {
  const dialog = byId('memories');
  byId('memory-list').replaceChildren(...stamps.map(([key, label, page]) => {
    const button = element('button', '', (collected.has(key) ? '✓ ' : '○ ') + label);
    button.onclick = () => {
      dialog.close();
      showSlide(page);
    };
    return button;
  }));
  dialog.showModal();
};

function openLetter(animate = false) {
  const cover = byId('cover-copy');
  if (cover.hidden || !byId('letter').hidden) return;
  if (animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    cover.classList.add('opening');
    cover.inert = true;
    setTimeout(() => { cover.hidden = true; }, 650);
  } else cover.hidden = true;
  byId('letter').hidden = false;
  collect('letter');
  playSound('sfx-letter');
  slides[0].querySelector('.sheet').scrollTop = 0;
  updatePageControls();
}

byId('sound-toggle').onclick = () => toggleMusic(!musicEnabled);
byId('envelope-intro').onclick = () => openLetter(true);
toggleMusic(true);

function updatePoster() {
  poster.render({ report, persona, room: allCreatorRooms[roomIndex], favorite, preview });
}

const entrances = {
  rise: { translate: '0 34px' },
  left: { translate: '-70px 0', rotate: '-4deg' },
  right: { translate: '70px 0', rotate: '4deg' },
  stamp: { scale: '1.3', rotate: '-7deg' },
  dial: { scale: '.66', rotate: '-48deg' },
  write: { clipPath: 'inset(0 0 100% 0)' }
};

function nextBeat() {
  const pending = Array.from(slides[current].querySelectorAll('[data-beat][inert]'))
    .filter(node => !node.closest('[hidden]'));
  const first = Math.min(...pending.map(node => Number(node.dataset.beat)));
  return pending.filter(node => Number(node.dataset.beat) === first);
}

function updatePageControls() {
  const more = twin?.pending() || nextBeat().length > 0;
  slides.forEach((slide, number) => {
    const progressive = number === current && slide.matches('.chapters,.shelf,.quest,.postcard,.word,.seal-page');
    const revealed = progressive ? Array.from(slide.querySelectorAll('[data-beat]:not([inert])')) : [];
    const firstRevealPending = progressive && revealed.length === 0;
    const introOnly = progressive && revealed.length > 0 && revealed.every(node => Number(node.dataset.beat) === 1);
    slide.classList.toggle('is-curtain', firstRevealPending);
    slide.classList.toggle('is-intro', introOnly);
  });
  const next = byId('next');
  next.disabled = current === finalPage && !more;
  next.setAttribute('aria-label', more ? 'Reveal the next part' : 'Next page');
  next.classList.toggle('has-more', more);
  next.textContent = more ? '✦' : '→';
  const counter = byId('counter');
  const hint = more ? 'Tap for more' : current === finalPage ? pageNames[current] : 'Tap to turn';
  counter.textContent = (current + 1) + ' / ' + slides.length + ' · ' + hint;
}

function revealNext() {
  const group = nextBeat();
  if (!group.length) return false;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  group.forEach((node, index) => {
    node.inert = false;
    if (reduced) return;
    const effect = node.dataset.effect || 'rise';
    const end = effect === 'write' ? { clipPath: 'inset(0)' } : {};
    node.animate([{ opacity: 0, ...entrances[effect] }, { opacity: 1, ...end }], {
      duration: effect === 'write' ? 820 : 540, delay: index * 85,
      easing: 'cubic-bezier(.19,.85,.24,1)', fill: 'backwards'
    });
    node.querySelectorAll('.bar-wrap, .map-node, .room-option, .chapter-card, .badge-card, .quest-choice, .word-wheel > button, .seal-options > button').forEach((item, position) => {
      item.animate([{ opacity: 0, translate: '0 22px', scale: '.94' }, { opacity: 1, translate: '0 0', scale: '1' }],
        { duration: 420, delay: 110 + position * 95, easing: 'cubic-bezier(.2,.9,.25,1)', fill: 'backwards' });
    });
  });
  updatePageControls();
  const sheet = slides[current].querySelector('.sheet');
  if (sheet.scrollHeight > sheet.clientHeight) {
    const visible = group.filter(node => node.offsetHeight);
    const first = visible[0];
    if (first) {
      const top = first.getBoundingClientRect().top;
      const bottom = visible.at(-1).getBoundingClientRect().bottom;
      const bounds = sheet.getBoundingClientRect();
      const delta = Math.min(top - bounds.top - 8, bottom - bounds.bottom + 12);
      if (delta > 0) sheet.scrollBy({ top: delta, behavior: reduced ? 'instant' : 'smooth' });
    }
  }
  return true;
}

function showSlide(index) {
  if (!report) return;
  const previous = current;
  const requested = Math.min(finalPage, Math.max(0, index));
  current = requested;
  if (current > 0 && !collected.has('letter')) openLetter();
  if (current > roomPage && roomIndex === null) {
    current = roomPage;
    notify('Pick one illustration to continue.');
  } else if (current > identityPage && !persona) {
    current = identityPage;
    notify('Finish the three questions to reveal your portrait.');
  } else if (current === finalPage && !collected.has('seal')) {
    current = finalPage - 1;
    notify('Open your last letter to continue.');
  }
  if (current !== previous) {
    if (current === requested) byId('stamp-toast').classList.remove('show');
    playSound('sfx-page', .36);
    document.activeElement?.blur();
  }
  slides.forEach((slide, number) => {
    const active = number === current;
    slide.hidden = !active;
    slide.classList.toggle('active', active);
    if (active) {
      slide.style.setProperty('--turn', previous > current ? '-15px' : '15px');
      if (current !== previous) slide.querySelector('.sheet').scrollTop = 0;
    }
    const dot = byId('progress').children[number];
    dot.classList.toggle('active', active);
    dot.classList.toggle('visited', number < current);
    dot.setAttribute('aria-current', active ? 'step' : 'false');
  });
  twin?.visit();
  byId('previous').disabled = current === 0;
  updatePageControls();
  if (current === finalPage) {
    updatePoster();
    markYearbookViewed();
  }
}

const pageNames = ['Letter', 'Album', 'Works', 'Timeline', 'Platforms', 'Streak', 'Impact', 'Favorite', 'Room', 'Growth', 'Portrait', 'Community', 'Chapters', 'Shelf', 'Quest', 'Postcard', 'One word', 'Keepsake', 'Epilogue', 'Share card'];
slides.forEach((slide, index) => {
  const dot = element('button', 'dot');
  dot.type = 'button';
  dot.setAttribute('aria-label', 'Open page ' + (index + 1) + ', ' + pageNames[index]);
  dot.onclick = () => showSlide(index);
  byId('progress').append(dot);
});

function advance() {
  if (twin?.reveal()) return;
  if (current === 0 && !collected.has('letter')) return openLetter(true);
  if (current === finalPage - 1 && !byId('seal').hidden) return revealSeal();
  if (revealNext()) return playSound('sfx-click', .24);
  if (current < finalPage) showSlide(current + 1);
}

byId('previous').onclick = () => showSlide(current - 1);
byId('next').onclick = advance;
byId('decorate').onclick = advance;
all('[data-go]').forEach(button => { button.onclick = () => showSlide(Number(button.dataset.go)); });
document.addEventListener('keydown', event => {
  if (!report || document.querySelector('dialog[open]') || event.target.closest('input, textarea, select, [contenteditable]') || event.altKey || event.ctrlKey || event.metaKey) return;
  if (event.key === 'ArrowLeft') showSlide(current - 1);
  else if (event.key === 'ArrowRight' || (event.key === ' ' && !event.target.closest('button, a, summary'))) {
    if (!event.repeat) advance();
  }
  else return;
  event.preventDefault();
});

const stage = document.querySelector('.stage');
let pagePointerStart = null;
stage.addEventListener('pointerdown', event => {
  pagePointerStart = null;
  if (!event.isPrimary || event.button !== 0 || event.target.closest('button, a, label, textarea, input, select, details, canvas, [contenteditable]')) return;
  pagePointerStart = { id: event.pointerId, left: event.clientX, top: event.clientY };
});
stage.addEventListener('pointercancel', () => { pagePointerStart = null; });
stage.addEventListener('pointerup', event => {
  const start = pagePointerStart;
  pagePointerStart = null;
  if (!start || start.id !== event.pointerId) return;
  const delta = event.clientX - start.left;
  if (Math.hypot(delta, event.clientY - start.top) < 9 && !window.getSelection()?.toString()) {
    advance();
    return;
  }
  if (Math.abs(delta) < 54 || Math.abs(delta) < Math.abs(event.clientY - start.top) * 1.5) return;
  if (delta < 0) advance();
  else showSlide(current - 1);
});

function renderAlbum(creator, rhythm, tier) {
  const dateValue = creator.program_joined_at || creator.discord_joined_at;
  const date = dateValue && new Date(dateValue);
  const known = date && Number.isFinite(date.getTime());
  const dateText = known ? new Intl.DateTimeFormat('en', { month: 'long', day: 'numeric', year: 'numeric', timeZone: 'UTC' }).format(date) : '';
  const pages = [
    [known ? dateText.split(' ')[0] + ' ' + date.getUTCFullYear() : 'YOYO TOWN', known ? date.getUTCDate() : year, known ? (creator.program_joined_at ? 'Joined the program' : 'Joined Discord') : 'Creator Yearbook'],
    [rhythm.first ? monthName(rhythm.first.period) + ' 2026' : 'First chapter', rhythm.first?.valid_links ?? '✦', rhythm.first ? 'Approved ' + (rhythm.first.valid_links === 1 ? 'work' : 'works') : 'To be written'],
    [tier, '★', 'Your role today']
  ];
  const facts = [
    ['Hello', 'A place in town', known ? 'You joined ' + (creator.program_joined_at ? 'the Creator Program' : 'our Discord server') + ' on ' + dateText + '.' : 'This is your personal corner of our 2026 album.'],
    ['First work', 'The first chapter', rhythm.first ? monthName(rhythm.first.period) + ' was your first month on record, with ' + amount(rhythm.first.valid_links, 'approved work') + '.' : 'Your next creation could be the first page of a new chapter.'],
    ['Today', 'Your current role', 'You are a ' + tier + ' in the Yoyo Town community.']
  ];
  choices(document.querySelector('.memory-tabs'), facts, item => element('button', 'memory-tab', item[0]), (item, index) => {
    const [month, day, caption] = pages[index];
    byId('calendar-month').textContent = month;
    byId('calendar-day').textContent = day;
    byId('calendar-caption').textContent = caption;
    document.querySelector('.calendar-card').dataset.page = String(index);
    byId('memory-title').textContent = item[1];
    byId('memory-copy').textContent = item[2];
  });
}

function shuffle(items) {
  const result = [...items];
  for (let index = result.length - 1; index > 0; index--) {
    const other = Math.floor(Math.random() * (index + 1));
    [result[index], result[other]] = [result[other], result[index]];
  }
  return result;
}

function setupMonthGuess(months) {
  const active = months.filter(month => month.valid_links > 0);
  const unique = active.filter(month => active.filter(other => other.valid_links === month.valid_links).length === 1);
  if (active.length < 2 || !unique.length) return;
  const answer = shuffle(unique)[0];
  const alternatives = shuffle(active.filter(month => month !== answer)).slice(0, 2);
  byId('month-guess').hidden = false;
  byId('guess-question').textContent = 'Which month had ' + amount(answer.valid_links, 'approved work') + '?';
  for (const month of shuffle([answer, ...alternatives])) {
    const choice = element('button', '', monthName(month.period, 'short'));
    choice.type = 'button';
    choice.onclick = () => {
      const correct = answer === month;
      const result = byId('guess-result');
      result.textContent = (correct ? 'You remembered! ' : 'It was ') + monthName(answer.period) + ' ✦';
      result.hidden = false;
      revealNext();
      byId('month-chart').children[months.indexOf(answer)].click();
      playSound(correct ? 'sfx-reward' : 'sfx-click');
    };
    byId('guess-options').append(choice);
  }
  byId('skip-guess').onclick = advance;
}

function renderTimeline(months, rhythm) {
  const peak = rhythm.peaks[0];
  byId('peak-label').textContent = !peak ? 'Your next chapter' : rhythm.peaks.length > 1 ? 'Joint busiest months' : 'Your busiest month';
  byId('peak-month').textContent = peak ? rhythm.peaks.map(month => monthName(month.period, rhythm.peaks.length > 1 ? 'short' : 'long')).join(' · ') : 'A new start';
  byId('peak-summary').textContent = !peak ? 'Every collection begins with a first work.' : rhythm.peaks.length > 1 ? amount(peak.valid_links, 'approved work') + ' in each month' : monthFacts(peak);
  if (!months.length) {
    byId('month-hint').textContent = 'There are no monthly records to display yet.';
    byId('month-chart').parentElement.hidden = true;
    return;
  }
  choices(byId('month-chart'), months, month => {
    const button = element('button', 'bar-wrap' + (month.valid_links ? '' : ' empty'));
    const bar = element('i', 'bar');
    bar.style.setProperty('--height', Math.round(month.valid_links / (peak?.valid_links || 1) * 70) + '%');
    button.setAttribute('aria-label', monthName(month.period) + ' · ' + monthFacts(month));
    button.append(element('strong', '', month.valid_links), bar, element('span', '', monthName(month.period, 'short')));
    return button;
  }, month => {
    byId('month-story').replaceChildren(element('b', '', monthName(month.period)), element('span', '', monthFacts(month)));
  }, peak ? months.indexOf(peak) : 0);
  setupMonthGuess(months);
}

function renderPlatforms(platforms) {
  byId('platform-heading').textContent = platforms.length ? amount(platforms.length, 'stop') + ' on the map.' : 'A place to start.';
  byId('platform-intro').textContent = platforms.length ? 'Tap a stop to revisit your work.' : 'Your platform map will begin with your first confirmed post.';
  byId('platform-copy').hidden = !platforms.length;
  const map = byId('platform-map');
  map.style.setProperty('--stations', platforms.length);
  choices(map, platforms, platform => {
    const button = element('button', 'map-node');
    button.append(element('span', '', platform.name), element('b', '', format(platform.works)));
    return button;
  }, platform => {
    const since = monthName(platform.first_period);
    byId('platform-copy').textContent = amount(platform.works, 'approved work') + ' on ' + platform.name + (since ? ' · First recorded in ' + since : '') + '.';
  });
  if (platforms.length < 2) return;
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  path.setAttribute('viewBox', '0 0 100 100');
  path.setAttribute('preserveAspectRatio', 'none');
  path.setAttribute('aria-hidden', 'true');
  const route = document.createElementNS(path.namespaceURI, 'path');
  const step = 100 / platforms.length;
  route.setAttribute('d', platforms.map((platform, index) => {
    if (!index) return 'M 24 ' + step / 2;
    const cx = index % 2 ? 76 : 24;
    return ' C ' + (100 - cx) + ' ' + step * index + ' ' + cx + ' ' + step * index + ' ' + cx + ' ' + step * (index + .5);
  }).join(''));
  path.append(route, route.cloneNode());
  map.append(path);
}

byId('bloom').onclick = event => {
  const flowers = event.currentTarget;
  const open = flowers.getAttribute('aria-pressed') !== 'true';
  flowers.setAttribute('aria-pressed', String(open));
  flowers.querySelector('.play-tag').textContent = open ? 'Call them back' : 'Tap the flowers';
  if (open) revealNext();
  playSound(open ? 'sfx-reward' : 'sfx-click');
};

function renderClock(months, rhythm) {
  byId('habit-heading').textContent = rhythm.active > 1 ? 'Your year in lights.' : 'A rhythm of your own.';
  const clock = byId('light-clock');
  const hint = clock.querySelector('.clock-hint');
  const copy = byId('habit-copy');
  const initial = rhythm.active ? 'Each star marks a month with approved work.' : 'A month lights up with its first approved work.';
  copy.textContent = initial;
  clock.onclick = () => {
    const on = clock.getAttribute('aria-pressed') !== 'true';
    clock.setAttribute('aria-pressed', String(on));
    hint.textContent = on ? 'Tap to dim' : 'Tap to light';
    copy.textContent = !on ? initial : rhythm.active ? 'Each number shows approved works that month.' : 'Your clock is ready for its first star.';
    if (on) revealNext();
    playSound(on ? 'sfx-reward' : 'sfx-click');
  };
  byId('streak-line').hidden = rhythm.longest === 0;
  byId('streak').textContent = amount(rhythm.longest, 'month');
  const counts = new Map(months.map(month => [month.period, month.valid_links]));
  byId('clock-dial').replaceChildren(...Array.from({ length: 12 }, (_, index) => {
    const period = year + '-' + String(index + 1).padStart(2, '0');
    const count = counts.get(period);
    const angle = index * Math.PI / 6;
    const mark = element('span', count > 0 ? 'lit' : '', monthName(period, 'short'));
    if (count > 0) mark.dataset.works = format(count);
    mark.setAttribute('aria-label', monthName(period) + (count > 0 ? ', ' + amount(count, 'approved work') : ''));
    mark.style.left = 50 + Math.sin(angle) * 40 + '%';
    mark.style.top = 50 - Math.cos(angle) * 40 + '%';
    mark.style.setProperty('--index', index);
    return mark;
  }));
}

function renderImpact(data) {
  const totals = data.totals;
  const cards = [];
  if (data.data_quality?.safe_for_performance_modules !== false) {
    for (const [name, metric] of [['Video views', totals.views], ['Visible interactions', totals.engagement]]) {
      const summary = visibleMetric(metric);
      if (!summary) continue;
      cards.push([name, summary.value, summary.covered_posts + ' of ' + amount(summary.eligible_posts, 'eligible work') + ' verified']);
    }
  }
  const performance = cards.length > 0;
  byId('impact-heading').textContent = performance ? 'Beyond the screen.' : 'Your work, in numbers.';
  byId('impact-intro').textContent = performance ? 'Only verified data is included.' : 'Based on your creator records.';
  if (!performance) {
    cards.push(['Approved works', totals.valid_links, amount(totals.submitted_links, 'link') + ' submitted']);
    if (totals.content_raw_points != null) cards.push(['Raw content points', totals.content_raw_points, 'Before monthly caps']);
  }
  if (totals.points != null) cards.push(['Content points', totals.points, 'After monthly caps']);
  byId('impact-grid').replaceChildren(...cards.map(([label, value, note], index) => {
    const card = element('div', 'impact-card');
    card.dataset.beat = index ? '2' : '1';
    card.dataset.effect = index ? 'right' : 'stamp';
    card.append(element('b', '', new Intl.NumberFormat('en', { notation: value >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value)), element('strong', '', label), element('small', '', note));
    return card;
  }));
  byId('impact-note').textContent = totals.points == null ? 'Some monthly scores are missing. We left the points total out.' : 'Content points exclude bonuses. Your available balance is shown in the portal.';
}

const shareCaptionTemplates = [];
let captionRoll = 0;
function renderShareCaption(name, totals, rhythm, platforms) {
  const works = format(totals.valid_links);
  const months = format(rhythm.active);
  const usedPlatforms = format(platforms.length);
  const points = totals.points != null ? format(totals.points) : null;
  shareCaptionTemplates.length = 0;
  shareCaptionTemplates.push(
    'I opened my 2026 Creator Yearbook and found ' + works + ' approved works across ' + usedPlatforms + ' platforms. Thank you Yoyo Town for a year of making. ♡ #MyLeisureTime',
    works + ' approved works and ' + months + ' active months. My 2026 in Yoyo Town, in one little book. ✦ #MyLeisureTime',
    'Roll call: ' + works + ' works, ' + months + ' months, one very full year in Yoyo Town. #MyLeisureTime',
    points != null ? 'My 2026 in Yoyo Town: ' + works + ' works, ' + points + ' content points. #MyLeisureTime' : 'My 2026 in Yoyo Town: ' + works + ' approved works. #MyLeisureTime',
    months + ' months of creating with the kindest little town. Here is my 2026 Creator Yearbook. ♡ #MyLeisureTime'
  );
  captionRoll = 0;
  byId('share-caption').textContent = shareCaptionTemplates[0];
}

byId('roll-caption').onclick = () => {
  if (!shareCaptionTemplates.length) return;
  captionRoll = (captionRoll + 1) % shareCaptionTemplates.length;
  byId('share-caption').textContent = shareCaptionTemplates[captionRoll];
  playSound('sfx-click', .24);
};

byId('copy-caption').onclick = async () => {
  try {
    await navigator.clipboard.writeText(byId('share-caption').textContent);
    byId('copy-caption').textContent = 'Copied';
    playSound('sfx-stamp');
    setTimeout(() => { byId('copy-caption').textContent = 'Copy caption'; }, 1600);
  } catch {}
};

function setupPairs() {
  const grid = byId('pair-grid');
  const score = byId('pair-score');
  const stickers = ['Flower', 'Ribbon', 'Star'];
  let turnTimer;
  function deal() {
    clearTimeout(turnTimer);
    turnTimer = null;
    let first;
    let pairs = 0;
    let turns = 0;
    grid.replaceChildren();
    score.textContent = 'Flip two cards at a time. Find all 3 pairs!';
    byId('shuffle-pairs').textContent = 'Shuffle';
    for (const sticker of shuffle([...stickers, ...stickers])) {
      const card = element('button', 'pair-card');
      card.type = 'button';
      card.dataset.sticker = sticker;
      const label = 'Card ' + (grid.childElementCount + 1);
      card.setAttribute('aria-label', label);
      card.onclick = () => {
        if (turnTimer || card.disabled || card === first) return;
        card.classList.add('face-up');
        card.setAttribute('aria-label', label + ', ' + sticker);
        playSound('sfx-click');
        if (!first) {
          first = card;
          return;
        }
        turns++;
        if (first.dataset.sticker === sticker) {
          first.disabled = card.disabled = true;
          pairs++;
          first = null;
          playSound(pairs === 3 ? 'sfx-reward' : 'sfx-stamp');
          if (pairs === 3) byId('shuffle-pairs').textContent = 'Play again';
        } else {
          turnTimer = setTimeout(() => {
            for (const tile of [first, card]) {
              tile.classList.remove('face-up');
              tile.setAttribute('aria-label', tile.getAttribute('aria-label').split(',')[0]);
            }
            first = null;
            turnTimer = null;
          }, 800);
        }
        score.textContent = pairs === 3 ? 'All three in ' + amount(turns, 'turn') + '! ♡' : pairs + ' / 3 pairs · ' + amount(turns, 'turn');
      };
      grid.append(card);
    }
  }
  byId('shuffle-pairs').onclick = deal;
  byId('pick-memory').onclick = advance;
  deal();
}

function renderFavorites(data, rhythm, savedFavorite) {
  const options = [];
  if (rhythm.first) {
    const month = monthName(rhythm.first.period);
    options.push(['My first chapter', 'First chapter · ' + month, monthFacts(rhythm.first),
      'Your first page takes you back to ' + month + '. Think of the moment you decided your work was ready to share.']);
  }
  if (rhythm.longest > 1) {
    const streak = amount(rhythm.longest, 'month') + ' in a row';
    options.push(['My creative streak', streak, 'You kept creating through ' + amount(rhythm.longest, 'consecutive month') + '.',
      'You made time to create for ' + streak + '. That’s a lot of little moments when you chose to come back and make something.']);
  }
  for (const platform of data.platforms.slice(0, 3)) {
    options.push([platform.name, 'Creating on ' + platform.name, amount(platform.works, 'approved work') + ' on ' + platform.name + '.',
      'Think of a post you shared on ' + platform.name + ' this year. What’s one detail you still love about it?']);
  }
  if (!options.length) {
    options.push(['A new start', 'Joining the town', 'Every creator starts somewhere.', 'Your first memory is finding a place of your own in Yoyo Town.'],
      ['Looking ahead', 'A new idea', 'The next page is yours to write.', 'Even a sketch or a color you saved can be the start of your next idea.']);
  }
  choices(document.querySelector('.favorite-options'), options, item => element('button', 'favorite-option', item[0]), (item, index) => {
    favorite = item[1];
    byId('closing-memory').textContent = item[3];
    document.querySelector('.keepsake').dataset.photo = String(index);
    byId('favorite-note').replaceChildren(element('b', '', item[1]), element('span', '', item[2]));
  }, Math.max(0, options.findIndex(item => item[1] === savedFavorite)));
}

function renderGrowth(rhythm) {
  const peak = rhythm.peaks[0];
  const compare = rhythm.active > 1 && peak !== rhythm.first;
  byId('growth-heading').textContent = compare ? 'From ' + monthName(rhythm.first.period) + ' to ' + monthName(peak.period) + '.' : rhythm.active > 1 ? 'You kept coming back.' : 'Every story starts somewhere.';
  byId('growth-copy').textContent = compare ? 'You shared ' + amount(peak.valid_links - rhythm.first.valid_links, 'more approved work') + ' in ' + monthName(peak.period) + ' than in your first recorded month.' : rhythm.active > 1 ? 'Your first month was one of your busiest. Here’s where the year took you.' : peak ? 'Your first recorded month was ' + monthName(peak.period) + '.' : 'Think of one idea you’d like to try in 2027. You can add it to your share card.';
  const months = compare ? [rhythm.first, peak] : [...new Set([rhythm.first, rhythm.last])].filter(Boolean);
  byId('growth-grid').hidden = !months.length;
  byId('growth-grid').replaceChildren(...months.map((month, index) => {
    const box = element('div');
    box.dataset.beat = String(index + 1);
    box.dataset.effect = index ? 'right' : 'left';
    box.append(element('small', '', month === rhythm.first ? 'First month' : compare ? 'Peak month' : 'Last month'), element('b', '', monthName(month.period, 'short')), element('span', '', amount(month.valid_links, 'work')));
    return box;
  }));
  byId('growth-note').textContent = months.length > 1 ? 'Based on approved works in the months shown.' : '';
  const plane = byId('fly-plane');
  const flight = plane.closest('.flight');
  flight.classList.toggle('two-months', months.length === 2);
  byId('paper-plane').style.offsetPath = 'path("' + byId('air-route').getAttribute('d') + '")';
  plane.onclick = () => {
    flight.classList.remove('flown');
    void flight.offsetWidth;
    flight.classList.add('flown');
    plane.querySelector('.play-tag').textContent = 'Fly again';
    playSound('sfx-letter');
  };
}

function renderChapters(rhythm) {
  const first = rhythm.first;
  const peak = rhythm.peaks[0];
  const last = rhythm.last;
  const chapters = [
    { label: 'The beginning', title: first ? monthName(first.period) : 'A blank page', copy: first ? 'Your year started with ' + amount(first.valid_links, 'approved work') + '. Every later page grew from this first step.' : 'Every creator gets a first page. Yours is still waiting to be written.', accent: 'mint' },
    { label: 'The turning point', title: peak ? monthName(peak.period) : 'The turning point', copy: peak ? 'This was your busiest chapter with ' + amount(peak.valid_links, 'approved work') + '. Something clicked here.' : 'The turning point can be a new idea, a new format, or simply coming back again.', accent: 'gold' },
    { label: 'The latest page', title: last ? monthName(last.period) : 'To be continued', copy: last ? 'Your latest recorded chapter holds ' + amount(last.valid_links, 'approved work') + '. The story is still moving.' : 'Your next chapter is waiting for a little spark.', accent: 'rose' }
  ];
  const path = byId('chapter-path');
  const detail = chapter => {
    byId('chapter-detail-label').textContent = chapter.label;
    byId('chapter-detail-title').textContent = chapter.title;
    byId('chapter-detail-copy').textContent = chapter.copy;
  };
  path.replaceChildren(...chapters.map((chapter, index) => {
    const button = element('button', 'chapter-card ' + chapter.accent);
    button.type = 'button';
    button.dataset.beat = String(index + 2);
    button.dataset.effect = ['left', 'stamp', 'right'][index];
    button.setAttribute('aria-pressed', String(index === 0));
    button.append(element('small', '', chapter.label), element('b', '', chapter.title), element('span', '', String(index + 1).padStart(2, '0')));
    button.onclick = () => {
      all('.chapter-card').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      detail(chapter);
      revealNext();
      playSound('sfx-click', .3);
    };
    return button;
  }));
  detail(chapters[0]);
}

function renderBadges(data, rhythm) {
  const totals = data.totals;
  const platformCount = data.platforms.length;
  const badges = [
    [totals.valid_links > 0, 'FIRST PAGE', 'You turned an idea into a shared work.', '✦'],
    [rhythm.active >= 3, 'KEPT COMING BACK', rhythm.active ? 'You showed up across ' + amount(rhythm.active, 'active month') + '.' : 'Your next return can start a new chapter.', '↻'],
    [platformCount >= 3, 'PLATFORM EXPLORER', 'You carried your work across ' + amount(platformCount, 'platform') + '.', '↗'],
    [rhythm.peaks.length > 0 && rhythm.peaks[0].valid_links >= 10, 'BIG CHAPTER', rhythm.peaks.length ? monthName(rhythm.peaks[0].period) + ' became your busiest month.' : 'A big chapter is waiting for you.', '★'],
    [data.community?.active_creator_count > 0, 'TOWN RESIDENT', 'You are one small light in a much bigger creative town.', '⌂']
  ];
  const shelf = byId('badge-shelf');
  shelf.replaceChildren(...badges.map(([earned, title, copy, mark], index) => {
    const button = element('button', 'badge-card' + (earned ? ' earned' : ' locked'));
    button.type = 'button';
    button.dataset.beat = String(index + 3);
    button.dataset.effect = 'stamp';
    button.setAttribute('aria-pressed', 'false');
    button.append(element('b', '', mark), element('strong', '', title), element('small', '', earned ? 'UNLOCKED' : 'WAITING FOR THE NEXT PAGE'));
    button.onclick = () => {
      all('.badge-card').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      byId('badge-note-title').textContent = title;
      byId('badge-note-copy').textContent = earned ? copy : 'This badge is still a nice promise. Keep creating and it may be yours next year.';
      revealNext();
      playSound(earned ? 'sfx-reward' : 'sfx-click');
    };
    return button;
  }));
  byId('badge-note-title').textContent = badges[0][1];
  byId('badge-note-copy').textContent = badges[0][2];
}

function setupQuest(personalityData, rhythm) {
  const family = personalityData.suggested_family || 'story';
  const quests = family === 'builder'
    ? [['Make a little world', 'Build one detail so carefully that someone else wants to stay there.'], ['Try the strange idea', 'Give one unusual format a proper chance.'], ['Keep the collection growing', 'Return to the work that still has more to say.']]
    : family === 'community'
      ? [['Invite someone in', 'Make one piece that gives another creator a place to begin.'], ['Start a conversation', 'Share a work that makes people want to answer back.'], ['Find your familiar corner', 'Choose one platform and make it feel unmistakably yours.']]
      : [['Tell the next story', 'Turn one small moment into a scene people remember.'], ['Change the rhythm', 'Try a new pace, format, or mood just to see what happens.'], ['Keep one thread', 'Follow the idea that keeps returning to you.']];
  const options = byId('quest-options');
  options.replaceChildren(...quests.map(([title, copy], index) => {
    const button = element('button', 'quest-choice');
    button.type = 'button';
    button.dataset.beat = String(index + 2);
    button.dataset.effect = ['left', 'stamp', 'right'][index];
    button.setAttribute('aria-pressed', 'false');
    button.append(
      element('b', 'quest-mark', ['✦', '↗', '♡'][index]),
      element('small', '', 'QUEST ' + String(index + 1).padStart(2, '0')),
      element('strong', '', title),
      element('span', '', copy)
    );
    button.onclick = () => {
      all('.quest-choice').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      byId('quest-title').textContent = title;
      byId('quest-copy').textContent = copy + (rhythm.active > 1 ? ' You already know how to come back.' : ' Your first page can start here.');
      revealNext();
      playSound('sfx-reward');
    };
    return button;
  }));
  byId('quest-title').textContent = quests[0][0];
  byId('quest-copy').textContent = quests[0][1];
}

function setupPostcard(letter) {
  const button = byId('send-postcard');
  const field = byId('postcard-message');
  const status = byId('postcard-status');
  const action = byId('postcard-action');
  const demo = preview || location.protocol === 'file:';
  let busy = false;
  let delivered = false;
  if (projectKey !== 'mlt-global' && !demo) {
    field.readOnly = true;
    status.textContent = 'Letters are unavailable for this project.';
    action.textContent = 'Unavailable';
    return;
  }
  if (demo) {
    status.textContent = 'Preview only. Nothing will be sent.';
    action.textContent = 'Try sending';
  }
  function update() {
    byId('postcard-count').textContent = field.value.length + ' / 500';
    field.readOnly = busy || delivered;
    button.disabled = busy || delivered || !/[^\s\u200b-\u200f\u2060\ufeff]/u.test(field.value);
  }
  function receipt(original) {
    delivered = true;
    field.value = original;
    field.scrollTop = 0;
    button.setAttribute('aria-pressed', 'true');
    action.textContent = demo ? 'Preview only' : 'Letter sent';
    byId('postcard-copy').textContent = demo ? 'This is a preview. Your letter stays on this page.' : 'Your letter reached the team. Thank you for writing to us!';
    status.textContent = demo ? 'No letter was sent.' : 'Delivered privately';
    byId('postcard-reply').hidden = false;
    update();
  }
  field.oninput = update;
  if (letter) receipt(letter);
  else update();
  button.onclick = async () => {
    if (button.disabled || busy || delivered) return;
    const message = field.value.trim();
    busy = true;
    update();
    action.textContent = 'Sending…';
    status.textContent = '';
    try {
      const result = demo ? { sent: true, message } : await creatorRequest('send_yearbook_letter', message);
      if (!result.sent || !result.message) throw new Error('Not confirmed');
      receipt(result.message);
      if (result.message !== message) status.textContent = 'Already delivered. Showing your original letter.';
      if (!button.closest('.slide').hidden) playSound('sfx-reward');
    } catch {
      status.textContent = 'Delivery unconfirmed. Check your login and try again.';
      action.textContent = 'Retry sending';
    } finally {
      busy = false;
      update();
    }
  };
}

function setupWord(rhythm, platforms) {
  const copies = {
    MADE: 'You gave ideas a shape and let them become real.',
    RETURNED: rhythm.active > 1 ? 'You found your way back across ' + amount(rhythm.active, 'active month') + '.' : 'Every return counts, even when the year starts quietly.',
    SHARED: platforms.length > 1 ? 'Your work travelled across ' + amount(platforms.length, 'platform') + ' and found more than one audience.' : 'You put a piece of your world somewhere other people could find it.'
  };
  const first = byId('word-wheel').querySelector('button[data-word="MADE"]');
  byId('word-result').textContent = 'MADE';
  byId('word-copy').textContent = copies.MADE;
  first?.setAttribute('aria-pressed', 'true');
  all('#word-wheel button').forEach(button => {
    button.onclick = () => {
      all('#word-wheel button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const word = button.dataset.word;
      byId('word-result').textContent = word;
      byId('word-copy').textContent = copies[word];
      revealNext();
      playSound('sfx-reward');
    };
  });
}

function setupKeepsake() {
  const copies = { star: 'A year with a little more glow.', flower: 'A year made from small details.', letter: 'A year worth keeping close.' };
  all('#seal-options button').forEach(button => {
    button.onclick = () => {
      all('#seal-options button').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
      const seal = button.dataset.seal;
      byId('seal-result-mark').textContent = seal === 'star' ? '✦' : seal === 'flower' ? '✿' : '✉';
      byId('seal-result-copy').textContent = copies[seal];
      revealNext();
      playSound('sfx-stamp');
    };
  });
  byId('seal-continue').onclick = advance;
}

function hydrateReport({ yearbook_letter, ...data }) {
  if (data.year !== year || !data.creator || !data.totals || !Array.isArray(data.months) || !Array.isArray(data.platforms)) throw new Error('We couldn’t verify this yearbook. Please reopen it from your portal.');
  report = data;
  if (projectKey === 'mlt-global') twin = initTwin(data.creative_twin, notify, updatePageControls);
  const { creator, totals, months, platforms } = report;
  const rhythm = timeline(months);
  personality = creatorPersonality(months, platforms, data.personality_signals);
  const name = creator.display_name || 'Creator';
  const tier = ({ gold: 'Gold Creator', platinum: 'Platinum Creator', certified: 'Certified Creator' })[creator.tier] || 'Creator';
  bind('name', name);
  bind('works', format(totals.valid_links));
  bind('active-months', rhythm.active);
  bind('tier', tier);
  byId('letter-months').textContent = rhythm.active ? amount(rhythm.active, 'active month') : 'Yoyo Town';
  for (const avatar of all('.creator-avatar')) {
    avatar.onerror = () => { avatar.onerror = null; avatar.src = snail; };
    avatar.src = creator.discord_avatar_url || snail;
  }
  byId('letter-story').textContent = rhythm.first
    ? 'Your 2026 scrapbook opens in ' + monthName(rhythm.first.period) + '. Can you picture the first thing you shared that month?'
    : 'Your first page is wide open. What would you like to create in Yoyo Town?';
  byId('work-title').textContent = totals.valid_links === 1 ? 'approved work' : 'approved works';
  byId('work-summary').textContent = amount(totals.submitted_links, 'unique link') + ' submitted in the months on record.' + (totals.unresolved_links ? ' ' + format(totals.unresolved_links) + ' still awaiting confirmation.' : '');
  renderShareCaption(name, totals, rhythm, platforms);
  renderClock(months, rhythm);
  const count = data.community?.active_creator_count;
  byId('community-copy').textContent = count > 0 ? 'You’re one of ' + amount(count, 'active creator') + ' who call Yoyo Town home.' : 'Our town is made of little moments shared by creators like you.';
  byId('community-note').textContent = 'Tap your window to light up the town.';
  renderAlbum(creator, rhythm, tier);
  renderTimeline(months, rhythm);
  renderPlatforms(platforms);
  if (projectKey === 'mlt-global') initOrbit(data, notify);
  renderImpact(data);
  renderGrowth(rhythm);
  renderChapters(rhythm);
  renderBadges(data, rhythm);
  setupQuest(personality, rhythm);
  setupPostcard(yearbook_letter);
  setupWord(rhythm, platforms);
  setupKeepsake();
  buildRoomAtlas();
  all('[data-beat]').forEach(node => { node.inert = true; });
  storageKey = !preview && data.yearbook_key ? 'yearbook:' + projectKey + ':' + year + ':' + data.yearbook_key : '';
  const previous = readProgress();
  renderFavorites(data, rhythm, previous?.favorite);
  setupPairs();
  if (previous) {
    restoreProgress(previous);
    byId('revisit').hidden = false;
    byId('revisit').onclick = () => {
      document.querySelector('.finale-copy').inert = false;
      showSlide(finalPage);
    };
  }
  byId('report-gate').hidden = true;
  document.querySelector('.app').hidden = false;
  setTimeout(preloadArt, 400);
  if (preview && params.has('room')) chooseFavoriteRoom(Number(params.get('room')));
  if (preview) {
    byId('preview-cards').hidden = false;
    byId('preview-cards').onclick = previewCards;
  }
  if (preview && params.has('spread')) {
    const page = Math.min(slides.length, Math.max(1, Number.parseInt(params.get('spread'), 10) || 1));
    if (page > 1) openLetter();
    if (page > 2) collect('album');
    if (page > roomPage + 1) chooseFavoriteRoom(3);
    if (page > identityPage + 1) {
      answers = [1, 1, 1];
      finishPersonaQuiz();
    }
    if (page === slides.length) revealSeal();
    return showSlide(page - 1);
  }
  if (preview && params.get('sample') === 'card') previewCards();
  else showSlide(preview ? (Number.parseInt(params.get('page'), 10) || 1) - 1 : 0);
}

function previewCards() {
  if (preview) {
    document.querySelector('.finale-copy').inert = false;
    openLetter();
    chooseFavoriteRoom(3);
    answers = [1, 1, 1];
    finishPersonaQuiz();
    revealSeal();
    showSlide(finalPage);
  }
}

function buildRoomAtlas() {
  const atlas = byId('room-atlas');
  allCreatorRooms.forEach((room, index) => {
    const button = element('button', 'room-option');
    button.type = 'button';
    button.dataset.roomIndex = String(index);
    button.setAttribute('aria-pressed', 'false');
    const image = element('img');
    image.alt = '';
    image.loading = 'lazy';
    image.src = room.image;
    button.append(image, element('span', '', room.name));
    button.onclick = () => chooseFavoriteRoom(index);
    atlas.append(button);
  });
}

function chooseFavoriteRoom(index) {
  const room = allCreatorRooms[index];
  if (!room) return;
  roomIndex = index;
  for (const surface of [byId('room-preview'), document.querySelector('.persona-portrait')]) {
    surface.style.setProperty('--art', 'url("' + new URL(room.image, location.href).href + '")');
    surface.style.setProperty('--portrait-art', 'url("' + new URL(room.mobileImage, location.href).href + '")');
    surface.style.setProperty('--focus', 'center');
  }
  byId('room-atlas-caption').textContent = room.name;
  byId('room-atlas-caption').hidden = false;
  byId('room-result-label').textContent = room.name;
  byId('closing-letter').textContent = 'Imagine framing that memory and finding just the right spot for it in ' + room.name + '.';
  byId('room-game-copy').textContent = room.copy;
  byId('room-atlas').hidden = true;
  byId('room-change-button').hidden = false;
  all('.room-option').forEach((button, position) => button.setAttribute('aria-pressed', String(position === index)));
  slides[roomPage].querySelector('.sheet').scrollTop = 0;
  collect('room');
  if (answers.length === 3) finishPersonaQuiz();
  else renderQuestion();
}

byId('room-change-button').onclick = () => {
  byId('room-atlas').hidden = false;
  byId('room-change-button').hidden = true;
  byId('room-game-copy').textContent = 'Pick a different room or keep your current one.';
};

function renderQuestion() {
  const question = personality.questions[answers.length];
  const signals = byId('signal-board');
  signals.hidden = !personality.evidence.length;
  if (!signals.hidden) {
    signals.replaceChildren(...[['builder', 'World'], ['story', 'Story'], ['community', 'People']].map(([type, label]) => {
      const row = element('div');
      const track = element('span');
      const value = Math.max(0, Math.min(2, personality.base_scores[type]));
      track.style.setProperty('--signal', Math.round(value * 50) + '%');
      row.append(element('b', '', label), track);
      return row;
    }));
  }
  byId('persona-quiz').hidden = false;
  byId('persona-result').hidden = true;
  byId('undo-answer').hidden = !answers.length;
  byId('quiz-progress').replaceChildren(...personality.questions.map((item, number) => element('span', number <= answers.length ? 'active' : '')));
  byId('quiz-kicker').textContent = (answers.length + 1) + ' / 3 · ' + question.kicker;
  byId('quiz-question').textContent = question.question;
  all('.quiz-option').forEach((button, index) => {
    button.dataset.letter = ['A', 'B', 'C'][index];
    button.textContent = question.answers[index].label;
    button.onclick = () => {
      if (answers.length >= 3) return;
      answers.push(index);
      playSound('sfx-click', .3);
      if (answers.length === 3) finishPersonaQuiz();
      else renderQuestion();
    };
  });
}

function finishPersonaQuiz() {
  persona = resolvePersona(personality, roomIndex, answers);
  if (!persona) return;
  byId('persona-quiz').hidden = true;
  byId('persona-result').hidden = false;
  byId('persona-name').textContent = persona.profile.name;
  byId('keepsake-title').textContent = persona.profile.name;
  byId('persona-description').textContent = persona.profile.description;
  byId('persona-tags').replaceChildren(...persona.profile.tags.map(tag => element('span', '', tag)));
  const evidence = {
    consistency_signal: 'your active months',
    cross_platform_signal: 'the platforms you explored',
    video_reach_signal: 'verified video views',
    community_discussion_signal: 'verified discussions',
    visual_save_signal: 'verified saves'
  };
  const signals = personality.evidence.map(key => evidence[key]);
  const room = allCreatorRooms[roomIndex].name;
  byId('persona-evidence').textContent = signals.length
    ? 'Your 2026 data, favorite room, and three answers shaped this result. We used ' + new Intl.ListFormat('en').format(signals) + '.'
    : 'Your choice of ' + room + ' and your three answers shaped this portrait. We used only your choices.';
  slides[identityPage].querySelector('.sheet').scrollTop = 0;
  collect('portrait');
  updatePageControls();
}

byId('undo-answer').onclick = () => { answers.pop(); renderQuestion(); };
byId('restart-quiz').onclick = () => {
  answers = [];
  persona = null;
  all('#persona-result [data-beat]').forEach(node => { node.inert = true; });
  renderQuestion();
  updatePageControls();
  slides[identityPage].querySelector('.sheet').scrollTop = 0;
};

function launchFireworks() {
  const sky = document.querySelector('.community .sheet');
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    sky.classList.toggle('starry');
    return;
  }
  sky.querySelectorAll('.starburst').forEach(burst => burst.remove());
  for (const [index, color] of ['#ffdd67', '#ff98ba', '#a6fff4'].entries()) {
    const burst = element('div', 'starburst');
    burst.setAttribute('aria-hidden', 'true');
    burst.style.color = color;
    burst.style.left = (15 + index * 34 + Math.random() * 6) + '%';
    burst.style.top = (index === 1 ? 12 : 35) + '%';
    sky.append(burst);
    for (let ray = 0; ray < 14; ray++) {
      const spark = element('span', '', ray % 2 ? '✦' : '•');
      burst.append(spark);
      const angle = ray * Math.PI / 7;
      const radius = (ray % 2 ? 1 : .66) * Math.min(125, sky.clientWidth * .22);
      const offset = Math.cos(angle) * radius + 'px ' + Math.sin(angle) * radius + 'px';
      const animation = spark.animate([
        { opacity: 0, translate: '0 50px' },
        { opacity: 1, translate: '0 0', offset: .15 },
        { opacity: 1, translate: offset, offset: .7 },
        { opacity: 0, translate: offset, transform: 'translateY(22px) scale(.4)' }
      ], { duration: 1350, delay: index * 320, fill: 'both', easing: 'ease-out' });
      if (!ray) animation.onfinish = () => burst.remove();
    }
  }
}

byId('launch-stars').onclick = () => {
  launchFireworks();
  playSound('sfx-reward');
};

byId('light-town').onclick = event => {
  const windows = event.currentTarget;
  const lit = windows.getAttribute('aria-pressed') !== 'true';
  windows.setAttribute('aria-pressed', String(lit));
  windows.setAttribute('aria-label', lit ? 'Turn the window lights down' : 'Light up the windows');
  byId('community-note').textContent = lit ? 'A little brighter because you’re here.' : 'Tap your window to light up the town.';
  byId('launch-stars').hidden = !lit;
  if (lit) launchFireworks();
  else {
    document.querySelector('.community .sheet').classList.remove('starry');
    all('.starburst').forEach(burst => burst.remove());
  }
  playSound(lit ? 'sfx-reward' : 'sfx-click');
};

function revealSeal() {
  if (!persona) return;
  byId('seal').hidden = true;
  document.querySelector('.reveal-content').hidden = false;
  collect('seal');
  updatePageControls();
  playSound('sfx-reward');
  slides[finalPage - 1].querySelector('.sheet').scrollTop = 0;
}

document.querySelector('.reveal-trigger').onclick = revealSeal;
byId('replay-letter').onclick = () => {
  byId('seal').hidden = false;
  document.querySelector('.reveal-content').hidden = true;
  all('.reveal-content [data-beat]').forEach(node => { node.inert = true; });
  updatePageControls();
};

function readProgress() {
  if (!storageKey) return null;
  try {
    const value = JSON.parse(localStorage.getItem(storageKey));
    if (value && Array.isArray(value.answers) && resolvePersona(personality, value.roomIndex, value.answers)) return value;
  } catch {}
  return null;
}

function restoreProgress(value) {
  byId('data-toggle').checked = value.showStats !== false;
  byId('identity-toggle').checked = value.showIdentity !== false;
  chooseFavoriteRoom(value.roomIndex);
  answers = value.answers;
  finishPersonaQuiz();
  revealSeal();
  if (value.explored) collected.add('album');
  updateStamps();
  byId('stamp-toast').classList.remove('show');
}

function rememberChoices() {
  if (!storageKey || !persona) return;
  const choices = {
    roomIndex, answers, favorite, explored: collected.has('album'),
    showStats: byId('data-toggle').checked, showIdentity: byId('identity-toggle').checked
  };
  try { localStorage.setItem(storageKey, JSON.stringify(choices)); } catch {}
}

for (const control of ['data-toggle', 'identity-toggle']) byId(control).addEventListener('change', rememberChoices);

async function creatorRequest(action, message) {
  let session = JSON.parse(localStorage.getItem('koc_auth_session') || 'null');
  if (!session?.access_token) throw new Error('Please log in to the Creator Portal to open your yearbook.');
  if (Number(session.expires_at || 0) * 1000 - Date.now() <= 60000) {
    const refreshed = await fetch(apiOrigin + '/auth/v1/token?grant_type=refresh_token', {
      method: 'POST', headers: { apikey: publishableKey, 'Content-Type': 'application/json' },
      body: JSON.stringify({ refresh_token: session.refresh_token })
    });
    if (!refreshed.ok) throw new Error('Your session has expired. Please log in again.');
    const { access_token, refresh_token, expires_at, token_type } = await refreshed.json();
    session = { access_token, refresh_token, expires_at, token_type };
    localStorage.setItem('koc_auth_session', JSON.stringify(session));
  }
  const response = await fetch(apiOrigin + '/functions/v1/creator-auth', {
    method: 'POST', headers: { apikey: publishableKey, Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
    signal: action === 'send_yearbook_letter' ? AbortSignal.timeout(20000) : undefined,
    body: JSON.stringify({ action, data: { project_key: projectKey, year, yearbook_key: report?.yearbook_key, message } })
  });
  const payload = await response.json();
  if (!response.ok || !payload.ok) throw new Error(payload.error || 'We couldn’t open your yearbook. Please try again.');
  return payload;
}

async function markYearbookViewed() {
  rememberChoices();
  if (preview) {
    if (params.get('from') === 'portal') {
      try { localStorage.setItem('annual_report_preview_viewed', '1'); } catch {}
    }
    byId('save-message').setAttribute('aria-label', 'Sample data · not a settled annual result');
    return;
  }
  if (saved || completion) return;
  byId('retry-save').hidden = true;
  byId('save-message').textContent = 'Saving your progress…';
  byId('yearbook-return').disabled = true;
  try {
    completion = creatorRequest('mark_annual_report_viewed');
    const result = await completion;
    if (result.viewed !== true) throw new Error('Progress not saved');
    saved = true;
    byId('save-message').textContent = 'Your yearbook is complete. Return to the portal to submit a public share link for review.';
  } catch {
    byId('save-message').textContent = 'Your card is ready, but we couldn’t save your progress. Please retry before sharing.';
    byId('retry-save').hidden = false;
  } finally {
    completion = null;
    byId('yearbook-return').disabled = false;
  }
}

byId('retry-save').onclick = markYearbookViewed;
byId('yearbook-return').hidden = params.get('from') !== 'portal';
byId('yearbook-return').onclick = () => {
  const portal = new URL('index.html', location.href);
  if (preview) portal.search = '?preview=dashboard&annual-report-preview=1';
  else portal.searchParams.set('project', projectKey);
  location.assign(portal.href);
};

async function loadReport() {
  try {
    if (preview) {
      byId('report-mode').textContent = '2026 · Sample data';
      const { sampleReport } = await import('./yearbook-sample.js');
      hydrateReport(sampleReport(params.get('sample')));
    } else {
      if (Date.now() < Date.parse('2027-01-05T15:00:00.000Z')) throw new Error('The 2026 Creator Yearbook opens Jan 5, 2027 at 8:00 AM (UTC−7).');
      hydrateReport(await creatorRequest('annual_report'));
    }
  } catch (error) {
    byId('report-gate').hidden = false;
    document.querySelector('.app').hidden = true;
    byId('gate-title').textContent = 'Your 2026 Creator Yearbook';
    byId('gate-copy').textContent = error.message;
    byId('gate-link').hidden = false;
  }
}

loadReport();
