"use strict";(()=>{var $="zb-chatbot-widget-root";function _(){if(document.currentScript instanceof HTMLScriptElement)return document.currentScript;let t=document.querySelectorAll("script[data-api-key]");return t.length>0?t[t.length-1]:null}function K(t){var h;let l=(h=t==null?void 0:t.dataset.apiBase)==null?void 0:h.trim();if(l)return l.replace(/\/+$/,"");if(t!=null&&t.src)try{return new URL(t.src).origin}catch(C){}return window.location.origin}function V(t){return`
    :host {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
    }
    .zb-container {
      position: fixed;
      bottom: 20px;
      ${t==="bottom-left"?"left: 20px;":"right: 20px;"}
      z-index: 2147483000;
      display: flex;
      flex-direction: column;
      align-items: ${t==="bottom-left"?"flex-start":"flex-end"};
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
  `}function P(){var D,O,W;if(document.getElementById($))return;let t=_(),l=(O=(D=t==null?void 0:t.dataset.apiKey)==null?void 0:D.trim())!=null?O:"";if(!l)return;let h=(t==null?void 0:t.dataset.position)==="bottom-left"?"bottom-left":"bottom-right",C=((W=t==null?void 0:t.dataset.title)==null?void 0:W.trim())||"AI Assistant",w=K(t),S=`zb_widget_${l.slice(0,12)}`,k=document.createElement("div");k.id=$,document.body.appendChild(k);let E=k.attachShadow({mode:"open"}),H=document.createElement("style");H.textContent=V(h),E.appendChild(H);let s=document.createElement("div");s.className="zb-container",s.innerHTML=`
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
  `,E.appendChild(s);let M=s.querySelector(".zb-panel"),B=s.querySelector(".zb-title"),T=s.querySelector(".zb-archive"),j=s.querySelector(".zb-close"),U=s.querySelector(".zb-launcher"),f=s.querySelector(".zb-messages"),I=s.querySelector(".zb-banner"),N=s.querySelector(".zb-banner-text"),q=s.querySelector(".zb-retry"),F=s.querySelector(".zb-form"),u=s.querySelector(".zb-input"),x=s.querySelector(".zb-send");B.textContent=C;let a=null,r=[],b=!1,y=!1,d=null;function A(){if(a)try{let e={sessionId:a,messages:r};window.sessionStorage.setItem(S,JSON.stringify(e))}catch(e){}}function J(){try{let e=window.sessionStorage.getItem(S);if(!e)return;let n=JSON.parse(e);n.sessionId&&Array.isArray(n.messages)&&(a=n.sessionId,r=n.messages)}catch(e){}}function g(){f.innerHTML="";for(let e of r){let n=document.createElement("div");if(n.className=`zb-msg ${e.role==="user"?"zb-msg-user":"zb-msg-assistant"}`,n.textContent=e.role==="assistant"?e.content.replace(/^\s*\*\s+/gm,"- ").replace(/\*\*([^*]+)\*\*/g,"$1").replace(/\*([^*\n]+)\*/g,"$1").replace(/\*/g,""):e.content,e.sources&&e.sources.length>0){let i=document.createElement("div");i.className="zb-sources";for(let c of e.sources.slice(0,3))if(c.originalUrl){let o=document.createElement("a");o.className="zb-source-chip",o.href=c.originalUrl,o.target="_blank",o.rel="noopener noreferrer",o.textContent=c.sourceName,i.appendChild(o)}else{let o=document.createElement("span");o.className="zb-source-chip",o.textContent=c.sourceName,i.appendChild(o)}n.appendChild(i)}f.appendChild(n)}if(b){let e=document.createElement("div");e.className="zb-msg zb-msg-assistant",e.textContent="Thinking...",f.appendChild(e)}f.scrollTop=f.scrollHeight}function p(e,n){N.textContent=e,q.hidden=!n,I.hidden=!1}function L(){I.hidden=!0,N.textContent=""}async function z(){if(a)return!0;try{let e=await fetch(`${w}/api/public/chat/session`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":l}}),n=await e.json();return!e.ok||!n.sessionId?(p(n.error||"Unable to connect to assistant.",!1),!1):(a=n.sessionId,n.workspaceName&&!(t!=null&&t.dataset.title)&&(B.textContent=n.workspaceName),r.length===0&&n.welcomeMessage&&r.push({role:"assistant",content:n.welcomeMessage}),A(),g(),!0)}catch(e){return p("Network error while connecting. Please try again.",!0),!1}}async function R(e){var c,o;if(b||y||!e.trim())return;if(L(),d=null,!await z()||!a){d=e;return}let i=e.trim();(((c=r[r.length-1])==null?void 0:c.content)!==i||((o=r[r.length-1])==null?void 0:o.role)!=="user")&&r.push({role:"user",content:i}),b=!0,x.disabled=!0,u.value="",g();try{let m=await fetch(`${w}/api/public/chat/message`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":l},body:JSON.stringify({sessionId:a,message:i})}),v=await m.json();if(!m.ok){d=i,p(v.error||"Request failed. Please retry.",m.status>=500||m.status===429);return}r.push({role:"assistant",content:v.reply,sources:v.sources}),v.state==="DISABLED"&&(y=!0,u.disabled=!0,x.disabled=!0,p("This chat session has ended.",!1)),A()}catch(m){d=i,p("Network error. Check your connection and retry.",!0)}finally{b=!1,y||(x.disabled=!1),g()}}J(),g(),U.addEventListener("click",()=>{let e=M.hidden;M.hidden=!e,e&&(z(),u.focus())}),j.addEventListener("click",()=>{M.hidden=!0}),T.addEventListener("click",async()=>{if(!b){T.disabled=!0;try{a&&await fetch(`${w}/api/public/chat/session/archive`,{method:"POST",headers:{"Content-Type":"application/json","x-api-key":l},body:JSON.stringify({sessionId:a})});try{window.sessionStorage.removeItem(S)}catch(e){}a=null,r=[],y=!1,d=null,u.disabled=!1,x.disabled=!1,L(),g(),await z()}catch(e){p("Failed to archive session. Please try again.",!1)}finally{T.disabled=!1}}}),q.addEventListener("click",()=>{d?R(d):(L(),z())}),F.addEventListener("submit",e=>{e.preventDefault(),R(u.value)})}document.readyState==="loading"?document.addEventListener("DOMContentLoaded",P):P();})();
