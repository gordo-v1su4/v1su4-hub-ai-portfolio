// A visible cursor for recordings: an arrow that follows real mouse events and a soft ring on click.
// Injected into every page; pointer-events: none, so it never blocks the app.
export const CURSOR_SCRIPT = `(() => {
  if (window.__demoCursor) return; window.__demoCursor = true;
  const mount = () => {
    if (document.getElementById('__demo-cursor')) return;
    const s = document.createElement('style');
    s.textContent = \`
      #__demo-cursor{position:fixed;left:0;top:0;width:22px;height:22px;z-index:2147483647;pointer-events:none;
        transform:translate(-100px,-100px);transition:opacity .2s;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
      .__demo-ring{position:fixed;width:34px;height:34px;margin:-17px 0 0 -17px;border-radius:50%;z-index:2147483646;
        pointer-events:none;border:2px solid rgba(255,255,255,.85);animation:__demo-ring .45s ease-out forwards}
      @keyframes __demo-ring{from{transform:scale(.35);opacity:.9}to{transform:scale(1.15);opacity:0}}
      *{cursor:none!important}\`;
    document.documentElement.appendChild(s);
    const c = document.createElement('div');
    c.id = '__demo-cursor';
    c.innerHTML = '<svg viewBox="0 0 22 22" width="22" height="22"><path d="M3 2l14 8.5-6.2 1.3L8 18z" fill="#f4f4f5" stroke="#0a0a0b" stroke-width="1.3" stroke-linejoin="round"/></svg>';
    document.documentElement.appendChild(c);
  };
  const move = (e) => { mount(); const c = document.getElementById('__demo-cursor'); if (c) c.style.transform = 'translate(' + (e.clientX - 3) + 'px,' + (e.clientY - 2) + 'px)'; };
  const ring = (e) => { const r = document.createElement('div'); r.className = '__demo-ring'; r.style.left = e.clientX + 'px'; r.style.top = e.clientY + 'px'; document.documentElement.appendChild(r); setTimeout(() => r.remove(), 500); };
  addEventListener('mousemove', move, true);
  addEventListener('pointermove', move, true);
  addEventListener('mousedown', ring, true);
  if (document.readyState !== 'loading') mount(); else addEventListener('DOMContentLoaded', mount);
})();`;
