import { monthName } from './yearbook-model.js';

const hues = { Facebook: 254, Instagram: 309, TikTok: 177, YouTube: 349, Reddit: 28, Pinterest: 212, X: 53, BSky: 143, Other: 225 };
const short = { Facebook: 'FB', Instagram: 'IG', TikTok: 'TT', YouTube: 'YT', Reddit: 'RD', Pinterest: 'Pin' };
const pi = Math.PI;
const cx = 171, cy = 1000, outer = 762;
const count = (n, noun) => n + ' ' + noun + (n === 1 ? '' : 's');
const percent = (n, total) => {
  const rounded = Math.round(n * 100 / total);
  return rounded === 0 ? '<1%' : rounded === 100 && n < total ? '>99%' : rounded + '%';
};

// Use only complete monthly splits. Older reports retain their annual map.
export function orbitData({ months, platforms, totals }) {
  const rows = months.filter(m => m.valid_links > 0);
  if (!rows.length || rows.length > 12) return null;
  const sums = new Map();
  let total = 0;
  for (const m of rows) {
    if (!Array.isArray(m.platforms) || !monthName(m.period)) return null;
    const seen = new Set();
    let monthly = 0;
    for (const {name, works} of m.platforms) {
      if (seen.has(name) || !Object.hasOwn(hues, name) || !Number.isSafeInteger(works) || works < 1) return null;
      seen.add(name);
      sums.set(name, (sums.get(name) || 0) + works);
      monthly += works;
    }
    if (monthly !== m.valid_links) return null;
    total += monthly;
  }
  if (new Set(rows.map(m => m.period)).size !== rows.length ||
      new Set(platforms.map(p => p.name)).size !== platforms.length ||
      total !== totals.valid_links || sums.size !== platforms.length ||
      platforms.some(p => sums.get(p.name) !== p.works)) return null;
  return { rows: rows.sort((a,b) => a.period.localeCompare(b.period)), platforms, total };
}

function signature({rows, platforms, total}) {
  const lead = platforms[0];
  if (total === 1) return ['First Light', 'It started with one post on ' + lead.name + '.'];
  if (platforms.length === 1) return ['Home Star', 'Every post found a home on ' + lead.name + '.'];
  const always = rows.length > 1 && rows.every(m => m.platforms[0].name === lead.name &&
    m.platforms[0].works > (m.platforms[1]?.works || 0));
  if (always) return ['North Star', lead.name + ' led in all ' + rows.length + ' active months.'];
  if (lead.works === platforms[1].works) return ['Shared Skies', 'My top platforms tied at ' + count(lead.works, 'post') + ' each.'];
  const peak = rows.reduce((best, m) => best.platforms.length > m.platforms.length ? best : m);
  if (peak.platforms.length === platforms.length)
    return ['World Hopper', 'I posted on all ' + platforms.length + ' platforms in ' + monthName(peak.period) + '.'];
  return ['Stargazer', lead.name + ' was home to ' + percent(lead.works, total) + ' of my posts.'];
}

const bandWidth = rows => Math.min(154, (outer - 202) / rows.length);

