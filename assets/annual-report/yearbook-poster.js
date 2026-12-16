import { monthName, timeline } from './yearbook-model.js';

const byId = id => document.getElementById(id);
const base = 'assets/annual-report/';
const snail = 'assets/yoyo-snail-logo.webp';
const serif = 'Georgia, serif';
const sans = 'Arial, sans-serif';
const hand = '"Bradley Hand", "Segoe Print", cursive';
const images = new Map();
const styles = [
  { id: 'postcard', title: 'Postcard', color: '#993747', art: null, icon: snail, paint: postcard },
  { id: 'starlight', title: 'Starlight', color: '#25204f', art: 'room-dreamsea.webp', icon: base + 'ui/shooting-star-sticker.png', paint: starlight },
  { id: 'journal', title: 'Scrapbook', color: '#286658', art: 'room-butterfly.webp', icon: base + 'ui/ribbon-sticker.png', paint: scrapbook },
  { id: 'ticket', title: 'Festival', color: '#9c3523', art: 'anniversary-carnival.webp', icon: base + 'ui/annual-resident-badge.png', paint: ticket }
];

function imageFor(path) {
  if (!images.has(path)) {
    images.set(path, new Promise((resolve, reject) => {
      const image = new Image();
      image.crossOrigin = 'anonymous';
      image.onload = () => resolve(image);
      image.onerror = () => { images.delete(path); reject(new Error('Illustration unavailable')); };
      image.src = path;
    }));
  }
  return images.get(path);
}

function brush(context) {
  function box(left, top, width, height, color, radius = 0, border = null, weight = 2) {
    context.beginPath();
    if (radius && context.roundRect) context.roundRect(left, top, width, height, radius);
    else context.rect(left, top, width, height);
    if (color) { context.fillStyle = color; context.fill(); }
    if (border) { context.lineWidth = weight; context.strokeStyle = border; context.stroke(); }
  }
  function line(left, top, right, bottom, color, width = 2, dash = []) {
    context.beginPath();
    context.setLineDash(dash);
    context.moveTo(left, top);
    context.lineTo(right, bottom);
    context.strokeStyle = color;
    context.lineWidth = width;
    context.stroke();
    context.setLineDash([]);
  }
  function circle(left, top, radius, color, border, weight = 2) {
    context.beginPath();
    context.arc(left, top, radius, 0, Math.PI * 2);
    if (color) { context.fillStyle = color; context.fill(); }
    if (border) { context.lineWidth = weight; context.strokeStyle = border; context.stroke(); }
  }
  function text(value, left, baseline, size, color, options = {}) {
    const { font = sans, weight = 'bold', align = 'left', width = 960, spacing = 0 } = options;
    context.save();
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.letterSpacing = spacing + 'px';
    context.font = weight + ' ' + size + 'px ' + font;
    while (context.measureText(value).width > width && size > 23) {
      size--;
      context.font = weight + ' ' + size + 'px ' + font;
    }
    context.fillText(value, left, baseline, width);
    context.restore();
  }
  function photo(image, left, top, width, height, radius = 0, contain = false) {
    context.save();
    box(left, top, width, height, null, radius);
    context.clip();
    const ratio = Math[contain ? 'min' : 'max'](width / image.naturalWidth, height / image.naturalHeight);
    const drawnWidth = image.naturalWidth * ratio;
    const drawnHeight = image.naturalHeight * ratio;
    context.drawImage(image, left + (width - drawnWidth) / 2, top + (height - drawnHeight) / 2, drawnWidth, drawnHeight);
    context.restore();
  }
  function tilt(left, top, degrees, paint) {
    context.save();
    context.translate(left, top);
    context.rotate(Math.PI * degrees / 180);
    context.translate(-left, -top);
    paint();
    context.restore();
  }
  function star(left, top, size, color) {
    context.fillStyle = color;
    context.beginPath();
    context.moveTo(left, top - size);
    for (let index = 0; index < 4; index++) {
      const angle = index * Math.PI / 2;
      context.quadraticCurveTo(left, top, left + size * Math.cos(angle), top + size * Math.sin(angle));
    }
    context.fill();
  }
  function inscription(value, left, baseline, width, color, font = serif, size = 34) {
    const tokens = typeof Intl.Segmenter === 'function'
      ? Array.from(new Intl.Segmenter('en', { granularity: 'grapheme' }).segment(value), segment => segment.segment)
      : Array.from(value);
    context.font = 'italic ' + size + 'px ' + font;
    const lines = [''];
    for (const token of tokens) {
      const index = lines.length - 1;
      if (context.measureText(lines[index] + token).width > width && index < 1) {
        const split = lines[index].lastIndexOf(' ');
        if (split > lines[index].length * .65 && token !== ' ') {
          lines.push(lines[index].slice(split + 1) + token);
          lines[index] = lines[index].slice(0, split);
        } else lines.push(token);
      } else lines[index] += token;
    }
    lines.forEach((row, index) => text(row.trim(), left, baseline + (index - (lines.length - 1) / 2) * (size + 7), size, color, { align: 'center', width, font, weight: 'italic' }));
  }
  function metrics(values, left, top, width, ink, accent, size = 58) {
    const columns = values.length;
    values.forEach(([number, label], index) => {
      const center = left + (index + .5) * width / columns;
      text(number, center, top + size, size, accent, { align: 'center', width: width / columns - 20, font: serif });
      text(label.toUpperCase(), center, top + size + 37, 22, ink, { align: 'center', width: width / columns - 12, spacing: 2 });
    });
  }
  function avatar(image, center, middle, size, color) {
    circle(center, middle, size / 2 + 4, '#fffaf3', color, 3);
    photo(image, center - size / 2, middle - size / 2, size, size, size / 2, true);
  }
  return { context, box, line, circle, text, photo, tilt, star, inscription, metrics, avatar };
}

