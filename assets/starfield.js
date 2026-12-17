(function () {
  'use strict';

  var canvas = document.getElementById('starfield');
  if (!canvas) return;
  var ctx = canvas.getContext('2d');
  if (!ctx) return;

  var reduceMotion = false;
  try {
    reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch (error) {}

  var bg = document.createElement('canvas');
  var bgCtx = bg.getContext('2d');

  var width = 0;
  var height = 0;
  var dpr = 1;
  var stars = [];
  var shooting = [];
  var nextShootAt = performance.now() + 3200;

  var palette = ['#ffffff', '#e8f0ff', '#d6e4ff', '#e2d9ff', '#ffe8cf', '#ffdcec'];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildStars() {
    stars = [];
    var target = Math.min(520, Math.round((width * height) / 2100));
    for (var i = 0; i < target; i += 1) {
      var depth = Math.random();
      var layer = depth < 0.3 ? 0 : depth < 0.72 ? 1 : 2;
      stars.push({
        x: rand(0, width),
        y: rand(0, height),
        radius: layer === 0 ? rand(0.4, 0.7) : layer === 1 ? rand(0.85, 1.3) : rand(1.4, 2.2),
        layer: layer,
        alpha: layer === 0 ? rand(0.35, 0.55) : layer === 1 ? rand(0.55, 0.8) : rand(0.8, 1),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.5, 1.8),
        color: palette[(Math.random() * palette.length) | 0],
        flare: layer === 2 && Math.random() > 0.5
      });
    }
  }

  function renderBackground() {
    var sky = bgCtx.createLinearGradient(0, 0, 0, height);
    sky.addColorStop(0, '#10143a');
    sky.addColorStop(0.3, '#1c194c');
    sky.addColorStop(0.56, '#281745');
    sky.addColorStop(0.82, '#1d1239');
    sky.addColorStop(1, '#0d0b24');
    bgCtx.fillStyle = sky;
    bgCtx.fillRect(0, 0, width, height);

    var max = Math.max(width, height);
    var clouds = [
      { x: width * 0.13, y: height * 0.01, r: max * 0.74, tone: '96, 136, 240', alpha: 0.5 },
      { x: width * 0.9, y: height * 0.1, r: max * 0.58, tone: '154, 96, 220', alpha: 0.42 },
      { x: width * 0.58, y: height * 0.46, r: max * 0.62, tone: '210, 112, 182', alpha: 0.34 },
      { x: width * 0.2, y: height * 0.92, r: max * 0.6, tone: '62, 134, 210', alpha: 0.36 },
      { x: width * 0.86, y: height * 0.9, r: max * 0.55, tone: '218, 120, 162', alpha: 0.28 }
    ];
    for (var i = 0; i < clouds.length; i += 1) {
      var cloud = clouds[i];
      var radial = bgCtx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r);
      radial.addColorStop(0, 'rgba(' + cloud.tone + ',' + cloud.alpha + ')');
      radial.addColorStop(0.36, 'rgba(' + cloud.tone + ',' + (cloud.alpha * 0.55) + ')');
      radial.addColorStop(0.72, 'rgba(' + cloud.tone + ',' + (cloud.alpha * 0.18) + ')');
      radial.addColorStop(1, 'rgba(' + cloud.tone + ',0)');
      bgCtx.fillStyle = radial;
      bgCtx.fillRect(0, 0, width, height);
    }

    var band = bgCtx.createLinearGradient(0, 0, width, 0);
    band.addColorStop(0, 'rgba(150, 180, 255, 0)');
    band.addColorStop(0.18, 'rgba(185, 205, 255, 0.12)');
    band.addColorStop(0.5, 'rgba(240, 210, 255, 0.16)');
    band.addColorStop(0.82, 'rgba(150, 185, 255, 0.1)');
    band.addColorStop(1, 'rgba(250, 190, 245, 0)');
    bgCtx.save();
    bgCtx.translate(width / 2, height / 2);
    bgCtx.rotate(-0.3);
    bgCtx.translate(-width / 2, -height / 2);
    bgCtx.fillStyle = band;
    bgCtx.fillRect(-width * 0.25, height * 0.04, width * 1.5, height * 0.3);
    bgCtx.restore();
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    bg.width = canvas.width;
    bg.height = canvas.height;
    bgCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    buildStars();
    renderBackground();
  }

  function paintStars(time) {
    for (var i = 0; i < stars.length; i += 1) {
      var star = stars[i];
      var twinkle = reduceMotion ? 1 : 0.72 + 0.28 * Math.sin(time * 0.0012 * star.speed + star.phase);
      ctx.globalAlpha = star.alpha * twinkle;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
      if (star.flare) {
        var len = star.radius * 4;
        ctx.globalAlpha = star.alpha * twinkle * 0.65;
        ctx.strokeStyle = star.color;
        ctx.lineWidth = 0.6;
        ctx.beginPath();
        ctx.moveTo(star.x - len, star.y);
        ctx.lineTo(star.x + len, star.y);
        ctx.moveTo(star.x, star.y - len);
        ctx.lineTo(star.x, star.y + len);
        ctx.stroke();
      }
    }
    ctx.globalAlpha = 1;
  }

  function spawnShootingStar(time) {
    var angle = rand(0.55, 0.85);
    var speed = rand(0.55, 0.85) * Math.max(width, 500);
    shooting.push({
      x: rand(width * 0.15, width * 0.9),
      y: rand(height * 0.03, height * 0.35),
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      born: time
    });
  }

  function paintShootingStars(time) {
    for (var i = shooting.length - 1; i >= 0; i -= 1) {
      var meteor = shooting[i];
      var dt = (time - meteor.born) / 1000;
      if (dt > 1.2) {
        shooting.splice(i, 1);
        continue;
      }
      var headX = meteor.x + meteor.vx * dt;
      var headY = meteor.y + meteor.vy * dt;
      var tail = 9;
      var gradient = ctx.createLinearGradient(headX, headY, headX - meteor.vx * tail, headY - meteor.vy * tail);
      gradient.addColorStop(0, 'rgba(255, 250, 235, 0.9)');
      gradient.addColorStop(0.3, 'rgba(190, 215, 255, 0.45)');
      gradient.addColorStop(1, 'rgba(190, 215, 255, 0)');
      ctx.strokeStyle = gradient;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(headX, headY);
      ctx.lineTo(headX - meteor.vx * tail, headY - meteor.vy * tail);
      ctx.stroke();
    }
  }

  function frame(time) {
    if (document.documentElement.getAttribute('data-portal-theme') !== 'dark') {
      ctx.clearRect(0, 0, width, height);
      return;
    }
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(bg, 0, 0, width, height);
    paintStars(time);
    if (!reduceMotion && time > nextShootAt) {
      spawnShootingStar(time);
      nextShootAt = time + rand(4200, 9000);
    }
    paintShootingStars(time);
  }

  function loop(time) {
    frame(time);
    if (!reduceMotion) {
      window.requestAnimationFrame(loop);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  if (reduceMotion) {
    frame(performance.now());
  } else {
    window.requestAnimationFrame(loop);
  }
})();
