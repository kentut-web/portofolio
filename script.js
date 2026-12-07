// 1. Efek Tarik-Geser (Drag) dengan Tali Elastis + 3D Tilt pada ID Card
const cardStage = document.getElementById('cardStage');
const cardRig = document.getElementById('cardRig');
const lanyardHook = document.getElementById('lanyardHook');
const idCard = document.getElementById('idCard');
const glare = document.getElementById('cardGlare');
const ropeMain = document.getElementById('ropeMain');
const ropeShadow = document.getElementById('ropeShadow');
const ropeEdge = document.getElementById('ropeEdge');
const ropeHighlight = document.getElementById('ropeHighlight');
const ropeStitch = document.getElementById('ropeStitch');
const ropeEndAccent = document.getElementById('ropeEndAccent');
const ropeTextPath = document.getElementById('ropeTextPath');

if (cardStage && cardRig && idCard) {
  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let isDragging = false;
  let startX = 0;
  let startY = 0;

  // Posisi & kecepatan pegas (spring physics)
  let posX = prefersReduced ? 0 : 24;
  let posY = prefersReduced ? 0 : -95;
  let velX = 0;
  let velY = 0;
  let tiltX = 0;
  let tiltY = 0;
  let entranceTiltX = prefersReduced ? 0 : 12;
  let entranceTiltY = prefersReduced ? 0 : -16;
  let waitingForReveal = !prefersReduced;
  let lastDocW = 0;
  let lastDocH = 0;

  const stiffness = 0.12; // Kekakuan tali saat memantul kembali
  const damping = 0.78;   // Redaman ayunan
  const clampEl = lanyardHook ? (lanyardHook.querySelector('.lanyard-clamp') || lanyardHook) : null;

  function triggerCardEntrance() {
    if (prefersReduced || !waitingForReveal) return;
    waitingForReveal = false;
    velX = -4.2;
    velY = 2.8;
    idCard.classList.add('is-entering');
    setTimeout(() => {
      idCard.classList.remove('is-entering');
    }, 1400);
  }

  window.addEventListener('portfolio:reveal-hero', () => {
    setTimeout(triggerCardEntrance, 120);
  }, { once: true });

  function updateRope() {
    const ropeSvg = document.getElementById('lanyardRope');
    if (!ropeSvg || !ropeMain || !lanyardHook) return;

    const docW = document.documentElement.scrollWidth;
    const docH = document.documentElement.scrollHeight;
    if (docW !== lastDocW || docH !== lastDocH) {
      lastDocW = docW;
      lastDocH = docH;
      ropeSvg.setAttribute('viewBox', `0 0 ${docW} ${docH}`);
    }

    const scrollX = window.scrollX;
    const scrollY = window.scrollY;

    const stageRect = cardStage.getBoundingClientRect();
    const hookRect = (clampEl || lanyardHook).getBoundingClientRect();

    // Jangkar di bagian paling atas halaman dokumen (ikut tergulung saat scroll)
    const anchorX = stageRect.left + scrollX + stageRect.width / 2;
    const anchorY = 0;

    // Titik sambung di bagian atas pengait logam dalam koordinat dokumen
    const hookX = hookRect.left + scrollX + hookRect.width / 2;
    const hookY = hookRect.top + scrollY + 3;

    // Lengkungan natural saat kartu digeser
    const slackY = Math.max(12, (hookY - anchorY) * 0.08);
    const midX = (anchorX + hookX) / 2 + posX * 0.22;
    const midY = (anchorY + hookY) / 2 + slackY + Math.max(0, posY * 0.1);

    const dMain = `M ${anchorX} ${anchorY} Q ${midX} ${midY}, ${hookX} ${hookY}`;
    ropeMain.setAttribute('d', dMain);
    if (ropeShadow) ropeShadow.setAttribute('d', dMain);
    if (ropeEdge) ropeEdge.setAttribute('d', dMain);
    if (ropeHighlight) ropeHighlight.setAttribute('d', dMain);
    if (ropeStitch) ropeStitch.setAttribute('d', dMain);

    if (ropeEndAccent) {
      const endAngle = Math.atan2(hookY - midY, hookX - midX) * (180 / Math.PI) - 90;
      ropeEndAccent.setAttribute('transform', `translate(${hookX.toFixed(1)}, ${hookY.toFixed(1)}) rotate(${endAngle.toFixed(2)})`);
    }

    if (ropeTextPath && typeof ropeMain.getTotalLength === 'function') {
      const totalLen = ropeMain.getTotalLength();
      if (totalLen > 0) {
        ropeTextPath.setAttribute('startOffset', `${Math.max(36, totalLen - 38).toFixed(1)}`);
      }
    }
  }

  function animateCard() {
    if (!isDragging && !waitingForReveal) {
      // Tarik kembali ke posisi awal (0, 0) dengan efek pegas
      const forceX = -posX * stiffness;
      const forceY = -posY * stiffness;

      velX = (velX + forceX) * damping;
      velY = (velY + forceY) * damping;

      posX += velX;
      posY += velY;

      if (Math.abs(posX) < 0.05 && Math.abs(velX) < 0.05) {
        posX = 0;
        velX = 0;
      }
      if (Math.abs(posY) < 0.05 && Math.abs(velY) < 0.05) {
        posY = 0;
        velY = 0;
      }

      if (Math.abs(entranceTiltX) > 0.05 || Math.abs(entranceTiltY) > 0.05) {
        entranceTiltX *= 0.91;
        entranceTiltY *= 0.91;
      } else {
        entranceTiltX = 0;
        entranceTiltY = 0;
      }
    }

    // Kartu sedikit berayun miring mengikuti tarikan ke kiri/kanan
    const swingAngle = Math.max(-18, Math.min(18, posX * 0.08));
    cardRig.style.transform = `translate3d(${posX}px, ${posY}px, 0) rotate(${swingAngle}deg)`;
    idCard.style.transform = `rotateX(${tiltX + entranceTiltX}deg) rotateY(${tiltY + entranceTiltY}deg)`;

    updateRope();
    requestAnimationFrame(animateCard);
  }

  // Mulai tekan & tarik (mendukung Mouse & Layar Sentuh HP)
  cardRig.addEventListener('pointerdown', (e) => {
    waitingForReveal = false;
    entranceTiltX = 0;
    entranceTiltY = 0;
    idCard.classList.remove('is-entering');
    isDragging = true;
    cardRig.classList.add('is-dragging');
    cardRig.setPointerCapture(e.pointerId);
    startX = e.clientX - posX;
    startY = e.clientY - posY;
    velX = 0;
    velY = 0;
  });

  window.addEventListener('pointermove', (e) => {
    if (isDragging) {
      // Batasi jarak tarik maksimal agar tali terasa realistis
      const rawX = e.clientX - startX;
      const rawY = e.clientY - startY;
      posX = Math.max(-220, Math.min(220, rawX));
      posY = Math.max(-90, Math.min(240, rawY));
    }
  });

  function releaseCard() {
    if (!isDragging) return;
    isDragging = false;
    cardRig.classList.remove('is-dragging');
  }

  window.addEventListener('pointerup', releaseCard);
  window.addEventListener('pointercancel', releaseCard);

  // Efek 3D Tilt & kilau cahaya saat kursor bergerak di atas kartu
  idCard.addEventListener('mousemove', (e) => {
    const rect = idCard.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    const centerX = rect.width / 2;
    const centerY = rect.height / 2;

    tiltX = ((y - centerY) / centerY) * -10;
    tiltY = ((x - centerX) / centerX) * 10;

    if (glare) {
      glare.style.opacity = '1';
      glare.style.background = `radial-gradient(circle at ${x}px ${y}px, var(--glare-color), transparent 65%)`;
    }
  });

  idCard.addEventListener('mouseleave', () => {
    tiltX = 0;
    tiltY = 0;
    if (glare) {
      glare.style.opacity = '0';
    }
  });

  requestAnimationFrame(animateCard);
}