function postcard(pen, data) {
  const { box, line, circle, text, photo, tilt, star, inscription, metrics, avatar } = pen;
  const ink = '#382e3a';
  const red = data.color;
  const paper = '#fff5df';
  box(0, 0, 1080, 1350, paper);
  for (let index = 0; index < 25; index++) {
    const offset = index * 60;
    const color = index % 2 ? '#425978' : red;
    line(offset, 0, offset - 23, 25, color, 24);
    line(offset, 1350, offset + 23, 1325, color, 24);
    line(0, offset, 25, offset + 23, color, 24);
    line(1080, offset, 1055, offset - 23, color, 24);
  }
  box(23, 23, 1034, 1304, paper, 0, '#a88055', 2);
  text('YOYO TOWN   /   POST OFFICE', 74, 91, 23, red, { spacing: 4 });
  text('Dear Yoyo Town,', 70, 185, 83, ink, { font: serif, weight: 'italic', width: 690 });
  tilt(894, 135, 7, () => {
    box(803, 57, 192, 156, '#ffe4be', 8, red, 2);
    for (let offset = 0; offset < 10; offset++) {
      for (const edge of [56, 214]) circle(813 + offset * 19, edge, 5, paper);
    }
    photo(data.logo, 820, 52, 160, 164, 0, true);
  });
  box(68, 249, 944, 514, '#fffbf0', 6, '#caa76c');
  photo(data.art, 80, 261, 920, 490);
  tilt(897, 744, -12, () => {
    circle(897, 744, 92, '#f5dbad', red, 4);
    circle(897, 744, 81, null, red, 2);
    text('CREATOR', 897, 716, 20, red, { align: 'center', spacing: 2 });
    text('2026', 897, 763, 49, red, { align: 'center', font: serif });
    text('✦  ✦  ✦', 897, 792, 19, red, { align: 'center' });
  });
  avatar(data.avatar, 130, 831, 87, '#cda866');
  text(data.name, 197, 843, 44, ink, { width: 560, font: serif });
  text(data.persona, 77, 960, 69, red, { font: serif, width: 905 });
  line(78, 995, 1000, 995, '#b99e7f', 2, [6, 6]);
  if (data.stats.length) metrics(data.stats, 70, 1012, 940, ink, red);
  else inscription(data.description, 540, 1084, 885, ink);
  line(78, 1140, 1000, 1140, '#b99e7f', 2, [6, 6]);
  inscription(data.wish || data.favorite, 540, 1210, 865, ink);
  photo(data.icon, 73, 1245, 68, 64, 0, true);
  text(data.meta || 'MY LEISURE TIME   ·   CREATOR YEARBOOK', 540, 1291, 22, red, { align: 'center', spacing: 3, width: 757 });
  star(960, 1280, 18, red);
}

