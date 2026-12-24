// A single menu for both the Svelte layouts and the standalone WebGL pages.
// Keep each layout's own button, link and canvas styles outside the menu.
const versions = [
  ['Editorial', '/'],
  ['Cut', '/cut.html'],
  ['Glitch', '/glitch'],
  ['Wow', '/#/wow'],
  ['Sim', '/sim'],
  ['Scope', '/scope'],
  ['Slit', '/slit'],
  ['Compare', '/redesign'],
] as const;

class SiteVersions extends HTMLElement {
  private listeners?: AbortController;

  disconnectedCallback() {
    this.listeners?.abort();
  }

  connectedCallback() {
    if (this.shadowRoot) return;
    const root = this.attachShadow({ mode: 'open' });
    const current = /^\/redesign(?:\.html)?\/?$/.test(location.pathname) ? 'Compare' : this.getAttribute('current');
    root.innerHTML = `
      <style>
        :host { display:inline-flex; align-items:center; margin-right:auto; pointer-events:auto; }
        button, nav { font: 500 13px/1.25 system-ui, sans-serif; letter-spacing:normal; text-transform:none; }
        button {
          display:flex; align-items:center; justify-content:center; gap:6px;
          min-width:32px; min-height:36px; border:0; padding:0; background:none;
          color:#a9abb4; cursor:pointer; -webkit-tap-highlight-color:transparent;
        }
        button:hover, button:has(+ :popover-open) { color:#fff; }
        button:has(+ :popover-open) svg { transform:rotate(180deg); }
        button span { font: 400 10px/1 "Space Mono", monospace; text-transform:uppercase; letter-spacing:.12em; }
        nav {
          box-sizing:border-box; position:fixed; inset:auto; margin:0; padding:6px;
          width:min(236px, 94vw); overflow:auto; overscroll-behavior:contain;
          border:0; border-radius:10px; color:#e3e3ea; background:#131419f2;
          box-shadow:0 14px 44px #0009, inset 0 1px #ffffff12;
          backdrop-filter:blur(22px); -webkit-backdrop-filter:blur(22px);
        }
        a {
          display:flex; align-items:center; padding:0 10px; min-height:36px;
          border-radius:5px; color:inherit; text-decoration:none;
        }
        a[aria-current] { background:#ffffff0e; color:#b3d1ff; }
        a:hover, a:focus-visible { background:#ffffff17; color:white; }
        a:last-child { margin-top:6px; }
        small { margin-left:auto; color:#a8aab6; font:11px ui-monospace,monospace; }
        svg { flex:none; }
        a svg { margin-left:7px; }
        @media (pointer:coarse) { a { min-height:43px } }
      </style>
      <button type="button" popovertarget="versions" aria-label="Website versions" title="Website versions">
        ${current === 'Editorial' ? '<span>Versions</span>' : ''}
        <svg width="13" height="13" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><path d="m3 6 5 5 5-5"/></svg>
      </button>
      <nav popover id="versions" aria-label="Website versions">
        ${versions.map(([name, url]) => `
          <a href="${url}" ${current === name ? 'aria-current="page"' : ''}>
            ${name}
            ${current === name ? '<svg width="12" height="12" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><path d="m2 8 4 4 8-8"/></svg>' : ''}
            <small>${url}</small>
          </a>`).join('')}
      </nav>`;

    const trigger = root.querySelector('button')!;
    const menu = root.querySelector('nav')!;
    const place = () => {
      const rect = trigger.getBoundingClientRect();
      menu.style.left = Math.max(10, Math.min(rect.left, innerWidth - 246)) + 'px';
      const top = Math.max(8, rect.bottom + 4);
      menu.style.top = top + 'px';
      menu.style.maxHeight = 'calc(100dvh - ' + (top + 12) + 'px)';
    };
    menu.addEventListener('beforetoggle', event => {
      this.listeners?.abort();
      if (event.newState !== 'open') return;
      place();
      this.listeners = new AbortController();
      const { signal } = this.listeners;
      window.addEventListener('resize', place, { signal });
      window.addEventListener('scroll', place, { signal });
    });
    menu.addEventListener('click', () => menu.hidePopover());
    this.addEventListener('keydown', event => {
      // Keep the gallery's arrow and Escape shortcuts out of this interaction.
      if (menu.matches(':popover-open')) event.stopPropagation();
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      event.preventDefault();
      event.stopPropagation();
      if (!menu.matches(':popover-open')) menu.showPopover();
      const links = Array.from(menu.querySelectorAll('a'));
      const i = links.findIndex(link => link === root.activeElement);
      const next = event.key === 'ArrowDown' ? i + 1 : (i <= 0 ? links.length : i) - 1;
      links[next % links.length].focus();
    });
  }
}

if (!customElements.get('site-versions')) customElements.define('site-versions', SiteVersions);