// 2. Fitur Lightbox (Klik foto karya untuk memperbesar)
const modal = document.getElementById('workModal');
const modalImg = document.getElementById('modalImg');
const modalTitle = document.getElementById('modalTitle');
const modalDesc = document.getElementById('modalDesc');
const closeModal = document.getElementById('closeModal');

document.querySelectorAll('.work-card').forEach(card => {
  card.addEventListener('click', () => {
    const imgElement = card.querySelector('img');
    modalImg.src = imgElement.src;
    modalTitle.textContent = card.dataset.title;
    modalDesc.textContent = card.dataset.desc;
    modal.classList.add('active');
  });
});

closeModal.addEventListener('click', () => {
  modal.classList.remove('active');
});

modal.addEventListener('click', (e) => {
  if (e.target === modal) {
    modal.classList.remove('active');
  }
});
// 3. Generate barcode SVG di ID Card
(function () {
  const svg = document.getElementById('barcode');
  if (!svg) return;

  const TOTAL = 200;
  let seed = 1987;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

  let x = 0, rects = '';
  while (x < TOTAL) {
    const bar = 1 + Math.floor(rand() * 3);
    const gap = 1 + Math.floor(rand() * 2);
    if (x + bar > TOTAL) break;
    rects += `<rect x="${x}" y="0" width="${bar}" height="38"/>`;
    x += bar + gap;
  }

  svg.setAttribute('viewBox', `0 0 ${TOTAL} 38`);
  svg.innerHTML = `<g fill="currentColor">${rects}</g>`;
})();
// 3. Fitur Kotak Saran & Lampiran Foto (Preview + Daftar Lokal)
const feedbackForm = document.getElementById('feedbackForm');
const senderNameInput = document.getElementById('senderName');
const senderNoteInput = document.getElementById('senderNote');
const senderPhotoInput = document.getElementById('senderPhoto');
const previewBox = document.getElementById('previewBox');
const photoPreview = document.getElementById('photoPreview');
const removePhotoBtn = document.getElementById('removePhotoBtn');
const feedbackList = document.getElementById('feedbackList');
const emptyFeedback = document.getElementById('emptyFeedback');
const feedbackCount = document.getElementById('feedbackCount');
const formStatus = document.getElementById('formStatus');