// The angular span encodes the exact fraction. Only the lettering is rounded.
export function drawOrbit(canvas, data) {
  const { rows, platforms, total } = data;
  const ctx = canvas.getContext('2d');
  const step = bandWidth(rows);
  const inner = outer - rows.length * step;
  let seed = total + 2026;
  function random() {
    seed = Math.imul(1664525, seed) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  function text(value, x, y, font, color, align = 'left', limit = 980) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textAlign = align;
    ctx.textBaseline = 'middle';
    ctx.fillText(value, x, y, limit);
  }
  function glow(x, y, r, color) {
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(x-r, y-r, r*2, r*2);
  }
  function star(x, y, r, color = '#fff2c8') {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y-r);
    for (const [a,b] of [[.72,0],[0,1],[-.72,0],[0,-1]]) ctx.quadraticCurveTo(x,y,x+a*r,y+b*r);
    ctx.fill();
  }
  function arc(r, start, end, width, stroke) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, start, end);
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.stroke();
  }
  function dot(x,y,r,color) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x,y,r,0,pi*2);
    ctx.fill();
  }
  function lettering(value, r, start, end, first) {
    const size = Math.min(36, step * .56);
    ctx.font = 'bold ' + size + 'px Arial';
    const available = (end - start) * r - 20;
    const label = value.find(v => ctx.measureText(v).width < available);
    if (!label) return;
    const widths = [...label].map(ch => ctx.measureText(ch).width);
    const length = widths.reduce((a,b) => a+b, 0);
    const middle = first ? Math.min(start + (length/2 + 22)/r, (start+end)/2) : (start+end)/2;
    const direction = middle > 0 ? -1 : 1;
    let pos = -length/2;
    ctx.save();
    ctx.shadowColor = '#080621';
    ctx.shadowBlur = 8;
    ctx.shadowOffsetY = 2;
    [...label].forEach((ch,i) => {
      const angle = middle + direction * (pos + widths[i]/2)/r;
      ctx.save();
      ctx.translate(cx+r*Math.cos(angle), cy+r*Math.sin(angle));
      ctx.rotate(angle + direction*pi/2);
      text(ch, 0, 1, ctx.font, '#fff', 'center');
      ctx.restore();
      pos += widths[i];
    });
    ctx.restore();
  }
  ctx.fillStyle = '#060617';
  ctx.fillRect(0,0,1080,1920);
  glow(930,230,550,'#49226080');
  glow(260,1640,730,'#31387877');
  glow(cx,cy,850,'#58257388');
  for (let i=0; i<950; i++) {
    const x=random()*1080, y=random()*1920;
    dot(x,y,.3+random()**5*2.3,'rgba(221,231,255,' + (.2+random()*.6) + ')');
  }
  for (const [x,y,r] of [[25,549,9],[970,403,20],[835,256,9],[751,1509,15],[992,1338,10],[59,1471,13],[491,1616,9]]) {
    glow(x,y,r*3,'#ffce8799');
    star(x,y,r);
  }
  // Scatter the outer band's colors beyond the chart as fine rays.
  ctx.save();
  ctx.translate(cx,cy);
  ctx.globalCompositeOperation = 'lighter';
  for (let i=0; i<1150; i++) {
    const a = (random()-.5)*pi, length = 55+random()**2*480;
    ctx.save();
    ctx.rotate(a);
    const g = ctx.createLinearGradient(outer,0,outer+length,0);
    g.addColorStop(0, 'hsla('+ (210 + 80*Math.sin(6*a)) +',90%,64%,.14)');
    g.addColorStop(1,'transparent');
    ctx.fillStyle = g;
    ctx.fillRect(outer-2,0,length,random()**3*13+1);
    ctx.restore();
  }
  ctx.restore();
  for (const r of [outer+23,outer+44,inner-25,inner-49]) {
    arc(r,-pi/2,pi/2,1.4,'#eadaff55');
    const a = random()*pi-pi/2;
    dot(cx+Math.cos(a)*r,cy+Math.sin(a)*r,4,'#ffeebe');
  }
  rows.forEach((m,i) => {
    const r = inner + (i+.5)*step;
    const y = cy-r;
    text(monthName(m.period).slice(0,3).toUpperCase(),cx-22,y-(step>=80 ? 13 : 0),'bold 31px Arial','#fffbf6','right');
    if (step>=80) text(count(m.valid_links,'post'),cx-22,y+22,'24px Arial','#c5c4e2','right');
    let offset = 0;
    m.platforms.forEach(({name,works},index) => {
      const start = pi*(offset/m.valid_links-.5);
      offset += works;
      const end = pi*(offset/m.valid_links-.5);
      const hue = hues[name], w = step-3;
      const g = ctx.createRadialGradient(cx,cy,r-w/2,cx,cy,r+w/2);
      for (const [t,l] of [[0,19],[.2,36],[.74,63],[.97,73],[1,88]])
        g.addColorStop(t,'hsl('+hue+',77%,'+l+'%)');
      arc(r,start,end,w,g);
      // Radial grooves, like light passing through a glass record.
      ctx.save();
      ctx.translate(cx,cy);
      ctx.rotate(start);
      const gap = 1.85/r;
      for (let a=gap; a<end-start-gap; a+=gap) {
        ctx.rotate(gap);
        ctx.fillStyle = random() < .27 ? '#ffe9ff33' : 'rgba(6,4,30,'+random()**2*.8+')';
        ctx.fillRect(r-w/2,0,w,random()*1.7+.5);
      }
      ctx.restore();
      arc(r,start,Math.min(end,start+1.7/r),w,'#0d092b');
      const share = percent(works,m.valid_links);
      lettering([name+' '+share, (short[name] || name)+' '+share, share],r,start,end,index===0);
      if (index) {
        const x=cx+(r+w/2)*Math.cos(start), y=cy+(r+w/2)*Math.sin(start);
        glow(x,y,16,'#fff4c6cc');
        dot(x,y,4.3,'#fffbed');
      }
    });
  });
  // A little ringed planet at the focus, with extra orbits for short histories.
  const scale = Math.min(inner/220,2.35);
  const px = cx + (scale-1)*91;
  for (let r=inner-95;r>126*scale;r-=65) {
    arc(r,-pi/2,pi/2,1.5,'#f9d6aa66');
    const a = random()*pi-pi/2;
    star(cx+r*Math.cos(a),cy+r*Math.sin(a),14);
  }
  ctx.save();
  ctx.translate(px,cy);
  ctx.scale(scale,scale);
  ctx.rotate(-.39);
  glow(0,0,170,'#9869ffbb');
  glow(0,0,88,'#ffd48ecc');
  const planet = ctx.createRadialGradient(-26,-34,2,0,0,56);
  ['#fffce1','#ffda9a','#ee8eac','#6746b2','#31236a'].forEach((c,i) => planet.addColorStop(i/4,c));
  dot(0,0,56,planet);
  ctx.beginPath();
  ctx.ellipse(0,0,110,21,0,-1.08,pi+1.08);
  ctx.lineWidth=5;
  ctx.strokeStyle='#ffe7b7';
  ctx.shadowBlur=12;
  ctx.shadowColor='#ffc166';
  ctx.stroke();
  star(85,-51,17);
  star(-69,54,10);
  ctx.restore();

  star(73,68,24);
  text('MY LEISURE TIME    /    CREATOR YEARBOOK',112,69,'bold 24px Arial','#e8ddff');
  text('2026',1009,69,'bold 30px Arial','#ffdfaa','right');
  text('My creative',54,158,'bold 86px Arial','#fffaf4','left',478);
  text('orbit',554,154,'italic 100px Georgia','#ffe1a9');
  const [title, story] = signature(data);
  const gold = ctx.createLinearGradient(535,1650,995,1730);
  gold.addColorStop(0,'#ffdc95');
  gold.addColorStop(1,'#fff9e0');
  text(title,1010,1698,'italic 78px Georgia',gold,'right',434);
  text(story,1010,1783,'32px Arial','#fff8ee','right',620);
  ctx.fillStyle='#f4e1ff55';
  ctx.fillRect(68,1830,942,1);
  text(count(total,'approved post')+'   ·   '+count(rows.length,'active month')+'   ·   '+count(platforms.length,'platform'),68,1874,'bold 29px Arial','#e8ddff');
  star(991,1871,20);
}