function starlight(pen, data) {
  const { context, box, line, circle, text, photo, star, inscription, metrics, avatar } = pen;
  const gold = '#ffdb93';
  const cream = '#fff7e6';
  const gradient = context.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, '#121630');
  gradient.addColorStop(.56, data.color);
  gradient.addColorStop(1, '#131733');
  box(0, 0, 1080, 1350, gradient);
  box(26, 26, 1028, 1298, null, 54, '#bd9362', 2);
  box(39, 39, 1002, 1272, null, 44, '#b09c806e', 2);
  for (let index = 1; index < 100; index++) {
    const left = (index * 401) % 912 + 79;
    const top = (index * 197) % 690 + 80;
    star(left, top, index % 4 === 0 ? 9 : 4, index % 3 ? '#ffffedb8' : '#e9b984');
  }
  text('✦    THE 2026 COLLECTION    ✦', 540, 105, 24, gold, { align: 'center', spacing: 5 });
  context.save();
  context.beginPath();
  context.moveTo(110, 673);
  context.lineTo(110, 449);
  context.bezierCurveTo(110, 248, 351, 189, 540, 144);
  context.bezierCurveTo(729, 189, 970, 248, 970, 449);
  context.lineTo(970, 673);
  context.closePath();
  context.strokeStyle = gold;
  context.lineWidth = 12;
  context.stroke();
  context.clip();
  photo(data.art, 106, 142, 868, 538);
  context.restore();
  for (const side of [110, 970]) {
    star(side, 458, 40, cream);
    star(side, 673, 28, gold);
  }
  avatar(data.avatar, 540, 671, 126, gold);
  text(data.name, 540, 803, 45, cream, { font: serif, align: 'center', width: 855 });
  text(data.persona, 540, 901, 74, gold, { font: serif, align: 'center', width: 922 });
  text(data.tags, 540, 956, 25, cream, { spacing: 2, align: 'center', width: 862 });
  for (const start of [152, 574]) line(start, 994, start + 354, 994, '#b4986c');
  star(540, 994, 19, gold);
  if (data.stats.length) metrics(data.stats, 82, 1012, 916, cream, gold);
  else inscription(data.description, 540, 1086, 884, cream);
  inscription(data.wish || data.favorite, 540, 1184, 785, cream);
  photo(data.logo, 64, 1186, 152, 122, 0, true);
  photo(data.icon, 878, 1200, 113, 98, 0, true);
  text(data.meta || 'YOYO TOWN    ✦    YEARBOOK', 540, 1274, 22, gold, { align: 'center', spacing: 2, width: 630 });
  for (const side of [67, 1013]) circle(side, 67, 5, gold);
}

function scrapbook(pen, data) {
  const { box, text, photo, line, tilt, circle, star, avatar, inscription, metrics } = pen;
  const ink = '#342c3f';
  const green = data.color;
  const paper = '#fff9eb';
  box(0, 0, 1080, 1350, '#f5ecd5');
  for (let step = 0; step < 1350; step += 42) {
    line(0, step, 1080, step, '#c4bca967', 1.8);
    line(step, 0, step, 1350, '#c4bca967', 1.8);
  }
  line(77, 0, 77, 1350, '#d6837566', 3);
  for (let step = 68; step < 1350; step += 112) {
    circle(39, step, 14, '#917962');
    box(0, step - 6, 43, 12, '#544237', 5);
    box(0, step - 5, 39, 5, '#e0b991', 3);
  }
  tilt(440, 130, -3.5, () => {
    box(118, 92, 535, 44, '#f5c4b5', 6);
    text('My 2026 diary', 110, 135, 94, green, { font: hand, width: 683 });
    text('YOYO TOWN   /   CREATOR NOTES', 129, 197, 21, ink, { spacing: 4 });
  });
  photo(data.logo, 804, 15, 213, 170, 0, true);
  tilt(564, 539, 3.2, () => {
    box(127, 266, 884, 562, '#74564633', 5);
    box(118, 252, 884, 562, '#fffefa', 5, '#d6bea1');
    photo(data.art, 142, 276, 836, 435, 3);
    text(data.favorite, 562, 780, 42, ink, { font: hand, align: 'center', width: 720 });
    tilt(255, 260, -13, () => box(156, 227, 194, 64, '#e3ab9cd9', 5));
    tilt(884, 264, 13, () => box(772, 229, 210, 64, '#aac8a9e0', 6));
  });
  photo(data.icon, 825, 726, 199, 158, 0, true);
  star(160, 864, 34, '#cf743e');
  text(data.persona, 114, 966, 66, green, { width: 906, font: serif, weight: 'bold italic' });
  text(data.tags, 125, 1013, 24, ink, { spacing: 2, width: 874 });
  box(114, 1042, 902, 132, paper, 22, green, 2);
  if (data.stats.length) metrics(data.stats, 120, 1050, 894, ink, green, 56);
  else inscription(data.description, 568, 1120, 840, ink);
  if (data.wish) inscription(data.wish, 568, 1223, 820, ink, hand, 29);
  else if (data.meta) text(data.meta, 568, 1234, 23, green, { align: 'center', spacing: 2, width: 792 });
  avatar(data.avatar, 156, 1282, 72, green);
  text(data.name, 216, 1297, 44, green, { font: hand, width: 500 });
  photo(data.flowers, 745, 1249, 276, 86, 0, true);
}

