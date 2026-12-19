const toggle = document.querySelector('[data-menu-toggle]');
const menu = document.querySelector('[data-mobile-menu]');
const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
function enter(element) {
  if (!element || reducedMotion.matches) return;
  element.getAnimations().forEach(animation => animation.cancel());
  element.animate([{opacity: 0, transform: 'translateY(5px)'}, {opacity: 1, transform: 'translateY(0)'}], {duration: 300, easing: 'ease-out'});
}
function closeMenu() { if (!toggle || !menu) return; toggle.setAttribute('aria-expanded', 'false'); menu.hidden = true; }
toggle?.addEventListener('click', () => { const open = toggle.getAttribute('aria-expanded') === 'true'; toggle.setAttribute('aria-expanded', String(!open)); menu.hidden = open; if (!open) enter(menu); });
menu?.querySelectorAll('a').forEach(link => link.addEventListener('click', closeMenu));
document.addEventListener('keydown', event => { if (event.key === 'Escape' && toggle?.getAttribute('aria-expanded') === 'true') { closeMenu(); toggle.focus(); } });
window.matchMedia('(min-width: 768px)').addEventListener('change', event => { if (event.matches) closeMenu(); });
const tabs = [...document.querySelectorAll('[data-preview-tab]')];
function selectTab(tab) {
  const changed = tab.getAttribute('aria-selected') !== 'true';
  tabs.forEach(item => { const selected = item === tab; item.setAttribute('aria-selected', String(selected)); item.tabIndex = selected ? 0 : -1; const panel = document.getElementById(item.getAttribute('aria-controls')); if (panel) { panel.hidden = !selected; if (selected && changed) enter(panel); } });
}
tabs.forEach((tab, index) => {
  tab.addEventListener('click', () => selectTab(tab));
  tab.addEventListener('keydown', event => { let next; if (event.key === 'ArrowDown' || event.key === 'ArrowRight') next = tabs[(index + 1) % tabs.length]; if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') next = tabs[(index + tabs.length - 1) % tabs.length]; if (event.key === 'Home') next = tabs[0]; if (event.key === 'End') next = tabs.at(-1); if (next) { event.preventDefault(); selectTab(next); next.focus(); } });
});
const scene = document.querySelector('[data-preview-scene]');
const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
let tiltFrame = 0;
function resetTilt() {
  cancelAnimationFrame(tiltFrame);
  if (!scene) return;
  delete scene.dataset.tilting;
  scene.style.removeProperty('--tilt-x');
  scene.style.removeProperty('--tilt-y');
}
scene?.addEventListener('pointermove', event => {
  if (reducedMotion.matches || !finePointer.matches || event.pointerType === 'touch') return;
  cancelAnimationFrame(tiltFrame);
  tiltFrame = requestAnimationFrame(() => {
    const rect = scene.getBoundingClientRect();
    const x = Math.max(-0.5, Math.min(0.5, (event.clientX - rect.left) / rect.width - 0.5));
    const y = Math.max(-0.5, Math.min(0.5, (event.clientY - rect.top) / rect.height - 0.5));
    scene.style.setProperty('--tilt-x', `${(-y * 7).toFixed(2)}deg`);
    scene.style.setProperty('--tilt-y', `${(x * 8).toFixed(2)}deg`);
    scene.dataset.tilting = 'true';
  });
});
scene?.addEventListener('pointerleave', resetTilt);
scene?.addEventListener('pointercancel', resetTilt);
window.addEventListener('blur', resetTilt);
finePointer.addEventListener('change', resetTilt);
reducedMotion.addEventListener('change', () => {
  resetTilt();
  if (reducedMotion.matches) document.getAnimations().forEach(animation => animation.cancel());
});

const releaseRoot = document.querySelector('[data-release-endpoint]');
let releaseRequest = 0;
async function refreshRelease() {
  if (!releaseRoot) return;
  const request = ++releaseRequest;
  const status = releaseRoot.querySelector('[data-release-status]');
  const link = releaseRoot.querySelector('[data-release-download]');
  const retry = releaseRoot.querySelector('[data-release-retry]');
  releaseRoot.setAttribute('aria-busy', 'true');
  status.hidden = false;
  status.textContent = 'Consultando a versão disponível…';
  retry.hidden = true;
  releaseRoot.querySelectorAll('[data-release-info], [data-release-integrity]').forEach(element => { element.hidden = true; });
  try {
    const endpoint = new URL(releaseRoot.dataset.releaseEndpoint, location.href);
    const response = await fetch(endpoint, {cache: 'no-store', credentials: 'same-origin', signal: AbortSignal.timeout(15000)});
    if (!response.ok) throw Error('DOWNLOAD_UNAVAILABLE');
    const release = await response.json();
    const parts = /^Venprox-((?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5})\.(?:0|[1-9]\d{0,5}))-(\d{4})(\d{2})(\d{2})\.exe$/.exec(release.file || '');
    if (!parts || release.version !== parts[1] || release.date !== `${parts[2]}-${parts[3]}-${parts[4]}` || !Number.isSafeInteger(release.bytes) || release.bytes < 68 || !/^[a-f0-9]{64}$/.test(release.sha256 || '')) throw Error('INVALID_RELEASE');
    const date = new Date(`${release.date}T00:00:00Z`);
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== release.date) throw Error('INVALID_RELEASE');
    if (request !== releaseRequest) return;
    const values = {
      version: release.version,
      size: `${new Intl.NumberFormat('pt-BR', {maximumFractionDigits: 1}).format(release.bytes / 1048576)} MB`,
      date: new Intl.DateTimeFormat('pt-BR', {timeZone: 'UTC'}).format(date),
      file: release.file,
      sha256: release.sha256
    };
    for (const [name, value] of Object.entries(values)) releaseRoot.querySelector(`[data-release-${name}]`).textContent = value;
    link.href = new URL(release.file, endpoint).href;
    link.download = release.file;
    link.removeAttribute('aria-disabled');
    link.removeAttribute('tabindex');
    releaseRoot.querySelectorAll('[data-release-info], [data-release-integrity]').forEach(element => { element.hidden = false; });
    status.textContent = 'Instalador disponível para download.';
  } catch {
    if (request !== releaseRequest) return;
    link.removeAttribute('href');
    link.removeAttribute('download');
    link.setAttribute('aria-disabled', 'true');
    link.setAttribute('tabindex', '-1');
    status.textContent = 'Download temporariamente indisponível. Tente novamente ou entre em contato com o suporte.';
    retry.hidden = false;
  } finally {
    if (request === releaseRequest) releaseRoot.setAttribute('aria-busy', 'false');
  }
}
releaseRoot?.querySelector('[data-release-retry]').addEventListener('click', refreshRelease);
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void refreshRelease(); });
window.addEventListener('pageshow', event => { if (event.persisted) void refreshRelease(); });
void refreshRelease();
