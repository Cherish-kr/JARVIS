<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>J.A.R.V.I.S. // Personal HUD</title>
  <script>
    window.__jarvisBootErrors = [];
    window.addEventListener('error', function (e) {
      if (e && e.target && e.target.tagName === 'SCRIPT') {
        window.__jarvisBootErrors.push('스크립트 로드 실패: ' + (e.target.src || '알 수 없음'));
      } else if (e) {
        var file = e.filename ? e.filename.split('/').pop() : '';
        var loc = file ? ' (' + file + ':' + (e.lineno || 0) + ')' : '';
        window.__jarvisBootErrors.push((e.message || '실행 오류') + loc);
      }
    }, true);
    window.addEventListener('unhandledrejection', function (e) {
      var reason = e && e.reason ? (e.reason.message || String(e.reason)) : '비동기 오류';
      window.__jarvisBootErrors.push(reason);
    });
  </script>
  <script src="./common.js?v=3"></script>
  <style>
    :root {
      --bg-deep: #020a0d;
      --bg-panel: rgba(5, 22, 30, 0.84);
      --bg-panel-solid: #05161e;
      --bg-input: rgba(2, 12, 18, 0.9);
      --cyan: #00f0ff;
      --cyan-mid: #00b8cc;
      --cyan-dim: rgba(0, 240, 255, 0.22);
      --cyan-glow: rgba(0, 240, 255, 0.45);
      --red: #ff2a4b;
      --red-dim: rgba(255, 42, 75, 0.22);
      --amber: #ffb800;
      --green: #00ff9d;
      --text: #d8fbff;
      --text-dim: #6cb4c0;
      --font-sans: 'Pretendard', system-ui, -apple-system, 'Segoe UI', sans-serif;
      --font-mono: 'JetBrains Mono', 'Consolas', monospace;
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }

    body {
      min-height: 100vh;
      background-color: var(--bg-deep);
      background-image:
        radial-gradient(circle at 50% 25%, rgba(0, 240, 255, 0.11), transparent 55%),
        linear-gradient(rgba(0, 240, 255, 0.035) 1px, transparent 1px),
        linear-gradient(90deg, rgba(0, 240, 255, 0.035) 1px, transparent 1px);
      background-size: 100% 100%, 36px 36px, 36px 36px;
      color: var(--text);
      font-family: var(--font-sans);
      line-height: 1.5;
      overflow-x: hidden;
    }

    ::-webkit-scrollbar { width: 7px; height: 7px; }
    ::-webkit-scrollbar-track { background: #031016; }
    ::-webkit-scrollbar-thumb { background: rgba(0, 240, 255, 0.3); border-radius: 4px; }
    ::-webkit-scrollbar-thumb:hover { background: var(--cyan); }

    /* 공통 HUD 버튼 */
    .hud-btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      padding: 8px 14px;
      background: rgba(0, 240, 255, 0.08);
      border: 1px solid var(--cyan-dim);
      border-radius: 8px;
      color: var(--cyan);
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      text-decoration: none;
      transition: all 0.18s ease;
      white-space: nowrap;
    }
    .hud-btn:hover:not(:disabled) {
      background: rgba(0, 240, 255, 0.18);
      border-color: var(--cyan);
      box-shadow: 0 0 14px rgba(0, 240, 255, 0.35);
      transform: translateY(-1px);
    }
    .hud-btn:disabled { opacity: 0.35; cursor: not-allowed; }
    .hud-btn.primary {
      background: rgba(0, 240, 255, 0.22);
      border-color: var(--cyan);
      color: #ffffff;
      box-shadow: 0 0 12px rgba(0, 240, 255, 0.25);
    }
    .hud-btn.danger {
      color: var(--red);
      border-color: var(--red-dim);
      background: rgba(255, 42, 75, 0.08);
    }
    .hud-btn.danger:hover:not(:disabled) {
      background: rgba(255, 42, 75, 0.2);
      border-color: var(--red);
      box-shadow: 0 0 14px rgba(255, 42, 75, 0.35);
    }
    .hud-btn.sm { padding: 5px 10px; font-size: 12px; border-radius: 6px; }
    .hud-btn.icon-only { padding: 6px 9px; }

    /* 입력창 */
    .hud-input, .hud-select {
      width: 100%;
      background: var(--bg-input);
      border: 1px solid var(--cyan-dim);
      border-radius: 7px;
      color: var(--text);
      padding: 8px 11px;
      font-size: 13px;
      font-family: inherit;
      outline: none;
      transition: border-color 0.18s, box-shadow 0.18s;
    }
    .hud-input:focus, .hud-select:focus {
      border-color: var(--cyan);
      box-shadow: 0 0 10px rgba(0, 240, 255, 0.25);
    }

    /* HUD 패널 카드 */
    .hud-card {
      position: relative;
      background: var(--bg-panel);
      border: 1px solid var(--cyan-dim);
      border-radius: 12px;
      padding: 18px;
      backdrop-filter: blur(8px);
      box-shadow: inset 0 0 24px rgba(0, 240, 255, 0.04), 0 8px 30px rgba(0, 0, 0, 0.55);
    }
    .hud-card::before, .hud-card::after {
      content: '';
      position: absolute;
      width: 14px;
      height: 14px;
      pointer-events: none;
    }
    .hud-card::before {
      top: -1px; left: -1px;
      border-top: 2px solid var(--cyan);
      border-left: 2px solid var(--cyan);
      border-radius: 12px 0 0 0;
    }
    .hud-card::after {
      bottom: -1px; right: -1px;
      border-bottom: 2px solid var(--cyan);
      border-right: 2px solid var(--cyan);
      border-radius: 0 0 12px 0;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 1px solid rgba(0, 240, 255, 0.16);
    }
    .card-title {
      display: flex;
      align-items: center;
      gap: 8px;
      font-size: 15px;
      font-weight: 700;
      color: var(--cyan);
      letter-spacing: 0.5px;
      text-shadow: 0 0 10px rgba(0, 240, 255, 0.4);
    }
    .card-actions { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }

    /* ================= 로그인 오버레이 ================= */
    #login-view {
      min-height: 100vh;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }
    .login-box {
      width: 100%;
      max-width: 440px;
      text-align: center;
    }
    .arc-reactor {
      width: 92px;
      height: 92px;
      margin: 0 auto 18px;
      border-radius: 50%;
      border: 3px solid var(--cyan);
      box-shadow: 0 0 28px var(--cyan-glow), inset 0 0 22px var(--cyan-glow);
      display: flex;
      align-items: center;
      justify-content: center;
      position: relative;
      animation: pulseRing 3s infinite ease-in-out;
    }
    .arc-reactor::before {
      content: '';
      width: 58px;
      height: 58px;
      border-radius: 50%;
      border: 2px dashed rgba(0, 240, 255, 0.7);
      animation: spinSlow 14s linear infinite;
    }
    .arc-reactor::after {
      content: '';
      position: absolute;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: radial-gradient(circle, #ffffff 10%, var(--cyan) 65%, transparent 100%);
      box-shadow: 0 0 18px var(--cyan);
    }
    @keyframes spinSlow { to { transform: rotate(360deg); } }
    @keyframes pulseRing {
      0%, 100% { box-shadow: 0 0 22px var(--cyan-glow), inset 0 0 16px var(--cyan-glow); }
      50% { box-shadow: 0 0 38px rgba(0, 240, 255, 0.75), inset 0 0 26px rgba(0, 240, 255, 0.65); }
    }
    .login-title {
      font-family: var(--font-mono);
      font-size: 24px;
      letter-spacing: 5px;
      color: var(--cyan);
      text-shadow: 0 0 14px var(--cyan-glow);
      margin-bottom: 6px;
    }
    .login-sub { font-size: 13px; color: var(--text-dim); margin-bottom: 22px; }
    .form-group { text-align: left; margin-bottom: 14px; }
    .form-group label {
      display: block;
      font-size: 12px;
      color: var(--cyan-mid);
      margin-bottom: 6px;
      font-weight: 600;
    }
    #login-error {
      color: var(--red);
      font-size: 12px;
      margin-top: 10px;
      min-height: 18px;
      word-break: break-word;
      white-space: pre-wrap;
    }

    /* ================= 메인 대시보드 ================= */
    #app-view { display: none; padding-bottom: 40px; }

    .topbar {
      position: sticky;
      top: 0;
      z-index: 100;
      display: flex;
      align-items: center;
      justify-content: space-between;
      flex-wrap: wrap;
      gap: 10px;
      padding: 12px 20px;
      background: rgba(2, 12, 18, 0.9);
      border-bottom: 1px solid var(--cyan-dim);
      backdrop-filter: blur(10px);
      box-shadow: 0 4px 20px rgba(0, 0, 0, 0.6);
    }
    .brand {
      display: flex;
      align-items: center;
      gap: 10px;
      font-family: var(--font-mono);
      font-size: 18px;
      font-weight: 800;
      letter-spacing: 3px;
      color: var(--cyan);
      text-shadow: 0 0 12px var(--cyan-glow);
    }
    .brand-dot {
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: var(--cyan);
      box-shadow: 0 0 10px var(--cyan);
    }
    .top-center {
      display: flex;
      align-items: center;
      gap: 12px;
      font-family: var(--font-mono);
      font-size: 13px;
      color: var(--text-dim);
    }
    .mini-timer-pill {
      display: none;
      align-items: center;
      gap: 6px;
      padding: 4px 11px;
      border-radius: 20px;
      background: rgba(0, 240, 255, 0.14);
      border: 1px solid var(--cyan);
      color: #fff;
      font-weight: 700;
      box-shadow: 0 0 10px rgba(0, 240, 255, 0.35);
    }
    .mini-timer-pill.active { display: inline-flex; }
    .top-actions { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }

    .container {
      max-width: 1380px;
      margin: 20px auto 0;
      padding: 0 18px;
    }

    /* 앱 런처 타일 바 */
    .launcher-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
      gap: 14px;
      margin-bottom: 20px;
    }
    .launcher-tile {
      display: flex;
      align-items: center;
      gap: 14px;
      padding: 15px 18px;
      background: linear-gradient(135deg, rgba(0, 240, 255, 0.1), rgba(4, 20, 28, 0.88));
      border: 1px solid var(--cyan-dim);
      border-radius: 12px;
      color: var(--text);
      text-decoration: none;
      transition: all 0.2s ease;
    }
    .launcher-tile:hover {
      border-color: var(--cyan);
      box-shadow: 0 0 20px rgba(0, 240, 255, 0.3);
      transform: translateY(-2px);
    }
    .launcher-icon {
      width: 44px;
      height: 44px;
      border-radius: 10px;
      background: rgba(0, 240, 255, 0.12);
      border: 1px solid rgba(0, 240, 255, 0.4);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 20px;
      flex-shrink: 0;
      box-shadow: inset 0 0 10px rgba(0, 240, 255, 0.2);
    }
    .launcher-info strong {
      display: block;
      font-size: 14px;
      color: var(--cyan);
      margin-bottom: 2px;
    }
    .launcher-info span {
      font-size: 12px;
      color: var(--text-dim);
    }

    /* 위젯 그리드 */
    .widgets-grid {
      display: grid;
      grid-template-columns: repeat(12, 1fr);
      gap: 18px;
    }
    .col-7 { grid-column: span 7; }
    .col-5 { grid-column: span 5; }
    @media (max-width: 980px) {
      .col-7, .col-5 { grid-column: span 12; }
    }

    .tab-bar { display: flex; gap: 6px; flex-wrap: wrap; }
    .tab-btn {
      padding: 6px 12px;
      font-size: 12px;
      font-weight: 600;
      border-radius: 6px;
      border: 1px solid var(--cyan-dim);
      background: rgba(0, 240, 255, 0.04);
      color: var(--text-dim);
      cursor: pointer;
    }
    .tab-btn.active {
      background: rgba(0, 240, 255, 0.2);
      border-color: var(--cyan);
      color: #fff;
      box-shadow: 0 0 10px rgba(0, 240, 255, 0.25);
    }
    .inline-add { display: flex; gap: 8px; margin-bottom: 12px; }

    /* ================= D-Day 카운터 ================= */
    .dday-list {
      display: flex;
      flex-direction: column;
      gap: 9px;
      max-height: 295px;
      overflow-y: auto;
      padding-right: 4px;
    }
    .dday-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      background: rgba(0, 240, 255, 0.05);
      border: 1px solid rgba(0, 240, 255, 0.18);
      border-radius: 9px;
    }
    .dday-item.pinned {
      border-color: var(--cyan);
      background: rgba(0, 240, 255, 0.13);
      box-shadow: 0 0 12px rgba(0, 240, 255, 0.2);
    }
    .dday-badge {
      font-family: var(--font-mono);
      font-size: 16px;
      font-weight: 800;
      color: var(--cyan);
      min-width: 72px;
      text-shadow: 0 0 8px var(--cyan-glow);
    }
    .dday-badge.today { color: var(--red); text-shadow: 0 0 10px rgba(255, 42, 75, 0.6); }
    .dday-meta { flex: 1; }
    .dday-meta strong { display: block; font-size: 13px; }
    .dday-meta span { font-size: 11px; color: var(--text-dim); font-family: var(--font-mono); }

    /* ================= HUD 타이머 & 스톱워치 ================= */
    .clock-center {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 14px;
    }
    .hud-ring-wrap {
      position: relative;
      width: 176px;
      height: 176px;
      display: flex;
      align-items: center;
      justify-content: center;
    }
    .hud-ring-wrap svg {
      position: absolute;
      inset: 0;
      transform: rotate(-90deg);
    }
    .ring-bg { fill: none; stroke: rgba(0, 240, 255, 0.12); stroke-width: 9; }
    .ring-fg {
      fill: none;
      stroke: var(--cyan);
      stroke-width: 9;
      stroke-linecap: round;
      filter: drop-shadow(0 0 6px var(--cyan));
      transition: stroke-dashoffset 0.25s linear;
    }
    .clock-readout {
      font-family: var(--font-mono);
      font-size: 28px;
      font-weight: 800;
      color: #fff;
      text-shadow: 0 0 12px var(--cyan-glow);
      z-index: 1;
    }
    .preset-row { display: flex; gap: 6px; flex-wrap: wrap; justify-content: center; }
    .custom-time-row { display: flex; align-items: center; gap: 6px; justify-content: center; }
    .custom-time-row input { width: 62px; text-align: center; font-family: var(--font-mono); }
    .lap-list {
      width: 100%;
      max-height: 130px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 5px;
      font-family: var(--font-mono);
      font-size: 12px;
    }
    .lap-item {
      display: flex;
      justify-content: space-between;
      padding: 5px 10px;
      background: rgba(0, 240, 255, 0.05);
      border-radius: 6px;
    }

    /* ================= 랜덤 돌림판 ================= */
    .roulette-layout {
      display: grid;
      grid-template-columns: 230px 1fr;
      gap: 16px;
      align-items: start;
    }
    @media (max-width: 640px) {
      .roulette-layout { grid-template-columns: 1fr; }
    }
    .wheel-stage {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 10px;
    }
    .wheel-pointer {
      width: 0; height: 0;
      border-left: 10px solid transparent;
      border-right: 10px solid transparent;
      border-top: 18px solid var(--red);
      filter: drop-shadow(0 0 8px var(--red));
      margin-bottom: -12px;
      z-index: 2;
    }
    #wheel-canvas {
      border-radius: 50%;
      box-shadow: 0 0 22px rgba(0, 240, 255, 0.28);
      border: 2px solid var(--cyan);
    }
    .wheel-result {
      font-size: 14px;
      font-weight: 700;
      color: var(--cyan);
      min-height: 22px;
      text-align: center;
    }
    .wheel-items {
      display: flex;
      flex-direction: column;
      gap: 6px;
      max-height: 210px;
      overflow-y: auto;
      margin-bottom: 10px;
      padding-right: 4px;
    }
    .wheel-row {
      display: grid;
      grid-template-columns: 1fr 72px 32px;
      gap: 6px;
      align-items: center;
    }
    .sum-indicator {
      font-family: var(--font-mono);
      font-size: 12px;
      padding: 4px 8px;
      border-radius: 6px;
      background: rgba(0, 240, 255, 0.08);
      border: 1px solid var(--cyan-dim);
    }
    .sum-indicator.invalid {
      color: var(--red);
      border-color: var(--red);
      background: var(--red-dim);
    }
    .wheel-history {
      margin-top: 8px;
      font-size: 12px;
      color: var(--text-dim);
      font-family: var(--font-mono);
      max-height: 62px;
      overflow-y: auto;
    }

    /* ================= 이미지 -> 아스키 아트 ================= */
    .drop-zone {
      border: 2px dashed var(--cyan-dim);
      border-radius: 10px;
      padding: 16px;
      text-align: center;
      cursor: pointer;
      color: var(--text-dim);
      font-size: 13px;
      transition: all 0.2s;
      margin-bottom: 10px;
    }
    .drop-zone:hover, .drop-zone.dragover {
      border-color: var(--cyan);
      background: rgba(0, 240, 255, 0.08);
      color: var(--cyan);
    }
    .ascii-controls {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 10px;
      margin-bottom: 10px;
      font-size: 12px;
      color: var(--text-dim);
    }
    .ascii-output {
      width: 100%;
      min-height: 190px;
      max-height: 260px;
      overflow: auto;
      background: #010608;
      border: 1px solid var(--cyan-dim);
      border-radius: 8px;
      padding: 10px;
      font-family: 'Courier New', monospace;
      font-size: 8px;
      line-height: 1.05;
      color: var(--cyan);
      white-space: pre;
    }

    /* ================= 모달 (휴지통 / 설명서) ================= */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      background: rgba(0, 6, 10, 0.78);
      backdrop-filter: blur(5px);
      display: none;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }
    .modal-backdrop.open { display: flex; }
    .modal-box {
      width: 100%;
      max-width: 640px;
      max-height: 85vh;
      display: flex;
      flex-direction: column;
    }
    .modal-body {
      overflow-y: auto;
      padding-right: 4px;
      font-size: 13px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .trash-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 10px;
      padding: 10px 12px;
      background: rgba(255, 42, 75, 0.06);
      border: 1px solid var(--red-dim);
      border-radius: 8px;
    }
    .guide-section {
      padding: 11px 13px;
      background: rgba(0, 240, 255, 0.05);
      border: 1px solid rgba(0, 240, 255, 0.16);
      border-radius: 8px;
    }
    .guide-section h4 { color: var(--cyan); font-size: 14px; margin-bottom: 5px; }
    .guide-section ul { padding-left: 18px; color: var(--text); }
    .guide-section li { margin-bottom: 3px; }
    .empty-msg { text-align: center; color: var(--text-dim); font-size: 13px; padding: 20px 10px; }
  </style>
