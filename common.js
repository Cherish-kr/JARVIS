/**
 * Jarvis - Common Core Module (common.js v1.1.1)
 * 위치: 레포 최상단 /common.js
 * 원칙: 하위 호환 유지, 전역 충돌 방지(window.Jarvis 단일 네임스페이스)
 * 주의: 맨 앞/뒤에 <script> 태그 없이 순수 JS만 저장할 것
 */
(function (global) {
  'use strict';

  const COOKIE_NAME = 'jarvis_auth_v1';
  const COOKIE_DAYS = 30;
  const TIMER_STORAGE_KEY = 'jarvis_timer_state_v1';
  const TRASH_TTL_MS = 48 * 60 * 60 * 1000; // 2일 (48시간)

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
   * 2. 쿠키 기반 로그인 인증 (토큰 + 아이디/레포)
   * ========================================================= */
  const auth = {
    get() {
      const cookies = document.cookie ? document.cookie.split('; ') : [];
      for (const part of cookies) {
        const idx = part.indexOf('=');
        if (idx === -1) continue;
        const name = part.slice(0, idx);
        if (name === COOKIE_NAME) {
          try {
            const raw = decodeURIComponent(part.slice(idx + 1));
            const parsed = JSON.parse(raw);
            if (parsed && parsed.token && parsed.repo) {
              return { token: parsed.token, repo: parsed.repo };
            }
          } catch (_) {
            return null;
          }
        }
      }
      return null;
    },

    set(token, repo) {
      const ct = cleanToken(token);
      const cr = cleanRepo(repo);
      const payload = encodeURIComponent(JSON.stringify({ token: ct, repo: cr }));
      const expires = new Date(Date.now() + COOKIE_DAYS * 86400 * 1000).toUTCString();
      const secureFlag = location.protocol === 'https:' ? '; Secure' : '';
      document.cookie = `${COOKIE_NAME}=${payload}; expires=${expires}; path=/; SameSite=Lax${secureFlag}`;
    },

    clear() {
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
   * 3. GitHub REST API 통신 (비공개 레포 파일 CRUD)
   * ========================================================= */
  function encodePath(path) {
    return String(path || '')
      .replace(/^\/+/, '')
      .split('/')
      .map(encodeURIComponent)
      .join('/');
  }

  async function ghRequest(endpoint, options = {}) {
    const creds = auth.get();
    if (!creds) throw new Error('로그인이 필요합니다.');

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

    if (res.status === 404) return { status: 404, data: null };
    const data = await res.json().catch(() => null);
    if (!res.ok) {
      throw new Error((data && data.message) || `GitHub API 오류 (${res.status})`);
    }
    return { status: res.status, data };
  }

  const gh = {
    async listDir(dirPath) {
      const { status, data } = await ghRequest(dirPath);
      if (status === 404 || !Array.isArray(data)) return [];
      return data.map((item) => ({
        name: item.name,
        path: item.path,
        sha: item.sha,
        size: item.size,
        type: item.type
      }));
    },

    async getFile(filePath) {
      const { status, data } = await ghRequest(filePath);
      if (status === 404 || !data || Array.isArray(data)) return null;
      return {
        name: data.name,
        path: data.path,
        sha: data.sha,
        content: base64ToUtf8(data.content || '')
      };
    },

    async putFile(filePath, content, message = 'Jarvis update', sha = null) {
      let targetSha = sha;
      if (!targetSha) {
        const existing = await gh.getFile(filePath);
        if (existing) targetSha = existing.sha;
      }
      const body = {
        message,
        content: utf8ToBase64(content)
      };
      if (targetSha) body.sha = targetSha;

      const { data } = await ghRequest(filePath, { method: 'PUT', body });
      return {
        path: data.content.path,
        sha: data.content.sha
      };
    },

    async deleteFile(filePath, message = 'Jarvis delete', sha = null) {
      let targetSha = sha;
      if (!targetSha) {
        const existing = await gh.getFile(filePath);
        if (!existing) return false;
        targetSha = existing.sha;
      }
      await ghRequest(filePath, {
        method: 'DELETE',
        body: { message, sha: targetSha }
      });
      return true;
    },

    async getJson(filePath, defaultValue = null) {
      const file = await gh.getFile(filePath);
      if (!file) return { data: defaultValue, sha: null };
      try {
        return { data: JSON.parse(file.content), sha: file.sha };
      } catch (_) {
        return { data: defaultValue, sha: file.sha };
      }
    },

    async putJson(filePath, obj, message = 'Jarvis JSON update', sha = null) {
      const text = JSON.stringify(obj, null, 2);
      return gh.putFile(filePath, text, message, sha);
    }
  };

  /* =========================================================
   * 4. 2일(48시간) 보관 휴지통 시스템
   * ========================================================= */
  const trash = {
    TTL_MS: TRASH_TTL_MS,

    async load(trashPath = 'trash.json') {
      const { data, sha } = await gh.getJson(trashPath, []);
      const list = Array.isArray(data) ? data : [];
      const now = Date.now();
      const valid = list.filter((item) => item && (now - (item.deletedAt || 0)) < TRASH_TTL_MS);

      if (valid.length !== list.length && sha) {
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
   * 5. AES-GCM 암호화 / 복호화 (Web Crypto API - /secret 전용)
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
      {
        name: 'PBKDF2',
        salt: saltBytes,
        iterations: 100000,
        hash: 'SHA-256'
      },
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

  /* =========================================================
   * 6. 페이지 간 공유되는 상단 미니 타이머 상태
   * ========================================================= */
  const timer = {
    getState() {
      try {
        const raw = localStorage.getItem(TIMER_STORAGE_KEY);
        return raw ? JSON.parse(raw) : { running: false, endTime: 0, remainingMs: 0, label: '' };
      } catch (_) {
        return { running: false, endTime: 0, remainingMs: 0, label: '' };
      }
    },

    setState(state) {
      try {
        localStorage.setItem(TIMER_STORAGE_KEY, JSON.stringify(state));
      } catch (_) {}
    },

    getRemainingMs() {
      const st = timer.getState();
      if (st.running) {
        return Math.max(0, st.endTime - Date.now());
      }
      return Math.max(0, st.remainingMs || 0);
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
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        const ctx = new AudioCtx();
        const now = ctx.currentTime;
        [880, 1100, 1320].forEach((freq, i) => {
          const osc = ctx.createOscillator();
          const gain = ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(freq, now + i * 0.14);
          gain.gain.setValueAtTime(0.12, now + i * 0.14);
          gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.14 + 0.13);
          osc.connect(gain);
          gain.connect(ctx.destination);
          osc.start(now + i * 0.14);
          osc.stop(now + i * 0.14 + 0.14);
        });
      } catch (_) {}
    }
  };

  /* =========================================================
   * 7. Undo / Redo 히스토리 스택 생성기
   * ========================================================= */
  function createHistory(limit = 60) {
    let stack = [];
    let index = -1;

    return {
      reset(initialValue) {
        stack = [initialValue];
        index = 0;
      },
      push(value) {
        if (index >= 0 && stack[index] === value) return;
        stack = stack.slice(0, index + 1);
        stack.push(value);
        if (stack.length > limit) {
          stack.shift();
        } else {
          index++;
        }
      },
      undo() {
        if (index <= 0) return null;
        index--;
        return stack[index];
      },
      redo() {
        if (index >= stack.length - 1) return null;
        index++;
        return stack[index];
      },
      canUndo() {
        return index > 0;
      },
      canRedo() {
        return index < stack.length - 1;
      }
    };
  }

  /* =========================================================
   * 8. 공통 UI 헬퍼 (토스트 알림, 이스케이프, 날짜 포맷)
   * ========================================================= */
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
          position: 'fixed',
          bottom: '20px',
          right: '20px',
          zIndex: '99999',
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          pointerEvents: 'none'
        });
        document.body.appendChild(box);
      }

      const colors = {
        info: { bg: '#051a22', border: '#00f0ff', text: '#d8fbff' },
        success: { bg: '#062119', border: '#00ff9d', text: '#d9ffef' },
        warn: { bg: '#261b05', border: '#ffb800', text: '#fff2cc' },
        error: { bg: '#290910', border: '#ff2a4b', text: '#ffdbe1' }
      };
      const c = colors[type] || colors.info;

      const el = document.createElement('div');
      el.textContent = message;
      Object.assign(el.style, {
        background: c.bg,
        color: c.text,
        border: `1px solid ${c.border}`,
        borderRadius: '10px',
        padding: '10px 16px',
        fontSize: '13px',
        fontWeight: '500',
        boxShadow: '0 8px 24px rgba(0,0,0,0.5)',
        fontFamily: 'system-ui, -apple-system, sans-serif',
        transition: 'opacity 0.25s ease, transform 0.25s ease',
        opacity: '0',
        transform: 'translateY(8px)'
      });

      box.appendChild(el);
      requestAnimationFrame(() => {
        el.style.opacity = '1';
        el.style.transform = 'translateY(0)';
      });

      setTimeout(() => {
        el.style.opacity = '0';
        el.style.transform = 'translateY(8px)';
        setTimeout(() => el.remove(), 260);
      }, duration);
    }
  };

  /* =========================================================
   * 9. 외부 공개 API
   * ========================================================= */
  global.Jarvis = Object.freeze({
    version: '1.1.1',
    auth,
    gh,
    trash,
    crypto: cryptoHelper,
    timer,
    createHistory,
    ui
  });
})(window);