let currentPhotoDataUrl = '';
let totalFeedback = 0;

function resetPhotoPreview() {
  currentPhotoDataUrl = '';
  senderPhotoInput.value = '';
  photoPreview.src = '';
  previewBox.hidden = true;
}

senderPhotoInput.addEventListener('change', () => {
  const file = senderPhotoInput.files[0];
  if (!file) {
    resetPhotoPreview();
    return;
  }

  const maxSizeBytes = 2 * 1024 * 1024; // 2 MB
  if (file.size > maxSizeBytes) {
    formStatus.textContent = 'Ukuran foto melebihi 2 MB. Pilih file yang lebih kecil.';
    resetPhotoPreview();
    return;
  }

  const reader = new FileReader();
  reader.onload = (event) => {
    currentPhotoDataUrl = event.target.result;
    photoPreview.src = currentPhotoDataUrl;
    previewBox.hidden = false;
    formStatus.textContent = '';
  };
  reader.readAsDataURL(file);
});

removePhotoBtn.addEventListener('click', resetPhotoPreview);

feedbackForm.addEventListener('submit', (e) => {
  e.preventDefault();

  const name = senderNameInput.value.trim();
  const note = senderNoteInput.value.trim();
  if (!name || !note) return;

  if (emptyFeedback) {
    emptyFeedback.remove();
  }

  const item = document.createElement('div');
  item.className = 'feedback-item feedback-item--new';

  const topRow = document.createElement('div');
  topRow.className = 'feedback-item-top';

  const authorEl = document.createElement('strong');
  authorEl.textContent = name;

  const timeEl = document.createElement('span');
  timeEl.className = 'mono-tag';
  timeEl.textContent = new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

  topRow.append(authorEl, timeEl);

  const noteEl = document.createElement('p');
  noteEl.textContent = note;

  item.append(topRow, noteEl);

  if (currentPhotoDataUrl) {
    const imgEl = document.createElement('img');
    imgEl.src = currentPhotoDataUrl;
    imgEl.alt = `Foto saran dari ${name}`;
    item.appendChild(imgEl);
  }

  feedbackList.prepend(item);
  totalFeedback += 1;
  feedbackCount.textContent = `${totalFeedback} ITEM`;

  feedbackForm.reset();
  resetPhotoPreview();
  formStatus.textContent = 'Saran berhasil ditambahkan ke tampilan sesi ini.';
});

