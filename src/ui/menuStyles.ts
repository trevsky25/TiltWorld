// Shared CSS for all menu-style overlays. Injected once on first import.
let injected = false;

export function injectMenuStyles(): void {
  if (injected) return;
  injected = true;
  const style = document.createElement('style');
  style.textContent = `
    .tw-screen {
      position: fixed; inset: 0;
      display: flex; align-items: center; justify-content: center;
      background: radial-gradient(ellipse at center, rgba(8,12,28,0.55), rgba(2,3,8,0.8));
      backdrop-filter: blur(4px);
      pointer-events: none;
      z-index: 12;
      opacity: 0; visibility: hidden;
      transition: opacity 320ms cubic-bezier(.2,.8,.2,1), visibility 320ms;
      font-family: 'Inter', system-ui, -apple-system, sans-serif;
      color: #e8eef7;
    }
    .tw-screen-visible { opacity: 1; visibility: visible; pointer-events: auto; }
    .tw-screen-visible .tw-screen-inner {
      transform: translateY(0) scale(1);
      opacity: 1;
    }
    .tw-screen-inner {
      transform: translateY(14px) scale(0.985);
      opacity: 0;
      transition: transform 480ms cubic-bezier(.2,.8,.2,1), opacity 380ms ease;
      max-width: 920px; width: 88%;
      display: flex; flex-direction: column; align-items: center;
    }
    .tw-screen-title {
      font-size: clamp(48px, 8vw, 92px);
      font-weight: 800;
      letter-spacing: 14px;
      color: #d6fff0;
      text-shadow:
        0 0 24px rgba(102,255,208,0.45),
        0 0 80px rgba(80,255,200,0.18),
        0 6px 30px rgba(0,0,0,0.55);
    }
    .tw-screen-subtitle {
      font-family: 'SF Mono', 'JetBrains Mono', Menlo, monospace;
      font-size: 11px; letter-spacing: 6px; text-transform: uppercase;
      color: #94a4c4; opacity: 0.7;
      margin-top: 6px;
    }
    .tw-screen-section {
      font-family: 'SF Mono', monospace;
      font-size: 10px; letter-spacing: 4px; text-transform: uppercase;
      color: #94a4c4; opacity: 0.65;
      margin: 28px 0 12px;
    }
    .tw-buttons {
      display: flex; flex-direction: column; gap: 12px;
      margin-top: 36px;
      align-items: stretch;
      min-width: 260px;
    }
    .tw-btn {
      pointer-events: auto;
      background: rgba(214,224,244,0.04);
      border: 1px solid rgba(214,224,244,0.18);
      color: #e8eef7;
      font-family: 'Inter', system-ui, sans-serif;
      font-size: 13px; letter-spacing: 5px; text-transform: uppercase;
      font-weight: 500;
      padding: 14px 20px;
      cursor: pointer;
      transition: background 200ms, border-color 200ms, transform 120ms;
      backdrop-filter: blur(2px);
    }
    .tw-btn:hover {
      background: rgba(102,255,208,0.08);
      border-color: rgba(102,255,208,0.5);
      color: #d6fff0;
    }
    .tw-btn:active { transform: scale(0.985); }
    .tw-btn-primary {
      background: rgba(102,255,208,0.12);
      border-color: rgba(102,255,208,0.4);
      color: #d6fff0;
    }
    .tw-btn-primary:hover {
      background: rgba(102,255,208,0.2);
      border-color: rgba(102,255,208,0.7);
    }
    .tw-btn-ghost {
      background: transparent;
      border-color: transparent;
      color: #94a4c4;
      font-size: 11px;
      padding: 10px 16px;
    }
    .tw-btn-ghost:hover {
      background: rgba(214,224,244,0.04);
      color: #e8eef7;
    }
    .tw-row {
      display: flex; gap: 12px; align-items: center; justify-content: center;
      flex-wrap: wrap;
    }
    .tw-back {
      position: absolute; top: 22px; left: 28px;
      pointer-events: auto;
      font-family: 'SF Mono', monospace;
      font-size: 11px; letter-spacing: 4px; text-transform: uppercase;
      color: #94a4c4; cursor: pointer;
      background: none; border: none; padding: 8px;
      transition: color 200ms;
    }
    .tw-back:hover { color: #d6fff0; }
  `;
  document.head.appendChild(style);
}
