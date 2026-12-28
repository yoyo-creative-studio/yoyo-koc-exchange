import { initOrbit } from './yearbook-orbit.js';
import { initTwin } from './yearbook-twin.js';
import { creatorPersonality, monthName, numberOrNull, resolvePersona, timeline, visibleMetric } from './yearbook-model.js';
import { initPoster } from './yearbook-poster.js';

const byId = id => document.getElementById(id);
const all = selector => Array.from(document.querySelectorAll(selector));
let slides, roomPage, identityPage, letterPage, finalPage, stamps;
const params = new URLSearchParams(location.search);
const preview = location.protocol === 'file:' || ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) && params.get('preview') === '1';
const projectKey = params.get('project') || 'mlt-global';
const year = 2026;
const apiOrigin = 'https://rryzofimrehmkijkckrm.supabase.co';
const publishableKey = 'sb_publishable_oyewqnQ8AnitAOD94Qg0nA_v6Zqkr7r';
const snail = 'assets/yoyo-snail-logo.webp';
const music = byId('yearbook-bgm');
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
  const more = (current === 0 && !collected.has('letter')) ||
    (current === letterPage && !byId('seal').hidden) || twin?.pending() || nextBeat().length > 0;
  const next = byId('next');
  next.disabled = current === finalPage && !more;
  next.setAttribute('aria-label', more ? 'Reveal the next part' : 'Next page');
  next.classList.toggle('has-more', more);
  next.textContent = more ? '✦' : '→';
  const counter = byId('counter');
  const hint = more ? 'Tap for more' : current === finalPage ? 'Share card'
    : slides[current].classList.contains('postcard') ? 'Next: share card' : 'Tap to turn';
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
    node.querySelectorAll('.bar-wrap, .map-node, .room-option').forEach((item, position) => {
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
  } else if (current > letterPage && !collected.has('seal')) {
    current = letterPage;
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
  if (slides[current].classList.contains('album')) collect('album');
  twin?.visit();
  byId('previous').disabled = current === 0;
  updatePageControls();
  if (current === finalPage) {
    updatePoster();
    markYearbookViewed();
  }
}

// Build the journey after omitting spreads that have no story for this creator.
function configureJourney() {
  slides = all('.slide');
  const pageOf = name => slides.findIndex(slide => slide.classList.contains(name));
  roomPage = pageOf('rooms');
  identityPage = pageOf('identity');
  letterPage = pageOf('finale');
  finalPage = pageOf('sharing');
  stamps = [
    ['letter', 'Open your letter', pageOf('cover')],
    ['album', 'Visit your first page', pageOf('album')],
    ['room', 'Choose a room', roomPage],
    ['portrait', 'Reveal your creator type', identityPage],
    ['seal', 'Read our thank-you letter', letterPage]
  ];
  byId('progress').replaceChildren(...slides.map((slide, index) => {
    const dot = element('button', 'dot');
    dot.type = 'button';
    dot.setAttribute('aria-label', 'Open page ' + (index + 1) + ', ' + slide.getAttribute('aria-label'));
    dot.onclick = () => showSlide(index);
    return dot;
  }));
  all('[data-go]').forEach(button => { button.onclick = () => showSlide(pageOf(button.dataset.go)); });
}

function advance() {
  if (twin?.reveal()) return;
  if (current === 0 && !collected.has('letter')) return openLetter(true);
  if (current === letterPage && !byId('seal').hidden) return revealSeal();
  if (revealNext()) return playSound('sfx-click', .24);
  if (current < finalPage) showSlide(current + 1);
}

byId('previous').onclick = () => showSlide(current - 1);
byId('next').onclick = advance;
byId('decorate').onclick = advance;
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

function renderAlbum(creator, rhythm) {
  const date = new Date(creator.program_joined_at || creator.discord_joined_at || NaN);
  const known = Number.isFinite(date.getTime());
  byId('calendar-month').textContent = known ? date.toLocaleDateString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' }) : 'YOYO TOWN';
  byId('calendar-day').textContent = known ? date.getUTCDate() : year;
  byId('calendar-caption').textContent = known ? (creator.program_joined_at ? 'Joined the program' : 'Joined Discord') : 'Creator Yearbook';
  const earlier = known && rhythm.first && rhythm.first.period < date.toISOString().slice(0, 7);
  byId('memory-title').textContent = earlier ? 'You were already creating.' : rhythm.first ? 'Your first month on record' : 'A seat by the window';
  byId('memory-copy').textContent = rhythm.first
    ? 'In ' + monthName(rhythm.first.period) + ', you shared ' + amount(rhythm.first.valid_links, 'approved work') + '. Do you remember the first one?'
    : 'We saved you a place in Yoyo Town. Which room would you make your own?';
}

function renderTimeline(months, rhythm) {
  const peak = rhythm.peaks[0];
  if (rhythm.active < 2) {
    document.querySelector('.rhythm').remove();
    return;
  }
  byId('rhythm-title').textContent = rhythm.longest > 1
    ? amount(rhythm.longest, 'month') + ' in a row.'
    : amount(rhythm.active, 'month') + ' of creating.';
  const gain = peak.valid_links - rhythm.first.valid_links;
  const start = monthName(rhythm.first.period);
  const end = monthName(rhythm.last.period);
  const peakMonth = monthName(peak.period);
  byId('month-hint').textContent = rhythm.peaks.length > 1
    ? 'Your busiest months tied at ' + amount(peak.valid_links, 'approved work') + ' each.'
    : gain > 0
      ? peakMonth + ' was your busiest month, with ' + format(gain) + ' more ' + (gain === 1 ? 'post' : 'posts') + ' than ' + start + '.'
      : 'From ' + start + ' to ' + end + ', your first month was your busiest.';
  choices(byId('month-chart'), months, month => {
    const button = element('button', 'bar-wrap' + (month.valid_links ? '' : ' empty'));
    const bar = element('i', 'bar');
    bar.style.setProperty('--height', Math.round(month.valid_links / peak.valid_links * 70) + '%');
    button.setAttribute('aria-label', monthName(month.period) + ' · ' + monthFacts(month));
    const label = element('span', 'month-label', monthName(month.period, 'short'));
    button.append(element('strong', '', month.valid_links), bar, label, element('span', 'month-number', month.period.slice(-2)));
    return button;
  }, month => {
    byId('month-story').replaceChildren(element('b', '', monthName(month.period) + (rhythm.peaks.includes(month) ? ' ★' : '')), element('span', '', monthFacts(month)));
  }, months.indexOf(peak));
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
  byId('impact-heading').textContent = performance ? 'Beyond the screen.' : 'Your content points.';
  byId('impact-intro').textContent = performance ? 'Only verified data is included.' : '';
  if (totals.points != null) cards.push(['Content points', totals.points, 'After monthly caps']);
  if (!performance && totals.points != null && totals.content_raw_points != null && totals.content_raw_points !== totals.points) {
    cards.push(['Raw content points', totals.content_raw_points, 'Before monthly caps']);
  }
  if (!cards.length) {
    document.querySelector('.impact').remove();
    return;
  }
  byId('impact-grid').replaceChildren(...cards.map(([label, value, note], index) => {
    const card = element('div', 'impact-card');
    card.dataset.beat = '1';
    card.dataset.effect = index ? 'right' : 'stamp';
    card.append(element('b', '', new Intl.NumberFormat('en', { notation: value >= 10000 ? 'compact' : 'standard', maximumFractionDigits: 1 }).format(value)), element('strong', '', label), element('small', '', note));
    return card;
  }));
  byId('impact-note').textContent = totals.points == null ? 'Some monthly scores are missing. We left the points total out.' : 'Content points exclude bonuses. Your available balance is shown in the portal.';
}

const shareCaptionTemplates = [];
let captionRoll = 0;
function renderShareCaption(totals, rhythm, platforms) {
  shareCaptionTemplates.length = 0;
  if (totals.valid_links) {
    const works = amount(totals.valid_links, 'approved work');
    const places = platforms.length ? ' on ' + amount(platforms.length, 'platform') : '';
    shareCaptionTemplates.push('My 2026 in Yoyo Town ✦ ' + works + places + '. #MyLeisureTime');
    if (rhythm.longest > 1) shareCaptionTemplates.push(amount(rhythm.longest, 'month') + ' in a row. Here’s what I made along the way. ♡ #MyLeisureTime');
    if (totals.points != null) shareCaptionTemplates.push('This year I earned ' + amount(totals.points, 'content point') + ' in Yoyo Town. #MyLeisureTime');
  }
  shareCaptionTemplates.push('Here’s my little corner of Yoyo Town. ♡ #MyLeisureTime', 'My 2026 Creator Yearbook ✦ What would you make in 2027? #MyLeisureTime');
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

function renderFavorites(data, rhythm, savedFavorite) {
  const options = [];
  if (rhythm.first) {
    const month = monthName(rhythm.first.period);
    options.push(['My first chapter', 'First chapter · ' + month, monthFacts(rhythm.first),
      'Do you remember pressing “share” back in ' + month + '? We’re so glad you did.']);
  }
  if (rhythm.longest > 1) {
    const streak = amount(rhythm.longest, 'month') + ' in a row';
    options.push(['My creative streak', streak, 'You kept creating through ' + amount(rhythm.longest, 'consecutive month') + '.',
      'You found time for us ' + streak + '. We know how much work goes into showing up again.']);
  }
  for (const platform of data.platforms.slice(0, 3)) {
    options.push([platform.name, 'Creating on ' + platform.name, amount(platform.works, 'approved work') + ' on ' + platform.name + '.',
      'Somewhere on ' + platform.name + ', there’s a version of Yoyo Town only you could have made.']);
  }
  choices(document.querySelector('.favorite-options'), options, item => element('button', 'favorite-option', item[0]), (item, index) => {
    favorite = item[1];
    byId('closing-memory').textContent = item[3];
    document.querySelector('.keepsake').dataset.photo = String(index);
    byId('favorite-note').replaceChildren(element('b', '', item[1]), element('span', '', item[2]));
  }, Math.max(0, options.findIndex(item => item[1] === savedFavorite)));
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

function hydrateReport({ yearbook_letter, ...data }) {
  if (data.year !== year || !data.creator || !data.totals || !Array.isArray(data.months) || !Array.isArray(data.platforms)) throw new Error('We couldn’t verify this yearbook. Please reopen it from your portal.');
  report = data;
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
    ? 'What did you change just before you pressed “share”? A last little detail, a different angle, a few words?'
    : 'I’m glad you found your way here. Let’s find a corner of Yoyo Town that feels like you.';
  renderShareCaption(totals, rhythm, platforms);
  renderAlbum(creator, rhythm);
  if (rhythm.first) {
    byId('work-title').textContent = totals.valid_links === 1 ? 'approved work' : 'approved works';
    const showLinks = totals.submitted_links > totals.valid_links;
    document.querySelector('.works-slip').hidden = !showLinks && !totals.unresolved_links;
    byId('work-summary').textContent = (showLinks ? amount(totals.submitted_links, 'unique link') + ' submitted. ' : '') +
      (totals.unresolved_links ? format(totals.unresolved_links) + ' still awaiting confirmation.' : '');
    renderTimeline(months, rhythm);
    renderImpact(data);
  } else {
    all('.slide.works, .slide.rhythm, .slide.impact, .slide.favorite').forEach(slide => slide.remove());
    byId('data-toggle').checked = false;
    byId('data-toggle').closest('label').hidden = true;
    byId('closing-memory').textContent = 'You picked a room, and now there’s a little more of you in this town.';
  }
  if (rhythm.first && platforms.length) {
    renderPlatforms(platforms);
    if (projectKey === 'mlt-global') initOrbit(data, notify);
  } else {
    document.querySelector('.slide.platforms').remove();
  }
  configureJourney();
  if (projectKey === 'mlt-global') twin = initTwin(data.creative_twin, notify, updatePageControls);
  const count = data.community?.active_creator_count;
  byId('community-copy').textContent = count > 0 ? 'You’re one of ' + amount(count, 'active creator') + ' who call Yoyo Town home.' : 'Our town is made of little moments shared by creators like you.';
  byId('community-note').textContent = 'Tap your window to light up the town.';
  setupPostcard(yearbook_letter);
  buildRoomAtlas();
  all('[data-beat]').forEach(node => { node.inert = true; });
  storageKey = !preview && data.yearbook_key ? 'yearbook:' + projectKey + ':' + year + ':' + data.yearbook_key : '';
  const previous = readProgress();
  if (rhythm.first) renderFavorites(data, rhythm, previous?.favorite);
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
    if (page > letterPage + 1) revealSeal();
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
  byId('closing-letter').textContent = report.totals.valid_links
    ? 'We made the furniture. You showed us all the ways a room could feel like home.'
    : 'If you ever share a glimpse of ' + room.name + ', we’d love to see what you do with it.';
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
  slides[letterPage].querySelector('.sheet').scrollTop = 0;
}

document.querySelector('.reveal-trigger').onclick = revealSeal;
byId('replay-letter').onclick = () => {
  byId('seal').hidden = false;
  document.querySelector('.reveal-content').hidden = true;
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
  byId('data-toggle').checked = Boolean(report.totals.valid_links) && value.showStats !== false;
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