// 4. Dark / Light Mode Toggle
(function () {
  const root = document.documentElement;
  const toggleBtn = document.getElementById('themeToggle');
  const themeIcon = document.getElementById('themeIcon');
  const themeLabel = document.getElementById('themeLabel');
  const STORAGE_KEY = 'portfolio-theme-v2';

  if (!toggleBtn || !themeIcon || !themeLabel) return;

  const moonSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>`;
  const sunSvg = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2"/><path d="M12 20v2"/><path d="m4.93 4.93 1.41 1.41"/><path d="m17.66 17.66 1.41 1.41"/><path d="M2 12h2"/><path d="M20 12h2"/><path d="m6.34 17.66-1.41 1.41"/><path d="m19.07 4.93-1.41 1.41"/></svg>`;

  function applyTheme(theme, persist) {
    const isDark = theme === 'dark';
    root.setAttribute('data-theme', isDark ? 'dark' : 'light');
    themeIcon.innerHTML = isDark ? sunSvg : moonSvg;
    themeLabel.textContent = isDark ? 'LIGHT' : 'DARK';
    toggleBtn.setAttribute('aria-pressed', String(isDark));
    toggleBtn.setAttribute('aria-label', isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap');

    if (persist) {
      try {
        localStorage.setItem(STORAGE_KEY, isDark ? 'dark' : 'light');
      } catch (e) {
        // Abaikan jika storage tidak tersedia
      }
    }
  }

  const initialTheme = root.getAttribute('data-theme') === 'light' ? 'light' : 'dark';
  applyTheme(initialTheme, false);

  toggleBtn.addEventListener('click', () => {
    const current = root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
    applyTheme(current === 'dark' ? 'light' : 'dark', true);
  });
})();

// 5. Animasi Loading Pembuka & Transisi Scroll (Intersection Observer)
(function () {
  const root = document.documentElement;
  const loader = document.getElementById('pageLoader');
  const loaderBar = document.getElementById('loaderBar');
  const revealTargets = Array.from(document.querySelectorAll('[data-reveal]'));

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function markRevealedImmediately(el) {
    el.classList.add('is-visible', 'is-revealed');
  }

  function revealElement(el) {
    el.classList.add('is-visible');
    const onTransitionEnd = (e) => {
      if (e.target === el && e.propertyName === 'opacity') {
        el.classList.add('is-revealed');
        el.removeEventListener('transitionend', onTransitionEnd);
      }
    };
    el.addEventListener('transitionend', onTransitionEnd);
  }

  const heroTargets = revealTargets.filter((el) => el.dataset.reveal === 'hero');
  const scrollTargets = revealTargets.filter((el) => el.dataset.reveal !== 'hero');

  function startScrollReveals() {
    if (!revealTargets.length) return;

    if (prefersReduced || !('IntersectionObserver' in window)) {
      revealTargets.forEach(markRevealedImmediately);
      return;
    }

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        heroTargets.forEach(revealElement);
        window.dispatchEvent(new CustomEvent('portfolio:reveal-hero'));
      });
    });

    const observer = new IntersectionObserver(
      (entries, obs) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          revealElement(entry.target);
          obs.unobserve(entry.target);
        });
      },
      {
        threshold: 0.12,
        rootMargin: '0px 0px -48px 0px',
      }
    );

    scrollTargets.forEach((el) => observer.observe(el));
  }

  if (!loader || prefersReduced) {
    root.classList.remove('is-loading');
    if (loader) loader.hidden = true;
    startScrollReveals();
    return;
  }

  let pageLoaded = document.readyState === 'complete';
  if (!pageLoaded) {
    window.addEventListener('load', () => {
      pageLoaded = true;
    }, { once: true });
  }

  const minDuration = 900;
  const maxDuration = 2200;
  const startTime = performance.now();

  function finishLoader() {
    if (loaderBar) loaderBar.style.width = '100%';

    setTimeout(() => {
      loader.classList.add('is-done');
      root.classList.remove('is-loading');
      startScrollReveals();
      loader.addEventListener('transitionend', () => {
        loader.hidden = true;
      }, { once: true });
    }, 150);
  }

  function stepLoader(now) {
    const elapsed = now - startTime;
    const rawProgress = Math.min(1, elapsed / minDuration);
    const eased = 1 - Math.pow(1 - rawProgress, 3);
    const canComplete = pageLoaded || elapsed >= maxDuration;
    const pct = canComplete ? Math.round(eased * 100) : Math.min(92, Math.round(eased * 92));

    if (loaderBar) loaderBar.style.width = `${pct}%`;

    if (rawProgress >= 1 && canComplete) {
      finishLoader();
      return;
    }

    requestAnimationFrame(stepLoader);
  }

  requestAnimationFrame(stepLoader);
})();

