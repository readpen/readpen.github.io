(function () {
  const STORAGE_KEY = 'rp_tts_pref';
  const RATES = [0.85, 1, 1.15, 1.35];

  const state = {
    playing: false,
    paused: false,
    index: -1,
    rate: 1,
    containerId: 'ct',
    onStateChange: null,
    session: 0,
    paragraphs: []
  };

  function loadPref() {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
      if (RATES.includes(saved.rate)) state.rate = saved.rate;
    } catch (_) {}
  }

  function savePref() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ rate: state.rate }));
    } catch (_) {}
  }

  function supported() {
    return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined';
  }

  function pickVietnameseVoice() {
    if (!supported()) return null;
    const voices = speechSynthesis.getVoices() || [];
    return (
      voices.find(v => /^vi(-|_|$)/i.test(v.lang) && /natural|neural|online|google/i.test(v.name)) ||
      voices.find(v => /^vi(-|_|$)/i.test(v.lang)) ||
      null
    );
  }

  function collectParagraphs() {
    const ct = document.getElementById(state.containerId);
    if (!ct) return [];
    return [...ct.querySelectorAll('p')].filter(p => (p.textContent || '').trim().length > 0);
  }

  function clearHighlight() {
    state.paragraphs.forEach(p => p.classList.remove('tts-active'));
  }

  function highlight(idx) {
    clearHighlight();
    const el = state.paragraphs[idx];
    if (!el) return;
    el.classList.add('tts-active');
    const bar = document.querySelector('.bar');
    const offset = (bar ? bar.offsetHeight : 0) + 18;
    const top = el.getBoundingClientRect().top + window.scrollY - offset;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
  }

  function emit() {
    if (typeof state.onStateChange === 'function') {
      state.onStateChange({
        supported: supported(),
        playing: state.playing,
        paused: state.paused,
        index: state.index,
        total: state.paragraphs.length,
        rate: state.rate
      });
    }
  }

  function speakAt(idx, sessionId) {
    if (sessionId !== state.session) return;
    if (idx < 0 || idx >= state.paragraphs.length) {
      stop();
      return;
    }

    state.index = idx;
    state.playing = true;
    state.paused = false;
    highlight(idx);
    emit();

    const text = (state.paragraphs[idx].textContent || '').trim();
    const utter = new SpeechSynthesisUtterance(text);
    const voice = pickVietnameseVoice();
    if (voice) utter.voice = voice;
    utter.lang = (voice && voice.lang) || 'vi-VN';
    utter.rate = state.rate;

    utter.onend = () => {
      if (sessionId !== state.session || !state.playing) return;
      speakAt(idx + 1, sessionId);
    };

    utter.onerror = (e) => {
      if (sessionId !== state.session) return;
      if (e && (e.error === 'interrupted' || e.error === 'canceled')) return;
      stop();
    };

    speechSynthesis.speak(utter);
  }

  function play(startIndex) {
    if (!supported()) {
      emit();
      return false;
    }
    state.paragraphs = collectParagraphs();
    if (!state.paragraphs.length) return false;

    if (state.paused && speechSynthesis.paused) {
      speechSynthesis.resume();
      state.paused = false;
      state.playing = true;
      emit();
      return true;
    }

    state.session += 1;
    const sessionId = state.session;
    speechSynthesis.cancel();

    let idx = typeof startIndex === 'number' ? startIndex : state.index;
    if (idx < 0 || idx >= state.paragraphs.length) {
      const bar = document.querySelector('.bar');
      const bh = bar ? bar.offsetHeight : 0;
      idx = Math.max(0, state.paragraphs.findIndex(p => p.getBoundingClientRect().bottom > bh + 12));
    }

    speakAt(idx, sessionId);
    return true;
  }

  function pause() {
    if (!supported() || !state.playing || state.paused) return;
    speechSynthesis.pause();
    state.paused = true;
    emit();
  }

  function togglePlay() {
    if (state.playing && !state.paused) {
      pause();
      return true;
    } else {
      return play();
    }
  }

  function stop() {
    state.session += 1;
    state.playing = false;
    state.paused = false;
    state.index = -1;
    if (supported()) {
      speechSynthesis.cancel();
    }
    clearHighlight();
    emit();
  }

  function cycleRate() {
    const i = RATES.indexOf(state.rate);
    state.rate = RATES[(i + 1) % RATES.length];
    savePref();
    if (state.playing) {
      const cur = state.index;
      play(cur);
    } else {
      emit();
    }
  }

  loadPref();
  if (supported() && speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = () => {};
  }

  window.ReadPenTTS = {
    supported,
    play,
    pause,
    togglePlay,
    stop,
    cycleRate,
    getState: () => ({
      supported: supported(),
      playing: state.playing,
      paused: state.paused,
      index: state.index,
      total: state.paragraphs.length,
      rate: state.rate
    }),
    setOnStateChange: (fn) => {
      state.onStateChange = fn;
      emit();
    }
  };
})();