function ticket(pen, data) {
  const { box, line, circle, text, photo, star, avatar, inscription, metrics } = pen;
  const ink = '#2d1928';
  const orange = data.color;
  const paper = '#fff1c9';
  const yellow = '#ffcb59';
  box(0, 0, 1080, 1350, ink);
  box(40, 42, 1000, 1266, orange, 48);
  box(58, 60, 964, 1230, null, 36, yellow, 3);
  text('ANNIVERSARY', 104, 127, 32, paper, { spacing: 8 });
  text('Creator Pass', 92, 231, 108, yellow, { font: serif, width: 680 });
  photo(data.logo, 792, 56, 202, 195, 0, true);
  for (let offset = 0; offset < 23; offset++) {
    circle(103 + offset * 40, 270, 7, yellow);
    circle(103 + offset * 40, 787, 7, yellow);
  }
  photo(data.art, 93, 298, 894, 462, 22);
  box(88, 822, 904, 427, paper, 24);
  avatar(data.avatar, 164, 893, 81, orange);
  text(data.name, 226, 907, 45, ink, { width: 554, font: serif });
  text('2026', 800, 903, 49, orange, { font: serif });
  text(data.persona, 125, 1007, 63, orange, { width: 824, font: serif, weight: 'bold italic' });
  line(111, 1041, 969, 1041, ink, 3, [12, 12]);
  for (const side of [39, 1041]) circle(side, 1041, 45, ink);
  if (data.stats.length) metrics(data.stats, 102, 1050, 876, ink, orange, 53);
  else text(data.tags, 540, 1110, 27, ink, { width: 824, align: 'center', spacing: 2 });
  inscription(data.wish || data.favorite, 540, 1198, 842, ink, serif, 31);
  text(data.meta || '✦   YOYO TOWN     •     ADMIT ONE   ✦', 540, 1281, 21, paper, { spacing: 3, align: 'center', width: 820 });
  photo(data.icon, 831, 696, 157, 131, 0, true);
  star(743, 114, 24, yellow);
}

function swatches(parent, items, selected, choose, kind) {
  const buttons = items.map(([value, label]) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = kind + '-choice';
    button.setAttribute('aria-label', label);
    button.setAttribute('aria-pressed', String(selected === value));
    const preview = document.createElement(kind === 'theme' ? 'span' : 'img');
    if (kind === 'theme') preview.style.background = value;
    else { preview.src = value; preview.alt = ''; }
    button.append(preview);
    button.onclick = () => {
      buttons.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
      choose(value);
    };
    return button;
  });
  byId(parent).replaceChildren(...buttons);
}

function posterData(state) {
  const { report, persona, room, favorite } = state;
  const statsVisible = byId('data-toggle').checked;
  const named = byId('identity-toggle').checked;
  const { totals } = report;
  const peaks = timeline(report.months).peaks;
  const tier = ({ gold: 'Gold', platinum: 'Platinum', certified: 'Certified' })[report.creator.tier];
  const platform = report.platforms[0]?.works > (report.platforms[1]?.works ?? 0) ? report.platforms[0].name : '';
  const meta = [tier, platform, peaks.length === 1 ? 'Peak · ' + monthName(peaks[0].period, 'short') : ''].filter(Boolean).join('   /   ');
  const stats = [[totals.valid_links, 'Works'], [totals.points, 'Content pts'], [totals.active_months ?? timeline(report.months).active, 'Months']]
    .filter(([value]) => value != null).map(([value, label]) => [new Intl.NumberFormat('en').format(value), label]);
  return {
    name: named ? report.creator.display_name || 'Creator' : 'Yoyo Town Creator',
    avatarSource: named && report.creator.discord_avatar_url || snail,
    stats: statsVisible ? stats : [],
    meta: statsVisible ? meta.toUpperCase() : '',
    favorite: statsVisible ? favorite : room.name,
    persona: persona.profile.name,
    description: persona.profile.description,
    tags: persona.profile.tags.join('   ·   '),
    wish: byId('creator-wish').value.trim().replace(/\s+/g, ' ')
  };
}