export function initOrbit(report, notify) {
  const data = orbitData(report);
  if (!data) return false;
  const { rows, platforms, total } = data;
  const get = id => document.getElementById(id);
  const canvas = get('orbit-canvas');
  if (!canvas.getContext('2d')) return false;
  // Do not rasterize the 2 MP poster while the cover is loading.
  let painted = false;
  const paint = () => {
    if (painted) return;
    try {
      drawOrbit(canvas, data);
      painted = true;
    } catch {
      get('orbit').hidden = true;
      get('platform-fallback').hidden = false;
    }
  };
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(entry => entry.isIntersecting)) return;
      observer.disconnect();
      paint();
    });
    observer.observe(canvas);
  } else {
    paint();
    if (!painted) return false;
  }
  const dialog = get('orbit-dialog');
  const details = document.createElement('div');
  details.className = 'orbit-details';
  function add(parent, tag, value) {
    const node = document.createElement(tag);
    node.textContent = value;
    parent.append(node);
    return node;
  }
  const page = Array.from(document.querySelectorAll('.slide')).indexOf(canvas.closest('.slide')) + 1;
  add(details, 'small', String(page).padStart(2, '0') + '  /  YOUR PLATFORMS');
  add(details,'h2','My creative orbit');
  add(details,'p','Each ring shows one active month. The newest is on the outside.');
  const select = add(details,'select','');
  select.setAttribute('aria-label','Choose a month or the full year');
  const list = add(details,'div','');
  list.setAttribute('aria-live','polite');
  const periods = [...rows, {period: '', valid_links: total, platforms}];
  periods.forEach(({period,valid_links},i) => {
    const name = period ? monthName(period) : 'All months';
    select.add(new Option(name + ' · ' + count(valid_links,'approved post'), i));
  });
  function show(i) {
    select.selectedIndex = i;
    list.replaceChildren();
    const m = periods[i];
    for (const {name,works} of m.platforms) {
      const row = add(list,'div','');
      row.style.setProperty('--hue',hues[name]);
      add(row,'strong',name);
      add(row,'span',count(works,'post'));
      add(row,'b',percent(works,m.valid_links));
    }
  }
  select.onchange = () => show(select.selectedIndex);
  show(rows.length);
  const wide = get('orbit-wide');
  wide.replaceChildren(details);
  dialog.onclose = () => wide.append(details);
  function explore() {
    if (wide.offsetWidth) {
      select.focus({preventScroll:true});
    } else {
      get('orbit-small').append(details);
      dialog.showModal();
    }
  }
  get('orbit-more').onclick = explore;
  get('orbit-art').onclick = event => {
    const box = canvas.getBoundingClientRect();
    const x = (event.clientX-box.left)*canvas.width/box.width-cx;
    const y = (event.clientY-box.top)*canvas.height/box.height-cy;
    const i = rows.length-1-Math.floor((outer-Math.hypot(x,y))/bandWidth(rows));
    show(event.detail && x>=0 && i>=0 && i<rows.length ? i : rows.length);
    explore();
  };
  get('orbit-save').onclick = () => {
    paint();
    if (!painted) return;
    canvas.toBlob(blob => {
      if (!blob) return notify('Please take a screenshot to save your orbit.');
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'My-Creative-Orbit-2026.png';
      link.click();
      setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    }, 'image/png');
  };
  get('platform-fallback').hidden = true;
  get('orbit').hidden = false;
  return true;
}
