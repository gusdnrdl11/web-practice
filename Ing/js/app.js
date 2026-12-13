(() => {
  'use strict';

  const KEYS = {
    email: 'hansung.profile.v1.email',
    guestbook: 'hansung.profile.v1.guestbook',
    authors: 'hansung.profile.v1.authors',
    session: 'hansung.profile.v1.session',
    music: 'hansung.profile.v1.music'
  };
  const page = document.body.dataset.page;
  const isEntry = !page;
  const isEmbeddedPage = window.self !== window.top;
  if (isEmbeddedPage) document.body.classList.add('embedded-page');

  function readJSON(storage, key, fallback) {
    const raw = storage.getItem(key);
    if (raw === null) return fallback;
    return JSON.parse(raw);
  }

  function normalizedEmail(value) {
    return value.trim().toLowerCase();
  }

  function enterProfile(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const emailInput = form.elements.email;
    const error = document.getElementById('entry-error');
    const email = emailInput.value.trim();
    error.textContent = '';
    if (!email || !emailInput.checkValidity()) {
      error.textContent = '올바른 이메일 주소를 입력해 주세요.';
      emailInput.focus();
      return;
    }
    if (!form.elements.consent.checked) {
      error.textContent = '브라우저 저장 안내에 동의해야 입장할 수 있습니다.';
      form.elements.consent.focus();
      return;
    }

    let previousEmail;
    let previousAuthors;
    let previousSession;
    let previousMusic;
    try {
      previousEmail = localStorage.getItem(KEYS.email);
      previousAuthors = localStorage.getItem(KEYS.authors);
      previousSession = sessionStorage.getItem(KEYS.session);
      previousMusic = sessionStorage.getItem(KEYS.music);
      let authors = readJSON(localStorage, KEYS.authors, {});
      if (!authors || typeof authors !== 'object' || Array.isArray(authors)) authors = {};
      const normalized = normalizedEmail(email);
      let authorId = Object.keys(authors).find(id => typeof authors[id] === 'string' && normalizedEmail(authors[id]) === normalized);
      if (!authorId) {
        authorId = `author-${crypto.randomUUID()}`;
        authors[authorId] = normalized;
      }
      localStorage.setItem(KEYS.email, email);
      localStorage.setItem(KEYS.authors, JSON.stringify(authors));
      sessionStorage.setItem(KEYS.session, JSON.stringify({ entered: true, authorId, email: normalized }));
      let music = {};
      try { music = readJSON(sessionStorage, KEYS.music, {}); } catch { music = {}; }
      sessionStorage.setItem(KEYS.music, JSON.stringify({
        currentTime: Number.isFinite(music.currentTime) ? music.currentTime : 0,
        volume: Number.isFinite(music.volume) ? music.volume : 0.2,
        muted: Boolean(music.muted),
        playing: true,
        trackIndex: Number.isInteger(music.trackIndex) ? music.trackIndex : 0
      }));
      window.location.href = 'pages/home.html';
    } catch {
      try {
        if (previousEmail === null) localStorage.removeItem(KEYS.email);
        else if (previousEmail !== undefined) localStorage.setItem(KEYS.email, previousEmail);
        if (previousAuthors === null) localStorage.removeItem(KEYS.authors);
        else if (previousAuthors !== undefined) localStorage.setItem(KEYS.authors, previousAuthors);
        if (previousSession === null || previousSession === undefined) sessionStorage.removeItem(KEYS.session);
        else sessionStorage.setItem(KEYS.session, previousSession);
        if (previousMusic === null || previousMusic === undefined) sessionStorage.removeItem(KEYS.music);
        else sessionStorage.setItem(KEYS.music, previousMusic);
      } catch { /* 저장소가 차단된 경우 오류 메시지를 우선 표시합니다. */ }
      error.textContent = '브라우저 저장에 실패했습니다. 저장 공간 설정을 확인하고 다시 시도해 주세요.';
    }
  }

  function hasValidSession() {
    try {
      const session = readJSON(sessionStorage, KEYS.session, null);
      return Boolean(session && session.entered === true && typeof session.authorId === 'string');
    } catch { return false; }
  }

  function buildShell() {
    const shell = document.getElementById('site-shell');
    if (!shell) return;
    if (!hasValidSession()) {
      window.location.replace('../index.html');
      return false;
    }
    const links = [
      ['about.html', '자기소개'], ['photos.html', '사진'],
      ['interests.html', '관심사'], ['department.html', '학과 소개'],
      ['career.html', '경력·하는 일'], ['guestbook.html', 'Q&A 방명록']
    ];
    const sidebar = document.createElement('aside');
    sidebar.className = 'site-sidebar';
    const brand = document.createElement('a');
    brand.className = 'brand'; brand.href = 'home.html'; brand.innerHTML = 'HW<em>.</em>';
    sidebar.append(brand);
    const label = document.createElement('p'); label.className = 'sidebar-label'; label.textContent = 'PERSONAL PROFILE'; sidebar.append(label);
    const nav = document.createElement('nav'); nav.className = 'site-nav'; nav.setAttribute('aria-label', '프로필 메뉴');
    links.forEach(([href, title]) => {
      const link = document.createElement('a'); link.href = href; link.textContent = title;
      if (href === `${page}.html`) link.setAttribute('aria-current', 'page');
      nav.append(link);
    });
    sidebar.append(nav);
    const bottom = document.createElement('div'); bottom.className = 'sidebar-bottom';
    bottom.append(createAudioPlayer());
    const school = document.createElement('a'); school.className = 'school-link'; school.href = 'https://www.hansung.ac.kr/hansung/index.do'; school.target = '_blank'; school.rel = 'noopener noreferrer';
    school.append(document.createTextNode('한성대학교'), document.createTextNode('↗'));
    bottom.append(school);
    const note = document.createElement('p'); note.className = 'privacy-note'; note.textContent = '개인 과제 사이트 · 이메일 형식 확인은 본인 인증이 아닙니다.'; bottom.append(note);
    const logout = document.createElement('button'); logout.type = 'button'; logout.className = 'sidebar-logout'; logout.textContent = '나가기';
    logout.addEventListener('click', () => { sessionStorage.removeItem(KEYS.session); sessionStorage.removeItem(KEYS.music); window.location.href = '../index.html'; });
    bottom.append(logout); sidebar.append(bottom);
    shell.insertBefore(sidebar, shell.firstChild);
    return true;
  }

  function createAudioPlayer() {
    const panel = document.createElement('section');
    panel.className = 'audio-player';
    panel.setAttribute('aria-label', '배경 음악 플레이어');
    const heading = document.createElement('div'); heading.className = 'audio-player-heading';
    const icon = document.createElement('span'); icon.setAttribute('aria-hidden', 'true'); icon.textContent = '♫';
    const title = document.createElement('span'); title.textContent = '배경 음악';
    heading.append(icon, title);
    const audio = document.createElement('audio');
    const trackFiles = ['profile.mp3', 'profile2.mp3', 'profile3.mp3', 'profile4.mp3']
      .sort((left, right) => left.localeCompare(right, 'en', { numeric: true, sensitivity: 'base' }));
    const tracks = trackFiles.map(file => `../assets/audio/${file}`);
    audio.loop = false; audio.preload = 'metadata';
    const controls = document.createElement('div'); controls.className = 'audio-player-controls';
    const toggle = document.createElement('button'); toggle.type = 'button'; toggle.className = 'audio-play-toggle';
    toggle.setAttribute('aria-label', '음악 재생'); toggle.textContent = '▶';
    const mute = document.createElement('button'); mute.type = 'button'; mute.className = 'audio-mute-toggle';
    mute.setAttribute('aria-label', '음소거'); mute.textContent = '🔊';
    const volume = document.createElement('input'); volume.type = 'range'; volume.min = '0'; volume.max = '1'; volume.step = '0.01';
    volume.setAttribute('aria-label', '음량');
    const timeline = document.createElement('input'); timeline.type = 'range'; timeline.min = '0'; timeline.max = '1'; timeline.step = '0.001'; timeline.value = '0';
    timeline.className = 'audio-timeline'; timeline.setAttribute('aria-label', '음악 재생 위치');
    const elapsed = document.createElement('span'); elapsed.className = 'audio-time'; elapsed.textContent = '0:00 / 0:00';
    const status = document.createElement('span'); status.className = 'audio-player-status'; status.setAttribute('role', 'status'); status.setAttribute('aria-live', 'polite');
    controls.append(toggle, mute, volume);
    panel.append(heading, controls, timeline, elapsed, status, audio);

    let saved = {};
    try { saved = readJSON(sessionStorage, KEYS.music, {}); } catch { saved = {}; }
    let trackIndex = Number.isInteger(saved.trackIndex) && saved.trackIndex >= 0 && saved.trackIndex < tracks.length ? saved.trackIndex : 0;
    audio.src = tracks[trackIndex];
    const state = {
      currentTime: Number.isFinite(saved.currentTime) ? saved.currentTime : 0,
      volume: Number.isFinite(saved.volume) ? saved.volume : 0.2,
      muted: Boolean(saved.muted),
      playing: saved.playing === undefined || saved.playing === true
    };
    let shouldResume = state.playing;
    audio.volume = state.volume; audio.muted = state.muted; volume.value = String(state.volume);

    function saveState() {
      try { sessionStorage.setItem(KEYS.music, JSON.stringify({ currentTime: Number.isFinite(audio.currentTime) ? audio.currentTime : state.currentTime, volume: audio.volume, muted: audio.muted, playing: shouldResume, trackIndex })); } catch { /* 저장이 막혀도 음악 조작은 계속 허용합니다. */ }
    }
    function formatTime(seconds) {
      if (!Number.isFinite(seconds)) return '0:00';
      const value = Math.floor(seconds);
      return `${Math.floor(value / 60)}:${String(value % 60).padStart(2, '0')}`;
    }
    function updateProgress() {
      const duration = Number.isFinite(audio.duration) ? audio.duration : 0;
      if (duration > 0) timeline.value = String(audio.currentTime / duration);
      elapsed.textContent = `${formatTime(audio.currentTime)} / ${formatTime(duration)}`;
    }
    function updateControls() {
      toggle.textContent = audio.paused ? '▶' : 'Ⅱ';
      toggle.setAttribute('aria-label', audio.paused ? '음악 재생' : '음악 정지');
      mute.textContent = audio.muted || audio.volume === 0 ? '🔇' : '🔊';
      mute.setAttribute('aria-label', audio.muted ? '음소거 해제' : '음소거');
      volume.value = String(audio.volume);
    }
    toggle.addEventListener('click', async () => {
      if (audio.paused) {
        try { await audio.play(); shouldResume = true; status.textContent = ''; }
        catch { shouldResume = false; status.textContent = '음악을 재생할 수 없습니다. MP3 파일을 확인해 주세요.'; }
      } else { shouldResume = false; audio.pause(); }
      saveState(); updateControls();
    });
    mute.addEventListener('click', () => { audio.muted = !audio.muted; saveState(); updateControls(); });
    volume.addEventListener('input', () => { audio.volume = Number(volume.value); if (audio.volume > 0 && audio.muted) audio.muted = false; saveState(); updateControls(); });
    timeline.addEventListener('input', () => { if (Number.isFinite(audio.duration)) audio.currentTime = Number(timeline.value) * audio.duration; });
    audio.addEventListener('timeupdate', () => { updateProgress(); saveState(); });
    audio.addEventListener('loadedmetadata', updateProgress);
    audio.addEventListener('ended', () => {
      if (!shouldResume) return;
      trackIndex = (trackIndex + 1) % tracks.length;
      state.currentTime = 0;
      audio.src = tracks[trackIndex];
      audio.load();
      saveState();
    });
    audio.addEventListener('play', () => { updateControls(); saveState(); });
    audio.addEventListener('pause', updateControls);
    audio.addEventListener('error', () => { status.textContent = 'MP3 파일을 불러오지 못했습니다. 파일을 확인해 주세요.'; });
    window.addEventListener('pagehide', saveState);
    audio.addEventListener('loadedmetadata', () => {
      if (state.currentTime > 0 && state.currentTime < audio.duration) audio.currentTime = state.currentTime;
      if (shouldResume) {
        audio.play().then(() => { status.textContent = ''; saveState(); }).catch(() => {
          shouldResume = false;
          status.textContent = '자동 재생을 시작할 수 없습니다. 재생 버튼을 눌러 주세요.';
          saveState();
          updateControls();
        });
      }
    });
    audio.load();
    updateControls();
    return panel;
  }

  function setupCarousel() {
    const image = document.querySelector('[data-carousel-image]');
    window.clearInterval(window.profileCarouselTimer);
    if (!image) return;
    const layers = [image, document.querySelector('[data-carousel-image-next]')].filter(Boolean);
    if (layers.length !== 2) return;
    const imageBase = isEntry ? 'image/' : '../image/';
    const files = [`${imageBase}main_1.png`, `${imageBase}main_2.png`, `${imageBase}main_3.png`];
    const count = document.querySelector('[data-carousel-count]');
    let current = 0;
    let target = 0;
    let activeLayer = 0;
    let queuedIndex = null;
    let transitioning = false;
    let timer;
    const slideLabel = index => isEntry ? '' : `프로필 대표 이미지 ${index + 1}`;
    const setCount = index => { if (count) count.textContent = String(index + 1).padStart(2, '0'); };
    const wrap = index => (index + files.length) % files.length;

    const show = index => {
      const next = wrap(index);
      if (transitioning) { queuedIndex = next; target = next; return; }
      if (next === current) return;

      transitioning = true;
      target = next;
      setCount(next);
      const outgoing = layers[activeLayer];
      const incoming = layers[1 - activeLayer];
      let started = false;
      let finished = false;
      let fallbackTimer;

      const finish = () => {
        if (finished) return;
        finished = true;
        window.clearTimeout(fallbackTimer);
        incoming.removeEventListener('transitionend', onTransitionEnd);
        outgoing.src = files[next];
        outgoing.alt = slideLabel(next);
        outgoing.setAttribute('aria-hidden', 'true');
        incoming.removeAttribute('aria-hidden');
        outgoing.style.transition = 'none';
        outgoing.classList.remove('is-visible');
        void outgoing.offsetWidth;
        outgoing.style.removeProperty('transition');
        activeLayer = 1 - activeLayer;
        current = next;
        transitioning = false;
        setCount(current);
        const queued = queuedIndex;
        queuedIndex = null;
        if (queued !== null && queued !== current) show(queued);
      };
      const onTransitionEnd = event => {
        if (event.target === incoming && event.propertyName === 'opacity') finish();
      };
      const startFade = () => {
        if (started || finished) return;
        started = true;
        incoming.onload = null;
        incoming.onerror = null;
        incoming.classList.remove('is-visible');
        void incoming.offsetWidth;
        incoming.addEventListener('transitionend', onTransitionEnd);
        window.requestAnimationFrame(() => {
          incoming.classList.add('is-visible');
          fallbackTimer = window.setTimeout(finish, 2100);
        });
      };

      incoming.onload = startFade;
      incoming.onerror = () => {
        incoming.onload = null;
        incoming.onerror = null;
        transitioning = false;
        queuedIndex = null;
        setCount(current);
      };
      incoming.alt = slideLabel(next);
      incoming.src = files[next];
      if (incoming.complete && incoming.naturalWidth > 0) startFade();
    };
    const restart = () => { window.clearInterval(timer); timer = window.setInterval(() => show(current + 1), 5000); window.profileCarouselTimer = timer; };
    const move = amount => {
      const base = transitioning ? target : current;
      show(base + amount);
      restart();
    };
    document.querySelector('[data-carousel-prev]')?.addEventListener('click', () => move(-1));
    document.querySelector('[data-carousel-next]')?.addEventListener('click', () => move(1));
    for (const file of files.slice(1)) { const preload = new Image(); preload.src = file; }
    if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) restart();
  }

  function setupImageViewer() {
    document.getElementById('image-viewer')?.remove();
    if (document.body.dataset.page !== 'interests') return;
    const images = document.querySelectorAll('.interest-list img');
    if (!images.length) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'image-viewer';
    dialog.className = 'image-viewer';
    dialog.setAttribute('aria-label', '확대 이미지');
    const close = document.createElement('button');
    close.type = 'button'; close.className = 'image-viewer-close'; close.textContent = '×';
    close.setAttribute('aria-label', '이미지 닫기');
    const enlarged = document.createElement('img');
    enlarged.alt = '';
    dialog.append(close, enlarged);
    document.body.append(dialog);

    function closeViewer() { dialog.close(); }
    close.addEventListener('click', closeViewer);
    dialog.addEventListener('click', event => { if (event.target === dialog) closeViewer(); });
    images.forEach(image => {
      image.tabIndex = 0;
      image.setAttribute('role', 'button');
      image.setAttribute('aria-label', `${image.alt} 크게 보기`);
      const openViewer = () => {
        enlarged.src = image.src;
        enlarged.alt = image.alt;
        dialog.showModal();
        close.focus();
      };
      image.addEventListener('click', openViewer);
      image.addEventListener('keydown', event => {
        if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); openViewer(); }
      });
    });
  }

  async function showInternalPage(url, addHistory = true) {
    const target = new URL(url, window.location.href);
    if (target.origin !== window.location.origin) return;
    let frame = document.getElementById('profile-page-frame');
    if (frame && new URL(frame.src).href === target.href) return;
    window.clearInterval(window.profileCarouselTimer);
    if (!frame) {
      const content = document.querySelector('#site-shell .page-content');
      if (!content) return;
      frame = document.createElement('iframe');
      frame.id = 'profile-page-frame';
      frame.title = '프로필 페이지';
      content.replaceWith(frame);
    }
    const route = decodeURIComponent(target.pathname.split('/').pop() || 'home.html').replace('.html', '');
    const isHomeRoute = route === 'home';
    frame.classList.toggle('home-frame', isHomeRoute);
    if (isHomeRoute) frame.style.removeProperty('height');
    else frame.style.height = `${Math.max(320, window.innerHeight - (window.innerWidth <= 680 ? 130 : 74))}px`;
    frame.title = `${route} 프로필 페이지`;
    frame.src = target.href;
    document.body.dataset.page = route;
    const labels = { home: '프로필', about: '자기소개', photos: '사진', interests: '관심사', department: '학과 소개', career: '경력·하는 일', guestbook: 'Q&A 방명록' };
    document.title = `${labels[route] || '프로필'} — 이현욱`;
    document.querySelectorAll('.site-nav a').forEach(link => {
      if (new URL(link.href, window.location.href).pathname === target.pathname) link.setAttribute('aria-current', 'page');
      else link.removeAttribute('aria-current');
    });
    if (addHistory) window.history.pushState({ profilePage: target.href }, '', `${window.location.pathname}#profile=${encodeURIComponent(route)}`);
    window.scrollTo(0, 0);
  }

  function setupInternalNavigation() {
    document.addEventListener('click', event => {
      const link = event.target.closest('.site-nav a, .site-sidebar .brand');
      if (!link || event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const target = new URL(link.href, window.location.href);
      if (target.origin !== window.location.origin) return;
      event.preventDefault();
      showInternalPage(target.href);
    });
    const basePage = window.location.href.split('#')[0];
    function routeFromHash() {
      const route = new URLSearchParams(window.location.hash.slice(1)).get('profile');
      if (!['home', 'about', 'photos', 'interests', 'department', 'career', 'guestbook'].includes(route)) return null;
      return new URL(`${route}.html`, basePage).href;
    }
    window.addEventListener('popstate', event => showInternalPage(event.state?.profilePage || routeFromHash() || basePage, false));
    const initialRoute = routeFromHash();
    if (initialRoute && new URL(initialRoute).pathname !== window.location.pathname) showInternalPage(initialRoute, false);
  }

  function setupFrameResizeBridge() {
    if (isEmbeddedPage) {
      let queued = false;
      const reportHeight = () => {
        if (queued) return;
        queued = true;
        window.requestAnimationFrame(() => {
          queued = false;
          const height = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight);
          window.parent.postMessage({ type: 'profile-page-height', height }, '*');
        });
      };
      if ('ResizeObserver' in window) {
        const observer = new ResizeObserver(reportHeight);
        observer.observe(document.documentElement);
        observer.observe(document.body);
      }
      window.addEventListener('load', reportHeight);
      window.addEventListener('resize', reportHeight);
      reportHeight();
      return;
    }

    window.addEventListener('message', event => {
      const frame = document.getElementById('profile-page-frame');
      if (!frame || event.source !== frame.contentWindow || frame.classList.contains('home-frame')) return;
      if (event.origin !== window.location.origin && event.origin !== 'null') return;
      if (!event.data || event.data.type !== 'profile-page-height' || !Number.isFinite(event.data.height)) return;
      const minimumHeight = Math.max(320, window.innerHeight - (window.innerWidth <= 680 ? 130 : 74));
      const contentHeight = Math.max(minimumHeight, Math.min(20000, Math.ceil(event.data.height)));
      frame.style.height = `${contentHeight}px`;
    });
  }

  function setupGuestbook() {
    const form = document.getElementById('guestbook-form');
    if (!form) return;
    const error = document.getElementById('guestbook-error');
    const success = document.getElementById('guestbook-success');
    let email = '';
    try { email = localStorage.getItem(KEYS.email) || ''; } catch { /* 입력 요소가 비어 있는 상태로 동작합니다. */ }
    const replyEmail = form.elements.replyEmail;
    replyEmail.value = email;
    const replyField = document.querySelector('.reply-email-field');
    const setReply = enabled => { replyField.hidden = !enabled; replyEmail.required = enabled; };
    form.elements.wantsReply.addEventListener('change', event => setReply(event.target.checked));
    const range = document.getElementById('rating');
    const ratingValue = document.getElementById('rating-value');
    range.addEventListener('input', () => { ratingValue.value = `${range.value}점`; });

    let currentId = null;
    let currentAction = null;
    const ownerDialog = document.getElementById('owner-dialog');
    const ownerEmail = document.getElementById('owner-email');
    const ownerError = document.getElementById('owner-error');
    const editDialog = document.getElementById('edit-dialog');
    const editForm = document.getElementById('edit-form');
    const editError = document.getElementById('edit-error');
    const editReplyField = document.querySelector('.edit-reply-email');
    const editRange = editForm.elements.rating;
    editRange.addEventListener('input', () => { document.getElementById('edit-rating-value').value = `${editRange.value}점`; });
    editForm.elements.wantsReply.addEventListener('change', event => {
      editReplyField.hidden = !event.target.checked;
      editForm.elements.replyEmail.required = event.target.checked;
    });

    function readEntries() {
      const entries = readJSON(localStorage, KEYS.guestbook, []);
      if (!Array.isArray(entries) || entries.some(item => !item || typeof item.id !== 'string' || typeof item.question !== 'string')) {
        throw new Error('저장된 방명록 자료의 형식이 올바르지 않습니다. 기존 자료를 보존했습니다.');
      }
      return entries;
    }
    function setError(message) { error.textContent = message; success.textContent = ''; }
    function saveEntries(entries) {
      localStorage.setItem(KEYS.guestbook, JSON.stringify(entries));
    }
    function formatDate(value) {
      const date = new Date(value);
      return Number.isNaN(date.getTime()) ? '날짜 정보 없음' : new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(date);
    }
    function render() {
      const list = document.getElementById('guestbook-list'); list.replaceChildren();
      let entries;
      try { entries = readEntries(); }
      catch (issue) { list.textContent = issue.message || '방명록을 읽지 못했습니다.'; list.className = 'entry-list empty-list'; return; }
      list.className = 'entry-list';
      const sorted = [...entries].sort((a, b) => Date.parse(b.updatedAt || b.createdAt) - Date.parse(a.updatedAt || a.createdAt));
      document.getElementById('entry-count').textContent = String(entries.length);
      document.getElementById('average-rating').textContent = entries.length ? `${(entries.reduce((sum, item) => sum + Number(item.rating || 0), 0) / entries.length).toFixed(1)} / 5` : '—';
      document.getElementById('entry-caption').textContent = '최신 등록·수정순';
      if (!sorted.length) { const empty = document.createElement('p'); empty.className = 'empty-list'; empty.textContent = '아직 방명록이 없습니다. 첫 질문을 남겨주세요.'; list.append(empty); return; }
      sorted.forEach(item => {
        const article = document.createElement('article'); article.className = 'guest-entry';
        const head = document.createElement('div'); head.className = 'guest-entry-head';
        const person = document.createElement('div'); const name = document.createElement('h3'); name.textContent = item.nickname || '방문자';
        const meta = document.createElement('span'); meta.className = 'entry-meta'; meta.textContent = `${formatDate(item.updatedAt || item.createdAt)}${item.updatedAt ? ' · 수정됨' : ''}`;
        person.append(name, meta); const actions = document.createElement('div'); actions.className = 'entry-actions';
        const edit = document.createElement('button'); edit.type = 'button'; edit.textContent = '수정'; edit.addEventListener('click', () => requestOwner(item.id, 'edit'));
        const remove = document.createElement('button'); remove.type = 'button'; remove.textContent = '삭제'; remove.addEventListener('click', () => requestOwner(item.id, 'delete'));
        actions.append(edit, remove); head.append(person, actions);
        const tag = document.createElement('span'); tag.className = 'entry-tag'; tag.textContent = item.category || '기타';
        const question = document.createElement('p'); question.textContent = item.question;
        const score = document.createElement('span'); score.className = 'entry-meta'; score.textContent = `만족도 ${item.rating || 5} / 5`;
        article.append(head, tag, question, score); list.append(article);
      });
    }
    function requestOwner(id, action) {
      currentId = id; currentAction = action; ownerEmail.value = ''; ownerError.textContent = '';
      ownerDialog.showModal(); ownerEmail.focus();
    }
    function confirmOwner() {
      const entered = normalizedEmail(ownerEmail.value);
      if (!ownerEmail.checkValidity() || !entered) { ownerError.textContent = '올바른 작성 이메일을 입력해 주세요.'; return; }
      let authors;
      try { authors = readJSON(localStorage, KEYS.authors, {}); }
      catch { ownerError.textContent = '작성자 정보를 읽지 못했습니다.'; return; }
      let entries;
      try { entries = readEntries(); } catch (issue) { ownerError.textContent = issue.message; return; }
      const item = entries.find(entry => entry.id === currentId);
      if (!item) { ownerError.textContent = '기록이 이미 삭제되었거나 없습니다.'; return; }
      let session;
      try { session = readJSON(sessionStorage, KEYS.session, null); } catch { session = null; }
      let lastEmail = '';
      try { lastEmail = localStorage.getItem(KEYS.email) || ''; } catch { /* 세션 이메일을 우선 사용합니다. */ }
      const sessionEmail = session?.email || authors?.[session?.authorId] || lastEmail;
      const matchesRecord = Boolean(item.authorId && authors && typeof authors[item.authorId] === 'string' && normalizedEmail(authors[item.authorId]) === entered);
      const matchesCurrentOwner = Boolean(session?.authorId && normalizedEmail(sessionEmail) === entered && (!item.authorId || item.authorId === session.authorId));
      if (!matchesRecord && !matchesCurrentOwner) {
        ownerError.textContent = '이메일이 일치하지 않거나 작성자 확인 정보가 없습니다.'; return;
      }
      if (!item.authorId && matchesCurrentOwner) {
        item.authorId = session.authorId;
        try {
          const latest = readEntries();
          const index = latest.findIndex(entry => entry.id === item.id);
          if (index >= 0 && !latest[index].authorId) {
            latest[index].authorId = session.authorId;
            saveEntries(latest);
          }
        } catch { /* 다음 저장 작업에서 정상 형식 여부를 다시 확인합니다. */ }
      }
      ownerDialog.close();
      if (currentAction === 'edit') openEditor(item);
      else deleteEntry(item.id);
    }
    document.getElementById('owner-cancel').addEventListener('click', () => ownerDialog.close());
    document.getElementById('owner-form').addEventListener('submit', event => {
      event.preventDefault();
      confirmOwner();
    });
    function deleteEntry(id) {
      if (!window.confirm('이 방명록을 삭제할까요? 삭제한 기록은 복구할 수 없습니다.')) return;
      try {
        const latest = readEntries();
        if (!latest.some(item => item.id === id)) { setError('기록이 이미 삭제되었습니다. 목록을 새로 고쳤습니다.'); render(); return; }
        saveEntries(latest.filter(item => item.id !== id)); render();
      } catch (issue) { setError(issue.message || '삭제에 실패했습니다.'); }
    }
    function openEditor(item) {
      editForm.elements.nickname.value = item.nickname || '';
      editForm.elements.category.value = item.category || '기타';
      editForm.elements.question.value = item.question || '';
      editForm.elements.rating.value = String(item.rating || 5);
      editForm.elements.wantsReply.checked = Boolean(item.wantsReply);
      editForm.elements.replyEmail.value = item.replyEmail || '';
      editForm.elements.replyEmail.required = Boolean(item.wantsReply);
      editReplyField.hidden = !item.wantsReply;
      editError.textContent = '';
      editDialog.showModal();
    }
    document.querySelector('[data-close-edit]').addEventListener('click', () => editDialog.close());
    editForm.addEventListener('submit', event => {
      event.preventDefault(); editError.textContent = '';
      const data = new FormData(editForm);
      const nickname = String(data.get('nickname') || '').trim();
      const question = String(data.get('question') || '').trim();
      const wantsReply = data.get('wantsReply') === 'on';
      const reply = String(data.get('replyEmail') || '').trim();
      if (!nickname || !question || !data.get('category')) { editError.textContent = '닉네임, 분류, 질문을 확인해 주세요.'; return; }
      if (wantsReply && !editForm.elements.replyEmail.checkValidity()) { editError.textContent = '답변 이메일 형식을 확인해 주세요.'; return; }
      try {
        const latest = readEntries();
        const index = latest.findIndex(item => item.id === currentId);
        if (index < 0) { editError.textContent = '기록이 이미 삭제되었습니다.'; return; }
        latest[index] = { ...latest[index], nickname, category: String(data.get('category')), question, rating: Number(data.get('rating')), wantsReply, replyEmail: wantsReply ? reply : null, updatedAt: new Date().toISOString() };
        saveEntries(latest); editDialog.close(); render();
      } catch (issue) { editError.textContent = issue.message || '수정 저장에 실패했습니다. 입력한 내용은 그대로 유지됩니다.'; }
    });

    form.addEventListener('submit', event => {
      event.preventDefault(); error.textContent = ''; success.textContent = '';
      const data = new FormData(form);
      const nickname = String(data.get('nickname') || '').trim();
      const question = String(data.get('question') || '').trim();
      const category = String(data.get('category') || '');
      if (!nickname || !question || !category) { setError('닉네임, 질문 분류, 질문 또는 의견을 입력해 주세요.'); return; }
      if (form.elements.wantsReply.checked && !replyEmail.checkValidity()) { setError('답변 이메일 주소 형식을 확인해 주세요.'); replyEmail.focus(); return; }
      try {
        const entries = readEntries();
        const session = readJSON(sessionStorage, KEYS.session, null);
        if (!session || !session.authorId) throw new Error('작성자 정보를 확인할 수 없어 저장하지 않았습니다. 다시 입장해 주세요.');
        const now = new Date().toISOString();
        entries.push({ id: crypto.randomUUID(), authorId: session.authorId, nickname, gender: String(data.get('gender') || '응답 안 함'), ageGroup: String(data.get('ageGroup') || ''), category, question, rating: Number(data.get('rating')), wantsReply: form.elements.wantsReply.checked, replyEmail: form.elements.wantsReply.checked ? replyEmail.value.trim() : null, createdAt: now, updatedAt: null });
        saveEntries(entries);
        form.reset(); range.value = '5'; ratingValue.value = '5'; setReply(false);
        success.textContent = '이 브라우저에 방명록이 저장되었습니다.'; render();
      } catch (issue) { setError(issue.message || '저장에 실패했습니다. 입력과 기존 기록을 유지했습니다.'); }
    });
    form.addEventListener('reset', () => window.setTimeout(() => { range.value = '5'; ratingValue.value = '5점'; setReply(false); error.textContent = ''; success.textContent = ''; }, 0));
    document.getElementById('clear-all').addEventListener('click', () => {
      if (!window.confirm('이 사이트의 저장 정보(이메일과 방명록, 작성자 정보, 현재 탭 입장 상태)를 모두 삭제할까요? 삭제 후에는 복구할 수 없습니다.')) return;
      const previous = {};
      try {
        Object.values(KEYS).forEach(key => { const storage = key === KEYS.session ? sessionStorage : localStorage; previous[key] = storage.getItem(key); });
        Object.values(KEYS).forEach(key => (key === KEYS.session ? sessionStorage : localStorage).removeItem(key));
        window.location.href = '../index.html';
      } catch {
        Object.entries(previous).forEach(([key, value]) => { try { const storage = key === KEYS.session ? sessionStorage : localStorage; if (value === null) storage.removeItem(key); else storage.setItem(key, value); } catch { /* 가능한 키만 복원합니다. */ } });
        setError('일부 저장 정보 삭제에 실패했습니다. 다시 시도해 주세요.');
      }
    });
    window.addEventListener('storage', event => { if (event.key === KEYS.guestbook || event.key === KEYS.authors) render(); });
    render();
  }

  if (isEntry) {
    const form = document.getElementById('entry-form');
    if (form) form.addEventListener('submit', enterProfile);
    setupCarousel();
    try { const savedEmail = localStorage.getItem(KEYS.email); if (savedEmail) document.getElementById('visitor-email').value = savedEmail; }
    catch { /* 저장소 사용 불가 상태는 제출 시 사용자에게 안내합니다. */ }
  } else {
    if (isEmbeddedPage) {
      setupFrameResizeBridge();
      setupCarousel();
      setupGuestbook();
      setupImageViewer();
    } else if (buildShell()) {
      setupFrameResizeBridge();
      setupInternalNavigation();
      setupCarousel();
      setupGuestbook();
      setupImageViewer();
    }
  }
})();
