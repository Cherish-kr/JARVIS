/**
 * J.A.R.V.I.S. Core Engine (common.js // JARVIS:VISON)
 * 위치: 레포 최상단 /common.js
 * 포함: 인증/로컬모드, GitHub CRUD+오프라인캐시+SHA충돌방지, 프라이데이 전면 UI,
 *       전 페이지 공통 AI 음성 오브·심플 자막 바(옆 사진 표시)·델타전송·멀티채널·HTML수정,
 *       구글 TTS 우선 선택 및 자비스(남성)/프라이데이(여성) 톤 분리,
 *       하이브리드 실시간 엔진(GPS 시간·Open-Meteo 날씨·Google 검색 그라운딩·HTML 상위모델 자동전환),
 *       일정/반복(매일·매주·매월) 스키마 정규화 및 안전 추가, HTML 전체화면 실행 뷰어
 * 주의: 맨 앞/뒤에 <script> 태그 없이 순수 JS만 저장할 것
 */
(function (global) {
  'use strict';

  const VERSION = 'JARVIS:VISON';
  const COOKIE_NAME = 'jarvis_auth_v1';
  const COOKIE_DAYS = 30;
  const GUEST_KEY = 'jarvis_guest_mode_v1';
  const LOCAL_FS_KEY = 'jarvis_local_fs_v1';
  const CACHE_KEY = 'jarvis_offline_cache_v1';
  const SETTINGS_KEY = 'jarvis_settings_v2';
  const LAYOUT_KEY = 'jarvis_layout_v2';
  const TIMER_STORAGE_KEY = 'jarvis_timer_state_v1';
  const SECRET_BRIDGE_KEY = 'jarvis_secret_handoff_v1';
  const GEO_CACHE_KEY = 'jarvis_geo_cache_v1';
  const GEO_TTL_MS = 10 * 60 * 1000;
  const TRASH_TTL_MS = 48 * 60 * 60 * 1000;

  const AI_CFG_KEY = 'jarvis_gemini_api_v1';
  const AI_CFG_PATH = 'ai_config.json';
  const AI_CHAT_KEY = 'jarvis_ai_chat_v3';
  const AI_CHAT_LEGACY_KEY = 'jarvis_ai_chat_v2';
  const AI_CHAT_PATH = 'ai_chat.json';
  const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
  const DEFAULT_HTML_MODEL = 'gemini-3.8-flash';

  const GEMINI_BASE = ['https:', '', 'generativelanguage.googleapis.com', 'v1beta', 'models'].join('/');
  const OPEN_METEO_URL = ['https:', '', 'api.open-meteo.com', 'v1', 'forecast'].join('/');
  const GEO_REVERSE_URL = ['https:', '', 'api.bigdatacloud.net', 'data', 'reverse-geocode-client'].join('/');

  const MAX_API_MSGS = 30;
  const MAX_STORED_MSGS_PER_CH = 30;
  const MAX_FILE_CHARS = 42000;
  const MAX_CHAT_BYTES = 450000;
  const MAX_IMAGES = 4;
  const MAX_HISTORY_IMG_MSGS = 3;
  const ACTION_RE = /```jarvis_actions\s*([\s\S]*?)```/gi;
  let actionSeq = 0;

  const DEFAULT_SETTINGS = {
    theme: 'jarvis',
    voiceKey: 'f',
    sfxEnabled: true,
    ttsEnabled: true
  };

  const WEEKDAYS_KO = ['일', '월', '화', '수', '목', '금', '토'];
  const TODO_TYPE_LABEL = { once: '1회', daily: '매일', weekly: '매주', monthly: '매월' };

  function getRootPrefix() {
    const p = location.pathname.replace(/\/+$/, '');
    if (/\/(todo|memo|sandbox|secret)(\/index\.html)?$/i.test(p)) return '../';
    return './';
  }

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

  function cleanModel(model, fallback) {
    return String(model || fallback || DEFAULT_MODEL).trim().replace(/^models\//, '').replace(/\s+/g, '') || (fallback || DEFAULT_MODEL);
  }

  function safeJsonParse(raw, fallback) {
    try { return raw ? JSON.parse(raw) : fallback; } catch (_) { return fallback; }
  }

  function todayStr(tz) {
    try {
      const fmt = new Intl.DateTimeFormat('en-CA', {
        timeZone: tz || undefined,
        year: 'numeric', month: '2-digit', day: '2-digit'
      });
      const parts = fmt.formatToParts(new Date());
      const y = parts.find((x) => x.type === 'year').value;
      const m = parts.find((x) => x.type === 'month').value;
      const d = parts.find((x) => x.type === 'day').value;
      return `${y}-${m}-${d}`;
    } catch (_) {
      const d = new Date(), p = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
    }
  }

  function formatNowInfo(tz) {
    const now = new Date();
    const useTz = tz || (Intl.DateTimeFormat().resolvedOptions().timeZone || undefined);
    try {
      const dStr = todayStr(useTz);
      const tFmt = new Intl.DateTimeFormat('ko-KR', {
        timeZone: useTz, hour: 'numeric', minute: '2-digit', second: '2-digit', hour12: true
      });
      const t24Fmt = new Intl.DateTimeFormat('en-GB', {
        timeZone: useTz, hour: '2-digit', minute: '2-digit', hour12: false
      });
      const wdFmt = new Intl.DateTimeFormat('ko-KR', { timeZone: useTz, weekday: 'short' });
      const [y, m, d] = dStr.split('-');
      const wd = wdFmt.format(now);
      const timeKo = tFmt.format(now);
      const time24 = t24Fmt.format(now);
      return {
        dateStr: dStr,
        weekday: wd,
        time24,
        timeKo,
        timeZone: useTz || '로컬',
        fullText: `${y}년 ${Number(m)}월 ${Number(d)}일 ${wd}요일 ${timeKo}`,
        compact: `${dStr} (${wd}) ${time24}`
      };
    } catch (_) {
      const p = (n) => String(n).padStart(2, '0');
      const dStr = `${now.getFullYear()}-${p(now.getMonth() + 1)}-${p(now.getDate())}`;
      const wd = WEEKDAYS_KO[now.getDay()];
      const t24 = `${p(now.getHours())}:${p(now.getMinutes())}`;
      return {
        dateStr: dStr,
        weekday: wd,
        time24: t24,
        timeKo: t24,
        timeZone: '로컬',
        fullText: `${now.getFullYear()}년 ${now.getMonth() + 1}월 ${now.getDate()}일 ${wd}요일 ${t24}`,
        compact: `${dStr} (${wd}) ${t24}`
      };
    }
  }

  function isSecretPath(p) {
    return /(^|\/)secret(\/|$)/i.test(String(p || ''));
  }

  function safeFilename(raw, ext, fallbackPrefix) {
    let s = String(raw || '').trim().split(/[\\/]/).pop().replace(/\.\.+/g, '').replace(/[\\/:*?"<>|]/g, '_').trim();
    if (!s) s = `${fallbackPrefix}_${Date.now()}`;
    if (ext === 'txt' && !/\.txt$/i.test(s)) s += '.txt';
    if (ext === 'html' && !/\.html?$/i.test(s)) s += '.html';
    return s;
  }

  function normalizeTodoType(val) {
    const s = String(val || '').trim().toLowerCase();
    if (['daily', 'everyday', 'day'].includes(s) || /매일|하루마다|날마다|일간|데일리/.test(s)) return 'daily';
    if (['weekly', 'week'].includes(s) || /매주|주마다|주간/.test(s)) return 'weekly';
    if (['monthly', 'month'].includes(s) || /매월|매달|달마다|월간/.test(s)) return 'monthly';
    return 'once';
  }

  function fnvHash(str) {
    const s = String(str || '');
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return 'h' + (h >>> 0).toString(16) + '_' + s.length;
  }

  async function fetchJsonTimeout(url, timeoutMs = 6000) {
    const ctrl = ('AbortController' in window) ? new AbortController() : null;
    const tid = ctrl ? setTimeout(() => ctrl.abort(), timeoutMs) : null;
    try {
      const res = await fetch(url, { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } finally {
      if (tid) clearTimeout(tid);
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
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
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
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  /* =========================================================
   * 2. 설정 & F.R.I.D.A.Y. 전면 UI + 전체화면 HTML 뷰어 CSS
   * ========================================================= */
  const settings = {
    get() {
      const saved = safeJsonParse(localStorage.getItem(SETTINGS_KEY), {});
      return Object.assign({}, DEFAULT_SETTINGS, saved);
    },
    set(partial) {
      const next = Object.assign(settings.get(), partial || {});
      try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(next)); } catch (_) {}
      applyThemeToDocument(next.theme);
      return next;
    }
  };

  function injectSharedStyles() {
    if (!document.getElementById('jarvis-friday-shared-style')) {
      const style = document.createElement('style');
      style.id = 'jarvis-friday-shared-style';
      style.textContent = [
        '/* ===== F.R.I.D.A.Y. IntelliJ / Clean Matte Dark Amber Overhaul (전 페이지 공통) ===== */',
        'html[data-theme="friday"] {',
        '  --bg: #18191d; --bg-deep: #18191d;',
        '  --panel: #212329; --bg-panel: #212329; --panel-strong: #1b1d22;',
        '  --input: #15161a; --bg-input: #15161a;',
        '  --cyan: #f59e0b; --cyan-mid: #d97706;',
        '  --cyan-dim: #333742; --cyan-soft: rgba(245, 158, 11, 0.09);',
        '  --cyan-glow: rgba(245, 158, 11, 0.22);',
        '  --red: #f87171; --red-dim: rgba(248, 113, 113, 0.35);',
        '  --amber: #fbbf24; --green: #34d399;',
        '  --text: #eceef2; --dim: #9aa2b1; --text-dim: #9aa2b1;',
        '}',
        'html[data-theme="friday"] body { background: #18191d !important; background-image: none !important; color: #eceef2 !important; }',
        'html[data-theme="friday"] body::after { display: none !important; }',
        'html[data-theme="friday"] ::-webkit-scrollbar-track { background: #18191d !important; }',
        'html[data-theme="friday"] ::-webkit-scrollbar-thumb { background: #3b3f4c !important; border-radius: 99px !important; }',
        'html[data-theme="friday"] .topbar { background: #1d1f25 !important; border-bottom: 1px solid #2e323c !important; box-shadow: none !important; backdrop-filter: none !important; }',
        'html[data-theme="friday"] .page-title, html[data-theme="friday"] .brand, html[data-theme="friday"] .p-title, html[data-theme="friday"] .card-title { text-shadow: none !important; letter-spacing: 0.3px !important; }',
        'html[data-theme="friday"] .hud-card, html[data-theme="friday"] .panel { background: #212329 !important; border: 1px solid #2f333d !important; border-radius: 8px !important; box-shadow: 0 2px 10px rgba(0, 0, 0, 0.24) !important; backdrop-filter: none !important; }',
        'html[data-theme="friday"] .hud-card::before, html[data-theme="friday"] .hud-card::after, html[data-theme="friday"] .panel::before, html[data-theme="friday"] .panel::after { display: none !important; }',
        'html[data-theme="friday"] .hud-btn, html[data-theme="friday"] .btn { background: #2a2d36 !important; border: 1px solid #3a3f4b !important; border-radius: 6px !important; color: #e5e8ee !important; box-shadow: none !important; }',
        'html[data-theme="friday"] .hud-btn:hover:not(:disabled), html[data-theme="friday"] .btn:hover:not(:disabled) { background: #343844 !important; border-color: #f59e0b !important; color: #ffffff !important; transform: none !important; box-shadow: none !important; }',
        'html[data-theme="friday"] .hud-btn.primary, html[data-theme="friday"] .btn.primary { background: #d97706 !important; border-color: #f59e0b !important; color: #14110c !important; font-weight: 700 !important; }',
        'html[data-theme="friday"] .hud-btn.primary:hover:not(:disabled), html[data-theme="friday"] .btn.primary:hover:not(:disabled) { background: #f59e0b !important; color: #110e09 !important; }',
        'html[data-theme="friday"] .hud-btn.danger, html[data-theme="friday"] .btn.danger { background: rgba(248, 113, 113, 0.12) !important; border-color: rgba(248, 113, 113, 0.35) !important; color: #fca5a5 !important; }',
        'html[data-theme="friday"] .hud-btn.unsaved, html[data-theme="friday"] .btn.unsaved { background: rgba(251, 191, 36, 0.18) !important; border-color: #fbbf24 !important; color: #fde68a !important; }',
        'html[data-theme="friday"] .hud-input, html[data-theme="friday"] .hud-select, html[data-theme="friday"] .field, html[data-theme="friday"] .sel { background: #16181d !important; border: 1px solid #323642 !important; border-radius: 6px !important; color: #eceef2 !important; }',
        'html[data-theme="friday"] .hud-input:focus, html[data-theme="friday"] .field:focus { border-color: #f59e0b !important; box-shadow: 0 0 0 2px rgba(245, 158, 11, 0.2) !important; }',
        'html[data-theme="friday"] .pane-box, html[data-theme="friday"] .editor-pane { background: #16181d !important; border-color: #2f333d !important; border-radius: 7px !important; }',
        'html[data-theme="friday"] .pane-label { background: #1c1e24 !important; border-bottom-color: #2f333d !important; }',
        'html[data-theme="friday"] .cal-cell, html[data-theme="friday"] .todo-item, html[data-theme="friday"] .memo-item, html[data-theme="friday"] .file-item, html[data-theme="friday"] .doc-item, html[data-theme="friday"] .wl-row, html[data-theme="friday"] .routine-card, html[data-theme="friday"] .r-mini, html[data-theme="friday"] .w-box { background: #1b1d23 !important; border-color: #2e323c !important; border-radius: 6px !important; }',
        'html[data-theme="friday"] .cal-cell.today, html[data-theme="friday"] .memo-item.active, html[data-theme="friday"] .file-item.active, html[data-theme="friday"] .doc-item.active { border-color: #f59e0b !important; background: rgba(245, 158, 11, 0.12) !important; box-shadow: none !important; }',
        'html[data-theme="friday"] .tab-btn.active, html[data-theme="friday"] .view-btn.active, html[data-theme="friday"] .t-tab.active { background: rgba(245, 158, 11, 0.18) !important; border-color: #f59e0b !important; color: #fde68a !important; }',
        'html[data-theme="friday"] .memo-link-btn { background: rgba(245, 158, 11, 0.14) !important; border-color: #f59e0b !important; color: #fde68a !important; }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(style);
    }

    if (!document.getElementById('jarvis-global-ui-style')) {
      const uiStyle = document.createElement('style');
      uiStyle.id = 'jarvis-global-ui-style';
      uiStyle.textContent = [
        '/* ===== 전 페이지 공통 AI 음성 플로팅 오브 & 심플 자막 바 & HTML 전체화면 뷰어 ===== */',
        '@keyframes jgPulseRed { 0%,100% { box-shadow: 0 0 0 0 rgba(255,42,75,0.55); } 50% { box-shadow: 0 0 0 10px rgba(255,42,75,0); } }',
        '@keyframes jgPulseAmber { 0%,100% { box-shadow: 0 0 0 0 rgba(245,158,11,0.55); } 50% { box-shadow: 0 0 0 10px rgba(245,158,11,0); } }',
        '@keyframes jgSpin { to { transform: rotate(360deg); } }',
        '@keyframes jgWave { 0%,100% { transform: scaleY(0.35); } 50% { transform: scaleY(1); } }',
        '@keyframes jgBreathe { 0%,100% { transform: scale(1); } 50% { transform: scale(1.09); } }',
        '#jarvis-global-orb { position: fixed; right: 16px; bottom: max(16px, env(safe-area-inset-bottom)); z-index: 2400; width: 50px; height: 50px; border-radius: 50%; border: 1.5px solid var(--cyan, #00f0ff); background: rgba(3, 18, 26, 0.94); color: var(--cyan, #00f0ff); cursor: pointer; display: none; align-items: center; justify-content: center; font-size: 20px; box-shadow: 0 6px 22px rgba(0, 0, 0, 0.55), 0 0 14px var(--cyan-dim, rgba(0,240,255,0.3)); transition: transform 0.16s, border-color 0.2s, background 0.2s; }',
        '#jarvis-global-orb.show { display: inline-flex; }',
        '#jarvis-global-orb:hover { transform: scale(1.06); }',
        'html[data-theme="friday"] #jarvis-global-orb { border-radius: 14px; background: #212329; border-color: #f59e0b; color: #f59e0b; box-shadow: 0 6px 20px rgba(0,0,0,0.45); }',
        '#jarvis-global-orb[data-vstate="listen"] { border-color: #ff3b5c; color: #ff8aa0; animation: jgPulseRed 1.2s infinite; }',
        'html[data-theme="friday"] #jarvis-global-orb[data-vstate="listen"] { border-color: #fbbf24; color: #fde68a; animation: jgPulseAmber 1.2s infinite; }',
        '#jarvis-global-orb[data-vstate="user-speak"] { border-color: #ffffff; background: rgba(0,240,255,0.28); color: #fff; animation: jgBreathe 0.45s infinite; }',
        'html[data-theme="friday"] #jarvis-global-orb[data-vstate="user-speak"] { border-color: #fde68a; background: rgba(245,158,11,0.32); }',
        '#jarvis-global-orb[data-vstate="think"] { border-style: dashed; animation: jgSpin 2.2s linear infinite; }',
        '#jarvis-global-orb[data-vstate="ai-speak"] { border-color: #00ff9d; color: #00ff9d; animation: jgBreathe 0.8s infinite; }',
        'html[data-theme="friday"] #jarvis-global-orb[data-vstate="ai-speak"] { border-color: #fbbf24; color: #fbbf24; }',
        '#jarvis-global-orb .jg-orb-ico { display: inline-flex; align-items: center; justify-content: center; }',
        '#jarvis-global-orb[data-vstate="think"] .jg-orb-ico { animation: jgSpin 2.2s linear infinite reverse; }',
        '#jarvis-global-sub { position: fixed; left: 50%; transform: translateX(-50%); bottom: max(16px, env(safe-area-inset-bottom)); z-index: 2500; width: min(700px, calc(100vw - 20px)); padding: 9px 12px; border-radius: 14px; background: rgba(2, 12, 18, 0.94); border: 1.5px solid var(--cyan, #00f0ff); backdrop-filter: blur(14px); box-shadow: 0 10px 30px rgba(0, 0, 0, 0.72), 0 0 18px var(--cyan-dim, rgba(0,240,255,0.25)); display: none; flex-direction: column; gap: 7px; font-family: system-ui, -apple-system, sans-serif; color: #defcff; }',
        '#jarvis-global-sub.show { display: flex; }',
        'body.jg-has-dock #jarvis-global-sub { bottom: max(64px, calc(env(safe-area-inset-bottom) + 58px)); }',
        'body.jg-has-dock #jarvis-global-orb { bottom: max(64px, calc(env(safe-area-inset-bottom) + 58px)); }',
        'html[data-theme="friday"] #jarvis-global-sub { background: rgba(28, 30, 36, 0.97); border: 1px solid #3c404c; border-radius: 10px; box-shadow: 0 12px 32px rgba(0,0,0,0.55); color: #eceef2; backdrop-filter: blur(10px); }',
        '#jarvis-global-sub[data-vstate="listen"] { border-color: #ff3b5c; }',
        'html[data-theme="friday"] #jarvis-global-sub[data-vstate="listen"] { border-color: #fbbf24; }',
        '#jarvis-global-sub[data-vstate="user-speak"] { border-color: #ffffff; }',
        'html[data-theme="friday"] #jarvis-global-sub[data-vstate="user-speak"] { border-color: #f59e0b; }',
        '#jarvis-global-sub[data-vstate="ai-speak"] { border-color: #00ff9d; }',
        'html[data-theme="friday"] #jarvis-global-sub[data-vstate="ai-speak"] { border-color: #f59e0b; }',
        '.jg-sub-main { display: flex; align-items: center; gap: 10px; min-height: 44px; }',
        '.jg-sub-media { display: none; align-items: center; gap: 5px; flex-shrink: 0; }',
        '.jg-sub-media.show { display: flex; }',
        '.jg-thumb-wrap { position: relative; width: 52px; height: 52px; border-radius: 8px; overflow: hidden; border: 1px solid var(--cyan, #00f0ff); background: #000; flex-shrink: 0; }',
        '.jg-thumb-wrap img { width: 100%; height: 100%; object-fit: cover; display: block; cursor: zoom-in; }',
        '.jg-thumb-rm { position: absolute; top: 2px; right: 2px; width: 17px; height: 17px; border: none; border-radius: 50%; background: rgba(255,42,75,0.92); color: #fff; font-size: 10px; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; }',
        '.jg-sub-body { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 2px; }',
        '.jg-sub-meta { display: flex; align-items: center; gap: 6px; font-family: ui-monospace, Consolas, monospace; font-size: 10.5px; color: var(--dim, #6cb4c0); }',
        '.jg-mini-wave { display: inline-flex; align-items: center; gap: 2px; height: 12px; }',
        '.jg-mini-wave i { display: block; width: 2.5px; height: 10px; border-radius: 2px; background: currentColor; transform: scaleY(0.35); }',
        '#jarvis-global-sub[data-vstate="listen"] .jg-sub-meta { color: #ff8aa0; }',
        'html[data-theme="friday"] #jarvis-global-sub[data-vstate="listen"] .jg-sub-meta { color: #fbbf24; }',
        '#jarvis-global-sub[data-vstate="user-speak"] .jg-mini-wave i { animation: jgWave 0.36s infinite ease-in-out; }',
        '#jarvis-global-sub[data-vstate="ai-speak"] .jg-sub-meta { color: #00ff9d; }',
        'html[data-theme="friday"] #jarvis-global-sub[data-vstate="ai-speak"] .jg-sub-meta { color: #fbbf24; }',
        '#jarvis-global-sub[data-vstate="ai-speak"] .jg-mini-wave i { animation: jgWave 0.62s infinite ease-in-out; }',
        '.jg-mini-wave i:nth-child(2) { animation-delay: 0.1s !important; }',
        '.jg-mini-wave i:nth-child(3) { animation-delay: 0.2s !important; }',
        '.jg-mini-wave i:nth-child(4) { animation-delay: 0.06s !important; }',
        '.jg-sub-text { font-size: 14.5px; font-weight: 600; color: #fff; line-height: 1.42; max-height: 78px; overflow-y: auto; word-break: break-word; }',
        '.jg-sub-prev { font-size: 11px; color: var(--dim, #6cb4c0); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
        '.jg-sub-acts { display: flex; align-items: center; gap: 4px; flex-shrink: 0; flex-wrap: nowrap; }',
        '.jg-ico-btn { width: 30px; height: 30px; border-radius: 7px; border: 1px solid var(--cyan-dim, rgba(0,240,255,0.28)); background: var(--cyan-soft, rgba(0,240,255,0.08)); color: var(--text, #defcff); font-size: 13px; cursor: pointer; display: inline-flex; align-items: center; justify-content: center; padding: 0; }',
        '.jg-ico-btn:hover { border-color: var(--cyan, #00f0ff); background: rgba(0,240,255,0.18); }',
        'html[data-theme="friday"] .jg-ico-btn { background: #2a2d36; border-color: #3a3f4b; color: #e5e8ee; }',
        'html[data-theme="friday"] .jg-ico-btn:hover { border-color: #f59e0b; }',
        '.jg-ico-btn.danger { color: #ff6b81; border-color: rgba(255,42,75,0.35); }',
        '.jg-ico-btn.active { border-color: #ff3b5c; background: rgba(255,42,75,0.28); color: #fff; }',
        '.jg-sub-input-row { display: none; align-items: center; gap: 6px; padding-top: 6px; border-top: 1px solid rgba(255,255,255,0.08); }',
        '.jg-sub-input-row.show { display: flex; }',
        '.jg-sub-input { flex: 1; background: rgba(0,0,0,0.45); border: 1px solid var(--cyan-dim, rgba(0,240,255,0.28)); border-radius: 7px; color: #fff; padding: 6px 10px; font-size: 13px; outline: none; font-family: inherit; }',
        '.jg-sub-input:focus { border-color: var(--cyan, #00f0ff); }',
        '.jg-sub-html-btn { padding: 3px 8px; border-radius: 6px; border: 1px solid var(--green, #00ff9d); background: rgba(0,255,157,0.14); color: var(--green, #00ff9d); font-size: 11px; font-weight: 700; cursor: pointer; margin-left: 6px; }',
        '.jg-modal-bg { position: fixed; inset: 0; z-index: 2800; display: none; align-items: center; justify-content: center; padding: 14px; background: rgba(0,0,0,0.82); backdrop-filter: blur(5px); }',
        '.jg-modal-bg.open { display: flex; }',
        '.jg-modal-card { background: var(--panel-strong, #04131b); border: 1px solid var(--cyan-dim, rgba(0,240,255,0.35)); border-radius: 10px; padding: 12px; display: flex; flex-direction: column; gap: 8px; max-width: min(94vw, 880px); max-height: 88vh; }',
        '.jg-modal-head { display: flex; align-items: center; justify-content: space-between; gap: 10px; color: var(--cyan, #00f0ff); font-size: 13px; font-weight: 700; }',
        '#jg-lightbox-img { max-width: 100%; max-height: 76vh; border-radius: 7px; }',
        '/* ===== HTML 실행 전체화면 뷰어 ===== */',
        '#jg-hp-modal { z-index: 3200; padding: 0; background: #000; backdrop-filter: none; }',
        '#jg-hp-modal .jg-hp-shell { position: fixed; inset: 0; width: 100vw; height: 100vh; height: 100dvh; display: flex; flex-direction: column; background: #000; border: none; border-radius: 0; padding: 0; margin: 0; }',
        '#jg-hp-modal .jg-hp-bar { height: 42px; min-height: 42px; display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: max(0px, env(safe-area-inset-top)) 10px 0 12px; background: rgba(10, 14, 18, 0.96); border-bottom: 1px solid rgba(0, 240, 255, 0.28); color: var(--cyan, #00f0ff); font-size: 12.5px; font-weight: 700; flex-shrink: 0; }',
        'html[data-theme="friday"] #jg-hp-modal .jg-hp-bar { background: #1d1f25; border-bottom-color: #323642; color: #fbbf24; }',
        '#jg-hp-modal .jg-hp-acts { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }',
        '#jg-hp-modal .jg-hp-pill { height: 28px; padding: 0 9px; border-radius: 6px; border: 1px solid var(--cyan-dim, rgba(0,240,255,0.3)); background: rgba(255,255,255,0.06); color: #eceef2; font-size: 11.5px; font-weight: 600; cursor: pointer; display: inline-flex; align-items: center; gap: 4px; }',
        '#jg-hp-modal .jg-hp-pill:hover { border-color: var(--cyan, #00f0ff); }',
        '#jg-hp-modal .jg-hp-pill.danger { color: #ff8aa0; border-color: rgba(255,42,75,0.4); }',
        '#jg-hp-frame { flex: 1; width: 100%; height: 100%; border: none; border-radius: 0; background: #fff; display: block; }',
        '#jg-hp-modal.pure-full .jg-hp-bar { display: none; }',
        '#jg-hp-float-exit { display: none; position: fixed; top: max(8px, env(safe-area-inset-top)); right: max(8px, env(safe-area-inset-right)); z-index: 3250; gap: 5px; }',
        '#jg-hp-modal.pure-full #jg-hp-float-exit { display: inline-flex; align-items: center; }',
        '#jg-hp-float-exit button { height: 30px; padding: 0 11px; border-radius: 99px; border: 1px solid rgba(255,255,255,0.32); background: rgba(0,0,0,0.58); color: #fff; font-size: 12px; font-weight: 600; cursor: pointer; backdrop-filter: blur(5px); }',
        '@media (max-width: 640px) { .jg-thumb-wrap { width: 44px; height: 44px; } .jg-sub-text { font-size: 13.5px; } .jg-sub-main { gap: 7px; } .jg-ico-btn { width: 28px; height: 28px; font-size: 12px; } #jarvis-global-sub { width: calc(100vw - 14px); padding: 8px 9px; } }',
        '@media (min-width: 821px) { body.jg-has-dock #jarvis-global-orb { bottom: 16px; } }'
      ].join('\n');
      (document.head || document.documentElement).appendChild(uiStyle);
    }
  }

  function applyThemeToDocument(themeName) {
    const t = themeName === 'friday' ? 'friday' : 'jarvis';
    document.documentElement.setAttribute('data-theme', t);
    injectSharedStyles();
  }

  const layout = {
    getJarvis() {
      const saved = safeJsonParse(localStorage.getItem(LAYOUT_KEY), null);
      if (saved && Array.isArray(saved.widgets)) return saved;
      return { widgets: [] };
    },
    saveJarvis(nextLayout) {
      const clean = { widgets: Array.isArray(nextLayout && nextLayout.widgets) ? nextLayout.widgets : [] };
      try { localStorage.setItem(LAYOUT_KEY, JSON.stringify(clean)); } catch (_) {}
      return clean;
    }
  };

  /* =========================================================
   * 3. GPS 위치 & Open-Meteo 무료 날씨 & 실시간 시각 엔진
   * ========================================================= */
  const geo = {
    getCached() {
      const c = safeJsonParse(localStorage.getItem(GEO_CACHE_KEY), null);
      if (!c || !Number.isFinite(c.lat) || !Number.isFinite(c.lon)) return null;
      if ((Date.now() - (c.ts || 0)) > GEO_TTL_MS) return null;
      return c;
    },
    async getCoords(forceRefresh = false) {
      if (!forceRefresh) {
        const cached = geo.getCached();
        if (cached) return Object.assign({ ok: true, fromCache: true }, cached);
      }
      if (!('geolocation' in navigator)) {
        return { ok: false, error: '이 브라우저는 GPS 위치 기능을 지원하지 않습니다.' };
      }
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, {
            enableHighAccuracy: false,
            timeout: 7000,
            maximumAge: 300000
          });
        });
        const lat = Number(pos.coords.latitude.toFixed(4));
        const lon = Number(pos.coords.longitude.toFixed(4));
        let place = '';
        try {
          const revUrl = `${GEO_REVERSE_URL}?latitude=${lat}&longitude=${lon}&localityLanguage=ko`;
          const rev = await fetchJsonTimeout(revUrl, 3500);
          const parts = [];
          if (rev && rev.principalSubdivision) parts.push(rev.principalSubdivision);
          const city = rev && (rev.city || rev.locality);
          if (city && !parts.includes(city)) parts.push(city);
          place = parts.join(' ').trim();
        } catch (_) {}
        const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Seoul';
        const data = { lat, lon, place: place || `현재 위치(${lat.toFixed(2)}, ${lon.toFixed(2)})`, timeZone, ts: Date.now() };
        try { localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(data)); } catch (_) {}
        return Object.assign({ ok: true }, data);
      } catch (err) {
        const msg = err && err.code === 1
          ? '브라우저 위치(GPS) 권한이 거부되었습니다. 주소창 자물쇠/권한 설정에서 위치를 허용해 주세요.'
          : 'GPS 위치를 가져오지 못했습니다. (시간 초과 또는 수신 불가)';
        return { ok: false, error: msg };
      }
    },
    formatNow: formatNowInfo
  };

  function wmoCodeKo(code) {
    const c = Number(code);
    if (c === 0) return '맑음';
    if (c === 1) return '대체로 맑음';
    if (c === 2) return '구름 조금';
    if (c === 3) return '흐림';
    if (c === 45 || c === 48) return '안개';
    if (c >= 51 && c <= 57) return '이슬비';
    if (c >= 61 && c <= 65) return '비';
    if (c === 66 || c === 67) return '어는 비';
    if (c >= 71 && c <= 77) return '눈';
    if (c >= 80 && c <= 82) return '소나기';
    if (c === 85 || c === 86) return '눈 소나기';
    if (c >= 95) return '천둥번개';
    return '흐림';
  }

  const weather = {
    async getCurrent(forceRefresh = false) {
      const loc = await geo.getCoords(forceRefresh);
      if (!loc.ok) return { ok: false, error: loc.error };
      const params = [
        `latitude=${encodeURIComponent(loc.lat)}`,
        `longitude=${encodeURIComponent(loc.lon)}`,
        'current=temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m',
        'daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        'timezone=auto',
        'forecast_days=3'
      ].join('&');
      try {
        const data = await fetchJsonTimeout(`${OPEN_METEO_URL}?${params}`, 7000);
        const cur = (data && data.current) || {};
        const daily = (data && data.daily) || {};
        const tz = (data && data.timezone) || loc.timeZone;
        if (tz && tz !== loc.timeZone) {
          const cached = geo.getCached();
          if (cached) {
            cached.timeZone = tz;
            try { localStorage.setItem(GEO_CACHE_KEY, JSON.stringify(cached)); } catch (_) {}
          }
        }
        return {
          ok: true,
          place: loc.place,
          lat: loc.lat,
          lon: loc.lon,
          timeZone: tz,
          current: {
            temp: Math.round(Number(cur.temperature_2m)),
            feelsLike: Math.round(Number(cur.apparent_temperature)),
            humidity: Math.round(Number(cur.relative_humidity_2m)),
            wind: Number(cur.wind_speed_10m || 0).toFixed(1),
            precip: Number(cur.precipitation || 0),
            desc: wmoCodeKo(cur.weather_code)
          },
          daily: [0, 1, 2].map((i) => ({
            date: daily.time && daily.time[i],
            desc: daily.weather_code && daily.weather_code[i] != null ? wmoCodeKo(daily.weather_code[i]) : '',
            max: daily.temperature_2m_max && daily.temperature_2m_max[i] != null ? Math.round(daily.temperature_2m_max[i]) : null,
            min: daily.temperature_2m_min && daily.temperature_2m_min[i] != null ? Math.round(daily.temperature_2m_min[i]) : null,
            rainProb: daily.precipitation_probability_max && daily.precipitation_probability_max[i] != null ? Math.round(daily.precipitation_probability_max[i]) : null
          }))
        };
      } catch (err) {
        return { ok: false, error: '날씨 정보를 불러오지 못했습니다: ' + (err.message || err) };
      }
    },
    formatReply(w, userText) {
      const c = w.current;
      const d0 = w.daily[0] || {};
      const d1 = w.daily[1] || {};
      const d2 = w.daily[2] || {};
      const askTomorrow = /내일/.test(userText);
      const askDayAfter = /모레/.test(userText);
      const askForecast = /예보|주간|비\s*(올|예보)|우산/.test(userText);
      let msg = `현재 ${w.place} 날씨는 ${c.desc}, 기온 ${c.temp}°C(체감 ${c.feelsLike}°C), 습도 ${c.humidity}%입니다.`;
      if (d0.max != null && d0.min != null) {
        msg += ` 오늘 최고 ${d0.max}°C / 최저 ${d0.min}°C`;
        if (d0.rainProb != null) msg += `, 강수확률 ${d0.rainProb}%`;
        msg += '입니다.';
      }
      if ((askTomorrow || askForecast) && d1.max != null) {
        msg += ` 내일은 ${d1.desc}, ${d1.min}°C~${d1.max}°C${d1.rainProb != null ? `(강수 ${d1.rainProb}%)` : ''} 예상됩니다.`;
      }
      if (askDayAfter && d2.max != null) {
        msg += ` 모레는 ${d2.desc}, ${d2.min}°C~${d2.max}°C${d2.rainProb != null ? `(강수 ${d2.rainProb}%)` : ''} 예상됩니다.`;
      }
      return msg;
    }
  };

  /* =========================================================
   * 4. 전자음 효과음 (Web Audio API) & 구글 TTS 남/여 톤 분리
   * ========================================================= */
  let audioCtxCache = null;
  function getAudioCtx() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return null;
    if (!audioCtxCache) audioCtxCache = new Ctx();
    if (audioCtxCache.state === 'suspended') audioCtxCache.resume().catch(function () {});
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
          osc.frequency.exponentialRampToValueAtTime(isFriday ? 760 : 1120, now + 0.11);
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
          osc.frequency.setValueAtTime(isFriday ? 440 : 640, now);
          osc.frequency.exponentialRampToValueAtTime(isFriday ? 660 : 980, now + 0.09);
          gain.gain.setValueAtTime(0.09, now);
          gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now); osc.stop(now + 0.12);
        } else {
          osc.type = isFriday ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(isFriday ? 540 : 960, now);
          osc.frequency.exponentialRampToValueAtTime(isFriday ? 390 : 620, now + 0.045);
          gain.gain.setValueAtTime(0.05, now);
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

  function pickKoreanVoice(mode) {
    if (!('speechSynthesis' in window)) return null;
    const voices = window.speechSynthesis.getVoices() || [];
    const koVoices = voices.filter((v) => /ko/i.test(v.lang));
    if (!koVoices.length) return null;

    const googleKo = koVoices.filter((v) => /google/i.test(v.name));
    const pool = googleKo.length ? googleKo : koVoices;

    if (mode === 'friday') {
      return pool.find((v) => /female|woman|sunhi|yuna|sora|heami|지민|유나|선희|여성/i.test(v.name)) || pool[0];
    }
    return pool.find((v) => /male|man|injoon|hyunsu|minho|bongjin|인준|현수|남성/i.test(v.name)) || pool[0];
  }

  function applyVoiceTuning(utter, mode, picked) {
    if (picked) utter.voice = picked;
    if (mode === 'friday') {
      utter.pitch = picked && /female|woman|sunhi|yuna|sora|heami|지민|유나|선희|여성/i.test(picked.name) ? 1.06 : 1.18;
      utter.rate = 1.05;
    } else {
      utter.pitch = picked && /male|man|injoon|hyunsu|minho|bongjin|인준|현수|남성/i.test(picked.name) ? 0.96 : 0.72;
      utter.rate = 1.0;
    }
  }

  const tts = {
    speak(text, modeOverride) {
      if (!settings.get().ttsEnabled || !('speechSynthesis' in window)) return;
      try {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(String(text || ''));
        utter.lang = 'ko-KR';
        const mode = modeOverride || settings.get().theme;
        const picked = pickKoreanVoice(mode);
        applyVoiceTuning(utter, mode, picked);
        window.speechSynthesis.speak(utter);
      } catch (_) {}
    },
    stop() {
      try { if ('speechSynthesis' in window) window.speechSynthesis.cancel(); } catch (_) {}
    }
  };

  /* =========================================================
   * 5. 로컬 가상 파일시스템 (비로그인) & 오프라인 캐시
   * ========================================================= */
  function readLocalFs() {
    const obj = safeJsonParse(localStorage.getItem(LOCAL_FS_KEY), {});
    return (obj && typeof obj === 'object') ? obj : {};
  }

  function writeLocalFs(obj) {
    try { localStorage.setItem(LOCAL_FS_KEY, JSON.stringify(obj)); }
    catch (_) { throw new Error('로컬 저장 공간이 부족합니다.'); }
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
      out.push({ name: rest, path: k, sha: (item && item.sha) || ('local_' + k), size: text.length, type: 'file' });
    });
    return out;
  }

  /* =========================================================
   * 6. 인증 (정규 GitHub 쿠키 + 비로그인 로컬 모드)
   * ========================================================= */
  const auth = {
    isGuest() { return localStorage.getItem(GUEST_KEY) === '1' && !auth.getGitHub(); },
    setGuest(enable) {
      if (enable) localStorage.setItem(GUEST_KEY, '1');
      else localStorage.removeItem(GUEST_KEY);
      if (ai && ai.refreshUi) ai.refreshUi();
    },
    getGitHub() {
      const cookies = document.cookie ? document.cookie.split('; ') : [];
      for (const part of cookies) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        if (part.slice(0, idx) === COOKIE_NAME) {
          try {
            const parsed = JSON.parse(decodeURIComponent(part.slice(idx + 1)));
            if (parsed && parsed.token && parsed.repo) return { token: parsed.token, repo: parsed.repo, guest: false };
          } catch (_) { return null; }
        }
      }
      return null;
    },
    get() {
      const ghCreds = auth.getGitHub();
      if (ghCreds) return ghCreds;
      if (localStorage.getItem(GUEST_KEY) === '1') return { token: 'GUEST_LOCAL', repo: 'LOCAL_ONLY (비로그인)', guest: true };
      return null;
    },
    set(token, repo) {
      auth.setGuest(false);
      const ct = cleanToken(token), cr = cleanRepo(repo);
      const payload = encodeURIComponent(JSON.stringify({ token: ct, repo: cr }));
      const expires = new Date(Date.now() + COOKIE_DAYS * 86400 * 1000).toUTCString();
      const secureFlag = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${COOKIE_NAME}=${payload}; expires=${expires}; path=/; SameSite=Lax${secureFlag}`;
      if (ai && ai.refreshUi) ai.refreshUi();
    },
    clear() {
      auth.setGuest(false);
      document.cookie = `${COOKIE_NAME}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; SameSite=Lax`;
      if (ai && ai.refreshUi) ai.refreshUi();
    },
    async verify(token, repo) {
      const ct = cleanToken(token), cr = cleanRepo(repo);
      if (!ct || !cr.includes('/')) return { ok: false, error: '토큰과 레포지토리(아이디/레포명)를 정확히 입력해 주세요.' };
      try {
        const res = await fetch(`https://api.github.com/repos/${cr}`, {
          headers: { Authorization: `Bearer ${ct}`, Accept: 'application/vnd.github+json' },
          cache: 'no-store'
        });
        if (!res.ok) {
          const errData = await res.json().catch(() => null);
          const detail = errData && errData.message ? ` [${errData.message}]` : '';
          const msg = res.status === 401 ? '토큰이 올바르지 않거나 만료되었습니다.'
            : res.status === 404 ? '레포지토리를 찾을 수 없거나 접근 권한이 없습니다.'
            : `GitHub 연결 오류 (${res.status})`;
          return { ok: false, error: msg + detail };
        }
        return { ok: true, repoInfo: await res.json(), cleanRepo: cr };
      } catch (err) {
        return { ok: false, error: '연결 오류: ' + (err && err.message ? err.message : String(err)) };
      }
    }
  };

  /* =========================================================
   * 7. GitHub REST API + 오프라인 캐시 + SHA 충돌 방지
   * ========================================================= */
  function encodePath(path) {
    return String(path || '').replace(/^\/+/, '').split('/').map(encodeURIComponent).join('/');
  }

  let offlineFlag = !navigator.onLine;
  window.addEventListener('online', () => { offlineFlag = false; });
  window.addEventListener('offline', () => { offlineFlag = true; });

  async function ghRequest(endpoint, options = {}) {
    const creds = auth.getGitHub();
    if (!creds) throw new Error('정규 로그인이 필요합니다.');
    const url = `https://api.github.com/repos/${creds.repo}/contents/${encodePath(endpoint)}`;
    const headers = Object.assign(
      { Authorization: `Bearer ${creds.token}`, Accept: 'application/vnd.github+json' },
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
    if (!res.ok) throw new Error((data && data.message) || `GitHub API 오류 (${res.status})`);
    return { status: res.status, data };
  }

  const gh = {
    isOffline() { return offlineFlag || !navigator.onLine; },
    getLastCacheTime() { return readOfflineCache().updatedAt || 0; },
    async listDir(dirPath) {
      if (auth.isGuest()) return listFromMap(readLocalFs(), dirPath);
      try {
        const { status, data } = await ghRequest(dirPath);
        if (status === 404 || !Array.isArray(data)) return [];
        return data.map((item) => ({ name: item.name, path: item.path, sha: item.sha, size: item.size, type: item.type }));
      } catch (_) {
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
        return { name: cleanPath.split('/').pop(), path: cleanPath, sha: entry.sha || ('local_' + Date.now()), content: String(entry.content || '') };
      }
      try {
        const { status, data } = await ghRequest(cleanPath);
        if (status === 404 || !data || Array.isArray(data)) return null;
        const content = base64ToUtf8(data.content || '');
        cachePutFile(cleanPath, content, data.sha);
        return { name: data.name, path: data.path, sha: data.sha, content };
      } catch (_) {
        offlineFlag = true;
        const cached = readOfflineCache().files[cleanPath];
        if (cached) return { name: cleanPath.split('/').pop(), path: cleanPath, sha: cached.sha || null, content: cached.content || '', fromCache: true };
        return null;
      }
    },
    async putFile(filePath, content, message = 'Jarvis update', sha = null) {
      const cleanPath = String(filePath || '').replace(/^\/+/, '');
      if (auth.isGuest()) {
        const fs = readLocalFs(), nextSha = 'local_' + Date.now();
        fs[cleanPath] = { content: String(content), sha: nextSha, updatedAt: Date.now() };
        writeLocalFs(fs); sfx.save();
        return { path: cleanPath, sha: nextSha };
      }
      if (!navigator.onLine) throw new Error('오프라인 상태에서는 원격 저장을 할 수 없습니다.');

      let targetSha = sha;
      const remoteRes = await ghRequest(cleanPath);
      const remoteSha = (remoteRes.status !== 404 && remoteRes.data && !Array.isArray(remoteRes.data)) ? remoteRes.data.sha : null;
      if (sha && remoteSha && sha !== remoteSha) {
        const ok = confirm(`[저장 충돌 감지]\n'${cleanPath}' 파일이 다른 기기에서 먼저 수정되었습니다.\n\n[확인] 내 현재 내용으로 강제 덮어쓰기\n[취소] 저장 중단`);
        if (!ok) throw new Error('충돌로 인해 저장이 취소되었습니다.');
        targetSha = remoteSha;
      } else if (!targetSha && remoteSha) {
        targetSha = remoteSha;
      }
      const body = { message, content: utf8ToBase64(content) };
      if (targetSha) body.sha = targetSha;
      const { data } = await ghRequest(cleanPath, { method: 'PUT', body });
      cachePutFile(cleanPath, content, data.content.sha); sfx.save();
      return { path: data.content.path, sha: data.content.sha };
    },
    async deleteFile(filePath, message = 'Jarvis delete', sha = null) {
      const cleanPath = String(filePath || '').replace(/^\/+/, '');
      if (auth.isGuest()) { const fs = readLocalFs(); delete fs[cleanPath]; writeLocalFs(fs); return true; }
      let targetSha = sha;
      if (!targetSha) { const existing = await gh.getFile(cleanPath); if (!existing) return false; targetSha = existing.sha; }
      await ghRequest(cleanPath, { method: 'DELETE', body: { message, sha: targetSha } });
      cacheRemoveFile(cleanPath); return true;
    },
    async getJson(filePath, defaultValue = null) {
      const file = await gh.getFile(filePath);
      if (!file) return { data: defaultValue, sha: null };
      try { return { data: JSON.parse(file.content), sha: file.sha, fromCache: Boolean(file.fromCache) }; }
      catch (_) { return { data: defaultValue, sha: file.sha }; }
    },
    async putJson(filePath, obj, message = 'Jarvis JSON update', sha = null) {
      return gh.putFile(filePath, JSON.stringify(obj, null, 2), message, sha);
    }
  };

  /* =========================================================
   * 8. 올인원 백업 / 휴지통 / 암호화 / 타이머 / 히스토리 / 가드 / UI
   * ========================================================= */
  const backup = {
    async exportAll() {
      const files = {};
      if (auth.isGuest()) {
        const fs = readLocalFs(); Object.keys(fs).forEach((k) => { files[k] = fs[k].content; });
      } else {
        const cached = readOfflineCache().files; Object.keys(cached).forEach((k) => { files[k] = cached[k].content; });
        for (const p of ['todos.json', 'dday.json', 'trash.json', 'notes/watchlist.json']) {
          const f = await gh.getFile(p); if (f) files[p] = f.content;
        }
        for (const n of await gh.listDir('notes')) {
          if (n.type === 'file' && n.name.endsWith('.txt')) { const f = await gh.getFile(n.path); if (f) files[n.path] = f.content; }
        }
        for (const s of await gh.listDir('sandboxes')) {
          if (s.type === 'file') { const f = await gh.getFile(s.path); if (f) files[s.path] = f.content; }
        }
      }
      const bundle = { app: 'J.A.R.V.I.S.', version: VERSION, exportedAt: Date.now(), settings: settings.get(), layout: layout.getJarvis(), files };
      const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `jarvis_vison_allinone_${new Date().toISOString().slice(0, 10)}.json`;
      a.click(); URL.revokeObjectURL(a.href); return bundle;
    },
    async importAll(bundleObj) {
      if (!bundleObj || typeof bundleObj !== 'object' || !bundleObj.files) throw new Error('올바른 올인원 백업 파일이 아닙니다.');
      if (bundleObj.settings) settings.set(bundleObj.settings);
      if (bundleObj.layout) layout.saveJarvis(bundleObj.layout);
      let count = 0;
      for (const path of Object.keys(bundleObj.files)) {
        await gh.putFile(path, String(bundleObj.files[path] == null ? '' : bundleObj.files[path]), `Jarvis: 올인원 복원 (${path})`);
        count++;
      }
      return count;
    }
  };

  const trash = {
    TTL_MS: TRASH_TTL_MS,
    async load(trashPath = 'trash.json') {
      const { data, sha, fromCache } = await gh.getJson(trashPath, []);
      const list = Array.isArray(data) ? data : [], now = Date.now();
      const valid = list.filter((it) => it && (now - (it.deletedAt || 0)) < TRASH_TTL_MS);
      if (!fromCache && valid.length !== list.length && sha) await gh.putJson(trashPath, valid, 'Jarvis: 48시간 만료 휴지통 정리', sha);
      return valid;
    },
    async add(entry, trashPath = 'trash.json') {
      const { data, sha } = await gh.getJson(trashPath, []);
      const list = Array.isArray(data) ? data : [], now = Date.now();
      const valid = list.filter((it) => it && (now - (it.deletedAt || 0)) < TRASH_TTL_MS);
      const newItem = {
        id: 'tr_' + now + '_' + Math.random().toString(36).slice(2, 7),
        type: entry.type || 'unknown', title: entry.title || '제목 없음',
        path: entry.path || null, content: entry.content !== undefined ? entry.content : null,
        meta: entry.meta || null, deletedAt: now
      };
      valid.unshift(newItem);
      await gh.putJson(trashPath, valid, `Jarvis: 휴지통 이동 (${newItem.title})`, sha);
      return newItem;
    },
    async remove(id, trashPath = 'trash.json') {
      const { data, sha } = await gh.getJson(trashPath, []);
      const next = (Array.isArray(data) ? data : []).filter((it) => it.id !== id);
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
      const totalHours = Math.ceil(left / 3600000), days = Math.floor(totalHours / 24), hours = totalHours % 24;
      return days > 0 ? `${days}일 ${hours}시간 후 영구 삭제` : `${hours}시간 후 영구 삭제`;
    }
  };

  async function deriveKey(password, saltBytes) {
    const keyMaterial = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), { name: 'PBKDF2' }, false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: saltBytes, iterations: 100000, hash: 'SHA-256' }, keyMaterial, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  }

  const cryptoHelper = {
    async encrypt(plaintext, password) {
      const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
      const key = await deriveKey(password, salt);
      const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, new TextEncoder().encode(plaintext));
      return JSON.stringify({ v: 1, salt: bytesToBase64(salt), iv: bytesToBase64(iv), ct: bytesToBase64(new Uint8Array(cipherBuf)) });
    },
    async decrypt(payloadStr, password) {
      try {
        const parsed = typeof payloadStr === 'string' ? JSON.parse(payloadStr) : payloadStr;
        if (!parsed || !parsed.salt || !parsed.iv || !parsed.ct) return null;
        const key = await deriveKey(password, base64ToBytes(parsed.salt));
        const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: base64ToBytes(parsed.iv) }, key, base64ToBytes(parsed.ct));
        return new TextDecoder().decode(plainBuf);
      } catch (_) { return null; }
    }
  };

  const secretBridge = {
    setHandoff(pw2) { try { sessionStorage.setItem(SECRET_BRIDGE_KEY, JSON.stringify({ pw2, ts: Date.now() })); } catch (_) {} },
    consumeHandoff() {
      try {
        const raw = sessionStorage.getItem(SECRET_BRIDGE_KEY); sessionStorage.removeItem(SECRET_BRIDGE_KEY);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.pw2 || (Date.now() - (parsed.ts || 0)) > 15000) return null;
        return parsed.pw2;
      } catch (_) { return null; }
    }
  };

  const timer = {
    getState() { return safeJsonParse(localStorage.getItem(TIMER_STORAGE_KEY), { running: false, endTime: 0, remainingMs: 0, label: '' }); },
    setState(state) { try { localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state)); } catch (_) {} },
    getRemainingMs() { const st = timer.getState(); return st.running ? Math.max(0, st.endTime - Date.now()) : Math.max(0, st.remainingMs || 0); },
    formatMs(ms, showHours = true) {
      const totalSec = Math.ceil(Math.max(0, ms) / 1000), h = Math.floor(totalSec / 3600);
      const m = Math.floor((totalSec % 3600) / 60), s = totalSec % 60, pad = (n) => String(n).padStart(2, '0');
      return (showHours && h > 0) ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
    },
    beep() {
      try {
        const ctx = getAudioCtx(); if (!ctx) return;
        const now = ctx.currentTime;
        [880, 1100, 1320].forEach((freq, i) => {
          const osc = ctx.createOscillator(), gain = ctx.createGain();
          osc.type = 'sine'; osc.frequency.setValueAtTime(freq, now + i * 0.14);
          gain.gain.setValueAtTime(0.12, now + i * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);
          osc.connect(gain); gain.connect(ctx.destination);
          osc.start(now + i * 0.14); osc.stop(now + i * 0.14 + 0.14);
        });
      } catch (_) {}
    }
  };

  function createHistory(limit = 60) {
    let stack = [], index = -1;
    return {
      reset(v) { stack = [v]; index = 0; },
      push(v) {
        if (index >= 0 && stack[index] === v) return;
        stack = stack.slice(0, index + 1); stack.push(v);
        if (stack.length > limit) stack.shift(); else index++;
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
        if (typeof isDirtyFn === 'function' && isDirtyFn()) { e.preventDefault(); e.returnValue = ''; }
      });
      document.addEventListener('click', async (e) => {
        const a = e.target.closest('a[href]');
        if (!a || a.target === '_blank' || (a.getAttribute('href') || '').startsWith('#')) return;
        if (typeof isDirtyFn === 'function' && isDirtyFn()) {
          e.preventDefault();
          const wantSave = confirm('저장하지 않은 변경사항이 있습니다.\n[확인] 저장 후 이동  /  [취소] 저장하지 않고 이동');
          if (wantSave && typeof saveFn === 'function') { try { await saveFn(); } catch (_) { return; } }
          location.href = a.href;
        }
      });
    }
  };

  let lastPreviewCode = '';
  function closeFullscreenHtml() {
    const hp = document.getElementById('jg-hp-modal');
    const frame = document.getElementById('jg-hp-frame');
    if (hp) {
      hp.classList.remove('open');
      hp.classList.remove('pure-full');
    }
    if (frame) frame.srcdoc = '';
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    }
  }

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
      const d = new Date(ts), pad = (n) => String(n).padStart(2, '0');
      return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
    },
    openFullscreenHtml(htmlCode, title, pureFull = false) {
      ensureGlobalUi();
      lastPreviewCode = String(htmlCode || '');
      const hp = document.getElementById('jg-hp-modal');
      const frame = document.getElementById('jg-hp-frame');
      document.getElementById('jg-hp-title').textContent = '⛶ ' + (title || 'HTML 실행');
      frame.srcdoc = lastPreviewCode;
      hp.classList.toggle('pure-full', Boolean(pureFull));
      hp.classList.add('open');
    },
    closeFullscreenHtml,
    toast(message, type = 'info', duration = 2600) {
      let box = document.getElementById('jarvis-toast-container');
      if (!box) {
        box = document.createElement('div');
        box.id = 'jarvis-toast-container';
        Object.assign(box.style, {
          position: 'fixed', top: '14px', right: '14px', zIndex: '99999',
          display: 'flex', flexDirection: 'column', gap: '8px', pointerEvents: 'none'
        });
        document.body.appendChild(box);
      }
      const isFriday = settings.get().theme === 'friday';
      const colors = {
        info: { bg: isFriday ? '#212329' : '#051a22', border: isFriday ? '#f59e0b' : '#00f0ff', text: '#f3f4f6' },
        success: { bg: '#0b221a', border: '#34d399', text: '#d1fae5' },
        warn: { bg: '#261e0c', border: '#fbbf24', text: '#fef3c7' },
        error: { bg: '#2a1216', border: '#f87171', text: '#fee2e2' }
      };
      const c = colors[type] || colors.info;
      const el = document.createElement('div');
      el.textContent = message;
      Object.assign(el.style, {
        background: c.bg, color: c.text, border: `1px solid ${c.border}`,
        borderRadius: '8px', padding: '9px 14px', fontSize: '12.5px', fontWeight: '500',
        boxShadow: '0 8px 24px rgba(0,0,0,0.45)', fontFamily: 'system-ui, sans-serif',
        transition: 'opacity 0.2s ease, transform 0.2s ease', opacity: '0', transform: 'translateY(-6px)'
      });
      box.appendChild(el);
      requestAnimationFrame(() => { el.style.opacity = '1'; el.style.transform = 'translateY(0)'; });
      setTimeout(() => {
        el.style.opacity = '0'; el.style.transform = 'translateY(-6px)';
        setTimeout(() => el.remove(), 220);
      }, duration);
    }
  };

  /* =========================================================
   * 9. 전 페이지 공통 AI 하이브리드 엔진 (Jarvis.ai)
   * ========================================================= */
  let aiCfgSha = null, aiCfgSyncedRepo = false;
  let aiChatSha = null;
  let aiChatStore = {
    version: 3, updatedAt: 0, activeChannelId: 'ch_main',
    channels: [{ id: 'ch_main', name: '기본 채널', updatedAt: 0, messages: [] }]
  };
  let aiBusy = false, forceResendAll = false;
  let pendingImages = [];
  let lastShownThumbs = [];
  let lastHtmlAction = null;
  const sessionImageMap = {};

  let voiceState = 'idle', voiceModeNow = 'jarvis', voiceDialogActive = false;
  let recognition = null, isListening = false, micPausedForTts = false, manualVoiceStop = false;
  let emptySilenceCount = 0, voiceRestartTimer = null, speakRunId = 0, userSpeakDecayTimer = null;
  let subIdleTimer = null, keyCaptureFlag = false, subBarOpen = false;
  let onOpenFullChatCb = null, onTimerStartCb = null;
  let globalDomReady = false;

  function emit(name, detail) {
    try { window.dispatchEvent(new CustomEvent('jarvis:' + name, { detail: detail || {} })); } catch (_) {}
  }

  function setVoiceState(nextState, modeOverride, caption) {
    voiceState = nextState || 'idle';
    if (modeOverride) voiceModeNow = modeOverride;
    const orb = document.getElementById('jarvis-global-orb');
    const sub = document.getElementById('jarvis-global-sub');
    if (orb) orb.setAttribute('data-vstate', voiceState);
    if (sub) sub.setAttribute('data-vstate', voiceState);
    document.body.setAttribute('data-vstate', voiceState);
    emit('voice-state', { state: voiceState, mode: voiceModeNow, text: caption || '' });
  }

  function encodeKeyForRepo(raw) {
    const rev = String(raw || '').split('').reverse().join('');
    try { return btoa(unescape(encodeURIComponent(rev))); } catch (_) { return btoa(rev); }
  }

  function decodeKeyFromRepo(obj) {
    if (!obj || typeof obj !== 'object') return '';
    if (obj.keyEnc) {
      try { return decodeURIComponent(escape(atob(obj.keyEnc))).split('').reverse().join(''); }
      catch (_) { return ''; }
    }
    return String(obj.key || '');
  }

  function parseDataUrl(url) {
    const m = String(url || '').match(/^data:([^;]+);base64,(.+)$/);
    return m ? { mimeType: m[1], data: m[2] } : null;
  }

  function resizeCanvasToJpeg(img, maxDim, quality) {
    let w = img.naturalWidth || img.width || 1, h = img.naturalHeight || img.height || 1;
    if (w > maxDim || h > maxDim) {
      if (w >= h) { h = Math.max(1, Math.round(h * (maxDim / w))); w = maxDim; }
      else { w = Math.max(1, Math.round(w * (maxDim / h))); h = maxDim; }
    }
    const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#000000'; ctx.fillRect(0, 0, w, h); ctx.drawImage(img, 0, 0, w, h);
    return cv.toDataURL('image/jpeg', quality);
  }

  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const rd = new FileReader();
      rd.onerror = () => reject(new Error('이미지 읽기 실패'));
      rd.onload = (ev) => {
        const img = new Image();
        img.onerror = () => reject(new Error('지원하지 않는 이미지 형식입니다.'));
        img.onload = () => {
          const fullUrl = resizeCanvasToJpeg(img, 1024, 0.8);
          const thumbUrl = resizeCanvasToJpeg(img, 240, 0.62);
          const parsed = parseDataUrl(fullUrl);
          if (!parsed) return reject(new Error('이미지 인코딩 실패'));
          resolve({
            id: 'img_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
            name: file.name || 'photo.jpg', mimeType: parsed.mimeType,
            sendData: parsed.data, fullUrl, thumbUrl
          });
        };
        img.src = ev.target.result;
      };
      rd.readAsDataURL(file);
    });
  }

  function getAiCfg() {
    const p = safeJsonParse(localStorage.getItem(AI_CFG_KEY), {});
    return Object.assign({
      key: '',
      model: DEFAULT_MODEL,
      htmlModel: DEFAULT_HTML_MODEL,
      autoTts: true,
      includeCtx: true
    }, p);
  }

  function setAiCfgLocal(partial) {
    const merged = Object.assign(getAiCfg(), partial || {});
    if (partial && partial.key !== undefined) merged.key = cleanToken(partial.key);
    if (partial && partial.model !== undefined) merged.model = cleanModel(partial.model, DEFAULT_MODEL);
    if (partial && partial.htmlModel !== undefined) merged.htmlModel = cleanModel(partial.htmlModel, DEFAULT_HTML_MODEL);
    try { localStorage.setItem(AI_CFG_KEY, JSON.stringify(merged)); } catch (_) {}
    emit('ai-cfg', merged);
    return merged;
  }

  function makeChannel(name) {
    return {
      id: 'ch_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 6),
      name: String(name || '새 채널').trim().slice(0, 24) || '새 채널',
      updatedAt: Date.now(), messages: []
    };
  }

  function normalizeChatData(raw) {
    if (raw && Array.isArray(raw.channels) && raw.channels.length) {
      const channels = raw.channels.map((c, idx) => ({
        id: c && c.id ? String(c.id) : ('ch_' + idx),
        name: c && c.name ? String(c.name).slice(0, 24) : ('채널 ' + (idx + 1)),
        updatedAt: Number((c && c.updatedAt) || 0),
        messages: Array.isArray(c && c.messages) ? c.messages : []
      }));
      const activeChannelId = channels.some((c) => c.id === raw.activeChannelId) ? raw.activeChannelId : channels[0].id;
      return { version: 3, updatedAt: Number(raw.updatedAt || 0), activeChannelId, channels };
    }
    if (raw && Array.isArray(raw.messages)) {
      const ts = Number(raw.updatedAt || 0);
      return { version: 3, updatedAt: ts, activeChannelId: 'ch_main', channels: [{ id: 'ch_main', name: '기본 채널', updatedAt: ts, messages: raw.messages }] };
    }
    return { version: 3, updatedAt: 0, activeChannelId: 'ch_main', channels: [{ id: 'ch_main', name: '기본 채널', updatedAt: 0, messages: [] }] };
  }

  function readLocalChat() {
    const v3 = safeJsonParse(localStorage.getItem(AI_CHAT_KEY), null);
    if (v3) return normalizeChatData(v3);
    const v2 = safeJsonParse(localStorage.getItem(AI_CHAT_LEGACY_KEY), null);
    if (v2) return normalizeChatData(v2);
    return normalizeChatData(null);
  }

  function writeLocalChat() {
    try { localStorage.setItem(AI_CHAT_KEY, JSON.stringify(aiChatStore)); } catch (_) {}
  }

  function getActiveChannel() {
    let ch = aiChatStore.channels.find((c) => c.id === aiChatStore.activeChannelId);
    if (!ch) {
      if (!aiChatStore.channels.length) aiChatStore.channels.push(makeChannel('기본 채널'));
      ch = aiChatStore.channels[0];
      aiChatStore.activeChannelId = ch.id;
    }
    return ch;
  }

  function trimChatStore() {
    aiChatStore.channels.forEach((c) => {
      if (c.messages.length > MAX_STORED_MSGS_PER_CH) c.messages = c.messages.slice(c.messages.length - MAX_STORED_MSGS_PER_CH);
    });
    let guardCount = 0;
    while (JSON.stringify(aiChatStore).length > MAX_CHAT_BYTES && guardCount < 120) {
      guardCount++;
      const sorted = aiChatStore.channels.slice().filter((c) => c.messages.length > 0).sort((a, b) => {
        if (b.messages.length !== a.messages.length) return b.messages.length - a.messages.length;
        return (a.id === aiChatStore.activeChannelId ? 1 : 0) - (b.id === aiChatStore.activeChannelId ? 1 : 0);
      });
      if (!sorted.length) break;
      const oldImgMsg = sorted[0].messages.find((m) => Array.isArray(m.images) && m.images.length);
      if (oldImgMsg) { oldImgMsg.images = []; continue; }
      sorted[0].messages.shift();
    }
  }

  function getAlreadySentMap(windowMsgs) {
    const map = {};
    if (forceResendAll) return map;
    windowMsgs.forEach((m) => {
      if (m.role !== 'user') return;
      if (m.sentMap && typeof m.sentMap === 'object') Object.keys(m.sentMap).forEach((k) => { map[k] = m.sentMap[k]; });
      if (Array.isArray(m.deletedKeys)) m.deletedKeys.forEach((k) => { delete map[k]; });
    });
    return map;
  }

  function clipFileContent(str) {
    const s = String(str || '');
    if (s.length <= MAX_FILE_CHARS) return s;
    return s.slice(0, MAX_FILE_CHARS) + `\n/* ... (${s.length}자 중 앞 ${MAX_FILE_CHARS}자만 전송됨; 수정 시 html_patch 사용 권장) */`;
  }

  function formatAiText(raw) {
    return String(raw || '').split(/```([\s\S]*?)```/g).map((part, i) => {
      if (i % 2 === 1) return '<pre class="ai-pre">' + ui.escapeHtml(part.replace(/^[a-zA-Z0-9_-]*\n/, '').trim()) + '</pre>';
      let s = ui.escapeHtml(part);
      s = s.replace(/`([^`\n]+)`/g, '<code class="ai-code">$1</code>');
      s = s.replace(/\*\*([^*\n]+)\*\*/g, '<strong>$1</strong>');
      return s.replace(/\n/g, '<br>');
    }).join('');
  }

  function cleanForTts(raw) {
    return String(raw || '').replace(/```[\s\S]*?```/g, ' 코드는 화면을 확인해 주세요. ').replace(/[`*#>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 420);
  }

  function splitSentences(text) {
    const clean = cleanForTts(text);
    if (!clean) return [];
    const chunks = clean.match(/[^.!?\n]+[.!?\n]*/g) || [clean];
    return chunks.map((s) => s.trim()).filter(Boolean);
  }

  /* ---- 요청 분류기 (3번 하이브리드 + HTML 상위모델 자동전환) ---- */
  function hasExplicitPlace(text) {
    const m = String(text || '').match(/([가-힣A-Za-z]{2,10})(?:의|시|군|구|동|읍|면|도)?\s+(?:날씨|기온|온도|비|눈|예보|미세먼지|몇\s*시|현재\s*시간|시간)/);
    if (!m) return false;
    const token = m[1].toLowerCase();
    const generic = /^(오늘|내일|모레|지금|현재|여기|이곳|우리|우리나라|동네|집|밖|바깥|주변|근처|주말|이번|이번주|다음주|아침|점심|저녁|밤|새벽|오전|오후|방금|요즘|아까|실시간|기상|대충|전체|오늘의|내일의|지금의|현재의|여기선|오늘은|내일은|모레는|지금은|현재는|여기는|현재위치|위치|gps)$/;
    return !generic.test(token);
  }

  function classifyRequest(text, hasImages) {
    const t = String(text || '').trim();
    const isCrud = /(할\s*일|투두|일정|루틴|추가|등록|수정|삭제|지워|완료|체크|메모|시청\s*기록|디데이|d-?day|타이머|알람)/i.test(t);
    const isHtml = !hasImages
      ? /(html|htm|css|javascript|웹\s*페이지|웹페이지|샌드박스|sandbox|html_write|html_patch|페이지\s*(만들|짜|수정|고쳐)|게임\s*(만들|짜)|계산기\s*(만들|짜)|코드\s*(짜|작성|수정|리팩터))/i.test(t)
      : /(html|웹\s*페이지|샌드박스|코드\s*(짜|작성|수정))/i.test(t);

    if (!hasImages && !isCrud && !isHtml) {
      const explicitPlace = hasExplicitPlace(t);
      const isTime = /(지금\s*)?(몇\s*시|현재\s*시간|시간\s*(좀|알려|몇|어때)|오늘\s*(며칠|몇\s*일|무슨\s*요일|날짜)|무슨\s*요일|며칠이)/.test(t) && !/걸리|소요|영업|상영|출발|도착/.test(t);
      if (isTime && !explicitPlace) return 'local_time';

      const isAir = /미세먼지|초미세먼지|공기질|황사/.test(t);
      const isWeather = /(날씨|기온|온도|비\s*(와|오|올|예보)|눈\s*(와|오|올)|우산\s*(챙|필요)|습도|체감\s*온도)/.test(t);
      if (isWeather && !explicitPlace && !isAir) return 'gps_weather';
      if (isAir || ((isWeather || isTime) && explicitPlace)) return 'web_search';
    }

    if (isHtml) return 'html';

    const isRealtime = !isCrud && /(뉴스|환율|달러|엔화|유로|비트코인|주가|주식|코스피|나스닥|검색|최신|요즘|속보|경기\s*결과|스코어|순위|개봉|실시간|오늘\s*이슈|미세먼지|초미세먼지|공기질)/i.test(t);
    if (isRealtime) return 'web_search';

    return 'default';
  }

  /* ---- 글로벌 미니 DOM ---- */
  function ensureGlobalUi() {
    if (globalDomReady || !document.body) return;
    globalDomReady = true;

    const hasDock = Boolean(document.querySelector('.bottom-dock'));
    document.body.classList.toggle('jg-has-dock', hasDock);

    const orb = document.createElement('button');
    orb.type = 'button';
    orb.id = 'jarvis-global-orb';
    orb.title = `AI 음성 대화 (${VERSION} · 단축키 변경: 메인 설정)`;
    orb.setAttribute('data-vstate', 'idle');
    orb.innerHTML = '<span class="jg-orb-ico">🎙</span>';
    document.body.appendChild(orb);

    const sub = document.createElement('div');
    sub.id = 'jarvis-global-sub';
    sub.setAttribute('data-vstate', 'idle');
    sub.setAttribute('role', 'status');
    sub.setAttribute('aria-live', 'polite');
    sub.innerHTML = [
      '<div class="jg-sub-main">',
      '  <div id="jg-sub-media" class="jg-sub-media"></div>',
      '  <div class="jg-sub-body">',
      '    <div class="jg-sub-meta">',
      '      <span class="jg-mini-wave"><i></i><i></i><i></i><i></i></span>',
      '      <span id="jg-sub-label">J.A.R.V.I.S.</span>',
      '      <span id="jg-sub-prev" class="jg-sub-prev"></span>',
      '    </div>',
      '    <div id="jg-sub-text" class="jg-sub-text">말하거나 ⌨ 눌러 질문하세요.</div>',
      '  </div>',
      '  <div class="jg-sub-acts">',
      '    <button type="button" class="jg-ico-btn" id="jg-btn-img" title="사진 첨부">📷</button>',
      '    <button type="button" class="jg-ico-btn" id="jg-btn-kbd" title="한 줄 입력 열기/닫기">⌨</button>',
      '    <button type="button" class="jg-ico-btn" id="jg-btn-mic" title="듣기 / 말 끊기">🎙</button>',
      '    <button type="button" class="jg-ico-btn" id="jg-btn-full" title="전체 채팅·채널 열기">💬</button>',
      '    <button type="button" class="jg-ico-btn danger" id="jg-btn-close" title="닫기/종료">✕</button>',
      '  </div>',
      '</div>',
      '<div id="jg-sub-input-row" class="jg-sub-input-row">',
      '  <input id="jg-sub-input" class="jg-sub-input" type="text" placeholder="짧게 질문 입력 (날씨·시간·검색·일정) · Enter 전송" autocomplete="off" />',
      '  <button type="button" class="jg-ico-btn" id="jg-sub-send" title="전송" style="width:auto; padding:0 10px; font-size:12px;">전송</button>',
      '</div>'
    ].join('\n');
    document.body.appendChild(sub);

    const fileIn = document.createElement('input');
    fileIn.type = 'file';
    fileIn.id = 'jg-file-input';
    fileIn.accept = 'image/*';
    fileIn.multiple = true;
    fileIn.style.display = 'none';
    document.body.appendChild(fileIn);

    const lb = document.createElement('div');
    lb.id = 'jg-lightbox';
    lb.className = 'jg-modal-bg';
    lb.innerHTML = '<div class="jg-modal-card"><div class="jg-modal-head"><span>🖼 첨부 사진</span><button type="button" class="jg-ico-btn" id="jg-lb-close">✕</button></div><img id="jg-lightbox-img" alt="첨부 사진" /></div>';
    document.body.appendChild(lb);

    const hp = document.createElement('div');
    hp.id = 'jg-hp-modal';
    hp.className = 'jg-modal-bg';
    hp.innerHTML = [
      '<div id="jg-hp-shell" class="jg-hp-shell">',
      '  <div class="jg-hp-bar">',
      '    <span id="jg-hp-title">⛶ HTML 실행</span>',
      '    <div class="jg-hp-acts">',
      '      <button type="button" class="jg-hp-pill" id="jg-hp-pure" title="상단 바 숨기기">▬ 바 숨김</button>',
      '      <button type="button" class="jg-hp-pill" id="jg-hp-fs" title="브라우저 전체화면">⛶ 전체화면</button>',
      '      <button type="button" class="jg-hp-pill" id="jg-hp-newtab" title="새 탭에서 열기">↗ 새 탭</button>',
      '      <button type="button" class="jg-hp-pill danger" id="jg-hp-close" title="닫기 (ESC)">✕ 닫기</button>',
      '    </div>',
      '  </div>',
      '  <iframe id="jg-hp-frame" title="HTML Fullscreen" allowfullscreen allow="fullscreen; geolocation; clipboard-read; clipboard-write" sandbox="allow-scripts allow-forms allow-modals allow-popups allow-downloads"></iframe>',
      '</div>',
      '<div id="jg-hp-float-exit">',
      '  <button type="button" id="jg-hp-bar-show">▾ 바 보기</button>',
      '  <button type="button" id="jg-hp-float-close">✕ 닫기</button>',
      '</div>'
    ].join('\n');
    document.body.appendChild(hp);

    orb.addEventListener('click', () => ai.toggleVoice());
    document.getElementById('jg-btn-img').addEventListener('click', () => fileIn.click());
    document.getElementById('jg-btn-kbd').addEventListener('click', () => {
      const row = document.getElementById('jg-sub-input-row');
      row.classList.toggle('show');
      if (row.classList.contains('show')) document.getElementById('jg-sub-input').focus();
    });
    document.getElementById('jg-btn-mic').addEventListener('click', () => {
      if (!voiceDialogActive) ai.startVoice();
      else ai.interruptAndListen();
    });
    document.getElementById('jg-btn-full').addEventListener('click', () => {
      if (typeof onOpenFullChatCb === 'function') onOpenFullChatCb();
      else location.href = getRootPrefix() + '?openChat=1';
    });
    document.getElementById('jg-btn-close').addEventListener('click', () => {
      ai.stopVoice();
      ai.closeSubtitleBar();
    });
    const sendFromSub = () => {
      const inp = document.getElementById('jg-sub-input');
      const v = inp.value.trim();
      if (!v && !pendingImages.length) return;
      inp.value = '';
      ai.send(v, { fromVoice: false, showSub: true });
    };
    document.getElementById('jg-sub-send').addEventListener('click', sendFromSub);
    document.getElementById('jg-sub-input').addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); sendFromSub(); }
    });
    document.getElementById('jg-sub-input').addEventListener('paste', (e) => {
      const items = (e.clipboardData && e.clipboardData.items) || [];
      const imgs = [];
      for (const it of items) {
        if (it.kind === 'file' && /^image\//i.test(it.type)) { const f = it.getAsFile(); if (f) imgs.push(f); }
      }
      if (imgs.length) { e.preventDefault(); ai.addImages(imgs); }
    });
    fileIn.addEventListener('change', (e) => {
      ai.addImages(e.target.files);
      e.target.value = '';
    });
    document.getElementById('jg-sub-media').addEventListener('click', (e) => {
      const rm = e.target.closest('[data-jg-rm]');
      if (rm) { ai.removePendingImage(rm.getAttribute('data-jg-rm')); return; }
      const img = e.target.closest('img');
      if (img) ai.openImageViewer(img.getAttribute('data-full') || img.src);
    });
    document.getElementById('jg-sub-text').addEventListener('click', (e) => {
      const btn = e.target.closest('[data-jg-hp]');
      if (btn && lastHtmlAction) ai.previewHtmlPath(lastHtmlAction.path, lastHtmlAction.name);
    });
    document.getElementById('jg-lb-close').addEventListener('click', () => lb.classList.remove('open'));
    lb.addEventListener('click', (e) => { if (e.target === lb) lb.classList.remove('open'); });
    document.getElementById('jg-hp-close').addEventListener('click', closeFullscreenHtml);
    document.getElementById('jg-hp-float-close').addEventListener('click', closeFullscreenHtml);
    document.getElementById('jg-hp-pure').addEventListener('click', () => hp.classList.add('pure-full'));
    document.getElementById('jg-hp-bar-show').addEventListener('click', () => hp.classList.remove('pure-full'));
    document.getElementById('jg-hp-fs').addEventListener('click', () => {
      const shell = document.getElementById('jg-hp-shell');
      if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
      else if (shell && shell.requestFullscreen) shell.requestFullscreen().catch(() => ui.toast('이 환경에서는 전체화면 API가 제한됩니다.', 'warn'));
    });
    document.getElementById('jg-hp-newtab').addEventListener('click', () => {
      if (!lastPreviewCode) return;
      const url = URL.createObjectURL(new Blob([lastPreviewCode], { type: 'text/html;charset=utf-8' }));
      window.open(url, '_blank', 'noopener,noreferrer');
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    });

    sub.addEventListener('dragover', (e) => {
      if (e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files')) e.preventDefault();
    });
    sub.addEventListener('drop', (e) => {
      if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length) {
        e.preventDefault();
        ai.addImages(e.dataTransfer.files);
      }
    });

    refreshGlobalOrbVisibility();
  }

  function refreshGlobalOrbVisibility() {
    if (!globalDomReady) return;
    const orb = document.getElementById('jarvis-global-orb');
    const loggedIn = Boolean(auth.get());
    const fullChatOpen = Boolean(document.getElementById('gemini-modal') && document.getElementById('gemini-modal').classList.contains('open'));
    orb.classList.toggle('show', loggedIn && !subBarOpen && !fullChatOpen);
    document.getElementById('jg-btn-mic').classList.toggle('active', voiceDialogActive);
  }

  function renderSubMedia() {
    if (!globalDomReady) return;
    const box = document.getElementById('jg-sub-media');
    if (pendingImages.length) {
      box.innerHTML = pendingImages.map((im) =>
        '<div class="jg-thumb-wrap">' +
        `<img src="${im.thumbUrl}" data-full="${im.fullUrl}" alt="사진" />` +
        `<button type="button" class="jg-thumb-rm" data-jg-rm="${ui.escapeHtml(im.id)}" title="제거">✕</button></div>`
      ).join('');
      box.classList.add('show');
    } else if (lastShownThumbs.length) {
      box.innerHTML = lastShownThumbs.slice(0, 2).map((im) =>
        '<div class="jg-thumb-wrap">' +
        `<img src="${im.thumbUrl}" data-full="${im.fullUrl || im.thumbUrl}" alt="최근 사진" /></div>`
      ).join('');
      box.classList.add('show');
    } else {
      box.innerHTML = '';
      box.classList.remove('show');
    }
  }

  function setSubtitle(state, mainText, prevText, showInput) {
    ensureGlobalUi();
    subBarOpen = true;
    const sub = document.getElementById('jarvis-global-sub');
    sub.classList.add('show');
    const mode = voiceModeNow || settings.get().theme;
    const lblMap = {
      listen: '듣는 중...',
      'user-speak': '말하는 중...',
      think: '생각 중...',
      'ai-speak': mode === 'friday' ? 'F.R.I.D.A.Y.' : 'J.A.R.V.I.S.',
      idle: mode === 'friday' ? 'F.R.I.D.A.Y.' : 'J.A.R.V.I.S.'
    };
    document.getElementById('jg-sub-label').textContent = lblMap[state] || lblMap.idle;
    if (mainText !== undefined) {
      const txtEl = document.getElementById('jg-sub-text');
      txtEl.textContent = mainText;
      if (lastHtmlAction && (state === 'ai-speak' || state === 'idle')) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'jg-sub-html-btn';
        b.setAttribute('data-jg-hp', '1');
        b.textContent = '⛶ ' + lastHtmlAction.name;
        txtEl.appendChild(b);
      }
    }
    if (prevText !== undefined) document.getElementById('jg-sub-prev').textContent = prevText ? ('· ' + prevText) : '';
    if (showInput === true) {
      document.getElementById('jg-sub-input-row').classList.add('show');
      setTimeout(() => { try { document.getElementById('jg-sub-input').focus(); } catch (_) {} }, 20);
    } else if (showInput === false) {
      document.getElementById('jg-sub-input-row').classList.remove('show');
    }
    renderSubMedia();
    setVoiceState(state, mode, mainText);
    refreshGlobalOrbVisibility();
  }

  function stopCurrentSpeech() {
    speakRunId++;
    clearTimeout(subIdleTimer);
    tts.stop();
  }

  function speakWithSubtitles(text, modeOverride, onDone, showBar) {
    stopCurrentSpeech();
    const myRun = speakRunId;
    const mode = modeOverride || settings.get().theme;
    voiceModeNow = mode;
    const sentences = splitSentences(text);
    const fullClean = sentences.join(' ') || cleanForTts(text);
    const allowTts = settings.get().ttsEnabled && ('speechSynthesis' in window);

    const finish = () => {
      if (myRun !== speakRunId) return;
      if (!voiceDialogActive) setVoiceState('idle', mode, '');
      if (typeof onDone === 'function') onDone();
    };

    if (!allowTts || !sentences.length) {
      if (showBar && fullClean) {
        setSubtitle('ai-speak', fullClean);
        subIdleTimer = setTimeout(finish, Math.min(6000, Math.max(2000, fullClean.length * 52)));
      } else {
        setVoiceState('ai-speak', mode, fullClean);
        subIdleTimer = setTimeout(finish, 1800);
      }
      return;
    }

    let idx = 0;
    const nextSentence = () => {
      if (myRun !== speakRunId) return;
      if (idx >= sentences.length) { finish(); return; }
      const chunk = sentences[idx++];
      if (showBar) setSubtitle('ai-speak', chunk);
      else setVoiceState('ai-speak', mode, chunk);

      try {
        const utter = new SpeechSynthesisUtterance(chunk);
        utter.lang = 'ko-KR';
        const voice = pickKoreanVoice(mode);
        applyVoiceTuning(utter, mode, voice);
        let settled = false;
        const safeTimer = setTimeout(() => { if (!settled) { settled = true; nextSentence(); } }, Math.max(3500, chunk.length * 260));
        utter.onend = () => { if (!settled) { settled = true; clearTimeout(safeTimer); nextSentence(); } };
        utter.onerror = () => { if (!settled) { settled = true; clearTimeout(safeTimer); nextSentence(); } };
        utter.onboundary = () => emit('voice-beat', { state: 'ai-speak' });
        window.speechSynthesis.speak(utter);
      } catch (_) {
        finish();
      }
    };
    nextSentence();
  }

  function scheduleNextListen(delayMs) {
    clearTimeout(voiceRestartTimer);
    if (!voiceDialogActive || aiBusy) return;
    voiceRestartTimer = setTimeout(() => {
      if (voiceDialogActive && !aiBusy && !isListening) startSingleListenTurn();
    }, delayMs == null ? 280 : delayMs);
  }

  function startSingleListenTurn() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || !voiceDialogActive || aiBusy) return;
    try { if (recognition) recognition.abort(); } catch (_) {}

    manualVoiceStop = false;
    micPausedForTts = false;
    let finalBuf = '', latestInterim = '';

    const rec = new SR();
    recognition = rec;
    rec.lang = 'ko-KR';
    rec.continuous = false;
    rec.interimResults = true;
    rec.maxAlternatives = 1;

    rec.onstart = () => {
      isListening = true;
      if (voiceDialogActive) {
        setSubtitle('listen', pendingImages.length ? '사진과 함께 말씀하세요...' : '말씀하세요...', pendingImages.length ? `사진 ${pendingImages.length}장` : '');
      }
    };

    rec.onresult = (e) => {
      let fin = '', inter = '';
      for (let i = 0; i < e.results.length; i++) {
        const tr = (e.results[i][0] && e.results[i][0].transcript) || '';
        if (e.results[i].isFinal) fin += tr;
        else inter += tr;
      }
      if (fin) finalBuf = fin;
      latestInterim = inter;
      const live = (finalBuf + ' ' + latestInterim).trim();
      if (live && voiceDialogActive) {
        emptySilenceCount = 0;
        clearTimeout(userSpeakDecayTimer);
        setSubtitle('user-speak', live, '나');
        emit('voice-beat', { state: 'user-speak', intensity: Math.min(1, 0.45 + (live.length % 10) * 0.06) });
        userSpeakDecayTimer = setTimeout(() => {
          if (voiceDialogActive && isListening && voiceState === 'user-speak') {
            setVoiceState('listen', voiceModeNow, live);
          }
        }, 900);
      }
    };

    rec.onerror = (e) => {
      if (e.error === 'not-allowed' || e.error === 'service-not-allowed') {
        ui.toast('마이크 권한을 허용해 주세요.', 'error', 3500);
        ai.stopVoice();
      } else if (e.error !== 'no-speech' && e.error !== 'aborted') {
        setSubtitle('idle', '인식 오류: ' + (e.error || '확인 필요'));
      }
    };

    rec.onend = () => {
      clearTimeout(userSpeakDecayTimer);
      if (recognition === rec) isListening = false;
      if (!voiceDialogActive || manualVoiceStop || micPausedForTts || aiBusy) return;
      const spoken = (finalBuf + ' ' + latestInterim).trim();
      if (spoken) {
        emptySilenceCount = 0;
        handleVoiceCommand(spoken);
      } else {
        emptySilenceCount++;
        if (emptySilenceCount >= 4) setSubtitle('idle', '대기 중입니다. 🎙를 눌러 다시 대화하세요.');
        else scheduleNextListen(350);
      }
    };

    try { rec.start(); } catch (_) { setSubtitle('idle', '마이크 대기 중 · 🎙 버튼을 눌러주세요.'); }
  }

  async function handleVoiceCommand(spoken) {
    if (!spoken) { scheduleNextListen(300); return; }
    let mode = settings.get().theme, body = spoken;
    if (/^(자비스|jarvis)/i.test(spoken)) { mode = 'jarvis'; body = spoken.replace(/^(자비스|jarvis)[,\s]*/i, '').trim(); }
    else if (/^(프라이데이|friday)/i.test(spoken)) { mode = 'friday'; body = spoken.replace(/^(프라이데이|friday)[,\s]*/i, '').trim(); }
    voiceModeNow = mode;

    const sayAndContinue = (msg, m) => {
      micPausedForTts = true;
      speakWithSubtitles(msg, m || mode, () => { micPausedForTts = false; scheduleNextListen(300); }, true);
    };

    if (/^(그만|종료|대화\s*종료|대화\s*끝|음성\s*종료|꺼져|닫아)$/.test(body)) {
      speakWithSubtitles('음성 대화를 종료합니다.', mode, () => { ai.stopVoice(); ai.closeSubtitleBar(); }, true);
      return;
    }
    if (!body) {
      sayAndContinue(mode === 'friday' ? '네, 프라이데이입니다.' : '네, 자비스입니다.', mode);
      return;
    }
    if (/프라이데이\s*모드|프라이데이로/.test(body)) {
      settings.set({ theme: 'friday' }); emit('theme-changed', { theme: 'friday' });
      sayAndContinue('프라이데이 모드로 전환했습니다.', 'friday'); return;
    }
    if (/자비스\s*모드|자비스로/.test(body)) {
      settings.set({ theme: 'jarvis' }); emit('theme-changed', { theme: 'jarvis' });
      sayAndContinue('자비스 모드로 돌아왔습니다.', 'jarvis'); return;
    }
    const root = getRootPrefix();
    if (/(홈|메인|바탕화면).*(열어|보여|가자|이동)/.test(body)) {
      speakWithSubtitles('홈으로 이동합니다.', mode, () => { location.href = root; }, true); return;
    }
    if (/(할\s*일|투두|달력).*(열어|보여|가자|이동)/.test(body)) {
      speakWithSubtitles('할 일과 달력을 엽니다.', mode, () => { location.href = root + 'todo/'; }, true); return;
    }
    if (/(메모장\s*2|시크릿).*(열어|보여|가자|이동)/.test(body)) {
      speakWithSubtitles('메모장2를 엽니다.', mode, () => { location.href = root + 'secret/'; }, true); return;
    }
    if (/(메모|시청\s*기록).*(열어|보여|가자|이동)/.test(body)) {
      speakWithSubtitles('메모장을 엽니다.', mode, () => { location.href = root + 'memo/'; }, true); return;
    }
    if (/(html|실행기|샌드박스).*(열어|보여|가자|이동)/i.test(body)) {
      speakWithSubtitles('HTML 실행기를 엽니다.', mode, () => { location.href = root + 'sandbox/'; }, true); return;
    }
    if (/(디데이|돌림판|아스키|통계).*(열어|보여)/.test(body)) {
      const map = { '디데이': 'dday', '돌림판': 'wheel', '아스키': 'ascii', '통계': 'stats' };
      const key = Object.keys(map).find((k) => body.includes(k));
      if (key) {
        emit('open-tool', { tool: map[key] });
        if (!document.getElementById('w-' + map[key])) {
          speakWithSubtitles(key + ' 도구는 메인 화면에서 열겠습니다.', mode, () => { location.href = root; }, true);
        } else {
          sayAndContinue(key + '를 열었습니다.', mode);
        }
        return;
      }
    }
    const tMatch = body.match(/(\d+)\s*(분|초|시간)\s*타이머/);
    if (tMatch) {
      const n = Number(tMatch[1]), sec = tMatch[2] === '초' ? n : tMatch[2] === '시간' ? n * 3600 : n * 60;
      startTimerGeneric(sec);
      sayAndContinue(`${n}${tMatch[2]} 타이머를 시작합니다.`, mode); return;
    }

    await ai.send(body, { voiceMode: mode, fromVoice: true, showSub: true });
  }

  function startTimerGeneric(sec) {
    if (typeof onTimerStartCb === 'function') { onTimerStartCb(sec); return; }
    const totalMs = Math.max(1, sec) * 1000;
    timer.setState({ running: true, endTime: Date.now() + totalMs, remainingMs: totalMs, totalMs });
  }

  async function buildDeltaContext(windowMsgs, prevActionNote) {
    const isForce = forceResendAll;
    forceResendAll = false;
    const alreadySent = isForce ? {} : getAlreadySentMap(windowMsgs);
    const sentMap = {}, deletedKeys = [], sections = [];
    let sentCount = 0, skipCount = 0;

    if (prevActionNote) sections.push(`[직전 턴 작업 실행 결과]\n${prevActionNote}`);

    const [tdRes, ddRes, wlRes, noteList, sbList] = await Promise.all([
      gh.getJson('todos.json', { items: [], routines: { daily: '', weekly: '', monthly: '' } }),
      gh.getJson('dday.json', []),
      gh.getJson('notes/watchlist.json', []),
      gh.listDir('notes'),
      gh.listDir('sandboxes')
    ]);
    const todosCache = (tdRes.data && typeof tdRes.data === 'object') ? tdRes.data : { items: [], routines: { daily: '', weekly: '', monthly: '' } };
    if (!Array.isArray(todosCache.items)) todosCache.items = [];
    const ddayData = Array.isArray(ddRes.data) ? ddRes.data : [];
    const watchlistCache = Array.isArray(wlRes.data) ? wlRes.data : [];
    const notesIndex = (noteList || []).filter((f) => f.type === 'file' && /\.txt$/i.test(f.name) && !isSecretPath(f.path));
    const sandboxIndex = (sbList || []).filter((f) => f.type === 'file' && /\.html?$/i.test(f.name) && !isSecretPath(f.path));

    const presentKeys = {};
    [
      { key: 'todos.json', obj: todosCache },
      { key: 'dday.json', obj: ddayData },
      { key: 'notes/watchlist.json', obj: watchlistCache }
    ].forEach(({ key, obj }) => {
      presentKeys[key] = true;
      const text = JSON.stringify(obj), sig = fnvHash(text);
      if (alreadySent[key] === sig) { skipCount++; return; }
      sentMap[key] = sig; sentCount++;
      sections.push(`[파일: ${key}]\n${clipFileContent(text)}`);
    });

    const fileEntries = [
      ...notesIndex.map((f) => ({ key: f.path, sha: f.sha })),
      ...sandboxIndex.map((f) => ({ key: f.path, sha: f.sha }))
    ];
    for (const item of fileEntries) {
      presentKeys[item.key] = true;
      const isLocalSha = String(item.sha || '').startsWith('local_');
      if (!isLocalSha && item.sha && alreadySent[item.key] === item.sha) { skipCount++; continue; }
      const f = await gh.getFile(item.key); if (!f) continue;
      const sig = isLocalSha ? fnvHash(f.content) : (f.sha || fnvHash(f.content));
      if (alreadySent[item.key] === sig) { skipCount++; continue; }
      sentMap[item.key] = sig; sentCount++;
      sections.push(`[파일: ${item.key}]\n${clipFileContent(f.content)}`);
    }

    Object.keys(alreadySent).forEach((k) => {
      if (!presentKeys[k]) { deletedKeys.push(k); sections.push(`[파일 삭제됨: ${k}]`); }
    });

    const parts = [];
    if (sentCount > 0) parts.push(`전송 ${sentCount}개`);
    if (skipCount > 0) parts.push(`생략 ${skipCount}개`);
    if (deletedKeys.length > 0) parts.push(`삭제 ${deletedKeys.length}개`);
    return { ctxBlock: sections.join('\n\n'), sentMap, deletedKeys, deltaNote: parts.join(' · ') };
  }

  async function executeAiActions(rawActions) {
    const list = Array.isArray(rawActions) ? rawActions : [rawActions];
    const results = [];
    let todosRes = null, ddayRes = null, wlRes = null;
    let todosChanged = false, ddayChanged = false, wlChanged = false;
    const trashQueue = [];

    const ensureTodos = async () => {
      if (!todosRes) {
        todosRes = await gh.getJson('todos.json', { items: [], routines: { daily: '', weekly: '', monthly: '' } });
        if (!todosRes.data || typeof todosRes.data !== 'object') todosRes.data = { items: [], routines: { daily: '', weekly: '', monthly: '' } };
        if (!Array.isArray(todosRes.data.items)) todosRes.data.items = [];
        if (!todosRes.data.routines || typeof todosRes.data.routines !== 'object') {
          todosRes.data.routines = { daily: '', weekly: '', monthly: '' };
        }
      }
      return todosRes.data;
    };
    const ensureDday = async () => {
      if (!ddayRes) {
        ddayRes = await gh.getJson('dday.json', []);
        if (!Array.isArray(ddayRes.data)) ddayRes.data = [];
      }
      return ddayRes.data;
    };
    const ensureWl = async () => {
      if (!wlRes) {
        wlRes = await gh.getJson('notes/watchlist.json', []);
        if (!Array.isArray(wlRes.data)) wlRes.data = [];
      }
      return wlRes.data;
    };
    const findIdx = (arr, id, matchVal, field) => {
      if (id) { const exact = arr.findIndex((x) => x.id === id); if (exact >= 0) return exact; }
      if (matchVal) { const q = String(matchVal).toLowerCase(); return arr.findIndex((x) => String(x[field] || '').toLowerCase().includes(q)); }
      return -1;
    };

    for (const a of list) {
      if (!a || typeof a !== 'object') continue;
      const act = String(a.action || '').trim().toLowerCase();
      try {
        if (isSecretPath(a.filename || a.path || '')) throw new Error('보안상 secret(메모장2)는 접근 불가합니다.');

        if (act === 'todo_add') {
          const td = await ensureTodos();
          const text = String(a.text || a.title || a.content || a.name || '').trim();
          if (!text) throw new Error('할 일 내용이 비어 있습니다.');
          const id = 'td_' + Date.now() + '_' + (++actionSeq) + '_' + Math.random().toString(36).slice(2, 5);
          const date = /^\d{4}-\d{2}-\d{2}$/.test(a.date || '') ? a.date : todayStr();
          const type = normalizeTodoType(a.type || a.repeat || a.recurrence || a.frequency || a.cycle);
          const item = { id, text, date, type, done: Boolean(a.done) };
          if (type !== 'once') {
            item.doneDates = a.done ? [date] : [];
            const dt = new Date(date + 'T00:00:00');
            if (type === 'weekly' && !isNaN(dt.getTime())) item.weekday = dt.getDay();
            if (type === 'monthly' && !isNaN(dt.getTime())) item.monthDay = dt.getDate();
          }
          td.items.unshift(item);
          todosChanged = true;
          results.push({ ok: true, summary: `할 일 추가 [${TODO_TYPE_LABEL[type] || '1회'}]: ${text} (${date}${type !== 'once' ? ' 시작' : ''})` });
        } else if (act === 'todo_update') {
          const td = await ensureTodos();
          const idx = findIdx(td.items, a.id, a.matchText || a.matchTitle, 'text');
          if (idx === -1) throw new Error('할 일을 찾지 못함');
          const it = td.items[idx];
          const nextText = a.text != null ? a.text : (a.title != null ? a.title : null);
          if (nextText != null) it.text = String(nextText).trim();
          if (a.date != null && /^\d{4}-\d{2}-\d{2}$/.test(a.date)) it.date = a.date;
          if (a.type != null || a.repeat != null || a.recurrence != null || a.frequency != null || a.cycle != null) {
            it.type = normalizeTodoType(a.type || a.repeat || a.recurrence || a.frequency || a.cycle);
            if (it.type !== 'once') {
              const dt = new Date((it.date || todayStr()) + 'T00:00:00');
              if (it.type === 'weekly' && !isNaN(dt.getTime())) it.weekday = dt.getDay();
              if (it.type === 'monthly' && !isNaN(dt.getTime())) it.monthDay = dt.getDate();
            }
          }
          if (typeof a.done === 'boolean') {
            const targetDate = /^\d{4}-\d{2}-\d{2}$/.test(a.date || '') ? a.date : todayStr();
            if (it.type && it.type !== 'once') {
              if (!Array.isArray(it.doneDates)) it.doneDates = [];
              if (a.done && !it.doneDates.includes(targetDate)) it.doneDates.push(targetDate);
              if (!a.done) it.doneDates = it.doneDates.filter((d) => d !== targetDate);
            }
            it.done = a.done;
          }
          todosChanged = true;
          results.push({ ok: true, summary: `할 일 수정 [${TODO_TYPE_LABEL[it.type] || '1회'}]: ${it.text}` });
        } else if (act === 'todo_delete') {
          const td = await ensureTodos();
          const idx = findIdx(td.items, a.id, a.matchText || a.matchTitle, 'text');
          if (idx === -1) throw new Error('할 일을 찾지 못함');
          const [rm] = td.items.splice(idx, 1);
          todosChanged = true;
          trashQueue.push({ type: 'todo', title: `${rm.text} (${rm.date || ''})`, content: rm });
          results.push({ ok: true, summary: `할 일 삭제(휴지통): ${rm.text}` });
        } else if (act === 'routine_set') {
          const td = await ensureTodos();
          const mode = String(a.mode || 'append').toLowerCase();
          const mergeLine = (prev, nextVal) => {
            const cleanNext = String(nextVal == null ? '' : nextVal).trim();
            if (mode === 'replace') return cleanNext;
            if (!cleanNext) return prev || '';
            if (!prev) return cleanNext;
            const lines = String(prev).split('\n').map((s) => s.trim()).filter(Boolean);
            cleanNext.split('\n').map((s) => s.trim()).filter(Boolean).forEach((ln) => {
              if (!lines.includes(ln)) lines.push(ln);
            });
            return lines.join('\n');
          };
          if (a.daily !== undefined) td.routines.daily = mergeLine(td.routines.daily, a.daily);
          if (a.weekly !== undefined) td.routines.weekly = mergeLine(td.routines.weekly, a.weekly);
          if (a.monthly !== undefined) td.routines.monthly = mergeLine(td.routines.monthly, a.monthly);
          todosChanged = true;
          results.push({ ok: true, summary: `루틴 ${mode === 'replace' ? '교체' : '추가'} 완료` });
        } else if (act === 'dday_add') {
          const dd = await ensureDday();
          const title = String(a.title || '').trim();
          if (!title || !/^\d{4}-\d{2}-\d{2}$/.test(a.date || '')) throw new Error('제목/날짜 형식 오류');
          dd.push({ id: 'dd_' + Date.now() + '_' + Math.random().toString(36).slice(2, 5), title, date: a.date, pinned: Boolean(a.pinned) });
          ddayChanged = true; results.push({ ok: true, summary: `D-Day 추가: ${title} (${a.date})` });
        } else if (act === 'dday_update') {
          const dd = await ensureDday();
          const idx = findIdx(dd, a.id, a.matchTitle, 'title');
          if (idx === -1) throw new Error('D-Day를 찾지 못함');
          const it = dd[idx];
          if (a.title != null) it.title = String(a.title).trim();
          if (a.date != null && /^\d{4}-\d{2}-\d{2}$/.test(a.date)) it.date = a.date;
          if (typeof a.pinned === 'boolean') it.pinned = a.pinned;
          ddayChanged = true; results.push({ ok: true, summary: `D-Day 수정: ${it.title}` });
        } else if (act === 'dday_delete') {
          const dd = await ensureDday();
          const idx = findIdx(dd, a.id, a.matchTitle, 'title');
          if (idx === -1) throw new Error('D-Day를 찾지 못함');
          const [rm] = dd.splice(idx, 1);
          ddayChanged = true; trashQueue.push({ type: 'dday', title: `${rm.title} (${rm.date})`, content: rm });
          results.push({ ok: true, summary: `D-Day 삭제(휴지통): ${rm.title}` });
        } else if (act === 'watchlist_add') {
          const wl = await ensureWl();
          const title = String(a.title || '').trim(); if (!title) throw new Error('제목이 비어 있음');
          wl.unshift({ id: 'wl_' + Date.now(), title, ep: Number(a.ep) || 0, time: String(a.time || '-'), status: ['watching', 'hold', 'done'].includes(a.status) ? a.status : 'watching', updatedAt: Date.now() });
          wlChanged = true; results.push({ ok: true, summary: `시청기록 추가: ${title}` });
        } else if (act === 'watchlist_update') {
          const wl = await ensureWl();
          const idx = findIdx(wl, a.id, a.matchTitle, 'title');
          if (idx === -1) throw new Error('시청기록을 찾지 못함');
          const it = wl[idx];
          if (a.title != null) it.title = String(a.title).trim();
          if (a.ep != null) it.ep = Number(a.ep) || 0;
          if (a.time != null) it.time = String(a.time).trim() || '-';
          if (['watching', 'hold', 'done'].includes(a.status)) it.status = a.status;
          it.updatedAt = Date.now(); wlChanged = true;
          results.push({ ok: true, summary: `시청기록 수정: ${it.title} (${it.ep}화)` });
        } else if (act === 'watchlist_delete') {
          const wl = await ensureWl();
          const idx = findIdx(wl, a.id, a.matchTitle, 'title');
          if (idx === -1) throw new Error('시청기록을 찾지 못함');
          const [rm] = wl.splice(idx, 1);
          wlChanged = true; trashQueue.push({ type: 'watchlist', title: `${rm.title} (${rm.ep}화)`, content: rm });
          results.push({ ok: true, summary: `시청기록 삭제(휴지통): ${rm.title}` });
        } else if (act === 'memo_write') {
          const name = safeFilename(a.filename, 'txt', 'memo'), path = 'notes/' + name;
          const existing = await gh.getFile(path);
          const nextContent = a.mode === 'append' && existing
            ? (existing.content + (existing.content.endsWith('\n') ? '' : '\n') + String(a.content || ''))
            : String(a.content || '');
          await gh.putFile(path, nextContent, `Jarvis AI: 메모 저장 (${name})`, existing ? existing.sha : null);
          results.push({ ok: true, summary: `메모 저장됨: ${name}` });
        } else if (act === 'memo_delete') {
          const name = safeFilename(a.filename, 'txt', 'memo'), path = 'notes/' + name;
          const existing = await gh.getFile(path); if (!existing) throw new Error(`메모 없음: ${name}`);
          trashQueue.push({ type: 'memo', title: name, path, content: existing.content });
          await gh.deleteFile(path, `Jarvis AI: 메모 삭제 (${name})`, existing.sha);
          results.push({ ok: true, summary: `메모 삭제(휴지통): ${name}` });
        } else if (act === 'html_write') {
          const name = safeFilename(a.filename, 'html', 'page'), path = 'sandboxes/' + name;
          const content = String(a.content || ''); if (!content.trim()) throw new Error('HTML 내용 비어 있음');
          const existing = await gh.getFile(path);
          await gh.putFile(path, content, `Jarvis AI: HTML 저장 (${name})`, existing ? existing.sha : null);
          lastHtmlAction = { path, name };
          results.push({ ok: true, summary: `HTML ${existing ? '수정' : '생성'}: ${name}`, htmlPath: path, htmlName: name });
        } else if (act === 'html_patch') {
          const name = safeFilename(a.filename, 'html', 'page'), path = 'sandboxes/' + name;
          const existing = await gh.getFile(path); if (!existing) throw new Error(`HTML 없음: ${name}`);
          let updated = String(existing.content || '').replace(/\r\n/g, '\n');
          const patches = Array.isArray(a.patches) ? a.patches : [{ find: a.find, replace: a.replace, replaceAll: a.replaceAll }];
          for (const p of patches) {
            const fStr = String(p.find || '').replace(/\r\n/g, '\n'), rStr = String(p.replace != null ? p.replace : '');
            if (!fStr || !updated.includes(fStr)) throw new Error(`${name} 치환 원문을 찾지 못함`);
            updated = p.replaceAll ? updated.split(fStr).join(rStr) : updated.replace(fStr, rStr);
          }
          await gh.putFile(path, updated, `Jarvis AI: HTML 패치 (${name})`, existing.sha);
          lastHtmlAction = { path, name };
          results.push({ ok: true, summary: `HTML 부분 수정: ${name}`, htmlPath: path, htmlName: name });
        } else if (act === 'html_delete') {
          const name = safeFilename(a.filename, 'html', 'page'), path = 'sandboxes/' + name;
          const existing = await gh.getFile(path); if (!existing) throw new Error(`HTML 없음: ${name}`);
          trashQueue.push({ type: 'sandbox', title: name, path, content: existing.content });
          await gh.deleteFile(path, `Jarvis AI: HTML 삭제 (${name})`, existing.sha);
          results.push({ ok: true, summary: `HTML 삭제(휴지통): ${name}` });
        } else if (act === 'timer_start') {
          const sec = Math.max(1, Number(a.seconds) || 60); startTimerGeneric(sec);
          results.push({ ok: true, summary: `타이머 시작: ${sec}초` });
        } else {
          results.push({ ok: false, summary: `알 수 없는 작업: ${act}` });
        }
      } catch (err) {
        results.push({ ok: false, summary: `${act} 실패: ${err.message || err}` });
      }
    }

    if (todosChanged) await gh.putJson('todos.json', todosRes.data, 'Jarvis AI: 할 일 업데이트', todosRes.sha).catch((e) => results.push({ ok: false, summary: e.message }));
    if (ddayChanged) await gh.putJson('dday.json', ddayRes.data, 'Jarvis AI: D-Day 업데이트', ddayRes.sha).catch((e) => results.push({ ok: false, summary: e.message }));
    if (wlChanged) await gh.putJson('notes/watchlist.json', wlRes.data, 'Jarvis AI: 시청기록 업데이트', wlRes.sha).catch((e) => results.push({ ok: false, summary: e.message }));
    for (const t of trashQueue) { try { await trash.add(t, 'trash.json'); } catch (_) {} }
    if (results.some((r) => r.ok)) emit('data-updated', { results });
    return results;
  }

  function buildSystemPrompt(isFri, channelName, concise, route) {
    const cachedGeo = geo.getCached();
    const nowInfo = formatNowInfo(cachedGeo ? cachedGeo.timeZone : undefined);
    const utcNow = new Date().toISOString().slice(0, 19).replace('T', ' ') + ' UTC';
    const locLine = cachedGeo && cachedGeo.place ? ` | 위치: ${cachedGeo.place}` : '';
    const persona = isFri
      ? '너는 F.R.I.D.A.Y.라는 개인 HUD AI 비서다. 한국어로 간결하고 명확하며 차분하게 답하라.'
      : '너는 J.A.R.V.I.S.라는 개인 HUD AI 비서다. 한국어로 간결하고 똑똑하며 정중하게 답하라.';
    const styleNote = concise ? '\n[자막/음성 출력 중] 1~3문장으로 핵심만 짧고 자연스럽게 답하고, 마크다운 기호는 최소화하라.' : '';
    if (route === 'web_search') {
      return persona + styleNote +
        `\n\n[현재 시각: ${nowInfo.compact} (${nowInfo.timeZone}) / ${utcNow}${locLine}]\n` +
        '- Google 검색 결과를 바탕으로 최신 사실을 정확하고 간결하게 답하라. 불확실한 수치는 단정하지 말고 기준 시점을 함께 밝혀라.';
    }
    return persona + styleNote +
      `\n\n[현재 시각: ${nowInfo.compact} (${nowInfo.timeZone}) / ${utcNow}${locLine} | 채널: # ${channelName}]\n` +
      '- 대화 중 [파일: ...]로 이미 전달된 파일은 변경되지 않으면 재전송되지 않는다. 이전 맥락을 유지하라.\n' +
      '- 사용자가 사진을 보내면 정확히 분석해 답하고, 요청 시 데이터 작업으로 반영하라.\n' +
      '- secret/(메모장2)는 보안상 접근 불가하다.\n' +
      '- 할 일/루틴/D-Day/시청기록/메모(.txt)/HTML(sandboxes/*.html)/타이머 추가·수정·삭제 요청 시에만 맨 끝에 ```jarvis_actions JSON 배열 코드블록을 출력하라.\n' +
      '- [일정 JSON 스키마 정확히 준수]:\n' +
      '  * todo_add: {"action":"todo_add","text":"내용","date":"YYYY-MM-DD","type":"once|daily|weekly|monthly","done":false}\n' +
      '    - 매일/매주/매월 반복 일정은 반드시 routine_set이 아니라 todo_add의 type을 "daily"|"weekly"|"monthly"로 지정하라. date는 시작일(미지정 시 오늘).\n' +
      '  * todo_update: {"action":"todo_update","id":"또는 matchText","matchText":"기존내용","text":"새내용","date":"YYYY-MM-DD","type":"once|daily|weekly|monthly","done":true|false}\n' +
      '  * todo_delete: {"action":"todo_delete","id":"또는 matchText","matchText":"기존내용"}\n' +
      '  * routine_set(텍스트 메모형 루틴): {"action":"routine_set","mode":"append|replace","daily":"...","weekly":"...","monthly":"..."} (항목 추가 시 항상 mode:"append")\n' +
      '  * dday_add/update/delete, watchlist_add/update/delete, memo_write(filename,mode:"replace"|"append",content), memo_delete, html_write(filename,content), html_patch(filename,find,replace), html_delete, timer_start(seconds).';
  }

  function buildGeminiContents(windowMsgs) {
    const imgMsgIds = new Set();
    for (let i = windowMsgs.length - 1; i >= 0; i--) {
      const m = windowMsgs[i];
      if (m.role === 'user' && !m.error && ((sessionImageMap[m.id] && sessionImageMap[m.id].length) || (Array.isArray(m.images) && m.images.length))) {
        imgMsgIds.add(m.id);
        if (imgMsgIds.size >= MAX_HISTORY_IMG_MSGS) break;
      }
    }
    const raw = [];
    windowMsgs.forEach((m) => {
      if (m.error) return;
      const role = m.role === 'model' ? 'model' : 'user';
      const text = role === 'user' ? (m.ctxBlock ? m.ctxBlock + '\n\n[사용자 메시지]\n' + m.text : m.text) : m.text;
      const parts = [];
      if (role === 'user' && imgMsgIds.has(m.id)) {
        if (sessionImageMap[m.id] && sessionImageMap[m.id].length) {
          sessionImageMap[m.id].forEach((im) => parts.push({ inlineData: { mimeType: im.mimeType, data: im.data } }));
        } else if (Array.isArray(m.images)) {
          m.images.forEach((thumb) => { const p = parseDataUrl(thumb); if (p) parts.push({ inlineData: { mimeType: p.mimeType, data: p.data } }); });
        }
      }
      if (text) parts.push({ text });
      if (!parts.length) return;
      if (raw.length && raw[raw.length - 1].role === role) raw[raw.length - 1].parts.push(...parts);
      else raw.push({ role, parts });
    });
    while (raw.length && raw[0].role !== 'user') raw.shift();
    return raw;
  }

  async function callGeminiGenerate(model, apiKey, sysPrompt, contents, useSearch) {
    const url = `${GEMINI_BASE}/${encodeURIComponent(model)}:generateContent`;
    const body = {
      systemInstruction: { parts: [{ text: sysPrompt }] },
      contents
    };
    if (useSearch) body.tools = [{ google_search: {} }];
    const res = await fetch(url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      cache: 'no-store',
      body: JSON.stringify(body)
    });
    const rawText = await res.text();
    let data = null;
    try { data = JSON.parse(rawText); } catch (_) {}
    if (!res.ok) {
      const detail = (data && data.error && data.error.message) || rawText.slice(0, 140) || `HTTP ${res.status}`;
      const err = new Error(`HTTP ${res.status} (${model}) | URL: ${res.url || url} | ${detail}`);
      err.status = res.status;
      err.detail = detail;
      throw err;
    }
    return data;
  }

  const ai = {
    getConfig: getAiCfg,
    isSyncedRepo() { return aiCfgSyncedRepo; },
    getStore() { return aiChatStore; },
    getActiveChannel,
    getPendingImages() { return pendingImages.slice(); },
    getSessionImages(msgId) { return sessionImageMap[msgId] || null; },
    isVoiceActive() { return voiceDialogActive; },
    getVoiceState() { return voiceState; },
    isBusy() { return aiBusy; },
    formatAiText,
    cleanForTts,
    setKeyCapture(flag) { keyCaptureFlag = Boolean(flag); },
    setOnOpenFullChat(fn) { onOpenFullChatCb = fn; },
    setOnTimerStart(fn) { onTimerStartCb = fn; },
    setForceResend(val) { forceResendAll = Boolean(val); emit('chat-updated', {}); },
    getDeltaPreviewText() {
      const ch = getActiveChannel();
      const win = ch.messages.filter((m) => !m.error).slice(-(MAX_API_MSGS - 1));
      const cnt = Object.keys(getAlreadySentMap(win)).length;
      return forceResendAll ? '다음 전송 시 전체 파일 재전송' : (cnt ? `기전송 추적 ${cnt}개` : '');
    },
    refreshUi() { ensureGlobalUi(); refreshGlobalOrbVisibility(); renderSubMedia(); },
    openSubtitleBar(showInput, msg) {
      ensureGlobalUi();
      setSubtitle(voiceState, msg !== undefined ? msg : (pendingImages.length ? '사진이 첨부되었습니다. 말씀하거나 질문하세요.' : '말씀하거나 한 줄로 질문하세요.'), undefined, showInput);
    },
    closeSubtitleBar() {
      subBarOpen = false;
      const sub = document.getElementById('jarvis-global-sub');
      if (sub) sub.classList.remove('show');
      refreshGlobalOrbVisibility();
    },
    openImageViewer(src) {
      if (!src) return;
      ensureGlobalUi();
      document.getElementById('jg-lightbox-img').src = src;
      document.getElementById('jg-lightbox').classList.add('open');
    },
    async previewHtmlPath(path, name, pureFull = false) {
      ensureGlobalUi();
      const f = await gh.getFile(path);
      if (!f) return ui.toast('HTML 파일을 찾을 수 없습니다.', 'error');
      ui.openFullscreenHtml(f.content || '', name || f.name, pureFull);
    },
    pickImages() { ensureGlobalUi(); document.getElementById('jg-file-input').click(); },
    async addImages(fileList) {
      const files = Array.from(fileList || []).filter((f) => f && /^image\//i.test(f.type));
      if (!files.length) return;
      const remain = MAX_IMAGES - pendingImages.length;
      if (remain <= 0) return ui.toast(`사진은 한 번에 최대 ${MAX_IMAGES}장까지 첨부됩니다.`, 'warn');
      let added = 0;
      for (const f of files.slice(0, remain)) {
        try { pendingImages.push(await compressImageFile(f)); added++; }
        catch (err) { ui.toast(err.message, 'error'); }
      }
      if (added) {
        ensureGlobalUi();
        renderSubMedia();
        emit('images-changed', { count: pendingImages.length });
        const fullOpen = Boolean(document.getElementById('gemini-modal') && document.getElementById('gemini-modal').classList.contains('open'));
        if (!fullOpen) {
          setSubtitle(voiceDialogActive ? 'listen' : 'idle', voiceDialogActive ? '사진 첨부됨 · 그대로 말씀하세요.' : `사진 ${pendingImages.length}장 첨부됨 · 말하거나 입력하세요.`, undefined, !voiceDialogActive);
        }
        if (voiceDialogActive && !aiBusy && !isListening && !(window.speechSynthesis && window.speechSynthesis.speaking)) {
          scheduleNextListen(200);
        }
      }
    },
    removePendingImage(id) {
      pendingImages = pendingImages.filter((im) => im.id !== id);
      renderSubMedia();
      emit('images-changed', { count: pendingImages.length });
    },
    async loadConfig() {
      if (!auth.get()) return getAiCfg();
      try {
        const res = await gh.getJson(AI_CFG_PATH, null);
        aiCfgSha = res.sha || null;
        if (res.data && typeof res.data === 'object') {
          const repoKey = cleanToken(decodeKeyFromRepo(res.data));
          setAiCfgLocal({
            key: repoKey,
            model: cleanModel(res.data.model, DEFAULT_MODEL),
            htmlModel: cleanModel(res.data.htmlModel, DEFAULT_HTML_MODEL),
            autoTts: res.data.autoTts !== false,
            includeCtx: res.data.includeCtx !== false
          });
          aiCfgSyncedRepo = Boolean(repoKey) && !res.fromCache;
        } else aiCfgSyncedRepo = false;
      } catch (_) { aiCfgSyncedRepo = false; }
      emit('ai-cfg', getAiCfg());
      return getAiCfg();
    },
    async saveConfig(partial) {
      const next = setAiCfgLocal(partial);
      if (!navigator.onLine && !auth.isGuest()) { ui.toast('오프라인이라 로컬에만 임시 저장됨', 'warn'); return false; }
      try {
        const payload = {
          version: 1,
          keyEnc: next.key ? encodeKeyForRepo(next.key) : '',
          model: cleanModel(next.model, DEFAULT_MODEL),
          htmlModel: cleanModel(next.htmlModel, DEFAULT_HTML_MODEL),
          autoTts: next.autoTts !== false,
          includeCtx: next.includeCtx !== false,
          updatedAt: Date.now()
        };
        const saved = await gh.putJson(AI_CFG_PATH, payload, 'Jarvis: AI 설정 저장', aiCfgSha);
        aiCfgSha = saved.sha; aiCfgSyncedRepo = !auth.isGuest();
        emit('ai-cfg', next);
        return true;
      } catch (err) { ui.toast('레포 저장 실패(로컬 유지): ' + err.message, 'error', 3500); return false; }
    },
    async deleteConfig() {
      setAiCfgLocal({ key: '' }); aiCfgSyncedRepo = false;
      try { if (aiCfgSha || auth.isGuest()) { await gh.deleteFile(AI_CFG_PATH, 'Jarvis: AI 키 삭제', aiCfgSha); aiCfgSha = null; } } catch (_) {}
      emit('ai-cfg', getAiCfg());
    },
    async loadModels(keyOverride) {
      const key = cleanToken(keyOverride || getAiCfg().key || '');
      if (!key) throw new Error('먼저 API 키를 입력해 주세요.');
      const url = GEMINI_BASE;
      const res = await fetch(url, {
        method: 'GET',
        headers: { 'x-goog-api-key': key },
        cache: 'no-store'
      });
      const rawText = await res.text();
      let data = null;
      try { data = JSON.parse(rawText); } catch (_) {}
      if (!res.ok) {
        const msg = (data && data.error && data.error.message) || rawText.slice(0, 120) || `HTTP ${res.status}`;
        throw new Error(`HTTP ${res.status} | URL: ${res.url || url} | ${msg}`);
      }
      const models = (data && Array.isArray(data.models) ? data.models : [])
        .filter((m) => m.name && /gemini/i.test(m.name) && Array.isArray(m.supportedGenerationMethods) && m.supportedGenerationMethods.includes('generateContent'))
        .map((m) => m.name.replace(/^models\//, ''));
      models.sort((a, b) => (/flash/i.test(b) - /flash/i.test(a)) || a.localeCompare(b));
      if (!models.length) throw new Error('사용 가능한 Gemini 텍스트 모델이 없습니다.');
      return models;
    },
    async loadChat() {
      const local = readLocalChat();
      if (!auth.get()) { aiChatStore = local; emit('chat-updated', {}); return aiChatStore; }
      try {
        const res = await gh.getJson(AI_CHAT_PATH, null);
        aiChatSha = res.sha || null;
        if (res.data) {
          const remote = normalizeChatData(res.data);
          if (!res.fromCache || remote.updatedAt >= local.updatedAt) {
            if (remote.channels.some((c) => c.id === local.activeChannelId)) remote.activeChannelId = local.activeChannelId;
            aiChatStore = remote; writeLocalChat();
          } else aiChatStore = local;
        } else aiChatStore = local;
      } catch (_) { aiChatStore = local; }
      emit('chat-updated', {});
      return aiChatStore;
    },
    async persistChat() {
      trimChatStore(); aiChatStore.updatedAt = Date.now(); writeLocalChat(); emit('chat-updated', {});
      if (!navigator.onLine && !auth.isGuest()) return;
      try {
        const saved = await gh.putJson(AI_CHAT_PATH, aiChatStore, 'Jarvis: AI 채팅 채널 저장', aiChatSha);
        aiChatSha = saved.sha;
      } catch (_) {}
    },
    switchChannel(id) {
      if (aiBusy) return ui.toast('응답 생성 중에는 채널을 바꿀 수 없습니다.', 'warn');
      if (!aiChatStore.channels.some((c) => c.id === id) || aiChatStore.activeChannelId === id) return;
      aiChatStore.activeChannelId = id; forceResendAll = false; stopCurrentSpeech(); writeLocalChat();
      emit('chat-updated', {});
    },
    async createChannel(name) {
      if (aiBusy) return ui.toast('응답 생성 중에는 만들 수 없습니다.', 'warn');
      const ch = makeChannel(name || `채널 ${aiChatStore.channels.length + 1}`);
      aiChatStore.channels.push(ch); aiChatStore.activeChannelId = ch.id; forceResendAll = false;
      stopCurrentSpeech(); await ai.persistChat(); return ch;
    },
    async renameChannel(name) {
      if (aiBusy || !name || !name.trim()) return;
      const ch = getActiveChannel(); ch.name = name.trim().slice(0, 24); ch.updatedAt = Date.now();
      await ai.persistChat(); return ch;
    },
    async deleteChannel() {
      if (aiBusy) return;
      const ch = getActiveChannel();
      if (aiChatStore.channels.length <= 1) {
        ch.messages = []; ch.updatedAt = Date.now(); forceResendAll = false; stopCurrentSpeech();
        await ai.persistChat(); return;
      }
      aiChatStore.channels = aiChatStore.channels.filter((c) => c.id !== ch.id);
      aiChatStore.activeChannelId = aiChatStore.channels[0].id; forceResendAll = false; stopCurrentSpeech();
      await ai.persistChat();
    },
    async clearActiveChannel() {
      if (aiBusy) return;
      const ch = getActiveChannel(); ch.messages = []; ch.updatedAt = Date.now(); forceResendAll = false;
      stopCurrentSpeech(); await ai.persistChat();
    },
    toggleVoice() {
      if (!auth.get()) return ui.toast('먼저 로그인해 주세요.', 'warn');
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return ui.toast('이 브라우저는 음성 인식을 지원하지 않습니다.', 'warn');
      if (voiceDialogActive) { ai.stopVoice(); ai.closeSubtitleBar(); }
      else ai.startVoice();
    },
    startVoice() {
      if (!auth.get()) return;
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) return ui.toast('이 브라우저는 음성 인식을 지원하지 않습니다.', 'warn');
      ensureGlobalUi();
      stopCurrentSpeech();
      voiceDialogActive = true; emptySilenceCount = 0; voiceModeNow = settings.get().theme;
      sfx.mic();
      setSubtitle('listen', pendingImages.length ? '사진과 함께 말씀하세요...' : '말씀하세요... (멈추면 자동 전송)', pendingImages.length ? `사진 ${pendingImages.length}장` : '');
      startSingleListenTurn();
    },
    stopVoice() {
      voiceDialogActive = false; manualVoiceStop = true; micPausedForTts = false;
      clearTimeout(voiceRestartTimer); clearTimeout(userSpeakDecayTimer);
      stopCurrentSpeech();
      try { if (recognition) recognition.abort(); } catch (_) {}
      recognition = null; isListening = false;
      setVoiceState('idle', settings.get().theme, '');
      refreshGlobalOrbVisibility();
    },
    interruptAndListen() {
      if (!voiceDialogActive) { ai.startVoice(); return; }
      stopCurrentSpeech(); micPausedForTts = false; emptySilenceCount = 0;
      if (!isListening && !aiBusy) startSingleListenTurn();
    },
    async send(overrideText, opts = {}) {
      const cfg = getAiCfg();
      const rawText = String(overrideText == null ? '' : overrideText).trim();
      const attached = pendingImages.slice();
      const text = rawText || (attached.length ? '이 사진을 분석하고 필요한 내용이 있으면 알려줘.' : '');
      if (!text || aiBusy) return;

      const fromVoice = Boolean(opts.fromVoice);
      const showSub = opts.showSub !== false;
      const voiceMode = opts.voiceMode || settings.get().theme;
      voiceModeNow = voiceMode;
      const route = classifyRequest(text, attached.length > 0);
      const targetCh = getActiveChannel();

      const finishDirectReply = async (replyText, tag, isErr = false) => {
        targetCh.messages.push({ id: 'm_' + Date.now(), role: 'user', text, deltaNote: tag, ts: Date.now() });
        targetCh.messages.push({ id: 'm_' + (Date.now() + 1), role: 'model', error: isErr, text: replyText, ts: Date.now() });
        targetCh.updatedAt = Date.now();
        aiBusy = false;
        await ai.persistChat();
        emit('chat-updated', {});
        const speakText = isErr ? replyText : replyText;
        if (fromVoice && voiceDialogActive) {
          micPausedForTts = true;
          speakWithSubtitles(speakText, voiceMode, () => { micPausedForTts = false; scheduleNextListen(300); }, true);
        } else if (!isErr && cfg.autoTts !== false) {
          speakWithSubtitles(speakText, voiceMode, () => { if (showSub) setSubtitle('idle', cleanForTts(replyText)); }, showSub);
        } else if (showSub) {
          setSubtitle('idle', cleanForTts(replyText));
        } else {
          setVoiceState('idle', voiceMode, '');
        }
      };

      /* ---- 1) GPS 현재 시간 (토큰 0 / 오프라인 OK) ---- */
      if (route === 'local_time') {
        aiBusy = true;
        if (showSub) setSubtitle('think', '현재 위치/시간 확인 중...', '나: ' + text);
        const loc = await geo.getCoords(false);
        const info = formatNowInfo(loc.ok ? loc.timeZone : undefined);
        const locLabel = loc.ok ? `${loc.place} 기준` : '기기 기준';
        await finishDirectReply(`${locLabel} ${info.fullText}입니다.`, 'GPS 시간');
        return;
      }

      /* ---- 2) GPS 날씨 (Open-Meteo 직접 호출 / Gemini 토큰 0) ---- */
      if (route === 'gps_weather') {
        if (!navigator.onLine) {
          if (showSub) setSubtitle('idle', '오프라인 상태라 날씨를 불러올 수 없습니다.');
          return ui.toast('오프라인 상태입니다.', 'error');
        }
        aiBusy = true;
        if (showSub) setSubtitle('think', 'GPS 위치와 날씨 확인 중...', '나: ' + text);
        const w = await weather.getCurrent(false);
        if (w.ok) {
          await finishDirectReply(weather.formatReply(w, text), `GPS 날씨 · ${w.place}`);
          return;
        }
        await finishDirectReply(w.error, 'GPS 날씨 오류', true);
        return;
      }

      /* ---- 3) Gemini API 호출 (일반 / HTML 상위모델 / 웹 검색 그라운딩) ---- */
      const apiKey = cleanToken(cfg.key);
      if (!apiKey) {
        if (showSub) setSubtitle('idle', 'API 키가 없습니다. 메인 [⚙ 설정]에서 키를 등록해 주세요.', '', false);
        if (fromVoice) {
          micPausedForTts = true;
          speakWithSubtitles('API 키가 등록되지 않았습니다. 메인 설정에서 키를 입력해 주세요.', voiceMode, () => { micPausedForTts = false; ai.stopVoice(); }, showSub);
        }
        return ui.toast('Gemini API 키가 필요합니다.', 'warn', 3200);
      }
      if (!navigator.onLine) {
        if (showSub) setSubtitle('idle', '오프라인 상태라 AI에 연결할 수 없습니다.');
        return ui.toast('오프라인 상태에서는 AI를 쓸 수 없습니다.', 'error');
      }

      pendingImages = [];
      lastShownThumbs = attached.map((im) => ({ thumbUrl: im.thumbUrl, fullUrl: im.fullUrl }));
      lastHtmlAction = null;
      emit('images-changed', { count: 0 });
      aiBusy = true;

      const baseModel = cleanModel(cfg.model, DEFAULT_MODEL);
      const htmlModel = cleanModel(cfg.htmlModel, DEFAULT_HTML_MODEL);
      let activeModel = (route === 'html' && /lite/i.test(baseModel)) ? htmlModel : baseModel;
      let useSearch = route === 'web_search';

      const statusLabel = useSearch ? '웹 검색 중...' : (route === 'html' ? `HTML 작성 중 (${activeModel})...` : '생각 중입니다...');
      if (showSub) setSubtitle('think', statusLabel, '나: ' + text);
      else setVoiceState('think', voiceMode, statusLabel);

      const validBefore = targetCh.messages.filter((m) => !m.error);
      const windowBefore = validBefore.slice(-(MAX_API_MSGS - 1));
      const lastModel = validBefore.slice().reverse().find((m) => m.role === 'model');
      const prevActionNote = (lastModel && Array.isArray(lastModel.actionResults) && lastModel.actionResults.length)
        ? lastModel.actionResults.map((r) => `- ${r.ok ? '성공' : '실패'}: ${r.summary}`).join('\n')
        : '';

      let delta = { ctxBlock: '', sentMap: {}, deletedKeys: [], deltaNote: '' };
      if (route !== 'web_search' && cfg.includeCtx !== false) {
        try { delta = await buildDeltaContext(windowBefore, prevActionNote); }
        catch (_) { delta.deltaNote = '컨텍스트 오류'; }
      } else if (route !== 'web_search' && prevActionNote) {
        delta.ctxBlock = `[직전 턴 작업 실행 결과]\n${prevActionNote}`;
      }

      const routeTag = useSearch ? '웹 검색' : (activeModel !== baseModel ? `HTML · ${activeModel}` : '');
      const msgId = 'm_' + Date.now();
      if (attached.length) sessionImageMap[msgId] = attached.map((im) => ({ mimeType: im.mimeType, data: im.sendData, fullUrl: im.fullUrl }));
      const imgTag = attached.length ? `사진 ${attached.length}장` : '';
      targetCh.messages.push({
        id: msgId, role: 'user', text, images: attached.map((im) => im.thumbUrl),
        ctxBlock: delta.ctxBlock, sentMap: delta.sentMap, deletedKeys: delta.deletedKeys,
        deltaNote: [routeTag, imgTag, delta.deltaNote].filter(Boolean).join(' · '), ts: Date.now()
      });
      targetCh.updatedAt = Date.now();
      emit('chat-updated', {});

      let replyForSpeech = '', replyError = false;
      try {
        const isFri = voiceMode === 'friday';
        const windowNow = route === 'web_search'
          ? targetCh.messages.filter((m) => !m.error).slice(-6)
          : targetCh.messages.filter((m) => !m.error).slice(-MAX_API_MSGS);
        const sysPrompt = buildSystemPrompt(isFri, targetCh.name, showSub || fromVoice, route);
        const contents = buildGeminiContents(windowNow);

        let data;
        try {
          data = await callGeminiGenerate(activeModel, apiKey, sysPrompt, contents, useSearch);
        } catch (firstErr) {
          if (useSearch && (firstErr.status === 400 || firstErr.status === 404)) {
            useSearch = false;
            ui.toast('이 모델/계정에서 검색 도구가 제한되어 기본 모드로 답합니다.', 'warn', 3200);
            data = await callGeminiGenerate(activeModel, apiKey, sysPrompt, contents, false);
          } else if (activeModel !== baseModel && (firstErr.status === 404 || firstErr.status === 400 || firstErr.status === 429)) {
            ui.toast(`${activeModel} 사용 불가 → ${baseModel}로 자동 전환합니다.`, 'warn', 3200);
            activeModel = baseModel;
            data = await callGeminiGenerate(activeModel, apiKey, sysPrompt, contents, false);
          } else {
            throw firstErr;
          }
        }

        const cand = data && data.candidates && data.candidates[0];
        const parts = cand && cand.content && cand.content.parts;
        const rawReply = Array.isArray(parts) ? parts.filter((p) => p && !p.thought && p.text).map((p) => p.text).join('\n').trim() : '';
        if (!rawReply) throw new Error('응답이 비어 있습니다.');

        const actionResults = [];
        if (route !== 'web_search') {
          let match; const re = new RegExp(ACTION_RE.source, 'gi');
          while ((match = re.exec(rawReply)) !== null) {
            try { actionResults.push(...await executeAiActions(JSON.parse(match[1].trim()))); }
            catch (parseErr) { actionResults.push({ ok: false, summary: '작업 JSON 오류: ' + parseErr.message }); }
          }
        }
        const cleanReply = rawReply.replace(new RegExp(ACTION_RE.source, 'gi'), '').trim() ||
          (actionResults.length ? '요청하신 작업을 처리했습니다.' : rawReply);
        targetCh.messages.push({ id: 'm_' + (Date.now() + 1), role: 'model', text: cleanReply, actionResults, ts: Date.now() });
        targetCh.updatedAt = Date.now();
        await ai.persistChat();
        replyForSpeech = cleanReply;
      } catch (err) {
        replyError = true; sfx.error();
        replyForSpeech = err.message || String(err);
        targetCh.messages.push({ id: 'm_err_' + Date.now(), role: 'model', error: true, text: replyForSpeech, ts: Date.now() });
      } finally {
        aiBusy = false;
        emit('chat-updated', {});
      }

      const speakText = replyError ? '오류가 발생했습니다. 화면을 확인해 주세요.' : replyForSpeech;
      if (fromVoice && voiceDialogActive) {
        micPausedForTts = true;
        speakWithSubtitles(speakText, voiceMode, () => { micPausedForTts = false; scheduleNextListen(300); }, true);
      } else if (!replyError && cfg.autoTts !== false) {
        speakWithSubtitles(speakText, voiceMode, () => { if (showSub) setSubtitle('idle', cleanForTts(replyForSpeech)); }, showSub);
      } else if (showSub) {
        setSubtitle('idle', replyError ? replyForSpeech : cleanForTts(replyForSpeech));
      } else {
        setVoiceState('idle', voiceMode, '');
      }
    },
    speak(text, modeOverride, showBar) {
      speakWithSubtitles(text, modeOverride, null, showBar);
    }
  };

  /* =========================================================
   * 10. 자동 부트 (테마 즉시 적용 + 전자음 + 글로벌 AI UI + PWA)
   * ========================================================= */
  applyThemeToDocument(settings.get().theme);
  aiChatStore = readLocalChat();

  document.addEventListener('click', (e) => {
    const target = e.target && e.target.closest
      ? e.target.closest('button, .btn, .hud-btn, .hub-node, .dock-btn, .m-tab, .t-tab, .jg-ico-btn, .jg-hp-pill')
      : null;
    if (target && !target.disabled) sfx.click();
  }, true);

  document.addEventListener('keydown', (e) => {
    if (keyCaptureFlag || !auth.get()) return;
    if (e.key === 'Escape') {
      const hp = document.getElementById('jg-hp-modal');
      if (hp && hp.classList.contains('open')) { closeFullscreenHtml(); return; }
      const lb = document.getElementById('jg-lightbox');
      if (lb && lb.classList.contains('open')) { lb.classList.remove('open'); return; }
      if (voiceDialogActive) { ai.stopVoice(); ai.closeSubtitleBar(); return; }
    }
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (document.activeElement && document.activeElement.isContentEditable)) return;
    if (!e.ctrlKey && !e.altKey && !e.metaKey && e.key.toLowerCase() === (settings.get().voiceKey || 'f')) {
      e.preventDefault();
      ai.toggleVoice();
    }
  });

  function bootDomUi() {
    ensureGlobalUi();
    if (auth.get()) {
      ai.loadConfig().catch(() => {});
      ai.loadChat().catch(() => {});
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bootDomUi);
  else bootDomUi();

  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register(getRootPrefix() + 'sw.js').catch(() => {});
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
    ui,
    geo,
    weather,
    ai
  });
})(window);