export function initPoster() {
  const canvas = byId('share-canvas');
  const save = byId('download-card');
  const share = byId('device-share');
  const guide = byId('share-guide');
  const guideStatus = byId('guide-status');
  const expand = byId('expand-card');
  const message = byId('poster-message');
  let selectedPosterArt;
  let selectedPosterIcon;
  let selectedCardColor;
  let style = styles[0];
  let generation = 0;
  let state = null;
  let imageUrl = null;
  let shareFile = null;
  let shareTimer;

  const destinations = [
    ['TikTok', 'https://www.tiktok.com/', 'Use Photo mode in the app and set visibility to Everyone.'],
    ['YouTube', 'https://www.youtube.com/', 'Add your card to a public image post on your channel.'],
    ['Instagram', 'https://www.instagram.com/', 'Create a public feed post with your card.'],
    ['X (Twitter)', 'https://x.com/intent/post', 'Attach your card to a public post on X.'],
    ['Pinterest', 'https://www.pinterest.com/pin-creation-tool/', 'Upload your card as a Pin on a public board.'],
    ['Reddit', 'https://www.reddit.com/submit', 'Create a public image post where sharing is allowed.'],
    ['Facebook', 'https://www.facebook.com/', 'Create a photo post and set the audience to Public.']
  ];
  const platforms = byId('platform-options');
  destinations.forEach(([name, url, tip], index) => {
    const option = document.createElement('button');
    option.type = 'button';
    option.textContent = name;
    option.onclick = () => {
      for (const item of platforms.children) item.setAttribute('aria-pressed', String(item === option));
      byId('platform-tip').textContent = 'Save the image first. ' + tip;
      byId('platform-reward').textContent = name + ' · Free physical Creator ID card' + (name === 'TikTok' ? ' · +2 EXTRA DRAW TICKETS' : '');
      byId('platform-open').href = url;
      byId('platform-open').textContent = 'Open ' + name.split(' ')[0] + ' ↗';
    };
    platforms.append(option);
    if (!index) option.click();
    else option.setAttribute('aria-pressed', 'false');
  });
  function openGuide() {
    byId('preview-warning').hidden = !state.preview;
    guideStatus.textContent = '';
    guide.showModal();
    guide.scrollTop = 0;
  }
  byId('share-now').onclick = openGuide;
  byId('share-card').onclick = openGuide;

  function fileName() {
    return 'yoyo-creator-yearbook-2026-' + style.id + '.png';
  }

  function prepareShare(version) {
    if (!navigator.share || !navigator.canShare || typeof File !== 'function') return;
    shareTimer = setTimeout(() => {
      canvas.toBlob(blob => {
        if (!blob || generation !== version) return;
        try {
          const file = new File([blob], fileName(), { type: 'image/png' });
          if (!navigator.canShare({ files: [file] })) {
            share.hidden = true;
            return;
          }
          shareFile = file;
          share.hidden = share.disabled = false;
        } catch {
          share.hidden = true;
        }
      }, 'image/png');
    }, 120);
  }

  async function paint() {
    if (!state) return;
    const version = ++generation;
    const data = posterData(state);
    data.color = selectedCardColor;
    clearTimeout(shareTimer);
    shareFile = null;
    share.hidden = share.disabled = true;
    save.disabled = expand.disabled = byId('guide-save').disabled = byId('share-now').disabled = byId('share-card').disabled = true;
    message.textContent = '';
    canvas.style.visibility = 'hidden';
    try {
      const [art, icon, avatar, logo, flowers] = await Promise.all([
        imageFor(selectedPosterArt), imageFor(selectedPosterIcon), imageFor(data.avatarSource).catch(() => imageFor(snail)),
        imageFor(base + 'game-logo.webp'), imageFor(base + 'ui/flower-sticker.png')
      ]);
      if (generation !== version) return;
      const pen = brush(canvas.getContext('2d'));
      style.paint(pen, { ...data, art, icon, avatar, logo, flowers });
      if (state.preview) {
        pen.box(432, 1319, 216, 31, '#241d34', 4);
        pen.text('SAMPLE DATA', 540, 1342, 19, '#fff3db', { align: 'center', spacing: 2 });
      }
      byId('poster-alt').textContent = [style.title, data.name, data.persona, ...data.stats.map(row => row.join(' ')), data.meta, data.favorite, data.wish].filter(Boolean).join(' · ');
      canvas.style.visibility = 'visible';
      save.disabled = expand.disabled = byId('guide-save').disabled = byId('share-now').disabled = byId('share-card').disabled = false;
      prepareShare(version);
    } catch {
      if (generation === version) message.textContent = 'An illustration could not load. Pick a different illustration or reopen the card.';
    }
  }

  function setStyle(design) {
    style = design;
    selectedCardColor = design.color;
    selectedPosterArt = design.art ? base + design.art : state.room.image;
    selectedPosterIcon = design.icon;
    for (const button of byId('card-styles').children) button.setAttribute('aria-pressed', String(button.dataset.style === style.id));
    const colors = [[design.color, 'Original'], ['#79364e', 'Mulberry'], ['#293b65', 'Indigo'], ['#146050', 'Pine'], ['#813e24', 'Copper']];
    const artworks = [[state.room.image, state.room.name], [base + 'anniversary-carnival.webp', 'Carnival'], [base + 'room-butterfly.webp', 'Butterfly Conservatory'], [base + 'room-dreamsea.webp', 'Dreamsea'], [base + 'room-starlight.webp', 'Starlight Garden'], [base + 'room-blackgold.webp', 'Black Gold Stage']];
    const icons = [[snail, 'Yoyo snail'], [base + 'ui/shooting-star-sticker.png', 'Shooting star'], [base + 'ui/ribbon-sticker.png', 'Ribbon'], [base + 'ui/annual-resident-badge.png', 'Calendar']];
    swatches('theme-options', colors, selectedCardColor, color => { selectedCardColor = color; paint(); }, 'theme');
    swatches('poster-art-options', [...new Map(artworks)], selectedPosterArt, art => { selectedPosterArt = art; paint(); }, 'poster-art');
    swatches('poster-icon-options', icons, selectedPosterIcon, icon => { selectedPosterIcon = icon; paint(); }, 'poster-icon');
    paint();
  }

  styles.forEach((design, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = design.title;
    button.dataset.letter = 'ABCD'[index];
    button.dataset.style = design.id;
    button.style.setProperty('--swatch', design.color);
    button.onclick = () => { if (style !== design) setStyle(design); };
    byId('card-styles').append(button);
  });

  byId('creator-wish').oninput = event => {
    byId('wish-count').textContent = event.target.value.length + ' / 80';
    paint();
  };
  for (const control of ['data-toggle', 'identity-toggle']) byId(control).onchange = paint;
  canvas.onclick = () => expand.click();
  expand.onclick = () => {
    byId('poster-image').src = canvas.toDataURL('image/png');
    byId('poster-view').showModal();
  };
  byId('poster-view').onclose = () => byId('poster-image').removeAttribute('src');
  share.onclick = async () => {
    if (!shareFile || share.disabled) return;
    const version = generation;
    share.disabled = true;
    guideStatus.textContent = '';
    try {
      await navigator.share({ files: [shareFile] });
      if (version === generation) guideStatus.textContent = 'Once you post publicly, copy the post link for review.';
    } catch (error) {
      if (version === generation && error.name !== 'AbortError') guideStatus.textContent = 'Save the image and share it from your photos.';
    } finally {
      if (version === generation) share.disabled = false;
    }
  };
  byId('guide-save').onclick = save.onclick = () => {
    const version = generation;
    const status = guide.open ? guideStatus : message;
    canvas.toBlob(blob => {
      if (!blob || version !== generation) {
        status.textContent = 'Open the full-size card and hold the image to save it.';
        return;
      }
      const link = document.createElement('a');
      if (imageUrl) URL.revokeObjectURL(imageUrl);
      imageUrl = URL.createObjectURL(blob);
      link.href = imageUrl;
      link.download = fileName();
      document.body.append(link);
      link.click();
      link.remove();
      status.textContent = 'On mobile, you can also open the full-size card and hold the image to save it.';
    }, 'image/png');
  };
  return {
    render(next) {
      const first = !state;
      const changedRoom = !first && state.room !== next.room;
      state = next;
      if (first) {
        const requestedStyle = next.preview && new URLSearchParams(location.search).get('style');
        setStyle(styles.find(option => option.id === requestedStyle) || styles[0]);
      } else if (changedRoom) setStyle(style);
      else paint();
    }
  };
}
