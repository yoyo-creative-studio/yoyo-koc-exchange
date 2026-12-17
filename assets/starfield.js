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

  var width = 0;
  var height = 0;
  var dpr = 1;
  var stars = [];
  var shooting = [];
  var nextShootAt = performance.now() + 3500;
  var lastTime = 0;

  var starPalette = ['#ffffff', '#e8f0ff', '#cfe0ff', '#d8d2ff', '#ffe9c9', '#ffd9e8'];

  function rand(min, max) {
    return min + Math.random() * (max - min);
  }

  function buildStars() {
    stars = [];
    var target = Math.min(560, Math.round((width * height) / 1900));
    for (var i = 0; i < target; i += 1) {
      var depth = Math.random();
      var layer = depth < 0.3 ? 0 : depth < 0.72 ? 1 : 2;
      stars.push({
        x: rand(0, width),
        y: rand(0, height),
        radius: layer === 0 ? rand(0.45, 0.75) : layer === 1 ? rand(0.9, 1.4) : rand(1.5, 2.4),
        layer: layer,
        alpha: layer === 0 ? rand(0.42, 0.68) : layer === 1 ? rand(0.68, 0.9) : rand(0.85, 1),
        phase: rand(0, Math.PI * 2),
        speed: rand(0.5, 1.8),
        color: starPalette[(Math.random() * starPalette.length) | 0],
        flare: layer === 2 && Math.random() > 0.55
      });
    }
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
    buildStars();
  }

  function paintSky() {
    var gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, '#05070f');
    gradient.addColorStop(0.42, '#0b1128');
    gradient.addColorStop(0.74, '#120e2a');
    gradient.addColorStop(1, '#0a0a18');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);
  }

  function paintNebula(time) {
    var breathe = reduceMotion ? 1 : 1 + 0.05 * Math.sin(time * 0.00018);
    var clouds = [
      { x: width * 0.16, y: height * 0.12, r: Math.max(width, height) * 0.55, tone: '72, 108, 205', alpha: 0.24 },
      { x: width * 0.9, y: height * 0.42, r: Math.max(width, height) * 0.52, tone: '156, 82, 190', alpha: 0.2 },
      { x: width * 0.5, y: height * 1.02, r: Math.max(width, height) * 0.58, tone: '198, 96, 160', alpha: 0.16 }
    ];
    for (var i = 0; i < clouds.length; i += 1) {
      var cloud = clouds[i];
      var radial = ctx.createRadialGradient(cloud.x, cloud.y, 0, cloud.x, cloud.y, cloud.r * breathe);
      radial.addColorStop(0, 'rgba(' + cloud.tone + ',' + cloud.alpha + ')');
      radial.addColorStop(0.55, 'rgba(' + cloud.tone + ',' + cloud.alpha * 0.4 + ')');
      radial.addColorStop(1, 'rgba(' + cloud.tone + ',0)');
      ctx.fillStyle = radial;
      ctx.fillRect(0, 0, width, height);
    }
  }

  function paintMilkyWay(time) {
    var band = ctx.createLinearGradient(0, 0, width, 0);
    var drift = reduceMotion ? 0 : Math.sin(time * 0.00008) * 0.04;
    band.addColorStop(0, 'rgba(140, 170, 255, 0)');
    band.addColorStop(0.18, 'rgba(170, 195, 255,' + (0.07 + drift) + ')');
    band.addColorStop(0.5, 'rgba(236, 205, 255,' + (0.1 + drift) + ')');
    band.addColorStop(0.82, 'rgba(140, 175, 255,' + (0.06 + drift) + ')');
    band.addColorStop(1, 'rgba(246, 183, 239, 0)');
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.rotate(-0.32);
    ctx.translate(-width / 2, -height / 2);
    ctx.fillStyle = band;
    ctx.fillRect(-width * 0.25, height * 0.02, width * 1.5, height * 0.24);
    ctx.restore();
  }

  function paintStars(time) {
    for (var i = 0; i < stars.length; i += 1) {
      var star = stars[i];
      var twinkle = reduceMotion ? 1 : 0.72 + 0.28 * Math.sin(time * 0.0012 * star.speed + star.phase);
      var alpha = star.alpha * twinkle;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = star.color;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
      ctx.fill();
      if (star.flare) {
        var len = star.radius * 4;
        ctx.globalAlpha = alpha * 0.65;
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
    var startX = rand(width * 0.15, width * 0.9);
    var startY = rand(height * 0.03, height * 0.35);
    var angle = rand(0.55, 0.85);
    var speed = rand(0.55, 0.85) * Math.max(width, 500);
    shooting.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      decay: rand(0.8, 1.1),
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
      var tail = 9;
      var headX = meteor.x + meteor.vx * dt;
      var headY = meteor.y + meteor.vy * dt;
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
    paintSky();
    paintNebula(time);
    paintMilkyWay(time);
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