// 6. Background Luar Angkasa: Bintang & Meteor Berjatuhan
(function () {
  const canvas = document.getElementById('spaceCanvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const prefersReduced =
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  let width = 0;
  let height = 0;
  let dpr = 1;
  let stars = [];
  let meteors = [];
  let lastSpawn = 0;

  function isDarkMode() {
    return document.documentElement.getAttribute('data-theme') !== 'light';
  }

  function createStars() {
    const count = Math.min(130, Math.max(60, Math.floor((width * height) / 13000)));
    stars = [];
    for (let i = 0; i < count; i++) {
      const roll = Math.random();
      let tone = 'gray';
      if (roll > 0.72) tone = 'purple';
      else if (roll > 0.92) tone = 'orange';

      stars.push({
        x: Math.random() * width,
        y: Math.random() * height,
        r: 0.55 + Math.random() * 1.25,
        baseAlpha: 0.25 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        speed: 0.008 + Math.random() * 0.02,
        tone,
      });
    }
  }

  function spawnMeteor() {
    const fromTop = Math.random() > 0.3;
    const startX = fromTop ? Math.random() * width * 0.95 : -40;
    const startY = fromTop ? -40 : Math.random() * height * 0.45;
    const angle = (34 + Math.random() * 12) * (Math.PI / 180);
    const speed = 7 + Math.random() * 6;
    const length = 95 + Math.random() * 110;
    const roll = Math.random();
    const tone = roll < 0.58 ? 'purple' : roll < 0.85 ? 'gray' : 'orange';

    meteors.push({
      x: startX,
      y: startY,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      length,
      width: 1.2 + Math.random() * 1.1,
      alpha: 0.85 + Math.random() * 0.15,
      tone,
    });
  }

  function getToneRgba(tone, alpha, dark) {
    if (tone === 'purple') {
      return dark ? `rgba(167, 139, 250, ${alpha})` : `rgba(109, 40, 217, ${alpha * 0.75})`;
    }
    if (tone === 'orange') {
      return dark ? `rgba(255, 115, 56, ${alpha})` : `rgba(255, 77, 0, ${alpha * 0.7})`;
    }
    return dark ? `rgba(220, 220, 232, ${alpha})` : `rgba(60, 60, 75, ${alpha * 0.55})`;
  }

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    createStars();
  }

  function renderFrame(now) {
    const dark = isDarkMode();
    ctx.clearRect(0, 0, width, height);

    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      if (!prefersReduced) {
        s.phase += s.speed;
      }
      const twinkle = 0.65 + 0.35 * Math.sin(s.phase);
      const alpha = s.baseAlpha * twinkle;
      ctx.fillStyle = getToneRgba(s.tone, alpha, dark);
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
      ctx.fill();
    }

    if (!prefersReduced) {
      if (now - lastSpawn > 950 + Math.random() * 1100 && meteors.length < 5) {
        spawnMeteor();
        lastSpawn = now;
      }

      for (let i = meteors.length - 1; i >= 0; i--) {
        const m = meteors[i];
        m.x += m.vx;
        m.y += m.vy;

        const norm = Math.hypot(m.vx, m.vy) || 1;
        const tailX = m.x - (m.vx / norm) * m.length;
        const tailY = m.y - (m.vy / norm) * m.length;

        const grad = ctx.createLinearGradient(m.x, m.y, tailX, tailY);
        grad.addColorStop(0, getToneRgba(m.tone, m.alpha, dark));
        grad.addColorStop(0.35, getToneRgba(m.tone, m.alpha * 0.42, dark));
        grad.addColorStop(1, getToneRgba(m.tone, 0, dark));

        ctx.strokeStyle = grad;
        ctx.lineWidth = m.width;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(m.x, m.y);
        ctx.lineTo(tailX, tailY);
        ctx.stroke();

        ctx.fillStyle = getToneRgba(m.tone, Math.min(1, m.alpha + 0.1), dark);
        ctx.beginPath();
        ctx.arc(m.x, m.y, m.width * 1.15, 0, Math.PI * 2);
        ctx.fill();

        if (m.x - m.length > width + 80 || m.y - m.length > height + 80) {
          meteors.splice(i, 1);
        }
      }

      requestAnimationFrame(renderFrame);
    }
  }

  resize();
  window.addEventListener('resize', resize);

  if (!prefersReduced) {
    spawnMeteor();
    lastSpawn = performance.now();
    requestAnimationFrame(renderFrame);
  } else {
    renderFrame(0);
  }
})();

