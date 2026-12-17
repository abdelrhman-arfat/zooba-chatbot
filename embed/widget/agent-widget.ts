interface WidgetSource {
  sourceName: string;
  originalUrl?: string;
}

interface WidgetMessage {
  role: "user" | "assistant";
  content: string;
  sources?: WidgetSource[];
}

interface StoredWidgetState {
  sessionId: string;
  messages: WidgetMessage[];
}

interface SessionResponse {
  sessionId: string;
  workspaceName?: string;
  welcomeMessage?: string;
  error?: string;
}

interface MessageResponse {
  sessionId: string;
  reply: string;
  sources?: WidgetSource[];
  state?: "ACTIVE" | "DISABLED";
  error?: string;
}

const ROOT_ID = "zb-chatbot-widget-root";

function getCurrentScriptElement(): HTMLScriptElement | null {
  if (document.currentScript instanceof HTMLScriptElement) {
    return document.currentScript;
  }
  const scripts = document.querySelectorAll<HTMLScriptElement>(
    "script[data-api-key]"
  );
  return scripts.length > 0 ? scripts[scripts.length - 1] : null;
}

function resolveApiBase(scriptEl: HTMLScriptElement | null): string {
  const override = scriptEl?.dataset.apiBase?.trim();
  if (override) {
    return override.replace(/\/+$/, "");
  }
  if (scriptEl?.src) {
    try {
      return new URL(scriptEl.src).origin;
    } catch {
      // Fallback to current origin
    }
  }
  return window.location.origin;
}

function createWidgetStyles(position: "bottom-right" | "bottom-left"): string {
  const sideRule =
    position === "bottom-left" ? "left: 20px;" : "right: 20px;";
  return `
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .zb-container {
      position: fixed;
      bottom: 20px;
      ${sideRule}
      z-index: 2147483000;
      display: flex;
      flex-direction: column;
      align-items: ${position === "bottom-left" ? "flex-start" : "flex-end"};
      gap: 12px;
    }
    .zb-launcher {
      width: 56px;
      height: 56px;
      border-radius: 9999px;
      border: none;
      background: #111827;
      color: #ffffff;
      cursor: pointer;
      display: flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 10px 25px rgba(0, 0, 0, 0.22);
      transition: transform 150ms ease, background 150ms ease;
    }
    .zb-launcher:hover {
      background: #1f2937;
    }
    .zb-panel {
      width: min(380px, calc(100vw - 32px));
      height: min(560px, calc(100vh - 104px));
      background: #ffffff;
      color: #111827;
      border: 1px solid #e5e7eb;
      border-radius: 20px;
      box-shadow: 0 20px 50px rgba(0, 0, 0, 0.18);
      display: flex;
      flex-direction: column;
      overflow: hidden;
    }
    .zb-panel[hidden] {
      display: none;
    }
    .zb-header {
      padding: 14px 16px;
      background: #111827;
      color: #ffffff;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }
    .zb-title {
      font-size: 14px;
      font-weight: 600;
      margin: 0;
    }
    .zb-close {
      background: transparent;
      border: none;
      color: #d1d5db;
      cursor: pointer;
      font-size: 18px;
      line-height: 1;
      padding: 4px;
    }
    .zb-close:hover {
      color: #ffffff;
    }
    .zb-messages {
      flex: 1;
      overflow-y: auto;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
      background: #f9fafb;
    }
    .zb-msg {
      max-width: 85%;
      padding: 10px 12px;
      border-radius: 14px;
      font-size: 13px;
      line-height: 1.45;
      white-space: pre-wrap;
      word-break: break-word;
    }
    .zb-msg-user {
      align-self: flex-end;
      background: #111827;
      color: #ffffff;
      border-bottom-right-radius: 4px;
    }
    .zb-msg-assistant {
      align-self: flex-start;
      background: #ffffff;
      color: #111827;
      border: 1px solid #e5e7eb;
      border-bottom-left-radius: 4px;
    }
    .zb-sources {
      margin-top: 6px;
      padding-top: 6px;
      border-top: 1px solid #e5e7eb;
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }
    .zb-source-chip {
      font-size: 11px;
      color: #374151;
      background: #f3f4f6;
      padding: 2px 8px;
      border-radius: 9999px;
      text-decoration: none;
    }
    .zb-banner {
      padding: 8px 12px;
      background: #fef2f2;
      color: #991b1b;
      border-top: 1px solid #fecaca;
      font-size: 12px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
    }
    .zb-banner[hidden] {
      display: none;
    }
    .zb-retry {
      background: #991b1b;
      color: #ffffff;
      border: none;
      border-radius: 6px;
      padding: 4px 8px;
      font-size: 11px;
      cursor: pointer;
    }
    .zb-form {
      padding: 10px 12px;
      border-top: 1px solid #e5e7eb;
      background: #ffffff;
      display: flex;
      gap: 8px;
      align-items: center;
    }
    .zb-input {
      flex: 1;
      border: 1px solid #d1d5db;
      border-radius: 10px;
      padding: 9px 12px;
      font-size: 13px;
      outline: none;
      color: #111827;
      background: #ffffff;
    }
    .zb-input:focus {
      border-color: #111827;
    }
    .zb-send {
      border: none;
      border-radius: 10px;
      background: #111827;
      color: #ffffff;
      padding: 9px 14px;
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
    }
    .zb-send:disabled {
      opacity: 0.5;
      cursor: not-allowed;
    }
  `;
}

