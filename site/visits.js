(() => {
  // Keep previews and local development out of the public visitor counter.
  if (location.hostname !== 'conceptxjobs.pages.dev') return;
  const key = 'cxjobs:last-visit:v1';
  async function count() {
    let last;
    try { last = Number(localStorage.getItem(key)); } catch { last = NaN; }
    const now = Date.now();
    const start = Number.isFinite(last) && (!last || now - last >= 1800000);
    const response = await fetch('/api/visits', start ? {
      method:'POST', headers:{'X-Visit':last ? 'return' : 'first'}, cache:'no-store'
    } : {cache:'no-store'});
    if (!response.ok) return;
    const {visits, visitors, since} = await response.json();
    if (![visits, visitors].every(Number.isSafeInteger)) return;
    try { localStorage.setItem(key, String(now)); } catch {}
    const date = new Date(since+'T00:00:00Z').toLocaleDateString('en-GB', {
      day:'numeric',month:'short',year:'numeric',timeZone:'UTC'
    });
    const badge = document.getElementById('visits');
    badge.textContent = visits.toLocaleString('en-IN') + (visits === 1 ? ' total visit' : ' total visits');
    const details = document.getElementById('visitors');
    details.textContent = visitors.toLocaleString('en-IN') +
      (visitors === 1 ? ' estimated visitor' : ' estimated visitors') + ' since ' + date;
    badge.title = details.textContent;
    details.hidden = badge.hidden = false;
  }
  function run() {
    if (document.visibilityState !== 'visible') return;
    document.removeEventListener('visibilitychange',run);
    const task = navigator.locks ? navigator.locks.request(key,count) : count();
    task.catch(() => {
  // Keep previews and local development out of the public visitor counter.
  if (location.hostname !== 'conceptxjobs.pages.dev') return;});
  }
  document.addEventListener('visibilitychange',run);
  run();
})();