// 7. Highlight Menu Dashboard Aktif Saat Scroll
(function () {
  const navLinks = Array.from(document.querySelectorAll('.dash-link[data-section]'));
  if (!navLinks.length) return;

  const sectionIds = ['home', 'tentang', 'portofolio', 'kontak'];
  const sections = sectionIds
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function setActive(id) {
    navLinks.forEach((link) => {
      link.classList.toggle('is-active', link.dataset.section === id);
    });
  }

  function updateActiveSection() {
    const scrollPos = window.scrollY + 180;
    let activeId = 'home';

    for (let i = 1; i < sections.length; i++) {
      const sec = sections[i];
      if (sec.offsetTop <= scrollPos) {
        activeId = sec.id;
      }
    }

    if (window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 24) {
      activeId = 'kontak';
    }

    setActive(activeId);
  }

  navLinks.forEach((link) => {
    link.addEventListener('click', () => {
      setActive(link.dataset.section);
    });
  });

  window.addEventListener('scroll', updateActiveSection, { passive: true });
  updateActiveSection();
})();

// 6. Tombol Salin Email di Bagian Kontak
(function () {
  const copyBtn = document.getElementById('copyEmailBtn');
  const copyStatus = document.getElementById('copyEmailStatus');
  if (!copyBtn || !copyStatus) return;

  let statusTimer = null;

  function showCopiedMessage(email) {
    copyStatus.textContent = `Email tersalin: ${email}`;
    clearTimeout(statusTimer);
    statusTimer = setTimeout(() => {
      copyStatus.textContent = '';
    }, 3000);
  }

  copyBtn.addEventListener('click', async () => {
    const email = copyBtn.dataset.email;
    if (!email) return;

    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(email);
        showCopiedMessage(email);
        return;
      } catch (e) {
        // Fallback ke textarea sementara di bawah
      }
    }

    const tempInput = document.createElement('textarea');
    tempInput.value = email;
    tempInput.setAttribute('readonly', '');
    tempInput.style.position = 'fixed';
    tempInput.style.opacity = '0';
    document.body.appendChild(tempInput);
    tempInput.select();
    try {
      document.execCommand('copy');
      showCopiedMessage(email);
    } catch (e) {
      copyStatus.textContent = `Salin manual: ${email}`;
    } finally {
      document.body.removeChild(tempInput);
    }
  });
})();