function initWidget(): void {
  if (document.getElementById(ROOT_ID)) {
    return;
  }

  const scriptEl = getCurrentScriptElement();
  const apiKey = scriptEl?.dataset.apiKey?.trim() ?? "";
  if (!apiKey) {
    return;
  }

  const position =
    scriptEl?.dataset.position === "bottom-left"
      ? "bottom-left"
      : "bottom-right";
  const customTitle = scriptEl?.dataset.title?.trim() || "AI Assistant";
  const apiBase = resolveApiBase(scriptEl);
  const storageKey = `zb_widget_${apiKey.slice(0, 12)}`;

  const host = document.createElement("div");
  host.id = ROOT_ID;
  document.body.appendChild(host);

  const shadow = host.attachShadow({ mode: "open" });
  const style = document.createElement("style");
  style.textContent = createWidgetStyles(position);
  shadow.appendChild(style);

  const container = document.createElement("div");
  container.className = "zb-container";
  container.innerHTML = `
    <div class="zb-panel" hidden>
      <div class="zb-header">
        <h2 class="zb-title"></h2>
        <div style="display:flex;align-items:center;gap:6px;">
          <button type="button" class="zb-archive" title="Archive & start new chat" aria-label="Archive session" style="background:rgba(255,255,255,0.16);border:none;color:#ffffff;font-size:12px;padding:4px 8px;border-radius:8px;cursor:pointer;">Archive</button>
          <button type="button" class="zb-close" aria-label="Close chat">&times;</button>
        </div>
      </div>
      <div class="zb-messages" aria-live="polite"></div>
      <div class="zb-banner" hidden>
        <span class="zb-banner-text"></span>
        <button type="button" class="zb-retry">Retry</button>
      </div>
      <form class="zb-form">
        <input type="text" class="zb-input" placeholder="Ask a question..." maxlength="2000" />
        <button type="submit" class="zb-send">Send</button>
      </form>
    </div>
    <button type="button" class="zb-launcher" aria-label="Open chat">
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path>
      </svg>
    </button>
  `;
  shadow.appendChild(container);

  const panel = container.querySelector<HTMLDivElement>(".zb-panel")!;
  const titleEl = container.querySelector<HTMLHeadingElement>(".zb-title")!;
  const archiveBtn = container.querySelector<HTMLButtonElement>(".zb-archive")!;
  const closeBtn = container.querySelector<HTMLButtonElement>(".zb-close")!;
  const launcherBtn = container.querySelector<HTMLButtonElement>(".zb-launcher")!;
  const messagesEl = container.querySelector<HTMLDivElement>(".zb-messages")!;
  const bannerEl = container.querySelector<HTMLDivElement>(".zb-banner")!;
  const bannerTextEl = container.querySelector<HTMLSpanElement>(".zb-banner-text")!;
  const retryBtn = container.querySelector<HTMLButtonElement>(".zb-retry")!;
  const formEl = container.querySelector<HTMLFormElement>(".zb-form")!;
  const inputEl = container.querySelector<HTMLInputElement>(".zb-input")!;
  const sendBtn = container.querySelector<HTMLButtonElement>(".zb-send")!;

  titleEl.textContent = customTitle;

  let sessionId: string | null = null;
  let messages: WidgetMessage[] = [];
  let isSending = false;
  let isDisabled = false;
  let lastFailedMessage: string | null = null;

  function saveState(): void {
    if (!sessionId) return;
    try {
      const state: StoredWidgetState = { sessionId, messages };
      window.sessionStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors
    }
  }

  function loadState(): void {
    try {
      const raw = window.sessionStorage.getItem(storageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<StoredWidgetState>;
      if (parsed.sessionId && Array.isArray(parsed.messages)) {
        sessionId = parsed.sessionId;
        messages = parsed.messages;
      }
    } catch {
      // Ignore malformed storage
    }
  }

  function renderMessages(): void {
    messagesEl.innerHTML = "";
    for (const msg of messages) {
      const bubble = document.createElement("div");
      bubble.className = `zb-msg ${
        msg.role === "user" ? "zb-msg-user" : "zb-msg-assistant"
      }`;
      bubble.textContent =
        msg.role === "assistant"
          ? msg.content
              .replace(/^\s*\*\s+/gm, "- ")
              .replace(/\*\*([^*]+)\*\*/g, "$1")
              .replace(/\*([^*\n]+)\*/g, "$1")
              .replace(/\*/g, "")
          : msg.content;

      if (msg.sources && msg.sources.length > 0) {
        const sourcesRow = document.createElement("div");
        sourcesRow.className = "zb-sources";
        for (const src of msg.sources.slice(0, 3)) {
          if (src.originalUrl) {
            const link = document.createElement("a");
            link.className = "zb-source-chip";
            link.href = src.originalUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = src.sourceName;
            sourcesRow.appendChild(link);
          } else {
            const chip = document.createElement("span");
            chip.className = "zb-source-chip";
            chip.textContent = src.sourceName;
            sourcesRow.appendChild(chip);
          }
        }
        bubble.appendChild(sourcesRow);
      }
      messagesEl.appendChild(bubble);
    }

    if (isSending) {
      const loadingBubble = document.createElement("div");
      loadingBubble.className = "zb-msg zb-msg-assistant";
      loadingBubble.textContent = "Thinking...";
      messagesEl.appendChild(loadingBubble);
    }

    messagesEl.scrollTop = messagesEl.scrollHeight;
  }

  function showError(message: string, canRetry: boolean): void {
    bannerTextEl.textContent = message;
    retryBtn.hidden = !canRetry;
    bannerEl.hidden = false;
  }

  function clearError(): void {
    bannerEl.hidden = true;
    bannerTextEl.textContent = "";
  }

  async function ensureSession(): Promise<boolean> {
    if (sessionId) return true;
    try {
      const response = await fetch(`${apiBase}/api/public/chat/session`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
      });
      const data = (await response.json()) as SessionResponse;
      if (!response.ok || !data.sessionId) {
        showError(data.error || "Unable to connect to assistant.", false);
        return false;
      }

      sessionId = data.sessionId;
      if (data.workspaceName && !scriptEl?.dataset.title) {
        titleEl.textContent = data.workspaceName;
      }
      if (messages.length === 0 && data.welcomeMessage) {
        messages.push({ role: "assistant", content: data.welcomeMessage });
      }
      saveState();
      renderMessages();
      return true;
    } catch {
      showError("Network error while connecting. Please try again.", true);
      return false;
    }
  }

  async function sendMessage(text: string): Promise<void> {
    if (isSending || isDisabled || !text.trim()) return;
    clearError();
    lastFailedMessage = null;

    const ready = await ensureSession();
    if (!ready || !sessionId) {
      lastFailedMessage = text;
      return;
    }

    const trimmed = text.trim();
    if (messages[messages.length - 1]?.content !== trimmed || messages[messages.length - 1]?.role !== "user") {
      messages.push({ role: "user", content: trimmed });
    }
    isSending = true;
    sendBtn.disabled = true;
    inputEl.value = "";
    renderMessages();

    try {
      const response = await fetch(`${apiBase}/api/public/chat/message`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-api-key": apiKey,
        },
        body: JSON.stringify({ sessionId, message: trimmed }),
      });

      const data = (await response.json()) as MessageResponse;
      if (!response.ok) {
        lastFailedMessage = trimmed;
        showError(data.error || "Request failed. Please retry.", response.status >= 500 || response.status === 429);
        return;
      }

      messages.push({
        role: "assistant",
        content: data.reply,
        sources: data.sources,
      });

      if (data.state === "DISABLED") {
        isDisabled = true;
        inputEl.disabled = true;
        sendBtn.disabled = true;
        showError("This chat session has ended.", false);
      }

      saveState();
    } catch {
      lastFailedMessage = trimmed;
      showError("Network error. Check your connection and retry.", true);
    } finally {
      isSending = false;
      if (!isDisabled) {
        sendBtn.disabled = false;
      }
      renderMessages();
    }
  }

  loadState();
  renderMessages();

  launcherBtn.addEventListener("click", () => {
    const opening = panel.hidden;
    panel.hidden = !opening;
    if (opening) {
      void ensureSession();
      inputEl.focus();
    }
  });

  closeBtn.addEventListener("click", () => {
    panel.hidden = true;
  });

  archiveBtn.addEventListener("click", async () => {
    if (isSending) return;
    archiveBtn.disabled = true;
    try {
      if (sessionId) {
        await fetch(`${apiBase}/api/public/chat/session/archive`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-api-key": apiKey,
          },
          body: JSON.stringify({ sessionId }),
        });
      }
      try {
        window.sessionStorage.removeItem(storageKey);
      } catch {
        // Ignore storage errors
      }
      sessionId = null;
      messages = [];
      isDisabled = false;
      lastFailedMessage = null;
      inputEl.disabled = false;
      sendBtn.disabled = false;
      clearError();
      renderMessages();
      await ensureSession();
    } catch {
      showError("Failed to archive session. Please try again.", false);
    } finally {
      archiveBtn.disabled = false;
    }
  });

  retryBtn.addEventListener("click", () => {
    if (lastFailedMessage) {
      void sendMessage(lastFailedMessage);
    } else {
      clearError();
      void ensureSession();
    }
  });

  formEl.addEventListener("submit", (event) => {
    event.preventDefault();
    void sendMessage(inputEl.value);
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initWidget);
} else {
  initWidget();
}
