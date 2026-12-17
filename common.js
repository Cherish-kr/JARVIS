/**
 * J.A.R.V.I.S. Core Engine (common.js // 자비스.alpha)
 * 위치: 레포 최상단 /common.js
 * 주의: 맨 앞/뒤에 <script> 태그 없이 순수 JS만 저장할 것
 */
(function (global) {
  'use strict';

  const VERSION = '자비스.alpha';
  const COOKIE_NAME = 'jarvis_auth_v1';
  const COOKIE_DAYS = 30;
  const GUEST_KEY = 'jarvis_guest_mode_v1';
  const LOCAL_FS_KEY = 'jarvis_local_fs_v1';
  const CACHE_KEY = 'jarvis_offline_cache_v1';
  const SETTINGS_KEY = 'jarvis_settings_v2';
  const LAYOUT_KEY = 'jarvis_layout_v2';
  const TIMER_STORAGE_KEY = 'jarvis_timer_state_v1';
  const SECRET_BRIDGE_KEY = 'jarvis_secret_handoff_v1';
  const TRASH_TTL_MS = 48 * 60 * 60 * 1000; // 48시간

  const DEFAULT_SETTINGS = {
    theme: 'jarvis',       // 'jarvis' | 'friday'
    voiceKey: 'f',         // PC 음성 인식 단축키 (변경 가능)
    sfxEnabled: true,      // 전자음 ON/OFF
    ttsEnabled: true       // 음성 답변(TTS) ON/OFF
  };

  const DEFAULT_JARVIS_LAYOUT = {
    widgets: []            // 기본은 CMD+시간+타이머+4개앱만, 사용자가 편집으로 추가
  };

  function cleanRepo(repo) {
    return String(repo || '')
      .trim()
      .replace(/^https?:\/\/github\.com\//i, '')
      .replace(/^\/+|\/+$/g, '')
      .replace(/\.git$/i, '');
  }

  function cleanToken(token) {
    return String(token || '').replace(/\s+/g, '');
  }

  function safeJsonParse(raw, fallback) {
    try {
      return raw ? JSON.parse(raw) : fallback;
    } catch (_) {
      return fallback;
    }
  }

  /* =========================================================
   * 1. UTF-8 안전 Base64 인코딩 / 디코딩
   * ========================================================= */
  function utf8ToBase64(str) {
    const bytes = new TextEncoder().encode(str);
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToUtf8(b64) {
    const clean = (b64 || '').replace(/\s/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return new TextDecoder().decode(bytes);
  }

  function bytesToBase64(bytes) {
    let binary = '';
    const chunkSize = 0x8000;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunkSize));
    }
    return btoa(binary);
  }

  function base64ToBytes(b64) {
    const binary = atob(b64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }

  /* =========================================================
   * 2. 설정 & 테마 (J.A.R.V.I.S. / F.R.I.D.A.Y.) & 레이아웃 스냅샷
   * ========================================================= */
  const settings = {
    get() {
      const saved = safeJsonParse(localStorage.getItem(SETTINGS_KEY), {});
      return Object.assign({}, DEFAULT_SETTINGS, saved);
    },
    set(partial) {
      const next = Object.assign(settings.get(), partial || {});
      try {
        localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
      } catch (_) {}
      applyThemeToDocument(next.theme);
      return next;
    }
  };

  function injectSharedThemeStyles() {
    if (document.getElementById('jarvis-friday-shared-style')) return;
    const style = document.createElement('style');
    style.id = 'jarvis-friday-shared-style';
    style.textContent = [
      'html[data-theme="friday"] {',
      '  --bg: #141210; --bg-deep: #141210; --bg-panel: rgba(29, 25, 22, 0.94);',
      '  --panel: rgba(29, 25, 22, 0.95); --panel-strong: #1e1a17;',
      '  --bg-input: #100e0c; --input: #100e0c;',
      '  --cyan: #ff9429; --cyan-mid: #e07b1a;',
      '  --cyan-dim: rgba(255, 148, 41, 0.28); --cyan-soft: rgba(255, 148, 41, 0.1);',
      '  --cyan-glow: rgba(255, 148, 41, 0.42);',
      '  --text: #f3ece4; --dim: #b39b84; --text-dim: #b39b84;',
      '}',
      'html[data-theme="friday"] body {',
      '  background-image: linear-gradient(rgba(255,148,41,0.025) 1px, transparent 1px),',
      '    linear-gradient(90deg, rgba(255,148,41,0.025) 1px, transparent 1px) !important;',
      '  background-size: 28px 28px !important;',
      '}',
      'html[data-theme="friday"] body::after { display: none !important; }',
      'html[data-theme="friday"] .hud-card, html[data-theme="friday"] .panel {',
      '  border-radius: 5px !important;',
      '  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.45) !important;',
      '}',
      'html[data-theme="friday"] .hud-card::before, html[data-theme="friday"] .hud-card::after,',
      'html[data-theme="friday"] .panel::before, html[data-theme="friday"] .panel::after {',
      '  display: none !important;',
      '}',
      'html[data-theme="friday"] .hud-btn, html[data-theme="friday"] .btn {',
      '  border-radius: 4px !important;',
      '}'
    ].join('\n');
    (document.head || document.documentElement).appendChild(style);
  }

  function applyThemeToDocument(themeName) {
    const t = themeName === 'friday' ? 'friday' : 'jarvis';
    document.documentElement.setAttribute('data-theme', t);
    injectSharedThemeStyles();
  }

  const layout = {
    getJarvis() {
      const saved = safeJsonParse(localStorage.getItem(LAYOUT_KEY), null);
      if (saved && Array.isArray(saved.widgets)) return saved;
      return { widgets: DEFAULT_JARVIS_LAYOUT.widgets.slice() };
    },
    saveJarvis(nextLayout) {
      const clean = {
        widgets: Array.isArray(nextLayout && nextLayout.widgets) ? nextLayout.widgets : []
      };
      try {
        localStorage.setItem(LAYOUT_KEY, JSON.stringify(clean));
      } catch (_) {}
      return clean;
    }
  };

  /* =========================================================
   * 3. 전자음 효과음 (Web Audio API) & 남/여 TTS
   * ========================================================= */
  let audioCtxCache = null;
  function getAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtxCache) audioCtxCache = new Ctx();
    if (audioCtxCache.state === 'suspended') {
      audioCtxCache.resume().catch(function () {});
    }
    return audioCtxCache;
  }

  const sfx = {
    play(type) {
      if (!settings.get().sfxEnabled) return;
      try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const isFriday = settings.get().theme === 'friday';
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();

        if (type === 'save') {
          osc.type = 'sine';
          osc.frequency.setValueAtTime(isFriday ? 520 : 720, now);
          osc.frequency.exponentialRampToValueAtTime(isFriday ? 780 : 1120, now + 0.11);
          gain.gain.setValueAtTime(0.08, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.13);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.14);
        } else if (type === 'error') {
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(240, now);
          osc.frequency.exponentialRampToValueAtTime(140, now + 0.15);
          gain.gain.setValueAtTime(0.07, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.17);
        } else if (type === 'mic') {
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(isFriday ? 460 : 640, now);
          osc.frequency.exponentialRampToValueAtTime(isFriday ? 700 : 980, now + 0.09);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.12);
        } else {
          // 기본 전자 클릭음
          osc.type = isFriday ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(isFriday ? 620 : 960, now);
          osc.frequency.exponentialRampToValueAtTime(isFriday ? 420 : 620, now + 0.045);
          gain.gain.setValueAtTime(0.055, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.055);
        }
      } catch (_) {}
    },
    click() { sfx.play('click'); },
    save() { sfx.play('save'); },
    error() { sfx.play('error'); },
    mic() { sfx.play('mic'); }
  };

  const tts = {
    speak(text, modeOverride) {
      if (!settings.get().ttsEnabled || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(String(text || ''));
        utter.lang = 'ko-KR';
        const mode = modeOverride || settings.get().theme;
        const voices = window.speechSynthesis.getVoices() || [];
        const koVoices = voices.filter((v) => /ko/i.test(v.lang));

        let picked = null;
        if (mode === 'friday') {
          picked = koVoices.find((v) => /female|woman|sunhi|yuna|sora|heami|지민|유나|선희|여성/i.test(v.name));
          utter.pitch = picked ? 1.05 : 1.16;
          utter.rate = 1.04;
        } else {
          picked = koVoices.find((v) => /male|man|injoon|hyunsu|minho|bongjin|인준|현수|남성/i.test(v.name));
          utter.pitch = picked ? 0.96 : 0.84;
          utter.rate = 1.02;
        }
        if (picked) utter.voice = picked;
        else if (koVoices.length) utter.voice = koVoices[0];

        window.speechSynthesis.speak(utter);
      } catch (_) {}
    },
    stop() {
      try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_) {}
    }
  };

  /* =========================================================
   * 4. 로컬 가상 파일시스템 (비로그인 모드) & 오프라인 캐시
   * ========================================================= */
  function readLocalFs() {
    const obj = safeJsonParse(localStorage.getItem(LOCAL_FS_KEY), {});
    return (obj && typeof obj === 'object') ? obj : {};
  }

  function writeLocalFs(obj) {
    try {
      localStorage.setItem(LOCAL_FS_KEY, JSON.stringify(obj));
    } catch (err) {
      throw new Error('로컬 저장 공간이 부족합니다.');
    }
  }

  function readOfflineCache() {
    const obj = safeJsonParse(localStorage.getItem(CACHE_KEY), { files: {}, updatedAt: 0 });
    if (!obj.files || typeof obj.files !== 'object') obj.files = {};
    return obj;
  }

  function cachePutFile(filePath, content, sha) {
    try {
      const c = readOfflineCache();
      c.files[filePath] = { content, sha: sha || null, cachedAt: Date.now() };
      c.updatedAt = Date.now();
      localStorage.setItem(CACHE_KEY, JSON.stringify(c));
    } catch (_) {}
  }

  function cacheRemoveFile(filePath) {
    try {
      const c = readOfflineCache();
      delete c.files[filePath];
      c.updatedAt = Date.now();
      localStorage.setItem(CACHE_KEY, JSON.stringify(c));
    } catch (_) {}
  }

  function listFromMap(mapObj, dirPath) {
    const prefix = String(dirPath || '').replace(/^\/+|\/+$/g, '');
    const withSlash = prefix ? prefix + '/' : '';
    const out = [];
    Object.keys(mapObj).forEach((k) => {
      if (withSlash && !k.startsWith(withSlash)) return;
      const rest = withSlash ? k.slice(withSlash.length) : k;
      if (!rest || rest.includes('/')) return;
      const item = mapObj[k];
      const text = typeof item === 'string' ? item : (item && item.content ? item.content : '');
      out.push({
        name: rest,
        path: k,
        sha: (item && item.sha) || ('local_' + k),
        size: text.length,
        type: 'file'
      });
    });
    return out;
  }

  /* =========================================================
   * 5. 인증 (정규 GitHub 쿠키 + 비로그인 로컬 모드)
   * ========================================================= */
  const auth = {
    isGuest() {
      return localStorage.getItem(GUEST_KEY) === '1' && !auth.getGitHub();
    },

    setGuest(enable) {
      if (enable) localStorage.setItem(GUEST_KEY, '1');
      else localStorage.removeItem(GUEST_KEY);
    },

    getGitHub() {
      const cookies = document.cookie ? document.cookie.split('; ') : [];
      for (const part of cookies) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        if (part.slice(0, idx) === COOKIE_NAME) {
          try {
            const parsed = JSON.parse(decodeURIComponent(part.slice(idx + 1)));
            if (parsed && parsed.token && parsed.repo) {
              return { token: parsed.token, repo: parsed.repo, guest: false };
            }
          } catch (_) {
            return null;
          }
        }
      }
      return null;
    },

    // 기존 하위 페이지 호환: 정규 로그인 또는 비로그인 모드 모두 통과
    get() {
      const ghCreds = auth.getGitHub();
      if (ghCreds) return ghCreds;
      if (localStorage.getItem(GUEST_KEY) === '1') {
        return { token: 'GUEST_LOCAL', repo: 'LOCAL_ONLY (비로그인)', guest: true };
      }
      return null;
    },

    set(token, repo) {
      auth.setGuest(false);
      const ct = cleanToken(token);
      const cr = cleanRepo(repo);
      const payload = encodeURIComponent(JSON.stringify({ token: ct, repo: cr }));
      const expires = new Date(Date.now() + COOKIE_DAYS * 86400 * 1000).toUTCString();
      const secureFlag = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${COOKIE_NAME}=${payload}; expires=${expires}; path=/; SameSite=Lax${secureFlag}`;
    },

    clear() {
      auth.setGuest(false);
      document.cookie = `${COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
    },

    async verify(token, repo) {
      const ct = cleanToken(token);
      const cr = cleanRepo(repo);
      if (!ct || !cr.includes('/')) {
        return { ok: false, error: '토큰과 레포지토리(아이디/레포명)를 정확히 입력해 주세요.' };
      }
      try {
        const res = await fetch(`https://api.github.com/repos/${cr}`, {
          headers: {
            Authorization: `Bearer ${ct}`,
            Accept: 'application/vnd.github+json'
          },
          cache: 'no-store'
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          const detail = errData && errData.message ? ` [${errData.message}]` : '';
          const msg = res.status === 401
            ? '토큰이 올바르지 않거나 만료되었습니다.'
            : res.status === 404
              ? '레포지토리를 찾을 수 없거나 접근 권한이 없습니다.'
              : `GitHub 연결 오류 (${res.status})`;
          return { ok: false, error: msg + detail };
        }
        const info = await res.json();
        return { ok: true, repoInfo: info, cleanRepo: cr };
      } catch (err) {
        return { ok: false, error: '연결 오류: ' + (err && err.message ? err.message : String(err)) };
      }
    }
  };

  /* =========================================================
   * 6. GitHub REST API + 오프라인 캐시 + 저장 충돌 방지(SHA)
   * ========================================================= */
  function encodePath(path) {
    return String(path || '')
      .replace(/^\/+/, '')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
  }

  let offlineFlag = !navigator.onLine;
  window.addEventListener('online', () => { offlineFlag = false; });
  window.addEventListener('offline', () => { offlineFlag = true; });

  async function ghRequest(endpoint, options = {}) {
    const creds = auth.getGitHub();
    if (!creds) throw new Error('정규 로그인이 필요합니다.');

    const url = `https://api.github.com/repos/${creds.repo}/contents/${encodePath(endpoint)}`;
    const headers = Object.assign(
      {
        Authorization: `Bearer ${creds.token}`,
        Accept: 'application/vnd.github+json'
      },
      options.body ? { 'Content-Type': 'application/json' } : {},
      options.headers || {}
    );

    const res = await fetch(url, {
      method: options.method || 'GET',
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
      cache: 'no-store'
    });

    offlineFlag = false;
    if (res.status === 404) return { status: 404, data: null };
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error((data && data.message) || `GitHub API 오류 (${res.status})`);
    }
    return { status: res.status, data };
  }

  const gh = {
    isOffline() { return offlineFlag || !navigator.onLine; },

    getLastCacheTime() {
      return readOfflineCache().updatedAt || 0;
    },

    async listDir(dirPath) {
      if (auth.isGuest()) {
        return listFromMap(readLocalFs(), dirPath);
      }
      try {
        const { status, data } = await ghRequest(dirPath);
        if (status === 404 || !Array.isArray(data)) return [];
        return data.map((item) => ({
          name: item.name,
          path: item.path,
          sha: item.sha,
          size: item.size,
          type: item.type
        }));
      } catch (err) {
        offlineFlag = true;
        return listFromMap(readOfflineCache().files, dirPath);
      }
    },

    async getFile(filePath) {
      const cleanPath = String(filePath || '').replace(/^\/+/, '');
      if (auth.isGuest()) {
        const fs = readLocalFs();
        if (!Object.prototype.hasOwnProperty.call(fs, cleanPath)) return null;
        const entry = fs[cleanPath];
        return {
          name: cleanPath.split('/').pop(),
          path: cleanPath,
          sha: entry.sha || ('local_' + Date.now()),
          content: String(entry.content || '')
        };
      }
      try {
        const { status, data } = await ghRequest(cleanPath);
        if (status === 404 || !data || Array.isArray(data)) return null;
        const content = base64ToUtf8(data.content || '');
        cachePutFile(cleanPath, content, data.sha);
        return {
          name: data.name,
          path: data.path,
          sha: data.sha,
          content
        };
      } catch (err) {
        offlineFlag = true;
        const cached = readOfflineCache().files[cleanPath];
        if (cached) {
          return {
            name: cleanPath.split('/').pop(),
            path: cleanPath,
            sha: cached.sha || null,
            content: cached.content || '',
            fromCache: true
          };
        }
        return null;
      }
    },

    async putFile(filePath, content, message = 'Jarvis update', sha = null) {
      const cleanPath = String(filePath || '').replace(/^\/+/, '');
      if (auth.isGuest()) {
        const fs = readLocalFs();
        const nextSha = 'local_' + Date.now();
        fs[cleanPath] = { content: String(content), sha: nextSha, updatedAt: Date.now() };
        writeLocalFs(fs);
        sfx.save();
        return { path: cleanPath, sha: nextSha };
      }

      if (!navigator.onLine) {
        throw new Error('오프라인 상태에서는 원격 저장을 할 수 없습니다. 연결 후 다시 시도해 주세요.');
      }

      // 저장 충돌 방지 (SHA 비교)
      let targetSha = sha;
      const remoteRes = await ghRequest(cleanPath);
      const remoteSha = (remoteRes.status !== 404 && remoteRes.data && !Array.isArray(remoteRes.data))
        ? remoteRes.data.sha
        : null;

      if (sha && remoteSha && sha !== remoteSha) {
        const ok = confirm(
          `[저장 충돌 감지]\n'${cleanPath}' 파일이 다른 기기에서 먼저 수정되었습니다.\n\n` +
          `[확인] 내 현재 내용으로 강제 덮어쓰기\n[취소] 저장 중단 (새로고침 후 최신본 확인 권장)`
        );
        if (!ok) {
          throw new Error('충돌로 인해 저장이 취소되었습니다. 새로고침 후 다시 확인해 주세요.');
        }
        targetSha = remoteSha;
      } else if (!targetSha && remoteSha) {
        targetSha = remoteSha;
      }

      const body = { message, content: utf8ToBase64(content) };
      if (targetSha) body.sha = targetSha;

      const { data } = await ghRequest(cleanPath, { method: 'PUT', body });
      cachePutFile(cleanPath, content, data.content.sha);
      sfx.save();
      return { path: data.content.path, sha: data.content.sha };
    },

    async deleteFile(filePath, message = 'Jarvis delete', sha = null) {
      const cleanPath = String(filePath || '').replace(/^\/+/, '');
      if (auth.isGuest()) {
        const fs = readLocalFs();
        delete fs[cleanPath];
        writeLocalFs(fs);
        return true;
      }
      let targetSha = sha;
      if (!targetSha) {
        const existing = await gh.getFile(cleanPath);
        if (!existing) return false;
        targetSha = existing.sha;
      }
      await ghRequest(cleanPath, { method: 'DELETE', body: { message, sha: targetSha } });
      cacheRemoveFile(cleanPath);
      return true;
    },

    async getJson(filePath, defaultValue = null) {
      const file = await gh.getFile(filePath);
      if (!file) return { data: defaultValue, sha: null };
      try {
        return { data: JSON.parse(file.content), sha: file.sha, fromCache: Boolean(file.fromCache) };
      } catch (_) {
        return { data: defaultValue, sha: file.sha };
      }
    },

    async putJson(filePath, obj, message = 'Jarvis JSON update', sha = null) {
      return gh.putFile(filePath, JSON.stringify(obj, null, 2), message, sha);
    }
  };

  /* =========================================================
   * 7. 올인원 백업 & 정규 전환 (비로그인 -> GitHub 이관)
   * ========================================================= */
  const backup = {
    async exportAll() {
      const files = {};
      if (auth.isGuest()) {
        const fs = readLocalFs();
        Object.keys(fs).forEach((k) => { files[k] = fs[k].content; });
      } else {
        const cached = readOfflineCache().files;
        Object.keys(cached).forEach((k) => { files[k] = cached[k].content; });
        const targets = ['todos.json', 'dday.json', 'trash.json', 'notes/watchlist.json'];
        for (const p of targets) {
          const f = await gh.getFile(p);
          if (f) files[p] = f.content;
        }
        const noteList = await gh.listDir('notes');
        for (const n of noteList) {
          if (n.type === 'file' && n.name.endsWith('.txt')) {
            const f = await gh.getFile(n.path);
            if (f) files[n.path] = f.content;
          }
        }
        const sbList = await gh.listDir('sandboxes');
        for (const s of sbList) {
          if (s.type === 'file') {
            const f = await gh.getFile(s.path);
            if (f) files[s.path] = f.content;
          }
        }
      }

      const bundle = {
        app: 'J.A.R.V.I.S.',
        version: VERSION,
        exportedAt: Date.now(),
        settings: settings.get(),
        layout: layout.getJarvis(),
        files
      };

      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `jarvis_alpha_allinone_${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      URL.revokeObjectURL(a.href);
      return bundle;
    },

    async importAll(bundleObj) {
      if (!bundleObj || typeof bundleObj !== 'object' || !bundleObj.files) {
        throw new Error('올바른 자비스 올인원 백업 파일이 아닙니다.');
      }
      if (bundleObj.settings) settings.set(bundleObj.settings);
      if (bundleObj.layout) layout.saveJarvis(bundleObj.layout);

      const keys = Object.keys(bundleObj.files);
      let count = 0;
      for (const path of keys) {
        const content = String(bundleObj.files[path] ?? '');
        await gh.putFile(path, content, `Jarvis: 올인원 복원 (${path})`);
        count++;
      }
      return count;
    }
  };

  /* =========================================================
   * 8. 48시간 보관 휴지통 시스템
   * ========================================================= */
  const trash = {
    TTL_MS: TRASH_TTL_MS,

    async load(trashPath = 'trash.json') {
      const { data, sha, fromCache } = await gh.getJson(trashPath, []);
      const list = Array.isArray(data) ? data : [];
      const now = Date.now();
      const valid = list.filter((item) => item && (now - (item.deletedAt || 0)) < TRASH_TTL_MS);

      if (!fromCache && valid.length !== list.length && sha) {
        await gh.putJson(trashPath, valid, 'Jarvis: 48시간 만료 휴지통 자동 정리', sha);
      }
      return valid;
    },

    async add(entry, trashPath = 'trash.json') {
      const { data, sha } = await gh.getJson(trashPath, []);
      const list = Array.isArray(data) ? data : [];
      const now = Date.now();
      const valid = list.filter((item) => item && (now - (item.deletedAt || 0)) < TRASH_TTL_MS);

      const newItem = {
        id: 'tr_' + now + '_' + Math.random().toString(36).slice(2, 7),
        type: entry.type || 'unknown',
        title: entry.title || '제목 없음',
        path: entry.path || null,
        content: entry.content !== undefined ? entry.content : null,
        meta: entry.meta || null,
        deletedAt: now
      };
      valid.unshift(newItem);
      await gh.putJson(trashPath, valid, `Jarvis: 휴지통 이동 (${newItem.title})`, sha);
      return newItem;
    },

    async remove(id, trashPath = 'trash.json') {
      const { data, sha } = await gh.getJson(trashPath, []);
      const list = Array.isArray(data) ? data : [];
      const next = list.filter((item) => item.id !== id);
      await gh.putJson(trashPath, next, 'Jarvis: 휴지통 영구 삭제', sha);
      return next;
    },

    async clearAll(trashPath = 'trash.json') {
      const { sha } = await gh.getJson(trashPath, []);
      await gh.putJson(trashPath, [], 'Jarvis: 휴지통 비우기', sha);
      return [];
    },

    remainingText(deletedAt) {
      const left = TRASH_TTL_MS - (Date.now() - (deletedAt || 0));
      if (left <= 0) return '곧 삭제됨';
      const totalHours = Math.ceil(left / (60 * 60 * 1000));
      const days = Math.floor(totalHours / 24);
      const hours = totalHours % 24;
      if (days > 0) return `${days}일 ${hours}시간 후 영구 삭제`;
      return `${hours}시간 후 영구 삭제`;
    }
  };

  /* =========================================================
   * 9. AES-GCM 암호화 & CMD 2차 암호 직행 브릿지
   * ========================================================= */
  async function deriveKey(password, saltBytes) {
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(password),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    return crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  }

  const cryptoHelper = {
    async encrypt(plaintext, password) {
      const salt = crypto.getRandomValues(new Uint8Array(16));
      const iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(password, salt);
      const encoded = new TextEncoder().encode(plaintext);
      const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
      return JSON.stringify({
        v: 1,
        salt: bytesToBase64(salt),
        iv: bytesToBase64(iv),
        ct: bytesToBase64(new Uint8Array(cipherBuf))
      });
    },

    async decrypt(payloadStr, password) {
      try {
        const parsed = typeof payloadStr === 'string' ? JSON.parse(payloadStr) : payloadStr;
        if (!parsed || !parsed.salt || !parsed.iv || !parsed.ct) return null;
        const salt = base64ToBytes(parsed.salt);
        const iv = base64ToBytes(parsed.iv);
        const ct = base64ToBytes(parsed.ct);
        const key = await deriveKey(password, salt);
        const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, key, ct);
        return new TextDecoder().decode(plainBuf);
      } catch (_) {
        return null;
      }
    }
  };

  const secretBridge = {
    setHandoff(pw2) {
      try {
        sessionStorage.setItem(SECRET_BRIDGE_KEY, JSON.stringify({ pw2, ts: Date.now() }));
      } catch (_) {}
    },
    consumeHandoff() {
      try {
        const raw = sessionStorage.getItem(SECRET_BRIDGE_KEY);
        sessionStorage.removeItem(SECRET_BRIDGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.pw2 || (Date.now() - (parsed.ts || 0)) > 15000) return null;
        return parsed.pw2;
      } catch (_) {
        return null;
      }
    }
  };

  /* =========================================================
   * 10. 타이머 / 히스토리 / UI 헬퍼 / 미저장 이탈 가드
   * ========================================================= */
  const timer = {
    getState() {
      return safeJsonParse(localStorage.getItem(TIMER_STORAGE_KEY), {
        running: false, endTime: 0, remainingMs: 0, label: ''
      });
    },
    setState(state) {
      try { localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state)); } catch (_) {}
    },
    getRemainingMs() {
      const st = timer.getState();
      return st.running ? Math.max(0, st.endTime - Date.now()) : Math.max(0, st.remainingMs || 0);
    },
    formatMs(ms, showHours = true) {
      const totalSec = Math.ceil(Math.max(0, ms) / 1000);
      const h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60);
      const s = totalSec % 60;
      const pad = (n) => String(n).padStart(2, '0');
      if (showHours && h > 0) return `${pad(h)}:${pad(m)}:${pad(s)}`;
      return `${pad(m)}:${pad(s)}`;
    },
    beep() {
      try {
        const ctx = getAudioCtx();
        if (!ctx) return;
        const now = ctx.currentTime;
        [880, 1100, 1320].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.14);
          gain.gain.setValueAtTime(0.12, now + i * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + i * 0.14); osc.stop(now + i * 0.14 + 0.14);
        });
      } catch (_) {}
    }
  };

  function createHistory(limit = 60) {
    let stack = [];
    let index = -1;
    return {
      reset(v) { stack = [v]; index = 0; },
      push(v) {
        if (index >= 0 && stack[index] === v) return;
        stack = stack.slice(0, index + 1);
        stack.push(v);
        if (stack.length > limit) stack.shift();
        else index++;
      },
      undo() { if (index <= 0) return null; index--; return stack[index]; },
      redo() { if (index >= stack.length - 1) return null; index++; return stack[index]; },
      canUndo() { return index > 0; },
      canRedo() { return index < stack.length - 1; }
    };
  }

  const guard = {
    bind(isDirtyFn, saveFn) {
      window.addEventListener('beforeunload', (e) => {
        if (typeof isDirtyFn === 'function' && isDirtyFn()) {
          e.preventDefault();
          e.returnValue = '';
        }
      });
      document.addEventListener('click', async (e) => {
        const a = e.target.closest('a[href]');
        if (!a || a.target === '_blank' || a.getAttribute('href').startsWith('#')) return;
        if (typeof isDirtyFn === 'function' && isDirtyFn()) {
          e.preventDefault();
          const wantSave = confirm('저장하지 않은 변경사항이 있습니다.\n[확인] 저장 후 이동  /  [취소] 저장하지 않고 이동');
          if (wantSave && typeof saveFn === 'function') {
            try { await saveFn(); } catch (_) { return; }
          }
          location.href = a.href;
        }
      });
    }
  };

  const ui = {
    escapeHtml(str) {
      const amp = String.fromCharCode(38);
      const map = {};
      map[amp] = amp + 'amp;';
      map['<'] = amp + 'lt;';
      map['>'] = amp + 'gt;';
      map['"'] = amp + 'quot;';
      map["'"] = amp + '#39;';
      return String(str == null ? '' : str).replace(/[&<>"']/g, (ch) => map[ch] || ch);
    },

    formatDate(ts) {
      const d = new Date(ts);
      const pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },

    toast(message, type = 'info', duration = 2600) {
      let box = document.getElementById('jarvis-toast-container');
      if (!box) {
        box = document.createElement('div');
        box.id = 'jarvis-toast-container';
        Object.assign(box.style, {
          position: 'fixed', bottom: '20px', right: '20px', zIndex: '99999',
          display: 'flex', flexDirection: 'column', gap: '8px', pointerEvents: 'none'
        });
        document.body.appendChild(box);
      }
      const isFriday = settings.get().theme === 'friday';
      const colors = {
        info: { bg: isFriday ? '#211913' : '#051a22', border: isFriday ? '#ff9429' : '#00f0ff', text: '#f3ece4' },
        success: { bg: '#062119', border: '#00ff9d', text: '#d9ffef' },
        warn: { bg: '#261b05', border: '#ffb800', text: '#fff2cc' },
        error: { bg: '#290910', border: '#ff2a4b', text: '#ffdbe1' }
      };
      const c = colors[type] || colors.info;
      const el = document.createElement('div');
      el.textContent = message;
      Object.assign(el.style, {
        background: c.bg, color: c.text, border: `1px solid ${c.border}`,
        borderRadius: '8px', padding: '10px 15px', fontSize: '13px', fontWeight: '500',
        boxShadow: '0 8px 24px rgba(0,0,0,0.5)', fontFamily: 'system-ui, sans-serif',
        transition: 'opacity 0.25s ease, transform 0.25s ease',
        opacity: '0', transform: 'translateY(8px)'
      });
      box.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
      setTimeout(() => {
        el.style.opacity = '0'; el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 260);
      }, duration);
    }
  };

  /* =========================================================
   * 11. 자동 부트 (테마 즉시 적용 + 전역 전자음 + PWA 등록)
   * ========================================================= */
  applyThemeToDocument(settings.get().theme);

  document.addEventListener('click', (e) => {
    const target = e.target && e.target.closest
      ? e.target.closest('button, .btn, .hud-btn, .hub-node, .dock-btn, .m-tab, .t-tab')
      : null;
    if (target && !target.disabled) sfx.click();
  }, true);

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      const depth = location.pathname.replace(/\/+$/, '').split('/').length;
      const swPath = depth > 2 ? '../sw.js' : './sw.js';
      navigator.serviceWorker.register(swPath).catch(() => {});
    });
  }

  global.Jarvis = Object.freeze({
    version: VERSION,
    settings,
    layout,
    sfx,
    tts,
    auth,
    gh,
    backup,
    trash,
    crypto: cryptoHelper,
    secretBridge,
    timer,
    createHistory,
    guard,
    ui
  });
})(window);