</head>
<body>

  <!-- ===================== 로그인 화면 ===================== -->
  <div id="login-view">
    <div class="hud-card login-box">
      <div class="arc-reactor"></div>
      <div class="login-title">J.A.R.V.I.S.</div>
      <p class="login-sub">GitHub 비공개 레포지토리 토큰으로 시스템에 접속합니다.</p>
      <div class="form-group">
        <label for="input-repo">비공개 레포지토리 (아이디/레포명)</label>
        <input id="input-repo" class="hud-input" type="text" placeholder="예: cherish-kr/my-private-vault" autocomplete="username" />
      </div>
      <div class="form-group">
        <label for="input-token">GitHub Personal Access Token (PAT)</label>
        <input id="input-token" class="hud-input" type="password" placeholder="ghp_xxxxxxxxxxxxxxxxxxxx" autocomplete="current-password" />
      </div>
      <button id="btn-login" type="button" class="hud-btn primary" style="width:100%; padding:11px;">시스템 접속</button>
      <div id="login-error"></div>
    </div>
  </div>

  <!-- ===================== 메인 대시보드 ===================== -->
  <div id="app-view">
    <header class="topbar">
      <div class="brand">
        <span class="brand-dot"></span>
        <span>J.A.R.V.I.S.</span>
      </div>
      <div class="top-center">
        <span id="hud-clock">--:--:--</span>
        <span id="mini-timer-pill" class="mini-timer-pill">⏱ <span id="mini-timer-text">00:00</span></span>
      </div>
      <div class="top-actions">
        <a href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" class="hud-btn sm">✨ Gemini ↗</a>
        <button id="btn-open-trash" type="button" class="hud-btn sm danger">🗑 휴지통 <span id="trash-count">(0)</span></button>
        <button id="btn-open-guide" type="button" class="hud-btn sm">? 설명서</button>
        <button id="btn-sync" type="button" class="hud-btn sm primary">↻ 새로고침</button>
        <button id="btn-logout" type="button" class="hud-btn sm">로그아웃</button>
      </div>
    </header>

    <main class="container">
      <!-- 앱 런처 -->
      <section class="launcher-grid">
        <a href="./todo/" class="launcher-tile">
          <div class="launcher-icon">📋</div>
          <div class="launcher-info">
            <strong>할 일 & 달력</strong>
            <span>일/주/월 자동 루틴 · 달력 일정 관리</span>
          </div>
        </a>
        <a href="./memo/" class="launcher-tile">
          <div class="launcher-icon">📝</div>
          <div class="launcher-info">
            <strong>메모장 & 시청기록</strong>
            <span>TXT 메모 · 어디까지 봤는지 기록</span>
          </div>
        </a>
        <a href="./sandbox/" class="launcher-tile">
          <div class="launcher-icon">💻</div>
          <div class="launcher-info">
            <strong>HTML 실행기</strong>
            <span>코드 저장 · 실시간 미리보기</span>
          </div>
        </a>
        <a href="./secret/" class="launcher-tile">
          <div class="launcher-icon">🔒</div>
          <div class="launcher-info">
            <strong>메모장2</strong>
            <span>암호 잠금 개인 문서</span>
          </div>
        </a>
        <a href="https://gemini.google.com/" target="_blank" rel="noopener noreferrer" class="launcher-tile">
          <div class="launcher-icon">✨</div>
          <div class="launcher-info">
            <strong>Gemini 바로가기</strong>
            <span>새 탭으로 AI 어시스턴트 열기</span>
          </div>
        </a>
      </section>

      <!-- 위젯 그리드 (2x2 대칭 구성) -->
      <section class="widgets-grid">

        <!-- 1. D-Day 카운터 -->
        <article class="hud-card col-5">
          <div class="card-header">
            <div class="card-title">📅 D-Day 카운터</div>
            <div class="card-actions">
              <button id="dday-undo" type="button" class="hud-btn sm icon-only" title="되돌리기">↶</button>
              <button id="dday-redo" type="button" class="hud-btn sm icon-only" title="다시실행">↷</button>
              <button id="dday-save-btn" type="button" class="hud-btn sm primary">저장</button>
            </div>
          </div>
          <div class="inline-add">
            <input id="dday-title" class="hud-input" type="text" placeholder="일정 제목" />
            <input id="dday-date" class="hud-input" type="date" style="max-width:142px;" />
            <button id="dday-add-btn" type="button" class="hud-btn primary">+ 추가</button>
          </div>
          <div id="dday-list" class="dday-list"></div>
        </article>

        <!-- 2. 랜덤 돌림판 -->
        <article class="hud-card col-7">
          <div class="card-header">
            <div class="card-title">🎯 랜덤 돌림판 (100분율)</div>
            <div class="card-actions">
              <span id="wheel-sum" class="sum-indicator">합계: 100%</span>
              <button id="wheel-equal-btn" type="button" class="hud-btn sm">균등 분배</button>
              <button id="wheel-add-btn" type="button" class="hud-btn sm primary">+ 항목</button>
            </div>
          </div>
          <div class="roulette-layout">
            <div class="wheel-stage">
              <div class="wheel-pointer"></div>
              <canvas id="wheel-canvas" width="216" height="216"></canvas>
              <button id="wheel-spin-btn" type="button" class="hud-btn primary" style="width:100%;">돌리기 (SPIN)</button>
              <div id="wheel-result" class="wheel-result">준비됨</div>
            </div>
            <div>
              <div id="wheel-items" class="wheel-items"></div>
              <label style="display:inline-flex; align-items:center; gap:6px; font-size:12px; color:var(--text-dim); cursor:pointer;">
                <input id="wheel-exclude" type="checkbox" style="accent-color:var(--cyan);" />
                당첨된 항목 자동 제외 (중복 방지)
              </label>
              <div id="wheel-history" class="wheel-history"></div>
            </div>
          </div>
        </article>

        <!-- 3. 타이머 & 스톱워치 -->
        <article class="hud-card col-5">
          <div class="card-header">
            <div class="card-title">⏱ 타이머 & 스톱워치</div>
            <div class="tab-bar">
              <button type="button" class="tab-btn active" data-clock-tab="timer">타이머</button>
              <button type="button" class="tab-btn" data-clock-tab="stopwatch">스톱워치</button>
            </div>
          </div>

          <div id="clock-tab-timer" class="clock-center">
            <div class="hud-ring-wrap">
              <svg viewBox="0 0 180 180">
                <circle class="ring-bg" cx="90" cy="90" r="78"></circle>
                <circle id="timer-ring" class="ring-fg" cx="90" cy="90" r="78" stroke-dasharray="490" stroke-dashoffset="0"></circle>
              </svg>
              <div id="timer-display" class="clock-readout">25:00</div>
            </div>
            <div class="preset-row">
              <button type="button" class="hud-btn sm" data-preset="300">5분</button>
              <button type="button" class="hud-btn sm" data-preset="900">15분</button>
              <button type="button" class="hud-btn sm" data-preset="1500">25분</button>
              <button type="button" class="hud-btn sm" data-preset="3000">50분</button>
            </div>
            <div class="custom-time-row">
              <input id="t-hour" class="hud-input" type="number" min="0" max="99" value="0" /><span>시</span>
              <input id="t-min" class="hud-input" type="number" min="0" max="59" value="25" /><span>분</span>
              <input id="t-sec" class="hud-input" type="number" min="0" max="59" value="0" /><span>초</span>
              <button id="t-apply" type="button" class="hud-btn sm">적용</button>
            </div>
            <div class="card-actions">
              <button id="t-start" type="button" class="hud-btn primary">시작</button>
              <button id="t-pause" type="button" class="hud-btn">일시정지</button>
              <button id="t-reset" type="button" class="hud-btn danger">초기화</button>
            </div>
          </div>

          <div id="clock-tab-stopwatch" class="clock-center" style="display:none;">
            <div class="hud-ring-wrap">
              <svg viewBox="0 0 180 180">
                <circle class="ring-bg" cx="90" cy="90" r="78"></circle>
                <circle id="sw-ring" class="ring-fg" cx="90" cy="90" r="78" stroke-dasharray="490" stroke-dashoffset="490"></circle>
              </svg>
              <div id="sw-display" class="clock-readout" style="font-size:24px;">00:00.00</div>
            </div>
            <div class="card-actions">
              <button id="sw-start" type="button" class="hud-btn primary">시작</button>
              <button id="sw-lap" type="button" class="hud-btn">랩 기록</button>
              <button id="sw-reset" type="button" class="hud-btn danger">초기화</button>
            </div>
            <div id="sw-laps" class="lap-list"></div>
          </div>
        </article>

        <!-- 4. 이미지 -> 아스키 아트 (저장 안 함) -->
        <article class="hud-card col-7">
          <div class="card-header">
            <div class="card-title">🖼 이미지 → 아스키 아트 (로컬 · 저장 안 함)</div>
            <div class="card-actions">
              <button id="ascii-copy-btn" type="button" class="hud-btn sm primary">복사하기</button>
              <button id="ascii-clear-btn" type="button" class="hud-btn sm danger">지우기</button>
            </div>
          </div>
          <div id="ascii-drop" class="drop-zone">
            이미지를 여기에 드래그 앤 드롭하거나 클릭해서 선택하세요 (PNG, JPG, GIF, WEBP)
            <input id="ascii-file" type="file" accept="image/*" style="display:none;" />
          </div>
          <div class="ascii-controls">
            <label>가로 해상도: <strong id="ascii-width-val" style="color:var(--cyan);">90</strong>
              <input id="ascii-width" type="range" min="30" max="150" value="90" style="vertical-align:middle; accent-color:var(--cyan);" />
            </label>
            <label>문자셋:
              <select id="ascii-charset" class="hud-select" style="width:auto; display:inline-block; padding:4px 8px;">
                <option value="standard">기본 ASCII (@%#*+=-:. )</option>
                <option value="dense">고밀도 ($@B%8&WM#... )</option>
                <option value="blocks">블록 (█▓▒░ )</option>
              </select>
            </label>
            <label style="cursor:pointer;">
              <input id="ascii-invert" type="checkbox" style="accent-color:var(--cyan);" /> 밝기 반전
            </label>
          </div>
          <pre id="ascii-output" class="ascii-output">이미지를 선택하면 여기에 아스키 아트가 표시됩니다.</pre>
        </article>

      </section>
    </main>
  </div>

  <!-- ===================== 휴지통 모달 (2일 보관) ===================== -->
  <div id="trash-modal" class="modal-backdrop">
    <div class="hud-card modal-box">
      <div class="card-header">
        <div class="card-title" style="color:var(--red);">🗑 휴지통 (삭제 후 48시간 보관)</div>
        <div class="card-actions">
          <button id="trash-clear-all" type="button" class="hud-btn sm danger">모두 비우기</button>
          <button type="button" class="hud-btn sm" data-close-modal="trash-modal">닫기</button>
        </div>
      </div>
      <div id="trash-list" class="modal-body"></div>
    </div>
  </div>

  <!-- ===================== 통합 설명서 모달 (시크릿 제외) ===================== -->
  <div id="guide-modal" class="modal-backdrop">
    <div class="hud-card modal-box">
      <div class="card-header">
        <div class="card-title">📖 J.A.R.V.I.S. 사용 설명서</div>
        <button type="button" class="hud-btn sm" data-close-modal="guide-modal">닫기</button>
      </div>
      <div class="modal-body">
        <div class="guide-section">
          <h4>1. 로그인 및 동기화</h4>
          <ul>
            <li>최초 접속 시 <strong>비공개 레포지토리(아이디/레포명)</strong>와 <strong>GitHub 토큰(PAT)</strong>을 입력하면 쿠키에 저장되어 자동 로그인됩니다.</li>
            <li>다른 기기에서 수정한 내용을 불러오려면 상단의 <strong>[↻ 새로고침]</strong> 버튼을 누르세요.</li>
          </ul>
        </div>
        <div class="guide-section">
          <h4>2. 할 일 & 달력 (/todo)</h4>
          <ul>
            <li>달력에서 날짜별로 일정을 확인하고 단발성 할 일을 추가·수정·삭제할 수 있습니다.</li>
            <li><strong>자동 생성 루틴:</strong> 일간(매일), 주간(매주 월요일 기준), 월간(매월 1일 기준) 루틴을 설정해 두면 날짜가 바뀔 때 자동으로 할 일이 생성됩니다.</li>
          </ul>
        </div>
        <div class="guide-section">
          <h4>3. 메모장 & 시청·독서 기록 (/memo)</h4>
          <ul>
            <li>일반 TXT 메모를 생성·수정·삭제할 수 있으며, 기본 폴더인 <strong>[시청·독서 기록]</strong>에서 <code>[제목] [화] [시간]</code> 단위로 진행 상황을 관리할 수 있습니다.</li>
            <li>메모 본문에 <code><button:https://주소></code> 형식으로 입력하면 비주얼 링크 버튼으로 표시됩니다. <strong>더블클릭</strong>하면 링크로 이동하고, <strong>한 번 클릭</strong>하면 주소를 바로 수정할 수 있습니다.</li>
          </ul>
        </div>
        <div class="guide-section">
          <h4>4. HTML 실행기 (/sandbox)</h4>
          <ul>
            <li>HTML/CSS/JS 코드를 파일 단위로 저장하고, 미리보기 화면이나 새 탭에서 즉시 실행해 볼 수 있습니다.</li>
          </ul>
        </div>
        <div class="guide-section">
          <h4>5. 2일(48시간) 보관 휴지통 & 바탕화면 위젯</h4>
          <ul>
            <li>삭제한 파일과 항목은 바로 사라지지 않고 <strong>48시간 동안 휴지통</strong>에 보관되며 언제든 복구할 수 있습니다.</li>
            <li><strong>타이머</strong>는 다른 페이지(/todo, /memo, /sandbox)로 이동해도 상단 바에서 계속 유지됩니다.</li>
            <li><strong>랜덤 돌림판</strong>은 기본 1·2·3·4 동일 비율이며, 항목별 100분율(%)을 직접 조정할 수 있습니다.</li>
            <li><strong>이미지 → 아스키 아트</strong>는 브라우저 내에서만 처리되며 서버에 저장되지 않습니다.</li>
          </ul>
        </div>
      </div>
    </div>
  </div>

  <script>
    (function () {
      'use strict';

      let ddayData = [];
      let trashData = [];
      let ddayHistory = null;

      function setLoginError(msg) {
        const el = document.getElementById('login-error');
        if (el) el.textContent = msg || '';
      }

      function formatBootErrors() {
        const errs = Array.isArray(window.__jarvisBootErrors) ? window.__jarvisBootErrors : [];
        return errs.length ? errs.join('\n') : '';
      }

      function bindLoginEvents() {
        document.getElementById('btn-login').addEventListener('click', handleLogin);
        document.getElementById('input-repo').addEventListener('keydown', (e) => {
          if (e.key === 'Enter') handleLogin();
        });
        document.getElementById('input-token').addEventListener('keydown', (e) => {
          if (e.key === 'Enter') handleLogin();
        });
      }

      function init() {
        // 로그인 버튼부터 가장 먼저 연결 (다른 스크립트 오류가 무반응을 만들지 않도록)
        bindLoginEvents();

        if (typeof window.Jarvis === 'undefined') {
          const detail = formatBootErrors();
          setLoginError(
            'common.js가 정상 실행되지 않았습니다.\n' +
            (detail ? detail : '파일 경로, 브라우저 캐시, 또는 common.js 문법 오류를 확인해 주세요.')
          );
          return;
        }

        ddayHistory = Jarvis.createHistory(40);
        bindAppEvents();

        try { startHudClock(); } catch (err) { setLoginError('시계 오류: ' + err.message); }
        try { initRoulette(); } catch (err) { Jarvis.ui.toast('돌림판 오류: ' + err.message, 'error'); }
        try { initAsciiTool(); } catch (err) { Jarvis.ui.toast('아스키 도구 오류: ' + err.message, 'error'); }
        try { initClockWidget(); } catch (err) { Jarvis.ui.toast('타이머 오류: ' + err.message, 'error'); }

        let creds = null;
        try {
          creds = Jarvis.auth.get();
        } catch (err) {
          setLoginError('쿠키 확인 오류: ' + err.message);
        }

        if (creds) {
          showApp();
          syncAll();
        } else {
          document.getElementById('login-view').style.display = 'flex';
          document.getElementById('app-view').style.display = 'none';
          const bootDetail = formatBootErrors();
          if (bootDetail) setLoginError('초기 오류 감지:\n' + bootDetail);
        }
      }

      function showApp() {
        document.getElementById('login-view').style.display = 'none';
        document.getElementById('app-view').style.display = 'block';
      }

      function cleanRepoInput(raw) {
        return String(raw || '')
          .trim()
          .replace(/^https?:\/\/github\.com\//i, '')
          .replace(/^\/+|\/+$/g, '')
          .replace(/\.git$/i, '');
      }

      async function handleLogin() {
        if (typeof window.Jarvis === 'undefined') {
          const detail = formatBootErrors();
          setLoginError(
            'common.js가 정상 실행되지 않아 접속할 수 없습니다.\n' +
            (detail ? detail : 'common.js 문법 또는 캐시 문제일 수 있습니다.')
          );
          return;
        }

        const repo = cleanRepoInput(document.getElementById('input-repo').value);
        const token = String(document.getElementById('input-token').value || '').replace(/\s+/g, '');
        const btn = document.getElementById('btn-login');

        setLoginError('');
        if (!repo || !repo.includes('/') || !token) {
          setLoginError('레포지토리(아이디/레포명)와 GitHub 토큰을 모두 입력해 주세요.');
          return;
        }

        btn.disabled = true;
        btn.textContent = '연결 확인 중...';

        try {
          const res = await Jarvis.auth.verify(token, repo);
          if (!res || !res.ok) {
            setLoginError((res && res.error) || '로그인 검증에 실패했습니다.');
            return;
          }
          const finalRepo = res.cleanRepo || repo;
          Jarvis.auth.set(token, finalRepo);

          if (!Jarvis.auth.get()) {
            setLoginError('브라우저가 쿠키 저장을 차단했습니다. HTTPS 주소와 쿠키 허용 설정을 확인해 주세요.');
            return;
          }

          Jarvis.ui.toast('J.A.R.V.I.S. 연결 완료', 'success');
          showApp();
          syncAll();
        } catch (err) {
          setLoginError('로그인 실행 오류: ' + (err && err.message ? err.message : String(err)));
        } finally {
          btn.disabled = false;
          btn.textContent = '시스템 접속';
        }
      }

      function handleLogout() {
        if (!confirm('로그아웃하고 쿠키의 토큰 정보를 삭제할까요?')) return;
        Jarvis.auth.clear();
        location.reload();
      }

      async function syncAll() {
        const btn = document.getElementById('btn-sync');
        btn.disabled = true;
        btn.textContent = '동기화 중...';
        try {
          const [ddayRes, trashList] = await Promise.all([
            Jarvis.gh.getJson('dday.json', []),
            Jarvis.trash.load('trash.json')
          ]);

          ddayData = Array.isArray(ddayRes.data) ? ddayRes.data : [];
          trashData = Array.isArray(trashList) ? trashList : [];
          ddayHistory.reset(JSON.stringify(ddayData));

          renderDdays();
          renderTrashBadge();
          Jarvis.ui.toast('최신 데이터를 불러왔습니다.', 'success');
        } catch (err) {
          Jarvis.ui.toast('동기화 오류: ' + err.message, 'error');
        } finally {
          btn.disabled = false;
          btn.textContent = '↻ 새로고침';
        }
      }

      /* ================= D-Day 카운터 ================= */
      function calcDDay(dateStr) {
        const now = new Date();
        const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
        const parts = (dateStr || '').split('-').map(Number);
        if (parts.length !== 3) return { diff: 0, text: 'D-?' };
        const target = new Date(parts[0], parts[1] - 1, parts[2]);
        const diff = Math.round((target - today) / 86400000);
        if (diff === 0) return { diff, text: 'D-DAY', isToday: true };
        if (diff > 0) return { diff, text: `D-${diff}`, isToday: false };
        return { diff, text: `D+${Math.abs(diff)}`, isToday: false };
      }

      function updateUndoButtons() {
        if (!ddayHistory) return;
        document.getElementById('dday-undo').disabled = !ddayHistory.canUndo();
        document.getElementById('dday-redo').disabled = !ddayHistory.canRedo();
      }

      function pushDdayHistory() {
        if (!ddayHistory) return;
        ddayHistory.push(JSON.stringify(ddayData));
        updateUndoButtons();
      }

      function renderDdays() {
        const listEl = document.getElementById('dday-list');
        updateUndoButtons();
        if (!ddayData.length) {
          listEl.innerHTML = '<div class="empty-msg">등록된 D-Day가 없습니다.</div>';
          return;
        }
        const sorted = [...ddayData].sort((a, b) => {
          if (Boolean(b.pinned) !== Boolean(a.pinned)) return b.pinned ? 1 : -1;
          return calcDDay(a.date).diff - calcDDay(b.date).diff;
        });

        listEl.innerHTML = sorted.map((item) => {
          const info = calcDDay(item.date);
          return `
            <div class="dday-item ${item.pinned ? 'pinned' : ''}" data-id="${item.id}">
              <div class="dday-badge ${info.isToday ? 'today' : ''}">${info.text}</div>
              <div class="dday-meta">
                <strong>${Jarvis.ui.escapeHtml(item.title)}</strong>
                <span>${Jarvis.ui.escapeHtml(item.date)}</span>
              </div>
              <div class="card-actions">
                <button type="button" class="hud-btn sm icon-only" data-action="pin" title="상단 고정">${item.pinned ? '★' : '☆'}</button>
                <button type="button" class="hud-btn sm icon-only" data-action="edit" title="수정">✏</button>
                <button type="button" class="hud-btn sm danger icon-only" data-action="delete" title="삭제">✕</button>
              </div>
            </div>
          `;
        }).join('');
      }

      async function saveDdays() {
        try {
          await Jarvis.gh.putJson('dday.json', ddayData, 'Jarvis: D-Day 업데이트');
          Jarvis.ui.toast('D-Day가 저장되었습니다.', 'success');
        } catch (err) {
          Jarvis.ui.toast('저장 실패: ' + err.message, 'error');
        }
      }

      /* ================= 휴지통 (2일 보관) ================= */
      function renderTrashBadge() {
        document.getElementById('trash-count').textContent = `(${trashData.length})`;
      }

      function renderTrashModal() {
        const listEl = document.getElementById('trash-list');
        if (!trashData.length) {
          listEl.innerHTML = '<div class="empty-msg">휴지통이 비어 있습니다.</div>';
          return;
        }
        const typeLabel = { memo: '메모', sandbox: 'HTML', todo: '할 일', dday: 'D-Day', watchlist: '시청기록' };
        listEl.innerHTML = trashData.map((item) => `
          <div class="trash-item" data-id="${item.id}">
            <div>
              <strong style="color:#fff;">[${typeLabel[item.type] || item.type}] ${Jarvis.ui.escapeHtml(item.title)}</strong>
              <div style="font-size:11px; color:var(--text-dim); margin-top:2px;">
                ${Jarvis.trash.remainingText(item.deletedAt)}
              </div>
            </div>
            <div class="card-actions">
              <button type="button" class="hud-btn sm primary" data-action="restore">복구</button>
              <button type="button" class="hud-btn sm danger" data-action="purge">영구 삭제</button>
            </div>
          </div>
        `).join('');
      }

      async function restoreTrashItem(id) {
        const item = trashData.find((t) => t.id === id);
        if (!item) return;
        try {
          if (item.type === 'todo' && item.content) {
            const { data } = await Jarvis.gh.getJson('todos.json', { items: [], routines: { daily: '', weekly: '', monthly: '' } });
            const obj = (data && typeof data === 'object') ? data : { items: [], routines: { daily: '', weekly: '', monthly: '' } };
            if (!Array.isArray(obj.items)) obj.items = [];
            obj.items.unshift(item.content);
            await Jarvis.gh.putJson('todos.json', obj, 'Jarvis: 할 일 복구');
          } else if (item.type === 'dday' && item.content) {
            ddayData.push(item.content);
            await Jarvis.gh.putJson('dday.json', ddayData, 'Jarvis: D-Day 복구');
            renderDdays();
          } else if ((item.type === 'memo' || item.type === 'sandbox') && item.path) {
            await Jarvis.gh.putFile(item.path, String(item.content || ''), `Jarvis: 파일 복구 (${item.title})`);
          } else if (item.type === 'watchlist' && item.content) {
            const { data } = await Jarvis.gh.getJson('notes/watchlist.json', []);
            const arr = Array.isArray(data) ? data : [];
            arr.unshift(item.content);
            await Jarvis.gh.putJson('notes/watchlist.json', arr, 'Jarvis: 시청기록 복구');
          }
          trashData = await Jarvis.trash.remove(id, 'trash.json');
          renderTrashBadge();
          renderTrashModal();
          Jarvis.ui.toast(`'${item.title}' 복구 완료`, 'success');
        } catch (err) {
          Jarvis.ui.toast('복구 실패: ' + err.message, 'error');
        }
      }

      /* ================= HUD 시계 & 타이머 & 스톱워치 ================= */
      function startHudClock() {
        const el = document.getElementById('hud-clock');
        const tick = () => {
          const d = new Date();
          const pad = (n) => String(n).padStart(2, '0');
          el.textContent = `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
        };
        tick();
        setInterval(tick, 1000);
      }

      function initClockWidget() {
        const ring = document.getElementById('timer-ring');
        const display = document.getElementById('timer-display');
        const miniPill = document.getElementById('mini-timer-pill');
        const miniText = document.getElementById('mini-timer-text');
        const CIRC = 490;

        let totalDurationMs = 25 * 60 * 1000;
        const saved = Jarvis.timer.getState();
        if (saved.totalMs) totalDurationMs = saved.totalMs;

        function updateTimerUI() {
          const st = Jarvis.timer.getState();
          const rem = Jarvis.timer.getRemainingMs();
          const total = st.totalMs || totalDurationMs || 1;

          if (st.running && rem <= 0) {
            Jarvis.timer.setState({ running: false, endTime: 0, remainingMs: 0, totalMs: total });
            Jarvis.timer.beep();
            Jarvis.ui.toast('⏱ 타이머가 완료되었습니다!', 'success', 4000);
          }

          const currentRem = Jarvis.timer.getRemainingMs();
          display.textContent = Jarvis.timer.formatMs(currentRem);
          const ratio = Math.min(1, Math.max(0, currentRem / total));
          ring.style.strokeDashoffset = String(CIRC * (1 - ratio));

          if (st.running && currentRem > 0) {
            miniPill.classList.add('active');
            miniText.textContent = Jarvis.timer.formatMs(currentRem);
          } else {
            miniPill.classList.remove('active');
          }
        }

        function setTimerSeconds(sec) {
          totalDurationMs = Math.max(1, sec) * 1000;
          Jarvis.timer.setState({ running: false, endTime: 0, remainingMs: totalDurationMs, totalMs: totalDurationMs });
          updateTimerUI();
        }

        document.querySelectorAll('[data-preset]').forEach((btn) => {
          btn.addEventListener('click', () => setTimerSeconds(Number(btn.dataset.preset)));
        });
        document.getElementById('t-apply').addEventListener('click', () => {
          const h = Number(document.getElementById('t-hour').value) || 0;
          const m = Number(document.getElementById('t-min').value) || 0;
          const s = Number(document.getElementById('t-sec').value) || 0;
          setTimerSeconds(h * 3600 + m * 60 + s);
        });
        document.getElementById('t-start').addEventListener('click', () => {
          const st = Jarvis.timer.getState();
          let rem = Jarvis.timer.getRemainingMs();
          if (rem <= 0) rem = totalDurationMs;
          Jarvis.timer.setState({
            running: true,
            endTime: Date.now() + rem,
            remainingMs: rem,
            totalMs: st.totalMs || totalDurationMs
          });
          updateTimerUI();
        });
        document.getElementById('t-pause').addEventListener('click', () => {
          const st = Jarvis.timer.getState();
          if (!st.running) return;
          const rem = Jarvis.timer.getRemainingMs();
          Jarvis.timer.setState({ running: false, endTime: 0, remainingMs: rem, totalMs: st.totalMs || totalDurationMs });
          updateTimerUI();
        });
        document.getElementById('t-reset').addEventListener('click', () => {
          setTimerSeconds(totalDurationMs / 1000);
        });

        if (!saved.running && !saved.remainingMs) setTimerSeconds(25 * 60);
        else updateTimerUI();
        setInterval(updateTimerUI, 250);

        let swRunning = false, swStartTs = 0, swElapsed = 0, swLaps = [];
        const swDisplay = document.getElementById('sw-display');
        const swRing = document.getElementById('sw-ring');
        const swStartBtn = document.getElementById('sw-start');
        const swLapsEl = document.getElementById('sw-laps');

        function fmtSw(ms) {
          const cs = Math.floor((ms % 1000) / 10);
          const totalSec = Math.floor(ms / 1000);
          const m = Math.floor(totalSec / 60);
          const s = totalSec % 60;
          const pad = (n) => String(n).padStart(2, '0');
          return `${pad(m)}:${pad(s)}.${pad(cs)}`;
        }
        function tickSw() {
          const nowMs = swRunning ? swElapsed + (Date.now() - swStartTs) : swElapsed;
          swDisplay.textContent = fmtSw(nowMs);
          swRing.style.strokeDashoffset = String(CIRC * (1 - (nowMs % 60000) / 60000));
          if (swRunning) requestAnimationFrame(tickSw);
        }

        swStartBtn.addEventListener('click', () => {
          if (!swRunning) {
            swRunning = true;
            swStartTs = Date.now();
            swStartBtn.textContent = '일시정지';
            requestAnimationFrame(tickSw);
          } else {
            swRunning = false;
            swElapsed += Date.now() - swStartTs;
            swStartBtn.textContent = '계속';
          }
        });
        document.getElementById('sw-lap').addEventListener('click', () => {
          const cur = swRunning ? swElapsed + (Date.now() - swStartTs) : swElapsed;
          if (cur <= 0) return;
          swLaps.unshift(fmtSw(cur));
          swLapsEl.innerHTML = swLaps.map((t, idx) =>
            `<div class="lap-item"><span>LAP ${swLaps.length - idx}</span><span>${t}</span></div>`
          ).join('');
        });
        document.getElementById('sw-reset').addEventListener('click', () => {
          swRunning = false; swElapsed = 0; swLaps = [];
          swStartBtn.textContent = '시작';
          swDisplay.textContent = '00:00.00';
          swRing.style.strokeDashoffset = String(CIRC);
          swLapsEl.innerHTML = '';
        });
      }

      /* ================= 랜덤 돌림판 (100분율) ================= */
      function initRoulette() {
        const canvas = document.getElementById('wheel-canvas');
        const ctx = canvas.getContext('2d');
        const itemsEl = document.getElementById('wheel-items');
        const sumEl = document.getElementById('wheel-sum');
        const resultEl = document.getElementById('wheel-result');
        const historyEl = document.getElementById('wheel-history');
        const palette = ['#00b8cc', '#065a6e', '#008fa3', '#0a3d4d', '#00d9e8', '#097387', '#134e5e', '#00a1b5'];

        let slices = [
          { name: '1', pct: 25 },
          { name: '2', pct: 25 },
          { name: '3', pct: 25 },
          { name: '4', pct: 25 }
        ];
        let angle = 0, spinning = false, history = [];

        function getSum() {
          return Math.round(slices.reduce((acc, s) => acc + (Number(s.pct) || 0), 0) * 100) / 100;
        }
        function updateSumBadge() {
          const sum = getSum();
          sumEl.textContent = `합계: ${sum}%`;
          sumEl.classList.toggle('invalid', Math.abs(sum - 100) > 0.05);
        }
        function drawWheel() {
          const cx = canvas.width / 2, cy = canvas.height / 2, r = cx - 4;
          ctx.clearRect(0, 0, canvas.width, canvas.height);
          const total = slices.reduce((acc, s) => acc + Math.max(0, Number(s.pct) || 0), 0);
          if (total <= 0) return;

          let start = angle - Math.PI / 2;
          slices.forEach((s, i) => {
            const val = Math.max(0, Number(s.pct) || 0);
            const arc = (val / total) * Math.PI * 2;
            ctx.beginPath();
            ctx.moveTo(cx, cy);
            ctx.arc(cx, cy, r, start, start + arc);
            ctx.closePath();
            ctx.fillStyle = palette[i % palette.length];
            ctx.fill();
            ctx.strokeStyle = '#020a0d';
            ctx.lineWidth = 2;
            ctx.stroke();

            if (arc > 0.16) {
              ctx.save();
              ctx.translate(cx, cy);
              ctx.rotate(start + arc / 2);
              ctx.textAlign = 'right';
              ctx.fillStyle = '#ffffff';
              ctx.font = 'bold 12px sans-serif';
              const label = s.name.length > 9 ? s.name.slice(0, 8) + '…' : s.name;
              ctx.fillText(label, r - 12, 4);
              ctx.restore();
            }
            start += arc;
          });

          ctx.beginPath();
          ctx.arc(cx, cy, 16, 0, Math.PI * 2);
          ctx.fillStyle = '#020a0d';
          ctx.fill();
          ctx.strokeStyle = '#00f0ff';
          ctx.lineWidth = 2;
          ctx.stroke();
        }

        function renderWheelItems() {
          itemsEl.innerHTML = slices.map((s, idx) => `
            <div class="wheel-row" data-idx="${idx}">
              <input class="hud-input" type="text" value="${Jarvis.ui.escapeHtml(s.name)}" data-field="name" placeholder="항목명" />
              <input class="hud-input" type="number" step="0.1" min="0" max="100" value="${s.pct}" data-field="pct" style="text-align:right;" />
              <button type="button" class="hud-btn sm danger icon-only" data-action="remove">✕</button>
            </div>
          `).join('');
          updateSumBadge();
          drawWheel();
        }

        function distributeEqually() {
          if (!slices.length) return;
          const base = Math.floor((100 / slices.length) * 100) / 100;
          const remain = Math.round((100 - base * slices.length) * 100) / 100;
          slices.forEach((s, i) => {
            s.pct = Math.round((base + (i === 0 ? remain : 0)) * 100) / 100;
          });
          renderWheelItems();
        }

        itemsEl.addEventListener('input', (e) => {
          const row = e.target.closest('.wheel-row');
          if (!row) return;
          const idx = Number(row.dataset.idx);
          if (e.target.dataset.field === 'name') slices[idx].name = e.target.value;
          if (e.target.dataset.field === 'pct') slices[idx].pct = Number(e.target.value) || 0;
          updateSumBadge();
          drawWheel();
        });
        itemsEl.addEventListener('click', (e) => {
          if (e.target.dataset.action === 'remove') {
            if (slices.length <= 1) return Jarvis.ui.toast('최소 1개 항목은 필요합니다.', 'warn');
            slices.splice(Number(e.target.closest('.wheel-row').dataset.idx), 1);
            distributeEqually();
          }
        });
        document.getElementById('wheel-add-btn').addEventListener('click', () => {
          slices.push({ name: String(slices.length + 1), pct: 0 });
          distributeEqually();
        });
        document.getElementById('wheel-equal-btn').addEventListener('click', distributeEqually);

        document.getElementById('wheel-spin-btn').addEventListener('click', () => {
          if (spinning || !slices.length) return;
          if (Math.abs(getSum() - 100) > 0.05) {
            return Jarvis.ui.toast('확률 합계가 100%가 되도록 맞춰주세요.', 'warn');
          }
          spinning = true;
          resultEl.textContent = '회전 중...';

          const r = Math.random() * 100;
          let acc = 0, winIdx = slices.length - 1;
          for (let i = 0; i < slices.length; i++) {
            acc += Number(slices[i].pct) || 0;
            if (r <= acc) { winIdx = i; break; }
          }

          let beforePct = 0;
          for (let i = 0; i < winIdx; i++) beforePct += Number(slices[i].pct) || 0;
          const winCenterRatio = (beforePct + (Number(slices[winIdx].pct) || 0) / 2) / 100;
          const targetAngleMod = (1 - winCenterRatio) * Math.PI * 2;
          const extraTurns = (5 + Math.floor(Math.random() * 3)) * Math.PI * 2;
          const startAngle = angle;
          const currentMod = ((startAngle % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
          const delta = extraTurns + ((targetAngleMod - currentMod + Math.PI * 2) % (Math.PI * 2));
          const duration = 3400;
          const startTime = performance.now();

          function animate(now) {
            const t = Math.min(1, (now - startTime) / duration);
            angle = startAngle + delta * (1 - Math.pow(1 - t, 3));
            drawWheel();
            if (t < 1) {
              requestAnimationFrame(animate);
            } else {
              spinning = false;
              const winner = slices[winIdx].name;
              resultEl.textContent = `당첨: ${winner}`;
              const timeStr = new Date().toTimeString().slice(0, 8);
              history.unshift(`[${timeStr}] ${winner}`);
              historyEl.innerHTML = history.slice(0, 6).map((h) => `<div>${Jarvis.ui.escapeHtml(h)}</div>`).join('');
              if (document.getElementById('wheel-exclude').checked && slices.length > 1) {
                slices.splice(winIdx, 1);
                distributeEqually();
              }
            }
          }
          requestAnimationFrame(animate);
        });

        renderWheelItems();
      }

      /* ================= 이미지 -> 아스키 아트 (저장 X) ================= */
      function initAsciiTool() {
        const drop = document.getElementById('ascii-drop');
        const fileInput = document.getElementById('ascii-file');
        const widthRange = document.getElementById('ascii-width');
        const widthVal = document.getElementById('ascii-width-val');
        const charsetSel = document.getElementById('ascii-charset');
        const invertChk = document.getElementById('ascii-invert');
        const output = document.getElementById('ascii-output');
        const charsets = {
          standard: '@%#*+=-:. ',
          dense: '$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/|()1{}[]?-_+~i!lI;:,"^`\'. ',
          blocks: '█▓▒░ '
        };
        let loadedImg = null;

        function convert() {
          if (!loadedImg) return;
          const w = Number(widthRange.value);
          const h = Math.max(1, Math.round(w * (loadedImg.height / loadedImg.width) * 0.48));
          const canvas = document.createElement('canvas');
          canvas.width = w; canvas.height = h;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(loadedImg, 0, 0, w, h);
          const data = ctx.getImageData(0, 0, w, h).data;

          let chars = charsets[charsetSel.value] || charsets.standard;
          if (invertChk.checked) chars = chars.split('').reverse().join('');

          let ascii = '';
          for (let y = 0; y < h; y++) {
            for (let x = 0; x < w; x++) {
              const i = (y * w + x) * 4;
              const gray = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
              ascii += chars[Math.floor((gray / 255) * (chars.length - 1))];
            }
            ascii += '\n';
          }
          output.textContent = ascii;
        }

        function handleFile(file) {
          if (!file || !file.type.startsWith('image/')) return;
          const reader = new FileReader();
          reader.onload = (e) => {
            const img = new Image();
            img.onload = () => { loadedImg = img; convert(); };
            img.src = e.target.result;
          };
          reader.readAsDataURL(file);
        }

        drop.addEventListener('click', () => fileInput.click());
        fileInput.addEventListener('change', (e) => handleFile(e.target.files[0]));
        drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('dragover'); });
        drop.addEventListener('dragleave', () => drop.classList.remove('dragover'));
        drop.addEventListener('drop', (e) => {
          e.preventDefault(); drop.classList.remove('dragover');
          handleFile(e.dataTransfer.files[0]);
        });
        widthRange.addEventListener('input', () => { widthVal.textContent = widthRange.value; convert(); });
        charsetSel.addEventListener('change', convert);
        invertChk.addEventListener('change', convert);

        document.getElementById('ascii-copy-btn').addEventListener('click', () => {
          if (!loadedImg) return Jarvis.ui.toast('변환된 아스키 아트가 없습니다.', 'warn');
          navigator.clipboard.writeText(output.textContent).then(() => Jarvis.ui.toast('아스키 아트가 복사되었습니다.', 'success'));
        });
        document.getElementById('ascii-clear-btn').addEventListener('click', () => {
          loadedImg = null; fileInput.value = '';
          output.textContent = '이미지를 선택하면 여기에 아스키 아트가 표시됩니다.';
        });
      }

      /* ================= 앱 내부 이벤트 바인딩 ================= */
      function bindAppEvents() {
        document.getElementById('btn-logout').addEventListener('click', handleLogout);
        document.getElementById('btn-sync').addEventListener('click', syncAll);

        document.getElementById('btn-open-trash').addEventListener('click', () => {
          renderTrashModal();
          document.getElementById('trash-modal').classList.add('open');
        });
        document.getElementById('btn-open-guide').addEventListener('click', () => {
          document.getElementById('guide-modal').classList.add('open');
        });
        document.querySelectorAll('[data-close-modal]').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.getElementById(btn.dataset.closeModal).classList.remove('open');
          });
        });

        document.getElementById('trash-list').addEventListener('click', async (e) => {
          const itemEl = e.target.closest('.trash-item');
          if (!itemEl) return;
          const id = itemEl.dataset.id;
          if (e.target.dataset.action === 'restore') await restoreTrashItem(id);
          else if (e.target.dataset.action === 'purge') {
            if (!confirm('이 항목을 영구 삭제할까요?')) return;
            trashData = await Jarvis.trash.remove(id, 'trash.json');
            renderTrashBadge(); renderTrashModal();
            Jarvis.ui.toast('영구 삭제되었습니다.', 'info');
          }
        });
        document.getElementById('trash-clear-all').addEventListener('click', async () => {
          if (!trashData.length || !confirm('휴지통을 모두 비울까요?')) return;
          trashData = await Jarvis.trash.clearAll('trash.json');
          renderTrashBadge(); renderTrashModal();
          Jarvis.ui.toast('휴지통을 비웠습니다.', 'info');
        });

        document.querySelectorAll('[data-clock-tab]').forEach((btn) => {
          btn.addEventListener('click', () => {
            document.querySelectorAll('[data-clock-tab]').forEach((b) => b.classList.remove('active'));
            btn.classList.add('active');
            const isTimer = btn.dataset.clockTab === 'timer';
            document.getElementById('clock-tab-timer').style.display = isTimer ? 'flex' : 'none';
            document.getElementById('clock-tab-stopwatch').style.display = isTimer ? 'none' : 'flex';
          });
        });

        document.getElementById('dday-add-btn').addEventListener('click', () => {
          const title = document.getElementById('dday-title').value.trim();
          const date = document.getElementById('dday-date').value;
          if (!title || !date) return Jarvis.ui.toast('제목과 날짜를 모두 입력해 주세요.', 'warn');
          ddayData.push({ id: 'dd_' + Date.now(), title, date, pinned: false });
          document.getElementById('dday-title').value = '';
          pushDdayHistory();
          renderDdays();
        });
        document.getElementById('dday-save-btn').addEventListener('click', saveDdays);

        document.getElementById('dday-list').addEventListener('click', async (e) => {
          const row = e.target.closest('.dday-item');
          if (!row) return;
          const idx = ddayData.findIndex((x) => x.id === row.dataset.id);
          if (idx === -1) return;
          const act = e.target.dataset.action;

          if (act === 'pin') {
            ddayData[idx].pinned = !ddayData[idx].pinned;
            pushDdayHistory(); renderDdays();
          } else if (act === 'edit') {
            const newTitle = prompt('일정 제목 수정:', ddayData[idx].title);
            if (newTitle === null || !newTitle.trim()) return;
            const newDate = prompt('날짜 수정 (YYYY-MM-DD):', ddayData[idx].date);
            if (newDate === null || !/^\d{4}-\d{2}-\d{2}$/.test(newDate.trim())) return;
            ddayData[idx].title = newTitle.trim();
            ddayData[idx].date = newDate.trim();
            pushDdayHistory(); renderDdays();
          } else if (act === 'delete') {
            const [removed] = ddayData.splice(idx, 1);
            pushDdayHistory(); renderDdays();
            await Jarvis.trash.add({ type: 'dday', title: `${removed.title} (${removed.date})`, content: removed }, 'trash.json');
            trashData = await Jarvis.trash.load('trash.json');
            renderTrashBadge();
            await saveDdays();
            Jarvis.ui.toast('D-Day가 휴지통(48시간 보관)으로 이동했습니다.', 'info');
          }
        });

        document.getElementById('dday-undo').addEventListener('click', () => {
          const prev = ddayHistory.undo();
          if (prev) { ddayData = JSON.parse(prev); renderDdays(); }
        });
        document.getElementById('dday-redo').addEventListener('click', () => {
          const next = ddayHistory.redo();
          if (next) { ddayData = JSON.parse(next); renderDdays(); }
        });
      }

      if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
      } else {
        init();
      }
    })();
  </script>
</body>
</html>
