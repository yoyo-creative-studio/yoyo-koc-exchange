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

  function reveal() {
    if (intro.hidden || !ready) return false;
    clearTimeout(timer);
    seen = true;
    intro.hidden = true;
    content.hidden = false;
    updateControls();
    return true;
  }
  function visit() {
    clearTimeout(timer);
    if (!ready || slide.hidden || seen) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) reveal();
    else timer = setTimeout(reveal, 3500);
  }
  intro.onclick = reveal;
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
    pending: () => ready && !slide.hidden && !intro.hidden,
    reveal: () => !slide.hidden && reveal()
  };
}
