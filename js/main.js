/* ============================================================
   交互逻辑：光标 / 视差 / 打字机 / 滚动动画 / 3D 倾斜 / 磁吸按钮
   ============================================================ */

(() => {
  'use strict';

  const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ---------- 1. 自定义光标 ---------- */
  if (finePointer && !reducedMotion) {
    const dot = document.getElementById('cursorDot');
    const ring = document.getElementById('cursorRing');
    let mx = innerWidth / 2, my = innerHeight / 2;
    let rx = mx, ry = my; // ring 延迟跟随

    addEventListener('mousemove', (e) => {
      mx = e.clientX; my = e.clientY;
      dot.style.left = mx + 'px';
      dot.style.top = my + 'px';
    }, { passive: true });

    (function ringLoop() {
      rx += (mx - rx) * 0.16;
      ry += (my - ry) * 0.16;
      ring.style.left = rx + 'px';
      ring.style.top = ry + 'px';
      requestAnimationFrame(ringLoop);
    })();

    // 悬停在可交互元素上时光圈放大
    const hoverTargets = 'a, button, [data-cursor], .tilt, .work-card';
    document.addEventListener('mouseover', (e) => {
      if (e.target.closest(hoverTargets)) ring.classList.add('hovering');
    });
    document.addEventListener('mouseout', (e) => {
      if (e.target.closest(hoverTargets)) ring.classList.remove('hovering');
    });
  }

  /* ---------- 2. Hero 光斑鼠标视差 ---------- */
  const blobs = document.querySelectorAll('.blob');
  if (blobs.length && finePointer && !reducedMotion) {
    let tx = 0, ty = 0, cx = 0, cy = 0;
    addEventListener('mousemove', (e) => {
      tx = (e.clientX / innerWidth - 0.5) * 2;
      ty = (e.clientY / innerHeight - 0.5) * 2;
    }, { passive: true });

    (function parallaxLoop() {
      cx += (tx - cx) * 0.06;
      cy += (ty - cy) * 0.06;
      blobs.forEach((b) => {
        const depth = parseFloat(b.dataset.depth) || 0.03;
        b.style.transform = `translate3d(${cx * depth * 1000}px, ${cy * depth * 1000}px, 0)`;
      });
      requestAnimationFrame(parallaxLoop);
    })();
  }

  /* ---------- 3. 打字机 ---------- */
  const typeEl = document.getElementById('typewriter');
  if (typeEl && !reducedMotion) {
    const phrases = [
      'GraminZhao · 个人摄影师',
      'AIGC 视频创作者',
      '摄影 / 摄像 / 剪辑',
      'AI 产品探索者 · Vibe Coding',
      '未来的 OPC 一人公司主理人',
    ];
    let pi = 0, ci = 0, deleting = false;

    (function typeLoop() {
      const phrase = phrases[pi];
      typeEl.textContent = phrase.slice(0, ci);

      let delay = deleting ? 45 : 110;
      if (!deleting && ci === phrase.length) { delay = 2200; deleting = true; }
      else if (deleting && ci === 0) { deleting = false; pi = (pi + 1) % phrases.length; delay = 500; }
      else ci += deleting ? -1 : 1;

      setTimeout(typeLoop, delay);
    })();
  } else if (typeEl) {
    typeEl.textContent = 'GraminZhao · 个人摄影师';
  }

  /* ---------- 4. 滚动：进度条 / 导航状态 / 时间线生长 ---------- */
  const progress = document.getElementById('scrollProgress');
  const nav = document.getElementById('nav');
  const timeline = document.getElementById('timeline');
  const tlProgress = document.getElementById('timelineProgress');
  let ticking = false;

  function onScroll() {
    const st = scrollY;
    const max = document.documentElement.scrollHeight - innerHeight;
    progress.style.width = (max > 0 ? (st / max) * 100 : 0) + '%';

    nav.classList.toggle('scrolled', st > 40);

    if (timeline && tlProgress) {
      const r = timeline.getBoundingClientRect();
      const p = Math.min(Math.max((innerHeight * 0.65 - r.top) / r.height, 0), 1);
      tlProgress.style.height = p * 100 + '%';
    }
    ticking = false;
  }

  addEventListener('scroll', () => {
    if (!ticking) { requestAnimationFrame(onScroll); ticking = true; }
  }, { passive: true });
  onScroll();

  /* ---------- 5. 滚动入场动画（IntersectionObserver） ---------- */
  const io = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        en.target.classList.add('in-view');
        // 数字计数器
        en.target.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(en.target);
      }
    });
  }, { threshold: 0.18, rootMargin: '0px 0px -6% 0px' });

  document.querySelectorAll('.reveal').forEach((el) => io.observe(el));

  function countUp(el) {
    if (el.dataset.done) return;
    el.dataset.done = '1';
    const target = parseInt(el.dataset.count, 10) || 0;
    const dur = 1400;
    const t0 = performance.now();
    (function step(t) {
      const p = Math.min((t - t0) / dur, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(target * eased);
      if (p < 1) requestAnimationFrame(step);
    })(t0);
  }

  /* ---------- 6. 导航高亮当前 Section（scrollspy） ---------- */
  const sections = document.querySelectorAll('section[id], header[id]');
  const navLinks = document.querySelectorAll('.nav-link');
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((en) => {
      if (en.isIntersecting) {
        navLinks.forEach((l) => {
          l.classList.toggle('active', l.getAttribute('href') === '#' + en.target.id);
        });
      }
    });
  }, { rootMargin: '-42% 0px -52% 0px' });
  sections.forEach((s) => spy.observe(s));

  /* ---------- 7. 移动端菜单 ---------- */
  const toggle = document.getElementById('navToggle');
  const links = document.getElementById('navLinks');
  if (toggle && links) {
    toggle.addEventListener('click', () => links.classList.toggle('open'));
    links.addEventListener('click', (e) => {
      if (e.target.tagName === 'A') links.classList.remove('open');
    });
  }

  /* ---------- 8. 卡片 3D 倾斜 + 光斑跟随 ---------- */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll('.tilt').forEach((card) => {
      const maxTilt = 7;
      card.addEventListener('mousemove', (e) => {
        const r = card.getBoundingClientRect();
        const px = (e.clientX - r.left) / r.width;
        const py = (e.clientY - r.top) / r.height;
        const rotY = (px - 0.5) * maxTilt * 2;
        const rotX = (0.5 - py) * maxTilt * 2;
        card.style.transform =
          `perspective(900px) rotateX(${rotX}deg) rotateY(${rotY}deg) translateY(-4px)`;
        card.style.setProperty('--mx', px * 100 + '%');
        card.style.setProperty('--my', py * 100 + '%');
      }, { passive: true });

      card.addEventListener('mouseleave', () => {
        card.style.transition = 'transform 0.5s cubic-bezier(0.22, 1, 0.36, 1)';
        card.style.transform = '';
        setTimeout(() => (card.style.transition = ''), 500);
      });
    });
  }

  /* ---------- 9. 磁吸按钮 ---------- */
  if (finePointer && !reducedMotion) {
    document.querySelectorAll('.magnetic').forEach((el) => {
      const strength = 0.28;
      el.addEventListener('mousemove', (e) => {
        const r = el.getBoundingClientRect();
        const dx = e.clientX - (r.left + r.width / 2);
        const dy = e.clientY - (r.top + r.height / 2);
        el.style.transform = `translate(${dx * strength}px, ${dy * strength}px)`;
      }, { passive: true });
      el.addEventListener('mouseleave', () => { el.style.transform = ''; });
    });
  }

  /* ---------- 10. Hero 内容滚动视差淡出 ---------- */
  const heroContent = document.getElementById('heroContent');
  if (heroContent && !reducedMotion) {
    addEventListener('scroll', () => {
      const p = Math.min(scrollY / innerHeight, 1);
      heroContent.style.transform = `translateY(${p * -60}px)`;
      heroContent.style.opacity = String(1 - p * 0.9);
    }, { passive: true });
  }

  /* ---------- 11. 衣晴宣传片，保留直接打开视频的链接 ---------- */
  const film = document.getElementById('yiqing-film');
  if (film?.showModal) {
    const video = film.querySelector('video');
    document.querySelectorAll('#yiqing [data-film]').forEach((link) => {
      link.addEventListener('click', (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        film.showModal();
        video.play().catch(() => { /* 浏览器限制自动播放时仍可使用原生控件 */ });
      });
    });
    film.querySelector('button').addEventListener('click', () => film.close());
    film.addEventListener('click', (event) => {
      if (event.target === film) film.close();
    });
    film.addEventListener('close', () => video.pause());
  }
})();
