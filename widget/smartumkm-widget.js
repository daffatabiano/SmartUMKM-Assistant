/**
 * SmartUMKM Chatbot Widget v1.0
 * ================================
 * Cara pakai di website toko:
 *
 *   <script>
 *     window.SmartUMKMConfig = {
 *       userId:    'UUID_PEMILIK_TOKO_DARI_DATABASE',
 *       apiUrl:    'https://smartumkm-backend.onrender.com',
 *       storeName: 'Nama Toko Kamu',
 *       greeting:  'Halo! Ada yang bisa kami bantu?',  // opsional
 *       color:     '#22c55e',                           // opsional
 *       position:  'right',                             // 'right' atau 'left'
 *     };
 *   </script>
 *   <script src="https://YOUR_DOMAIN/widget/smartumkm-widget.js"></script>
 */

(function () {
  'use strict';

  // ─── Config ───────────────────────────────────────────────────────────────
  const cfg = window.SmartUMKMConfig || {};
  const USER_ID    = cfg.userId    || '';
  const API_URL    = cfg.apiUrl    || 'http://localhost:5000';
  const STORE_NAME = cfg.storeName || 'SmartUMKM';
  const GREETING   = cfg.greeting  || 'Halo! Selamat datang 👋 Ada yang bisa kami bantu?';
  const COLOR      = cfg.color     || '#22c55e';
  const POSITION   = cfg.position  || 'right';

  if (!USER_ID) {
    console.warn('[SmartUMKM Widget] userId belum diset. Widget tidak akan dimuat.');
    return;
  }

  // ─── State ────────────────────────────────────────────────────────────────
  let conversationId = null;
  let customerName   = null;
  let customerPhone  = null;
  let isOpen         = false;
  let isTyping       = false;
  let setupDone      = false;
  let messageCount   = 0;

  // ─── Inject Google Fonts ──────────────────────────────────────────────────
  const fontLink = document.createElement('link');
  fontLink.rel  = 'stylesheet';
  fontLink.href = 'https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap';
  document.head.appendChild(fontLink);

  // ─── Styles ───────────────────────────────────────────────────────────────
  const css = `
    #su-widget * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Plus Jakarta Sans', sans-serif; }

    /* Launcher button */
    #su-launcher {
      position: fixed;
      ${POSITION}: 24px;
      bottom: 24px;
      width: 56px; height: 56px;
      border-radius: 50%;
      background: ${COLOR};
      border: none;
      cursor: pointer;
      box-shadow: 0 4px 20px rgba(0,0,0,0.2);
      display: flex; align-items: center; justify-content: center;
      z-index: 99999;
      transition: transform 0.25s cubic-bezier(.34,1.56,.64,1), box-shadow 0.2s;
    }
    #su-launcher:hover { transform: scale(1.1); box-shadow: 0 6px 28px rgba(0,0,0,0.25); }
    #su-launcher.open { transform: scale(1); }
    #su-launcher svg { transition: opacity 0.2s, transform 0.2s; }
    #su-launcher .su-icon-chat { position: absolute; }
    #su-launcher .su-icon-close { position: absolute; opacity: 0; transform: rotate(-90deg); }
    #su-launcher.open .su-icon-chat  { opacity: 0; transform: rotate(90deg); }
    #su-launcher.open .su-icon-close { opacity: 1; transform: rotate(0deg); }

    /* Unread badge */
    #su-badge {
      position: absolute; top: -2px; ${POSITION}: -2px;
      width: 18px; height: 18px; border-radius: 50%;
      background: #ef4444; color: #fff;
      font-size: 10px; font-weight: 700;
      display: flex; align-items: center; justify-content: center;
      border: 2px solid #fff;
      opacity: 0; transform: scale(0);
      transition: opacity 0.2s, transform 0.2s;
    }
    #su-badge.show { opacity: 1; transform: scale(1); }

    /* Chat window */
    #su-window {
      position: fixed;
      ${POSITION}: 24px;
      bottom: 92px;
      width: 360px;
      max-height: 580px;
      background: #fff;
      border-radius: 20px;
      box-shadow: 0 8px 40px rgba(0,0,0,0.16), 0 2px 8px rgba(0,0,0,0.08);
      display: flex; flex-direction: column;
      overflow: hidden;
      z-index: 99998;
      opacity: 0; transform: translateY(16px) scale(0.97);
      pointer-events: none;
      transition: opacity 0.25s ease, transform 0.25s cubic-bezier(.34,1.56,.64,1);
    }
    #su-window.open { opacity: 1; transform: translateY(0) scale(1); pointer-events: all; }

    /* Header */
    #su-header {
      background: ${COLOR};
      padding: 16px 16px 14px;
      flex-shrink: 0;
    }
    #su-header-top { display: flex; align-items: center; justify-content: space-between; }
    #su-avatar {
      width: 36px; height: 36px; border-radius: 50%;
      background: rgba(255,255,255,0.2);
      display: flex; align-items: center; justify-content: center;
      flex-shrink: 0;
    }
    #su-header-info { flex: 1; padding: 0 10px; }
    #su-store-name { color: #fff; font-weight: 700; font-size: 14px; line-height: 1.2; }
    #su-status { color: rgba(255,255,255,0.85); font-size: 11px; display: flex; align-items: center; gap: 5px; margin-top: 2px; }
    #su-status-dot { width: 7px; height: 7px; background: #4ade80; border-radius: 50%; animation: su-pulse 2s infinite; }
    @keyframes su-pulse { 0%,100%{opacity:1;transform:scale(1)} 50%{opacity:0.7;transform:scale(0.85)} }

    /* Messages area */
    #su-messages {
      flex: 1; overflow-y: auto; padding: 14px;
      background: #f9fafb;
      display: flex; flex-direction: column; gap: 10px;
      scroll-behavior: smooth;
    }
    #su-messages::-webkit-scrollbar { width: 4px; }
    #su-messages::-webkit-scrollbar-track { background: transparent; }
    #su-messages::-webkit-scrollbar-thumb { background: #d1d5db; border-radius: 99px; }

    /* Message bubbles */
    .su-msg { display: flex; flex-direction: column; max-width: 80%; animation: su-msg-in 0.3s ease; }
    @keyframes su-msg-in { from{opacity:0;transform:translateY(8px)} to{opacity:1;transform:translateY(0)} }
    .su-msg.bot, .su-msg.system { align-self: flex-start; }
    .su-msg.user { align-self: flex-end; }
    .su-bubble {
      padding: 9px 13px; border-radius: 16px;
      font-size: 13px; line-height: 1.55; word-break: break-word;
    }
    .su-msg.bot   .su-bubble { background: #fff; color: #1f2937; border-radius: 16px 16px 16px 4px; box-shadow: 0 1px 4px rgba(0,0,0,0.07); }
    .su-msg.user  .su-bubble { background: ${COLOR}; color: #fff; border-radius: 16px 16px 4px 16px; }
    .su-msg.system .su-bubble { background: #f3f4f6; color: #6b7280; font-size: 11px; border-radius: 8px; }
    .su-time { font-size: 10px; color: #9ca3af; margin-top: 3px; padding: 0 4px; }
    .su-msg.user .su-time { text-align: right; }

    /* Bot avatar row */
    .su-bot-row { display: flex; align-items: flex-end; gap: 7px; }
    .su-bot-avatar {
      width: 26px; height: 26px; border-radius: 50%;
      background: ${COLOR}; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
    }

    /* Typing indicator */
    #su-typing { display: flex; align-items: flex-end; gap: 7px; }
    #su-typing-bubble {
      background: #fff; border-radius: 16px 16px 16px 4px;
      padding: 10px 14px; box-shadow: 0 1px 4px rgba(0,0,0,0.07);
      display: flex; gap: 4px; align-items: center;
    }
    .su-dot { width: 7px; height: 7px; border-radius: 50%; background: #9ca3af; }
    .su-dot:nth-child(1){animation:su-bounce 1.2s infinite 0s}
    .su-dot:nth-child(2){animation:su-bounce 1.2s infinite 0.2s}
    .su-dot:nth-child(3){animation:su-bounce 1.2s infinite 0.4s}
    @keyframes su-bounce{0%,80%,100%{transform:scale(0.7);opacity:0.4}40%{transform:scale(1);opacity:1}}

    /* Setup form */
    #su-setup {
      padding: 16px; background: #fff; border-top: 1px solid #f3f4f6;
      flex-shrink: 0;
    }
    #su-setup p { font-size: 12px; color: #6b7280; margin-bottom: 10px; line-height: 1.4; }
    .su-input {
      width: 100%; padding: 9px 12px; border-radius: 10px;
      border: 1.5px solid #e5e7eb; font-size: 13px;
      outline: none; transition: border-color 0.15s;
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: #1f2937; background: #fff;
      margin-bottom: 8px;
    }
    .su-input:focus { border-color: ${COLOR}; }
    .su-input::placeholder { color: #9ca3af; }
    .su-start-btn {
      width: 100%; padding: 10px;
      background: ${COLOR}; color: #fff;
      border: none; border-radius: 10px;
      font-size: 13px; font-weight: 600;
      cursor: pointer; transition: opacity 0.15s, transform 0.1s;
      font-family: 'Plus Jakarta Sans', sans-serif;
    }
    .su-start-btn:hover { opacity: 0.9; }
    .su-start-btn:active { transform: scale(0.98); }
    .su-start-btn:disabled { opacity: 0.5; cursor: not-allowed; }

    /* Input area */
    #su-input-area {
      display: flex; align-items: flex-end; gap: 8px;
      padding: 10px 12px; background: #fff;
      border-top: 1px solid #f3f4f6;
      flex-shrink: 0;
    }
    #su-text-input {
      flex: 1; border: 1.5px solid #e5e7eb; border-radius: 12px;
      padding: 9px 12px; font-size: 13px; outline: none;
      resize: none; max-height: 90px; min-height: 38px;
      line-height: 1.4; transition: border-color 0.15s;
      font-family: 'Plus Jakarta Sans', sans-serif;
      color: #1f2937; background: #fff;
    }
    #su-text-input:focus { border-color: ${COLOR}; }
    #su-text-input::placeholder { color: #9ca3af; }
    #su-send-btn {
      width: 38px; height: 38px; border-radius: 50%;
      background: ${COLOR}; border: none;
      cursor: pointer; flex-shrink: 0;
      display: flex; align-items: center; justify-content: center;
      transition: transform 0.15s, opacity 0.15s;
    }
    #su-send-btn:hover { transform: scale(1.08); }
    #su-send-btn:active { transform: scale(0.95); }
    #su-send-btn:disabled { opacity: 0.4; cursor: not-allowed; }

    /* Branding footer */
    #su-branding {
      text-align: center; padding: 6px;
      font-size: 10px; color: #d1d5db;
      background: #fff; flex-shrink: 0;
    }
    #su-branding a { color: #9ca3af; text-decoration: none; }

    /* Mobile responsive */
    @media (max-width: 480px) {
      #su-window { width: calc(100vw - 16px); ${POSITION}: 8px; bottom: 80px; max-height: 70vh; }
      #su-launcher { ${POSITION}: 16px; bottom: 16px; }
    }
  `;

  const style = document.createElement('style');
  style.textContent = css;
  document.head.appendChild(style);

  // ─── HTML Structure ────────────────────────────────────────────────────────
  const wrapper = document.createElement('div');
  wrapper.id = 'su-widget';
  wrapper.innerHTML = `
    <!-- Launcher Button -->
    <button id="su-launcher" aria-label="Buka Chat">
      <span id="su-badge">1</span>
      <svg class="su-icon-chat" width="24" height="24" viewBox="0 0 24 24" fill="none">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" fill="white"/>
      </svg>
      <svg class="su-icon-close" width="20" height="20" viewBox="0 0 24 24" fill="none">
        <path d="M18 6L6 18M6 6l12 12" stroke="white" stroke-width="2.5" stroke-linecap="round"/>
      </svg>
    </button>

    <!-- Chat Window -->
    <div id="su-window" role="dialog" aria-label="Chat dengan ${STORE_NAME}">
      <!-- Header -->
      <div id="su-header">
        <div id="su-header-top">
          <div id="su-avatar">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none">
              <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-1 14H9V8h2v8zm4 0h-2V8h2v8z" fill="white" opacity="0.8"/>
              <circle cx="12" cy="12" r="10" stroke="white" stroke-width="1.5" fill="none" opacity="0.3"/>
              <path d="M8 12c0-2.21 1.79-4 4-4s4 1.79 4 4" stroke="white" stroke-width="1.5" stroke-linecap="round" fill="none"/>
              <circle cx="12" cy="14" r="2" fill="white"/>
            </svg>
          </div>
          <div id="su-header-info">
            <div id="su-store-name">${STORE_NAME}</div>
            <div id="su-status">
              <span id="su-status-dot"></span>
              <span id="su-status-text">Online • Biasanya membalas segera</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Messages -->
      <div id="su-messages"></div>

      <!-- Setup Form (shown before first message) -->
      <div id="su-setup">
        <p>Perkenalkan diri dulu yuk, biar kami bisa bantu lebih baik 😊</p>
        <input class="su-input" id="su-name-input" placeholder="Nama kamu" maxlength="60" />
        <input class="su-input" id="su-phone-input" placeholder="Nomor WhatsApp (opsional)" maxlength="20" type="tel" />
        <textarea class="su-input" id="su-first-msg" placeholder="Tulis pertanyaan kamu di sini..." rows="2" style="resize:none;"></textarea>
        <button class="su-start-btn" id="su-start-btn" onclick="window._suStartChat()">Mulai Chat →</button>
      </div>

      <!-- Input (hidden until setup done) -->
      <div id="su-input-area" style="display:none;">
        <textarea id="su-text-input" placeholder="Ketik pesan..." rows="1"></textarea>
        <button id="su-send-btn" onclick="window._suSend()" aria-label="Kirim">
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none">
            <path d="M22 2L11 13M22 2L15 22L11 13M22 2L2 9L11 13" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>

      <div id="su-branding">Powered by <a href="#" target="_blank">SmartUMKM</a></div>
    </div>
  `;
  document.body.appendChild(wrapper);

  // ─── Helpers ──────────────────────────────────────────────────────────────
  const $  = id => document.getElementById(id);
  const qs = sel => document.querySelector(sel);

  function formatTime() {
    return new Date().toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });
  }

  function appendMessage(text, role) {
    const msgs = $('su-messages');
    // Remove typing if present
    const typing = $('su-typing');
    if (typing) typing.remove();

    const div = document.createElement('div');
    div.className = `su-msg ${role}`;

    if (role === 'bot') {
      div.innerHTML = `
        <div class="su-bot-row">
          <div class="su-bot-avatar">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="white">
              <circle cx="12" cy="12" r="10"/>
              <path d="M8 14s1.5 2 4 2 4-2 4-2" stroke="#22c55e" stroke-width="1.5" stroke-linecap="round" fill="none"/>
              <circle cx="9" cy="10" r="1.5" fill="#22c55e"/>
              <circle cx="15" cy="10" r="1.5" fill="#22c55e"/>
            </svg>
          </div>
          <div>
            <div class="su-bubble">${text}</div>
            <div class="su-time">${formatTime()}</div>
          </div>
        </div>
      `;
    } else if (role === 'user') {
      div.innerHTML = `
        <div class="su-bubble">${text}</div>
        <div class="su-time">${formatTime()}</div>
      `;
    } else {
      div.innerHTML = `<div class="su-bubble">${text}</div>`;
    }

    msgs.appendChild(div);
    msgs.scrollTop = msgs.scrollHeight;
    messageCount++;
  }

  function showTyping() {
    if ($('su-typing')) return;
    const msgs = $('su-messages');
    const el = document.createElement('div');
    el.id = 'su-typing';
    el.innerHTML = `
      <div class="su-bot-avatar">
        <svg width="13" height="13" viewBox="0 0 24 24" fill="white"><circle cx="12" cy="12" r="10"/></svg>
      </div>
      <div id="su-typing-bubble">
        <span class="su-dot"></span><span class="su-dot"></span><span class="su-dot"></span>
      </div>
    `;
    msgs.appendChild(el);
    msgs.scrollTop = msgs.scrollHeight;
  }

  function hideTyping() {
    const el = $('su-typing');
    if (el) el.remove();
  }

  // ─── API Calls ────────────────────────────────────────────────────────────
  async function startChat(name, phone, firstMessage) {
    const res = await fetch(`${API_URL}/api/v1/chat/start`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: USER_ID,
        customer_name: name,
        customer_phone: phone || 'Tidak diisi',
        message: firstMessage
      })
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    return data.data.conversation_id;
  }

  async function sendToBot(conversationId, message) {
    const res = await fetch(`${API_URL}/api/v1/chatbot/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        user_id: USER_ID,
        conversation_id: conversationId,
        message: message
      })
    });
    const data = await res.json();
    if (!data.success) throw new Error(data.message);
    return data.data.message;
  }

  // ─── Actions ──────────────────────────────────────────────────────────────
  window._suStartChat = async function () {
    const name  = $('su-name-input').value.trim();
    const phone = $('su-phone-input').value.trim();
    const msg   = $('su-first-msg').value.trim();

    if (!name)  { $('su-name-input').focus(); $('su-name-input').style.borderColor = '#ef4444'; return; }
    if (!msg)   { $('su-first-msg').focus();  $('su-first-msg').style.borderColor  = '#ef4444'; return; }

    customerName  = name;
    customerPhone = phone;

    const btn = $('su-start-btn');
    btn.disabled = true;
    btn.textContent = 'Menghubungkan...';

    try {
      conversationId = await startChat(name, phone, msg);

      // Hide setup, show input
      $('su-setup').style.display   = 'none';
      $('su-input-area').style.display = 'flex';
      setupDone = true;

      // Show user message + typing
      appendMessage(msg, 'user');
      showTyping();

      const botReply = await sendToBot(conversationId, msg);
      hideTyping();
      appendMessage(botReply, 'bot');
    } catch (err) {
      btn.disabled = false;
      btn.textContent = 'Mulai Chat →';
      appendMessage('Maaf, terjadi kesalahan koneksi. Coba lagi ya 🙏', 'system');
    }
  };

  window._suSend = async function () {
    const input = $('su-text-input');
    const text  = input.value.trim();
    if (!text || isTyping || !conversationId) return;

    input.value = '';
    input.style.height = 'auto';
    isTyping = true;
    $('su-send-btn').disabled = true;

    appendMessage(text, 'user');
    showTyping();

    try {
      const reply = await sendToBot(conversationId, text);
      hideTyping();
      appendMessage(reply, 'bot');
    } catch (err) {
      hideTyping();
      appendMessage('Maaf, ada gangguan sebentar. Coba lagi ya 🙏', 'system');
    } finally {
      isTyping = false;
      $('su-send-btn').disabled = false;
    }
  };

  // ─── Toggle window ────────────────────────────────────────────────────────
  $('su-launcher').addEventListener('click', function () {
    isOpen = !isOpen;
    this.classList.toggle('open', isOpen);
    $('su-window').classList.toggle('open', isOpen);

    if (isOpen) {
      // Hide badge
      $('su-badge').classList.remove('show');

      // Show greeting on first open
      if (messageCount === 0) {
        setTimeout(() => {
          appendMessage(GREETING, 'bot');
          appendMessage('Perkenalkan nama dan nomormu dulu ya agar kami bisa menghubungi kembali 😊', 'system');
        }, 400);
      }

      // Focus first input
      setTimeout(() => {
        if (!setupDone) $('su-name-input').focus();
        else $('su-text-input').focus();
      }, 300);
    }
  });

  // Send on Enter (shift+enter = newline)
  $('su-text-input').addEventListener('keydown', function (e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      window._suSend();
    }
  });

  // Auto-resize textarea
  $('su-text-input').addEventListener('input', function () {
    this.style.height = 'auto';
    this.style.height = Math.min(this.scrollHeight, 90) + 'px';
  });

  // Reset red border on focus
  ['su-name-input', 'su-phone-input', 'su-first-msg'].forEach(id => {
    const el = $(id);
    if (el) el.addEventListener('focus', function() { this.style.borderColor = ''; });
  });

  // Show unread badge after 3 seconds if not opened
  setTimeout(() => {
    if (!isOpen) $('su-badge').classList.add('show');
  }, 3000);

  console.log('[SmartUMKM Widget] ✅ Loaded for store:', STORE_NAME);

})();
