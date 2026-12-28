// Only the viewer's half of a curated story travels with their yearbook.
export function initTwin(card, notify, updateControls) {
  if (!card) return null;
  const get = id => document.getElementById(id);
  const slide = document.querySelector('.slide.community');
  const pane = get('twin');
  const intro = get('twin-intro');
  const content = get('twin-content');
  const original = slide.querySelector('.sheet');
  const image = get('twin-image');
  const moon = card.side === 'Moon';
  const other = moon ? 'Star' : 'Moon';
  const total = n => n + (n === 1 ? ' post' : ' posts');
  const caption = [card.title, card.story, '',
    'My yearbook shows ' + total(card.mine) + '. Yours shows ' + total(card.theirs) + '.',
    card.line,
    'Where are you, my Creative Twin? ' + (moon ? '🌙' : '⭐'),
    '#MyLeisureTime #MLTCreativeTwin'].join('\n');
  const url = 'data:image/jpeg;base64,' + card.jpeg;
  let timer;
  let seen = false;
  let ready = false;

  get('twin-title').textContent = card.title;
  const clue = card.mine === card.theirs ? 'the same post count' : 'your numbers reversed';
  get('twin-direction').textContent = 'You’re the ' + card.side + '. Post your card on Discord. Look for a ' + other + ' with the same headline and ' + clue + '.';
  get('twin-short').textContent = 'Post on Discord. Find the ' + other + ' with this headline.';
  get('twin-caption').value = caption;
  get('twin-download').href = url;
  get('twin-download').download = 'My-Leisure-Time-2026-' + card.side + '.jpg';
  get('twin-big').src = url;
  get('twin-expand').onclick = () => get('twin-view').showModal();
  get('twin-copy').onclick = async () => {
    try {
      await navigator.clipboard.writeText(caption);
      notify('Caption copied. Attach your saved card when you post.');
    } catch {
      get('twin-text').showModal();
      get('twin-caption').select();
    }
  };
  const share = get('twin-share');
  if (navigator.share && navigator.canShare && window.File) {
    try {
      const bytes = Uint8Array.from(atob(card.jpeg), c => c.charCodeAt(0));
      const file = new File([bytes], get('twin-download').download, { type: 'image/jpeg' });
      const payload = { files: [file], text: caption };
      if (navigator.canShare(payload)) {
        share.hidden = false;
        share.onclick = async () => {
          try { await navigator.share(payload); }
          catch (e) { if (e.name !== 'AbortError') notify('Save your card and copy the caption to share.'); }
        };
      }
    } catch { /* Download and copy remain available. */ }
  }

  const siteIcons = {"TikTok": "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><rect width=\"32\" height=\"32\" rx=\"8\" fill=\"#0a0914\"/><path id=\"note\" d=\"M17 5H21Q21 10 26 10.6V14.5Q23 14.4 21 12.8V20A7 7 0 1 1 14.8 13.1V17.1A3.1 3.1 0 1 0 17 20Z\" fill=\"#19e8e2\" transform=\"translate(-1 -1)\"/><use href=\"#note\" transform=\"translate(2 2)\" style=\"filter:brightness(0) saturate(100%) invert(25%) sepia(99%) saturate(4224%) hue-rotate(328deg)\"/><path d=\"M17 5H21Q21 10 26 10.6V14.5Q23 14.4 21 12.8V20A7 7 0 1 1 14.8 13.1V17.1A3.1 3.1 0 1 0 17 20Z\" fill=\"white\"/></svg>", "Instagram": "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><defs><radialGradient id=\"ig\" cx=\".2\" cy=\"1.04\" r=\"1.19\"><stop stop-color=\"#ffe45d\"/><stop offset=\".28\" stop-color=\"#ff743b\"/><stop offset=\".57\" stop-color=\"#ed205f\"/><stop offset=\".82\" stop-color=\"#bc29b2\"/><stop offset=\"1\" stop-color=\"#6853e5\"/></radialGradient></defs><rect width=\"32\" height=\"32\" rx=\"8\" fill=\"url(#ig)\"/><g stroke=\"white\" stroke-width=\"2.3\" fill=\"none\"><rect x=\"5.5\" y=\"5.5\" width=\"21\" height=\"21\" rx=\"6\"/><circle cx=\"16\" cy=\"16\" r=\"5\"/></g><circle cx=\"22.1\" cy=\"10\" r=\"1.45\" fill=\"white\"/></svg>", "Reddit": "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#ff4d00\"/><path d=\"M16 13l2-7 6 1.4\" stroke=\"white\" stroke-width=\"1.5\" fill=\"none\" stroke-linejoin=\"round\"/><g fill=\"white\"><circle cx=\"24\" cy=\"7.4\" r=\"2.3\"/><circle cx=\"6.8\" cy=\"16\" r=\"3\"/><circle cx=\"25.2\" cy=\"16\" r=\"3\"/><ellipse cx=\"16\" cy=\"19\" rx=\"10\" ry=\"7.2\"/></g><g fill=\"#ff4d00\"><circle cx=\"12\" cy=\"18\" r=\"1.65\"/><circle cx=\"20\" cy=\"18\" r=\"1.65\"/></g><path d=\"M12 22Q16 25 20 22\" stroke=\"#ff4d00\" stroke-linecap=\"round\" stroke-width=\"1.3\" fill=\"none\"/></svg>", "Facebook": "<svg viewBox=\"0 0 32 32\" aria-hidden=\"true\"><circle cx=\"16\" cy=\"16\" r=\"16\" fill=\"#1877f2\"/><path fill=\"white\" d=\"M13 32V20H9v-5h4v-3q0-7 7-7l4 .4v4.3h-2.8q-2.5 0-2.5 2.8V15H24l-.9 5h-4.4v12Z\"/></svg>"};
  const [dates, ...sites] = card.clues.split(' · ');
  const [first, second] = dates.split(' / ');
  get('ct-text').textContent = card.story;
  get('ct-line').textContent = card.line;
  get('ct-mine').textContent = card.mine;
  get('ct-theirs').textContent = card.theirs;
  get('ct-first').textContent = first ? 'First post in ' + first : '';
  get('ct-second').textContent = second ? 'First post in ' + second : '';
  pane.classList.toggle('ct-star', !moon);
  const list = get('ct-sites');
  list.parentElement.hidden = !sites.length;
  // Some twins share a monthly post and point total across different platforms.
  const sharedStats = sites.some(site => /^\d+ (posts?|points?)$/.test(site));
  list.previousElementSibling.textContent = sharedStats ? 'What we shared'
    : sites.length === 1 ? 'Our top platform' : 'Our top platforms';
  for (const site of sites) {
    const el = document.createElement('span');
    if (Object.hasOwn(siteIcons,site)) el.innerHTML = siteIcons[site];
    el.append(site);
    list.append(el);
  }
  get('twin-short').textContent = 'Find your ' + other + ' on Discord. Look for the same headline.';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let playing = false;
  let departure;
  function dismiss() {
    clearTimeout(departure);
    intro.classList.remove('ct-exit');
    intro.inert = false;
    intro.hidden = true;
  }
  function finish() {
    clearTimeout(timer);
    if (playing) dismiss();
    playing = false;
    pane.classList.remove('ct-playing');
    updateControls();
  }
  function reveal() {
    if (!ready) return false;
    if (playing) { finish(); return true; }
    if (seen || intro.hidden) return false;
    clearTimeout(timer);
    seen = true;
    if (reduced.matches) dismiss();
    else {
      intro.inert = true;
      intro.classList.add('ct-exit');
      departure = setTimeout(dismiss, 520);
    }
    content.hidden = false;
    pane.classList.add('ct-open');
    if (!reduced.matches) {
      playing = true;
      pane.classList.add('ct-playing');
      timer = setTimeout(finish, 4250);
    }
    updateControls();
    return true;
  }
  function visit() {
    if (!ready) return;
    if (slide.hidden) {
      clearTimeout(timer);
      if (playing) finish();
      return;
    }
    if (seen) return;
    clearTimeout(timer);
    if (reduced.matches) reveal();
    else timer = setTimeout(reveal, 3400);
  }
  intro.onclick = reveal;
  get('twin-replay').onclick = () => {
    finish();
    seen = false;
    pane.classList.remove('ct-open');
    pane.scrollTop = 0;
    content.hidden = true;
    intro.hidden = false;
    if (reduced.matches) get('twin-expand').focus({preventScroll:true});
    else intro.focus({preventScroll:true});
    updateControls();
    visit();
  };
  content.addEventListener('focusin', () => { if (playing) finish(); });

  image.alt = [card.side + ' card', card.title, card.story, 'My posts ' + card.mine,
    'Their posts ' + card.theirs, card.clues, card.line].join('. ');
  image.onload = () => {
    // Keep the original light-up interaction if the card fails to decode.
    if (slide.hidden || original.querySelector('#light-town').getAttribute('aria-pressed') === 'false') {
      original.hidden = true;
      original.classList.remove('sheet');
      pane.classList.add('sheet');
      pane.hidden = false;
      slide.setAttribute('aria-label', 'Find my Creative Twin');
      const page = Array.from(document.querySelectorAll('.slide')).indexOf(slide);
      get('progress').children[page].setAttribute('aria-label', 'Open page ' + (page + 1) + ', Creative Twin');
      ready = true;
      updateControls();
      visit();
    }
  };
  image.src = url;
  return {
    visit,
    pending: () => ready && !slide.hidden && (!intro.hidden || playing),
    reveal: () => !slide.hidden && reveal()
  };
}
