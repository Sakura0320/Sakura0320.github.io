/* SimonAKing/HomePage, commit 19b9016 (LGPL-3.0). Integrated for Finnian on
   2026-12-02. The wave path, anime.js timeline, introductory fade and fluid
   settings come from the original intro.pug, main.js and scripts.pug. */
(() => {
  'use strict';

  const textureUrl = new URL('background.png', document.currentScript.src).href;
  const corner = '<a class="github-corner" href="https://github.com/SimonAKing/HomePage" aria-label="SimonAKing 原版主页源码" target="_blank" rel="noopener noreferrer"><svg width="80" height="80" viewBox="0 0 250 250" style="fill:transparent; color:#fff; position: absolute; top: 0; border: 0; right: 0;" aria-hidden="true"><path d="M0,0 L115,115 L130,115 L142,142 L250,250 L250,0 Z"></path><path class="octo-arm" d="M128.3,109.0 C113.8,99.7 119.0,89.6 119.0,89.6 C122.0,82.7 120.5,78.6 120.5,78.6 C119.2,72.0 123.4,76.3 123.4,76.3 C127.3,80.9 125.5,87.3 125.5,87.3 C122.9,97.6 130.6,101.9 134.4,103.2" fill="currentColor" style="transform-origin: 130px 106px;"></path><path class="octo-body" d="M115.0,115.0 C114.9,115.1 118.7,116.5 119.8,115.4 L133.7,101.6 C136.9,99.2 139.9,98.4 142.2,98.6 C133.8,88.0 127.5,74.4 143.8,58.0 C148.5,53.4 154.0,51.2 159.7,51.0 C160.3,49.4 163.2,43.6 171.4,40.1 C171.4,40.1 176.1,42.5 178.8,56.2 C183.1,58.6 187.2,61.8 190.9,65.4 C194.5,69.0 197.7,73.2 200.1,77.6 C213.8,80.2 216.3,84.9 216.3,84.9 C212.7,93.1 206.9,96.0 205.4,96.6 C205.1,102.4 203.0,107.8 198.3,112.5 C181.9,128.9 168.3,122.5 157.7,114.1 C157.9,116.9 156.7,120.9 152.7,124.9 L141.0,136.5 C139.8,137.7 141.6,141.9 141.8,141.8 Z" fill="currentColor"></path></svg></a>';
  const wave = '<div class="shape-wrap"><svg class="shape" width="100%" height="100vh" preserveAspectRatio="none" viewBox="0 0 1440 800" xmlns:pathdata="http://www.codrops.com/"><path d="M -44,-50 C -52.71,28.52 15.86,8.186 184,14.69 383.3,22.39 462.5,12.58 638,14 835.5,15.6 987,6.4 1194,13.86 1661,30.68 1652,-36.74 1582,-140.1 1512,-243.5 15.88,-589.5 -44,-50 Z" pathdata:id="M -44,-50 C -137.1,117.4 67.86,445.5 236,452 435.3,459.7 500.5,242.6 676,244 873.5,245.6 957,522.4 1154,594 1593,753.7 1793,226.3 1582,-126 1371,-478.3 219.8,-524.2 -44,-50 Z"></path></svg></div>';
  const fluidDefaults = {
    SIM_RESOLUTION: 128, DYE_RESOLUTION: 1024, CAPTURE_RESOLUTION: 512,
    DENSITY_DISSIPATION: 1, VELOCITY_DISSIPATION: 0.2,
    PRESSURE: 0.8, PRESSURE_ITERATIONS: 20, CURL: 30,
    SPLAT_RADIUS: 0.25, SPLAT_FORCE: 6000, SHADING: true,
    COLORFUL: true, COLOR_UPDATE_SPEED: 10, PAUSED: false,
    BACK_COLOR: { r: 30, g: 31, b: 33 }, TRANSPARENT: false,
    BLOOM: true, BLOOM_ITERATIONS: 8, BLOOM_RESOLUTION: 256,
    BLOOM_INTENSITY: 0.4, BLOOM_THRESHOLD: 0.8, BLOOM_SOFT_KNEE: 0.7,
    SUNRAYS: true, SUNRAYS_RESOLUTION: 196, SUNRAYS_WEIGHT: 1.0
  };

  function node(name, className, text) {
    const el = document.createElement(name);
    el.className = className;
    if (text != null) el.textContent = text;
    return el;
  }

  function mount(host, options) {
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const intro = node('div', 'content content-intro');
    const inner = node('div', 'content-inner');
    const wrap = node('div', 'wrap fade');
    const name = node('h2', 'content-title', options.title);
    const subtitle = node('h3', 'content-subtitle');
    const enterButton = node('button', 'enter', options.enterLabel || 'PRESS START');
    enterButton.type = 'button';
    const arrows = ['arrow-1', 'arrow-2'].map(className => node('div', 'arrow ' + className));
    const arrowTarget = node('span', 'arrow-target');
    [...arrows, arrowTarget].forEach(el => el.setAttribute('aria-hidden', 'true'));
    wrap.innerHTML = corner;
    wrap.append(name, subtitle, enterButton);
    const menu = node('nav', 'intro-shortcuts');
    menu.setAttribute('aria-label', '个人主页栏目');
    for (const shortcut of options.shortcuts || []) {
      const link = node('a', '', shortcut.label);
      link.href = '#' + encodeURIComponent(shortcut.id);
      link.addEventListener('click', event => {
        event.preventDefault();
        enter(shortcut.id);
      });
      menu.append(link);
    }
    if (menu.childElementCount) wrap.append(menu);
    wrap.append(...arrows, arrowTarget);
    inner.append(wrap);
    intro.append(inner);
    intro.insertAdjacentHTML('beforeend', wave);
    const shape = intro.querySelector('.shape');
    const path = shape.querySelector('path');
    const originalPath = path.getAttribute('d');
    shape.setAttribute('aria-hidden', 'true');
    shape.style.transformOrigin = '50% 0%';
    host.classList.add('simon-intro');
    host.replaceChildren(intro);

    let state = 'hidden';
    let destination = null;
    let fluid = null;
    let canvas = null;
    let titleTimer;
    let revealFrame;
    let touchStart = null;

    function releaseCanvas() {
      if (canvas) canvas.removeEventListener('webglcontextlost', releaseCanvas);
      if (fluid) fluid.destroy();
      fluid = null;
      canvas?.remove();
      canvas = null;
    }

    function startCanvas() {
      if (canvas || state !== 'open' || motion.matches || document.hidden || !window.SimonFluid) return;
      canvas = document.createElement('canvas');
      canvas.setAttribute('aria-hidden', 'true');
      inner.prepend(canvas);
      try {
        fluid = window.SimonFluid(canvas, inner, { ...fluidDefaults }, textureUrl);
        canvas.addEventListener('webglcontextlost', releaseCanvas, { once: true });
      } catch {
        releaseCanvas();
      }
    }

    function showLetters() {
      const letters = Array.from(options.subtitle || '', (letter, index) => {
        const span = node('span', '', letter);
        span.style.setProperty('--letter-delay', (index + 1) * .05 + 's');
        return span;
      });
      subtitle.replaceChildren(...letters);
    }
    function replay() {
      if (state !== 'hidden') return;
      state = 'open';
      host.hidden = false;
      host.inert = false;
      intro.style.transform = '';
      shape.style.transform = '';
      path.setAttribute('d', originalPath);
      wrap.classList.remove('in');
      subtitle.textContent = '\u00a0';
      // Compute the starting translate before applying the original one-second reveal.
      wrap.getBoundingClientRect();
      revealFrame = requestAnimationFrame(() => {
        wrap.classList.add('in');
        if (motion.matches) showLetters();
        else titleTimer = setTimeout(showLetters, 270);
        startCanvas();
      });
    }

    function finish() {
      if (state !== 'leaving') return;
      window.anime?.remove([intro, shape, path]);
      state = 'hidden';
      releaseCanvas();
      host.hidden = true;
      options.onComplete?.(destination);
    }

    function enter(id = null) {
      if (state !== 'open') return;
      state = 'leaving';
      destination = id;
      cancelAnimationFrame(revealFrame);
      clearTimeout(titleTimer);
      host.inert = true;
      options.onEnter?.(id);
      if (motion.matches || !window.anime) {
        finish();
        return;
      }
      // Original switchPage() uses the following three parallel anime.js tweens.
      window.anime({ targets: intro, duration: 1100, easing: 'easeInOutSine', translateY: '-200vh' });
      window.anime({
        targets: shape,
        scaleY: [
          { value: [0.8, 1.8], duration: 550, easing: 'easeInQuad' },
          { value: 1, duration: 550, easing: 'easeOutQuad' }
        ]
      });
      window.anime({ targets: path, duration: 1100, easing: 'easeOutQuad', d: path.getAttribute('pathdata:id'), complete: finish });
    }

    enterButton.addEventListener('click', () => enter());
    arrowTarget.addEventListener('mouseenter', () => enter());
    arrowTarget.addEventListener('click', () => enter());
    host.addEventListener('wheel', event => {
      if (event.deltaY > 0 && !event.ctrlKey) enter();
    }, { passive: true });
    host.addEventListener('touchstart', event => { touchStart = event.touches.length === 1 ? event.touches[0] : null; }, { passive: true });
    host.addEventListener('touchend', event => {
      if (!touchStart) return;
      const end = event.changedTouches[0];
      const dx = end.clientX - touchStart.clientX;
      const dy = end.clientY - touchStart.clientY;
      touchStart = null;
      if (dy < -30 && -dy > Math.abs(dx)) enter();
    }, { passive: true });
    host.addEventListener('touchcancel', () => { touchStart = null; });
    document.addEventListener('visibilitychange', startCanvas);
    motion.addEventListener('change', () => {
      if (motion.matches) {
        if (state === 'leaving') finish();
        else releaseCanvas();
      } else startCanvas();
    });
    host.hidden = true;
    if (!options.initiallyHidden) replay();
    return { enter, replay };
  }

  window.SimonIntro = Object.freeze({ mount });
})();
