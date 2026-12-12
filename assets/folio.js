(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const pageData = JSON.parse($('#site-data')?.textContent || '{}');
  const base = pageData.base || '';
  const escape = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  const icon = name => `<svg class="icon" aria-hidden="true"><use href="${base}assets/icons.svg#${escape(name)}"/></svg>`;
  document.documentElement.classList.add('js');
  const companion = $('.astronaut-launch');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  companion?.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType === 'touch') return;
    const bounds = companion.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - .5;
    const y = (event.clientY - bounds.top) / bounds.height - .5;
    companion.style.setProperty('--pet-x', `${x * 7}px`);
    companion.style.setProperty('--pet-y', `${y * 5}px`);
    companion.style.setProperty('--pet-turn', `${x * 9}deg`);
  });
  companion?.addEventListener('pointerleave', () => {
    ['--pet-x','--pet-y','--pet-turn'].forEach(property => companion.style.removeProperty(property));
  });

  function syncThemeControl() {
    const dark = document.documentElement.dataset.theme === 'dark';
    $$('[data-theme-toggle]').forEach(button => {
      const name = `Switch to ${dark ? 'light' : 'dark'} theme`;
      button.setAttribute('aria-label', name);
      button.innerHTML = `${icon(dark ? 'sun' : 'moon')}<span class="dock-tooltip">${dark ? 'Light' : 'Dark'} theme</span>`;
    });
    $('meta[name="theme-color"]')?.setAttribute('content', dark ? '#08090a' : '#ffffff');
  }
  $$('[data-theme-toggle]').forEach(button => button.addEventListener('click', () => {
    const theme = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
    document.documentElement.dataset.theme = theme;
    try { localStorage.setItem('anoorag-minimal-theme', theme); } catch { /* Private browsing can block storage. */ }
    syncThemeControl();
  }));
  syncThemeControl();

  let toastTimer;
  function notify(message) {
    const toast = $('#toast');
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 3000);
  }
  $$('[data-copy-email]').forEach(button => button.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText('anooragsingh0007@gmail.com');
      button.innerHTML = `${icon('check')}<span class="copy-label">Copied</span>`;
      button.setAttribute('aria-label','Email address copied');
      notify('Email copied. Say hello!');
      setTimeout(() => { button.innerHTML = `${icon('copy')}<span class="copy-label">Copy</span>`; button.setAttribute('aria-label','Copy email address'); }, 2200);
    } catch {
      const selection = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents($('.email-link'));
      selection.removeAllRanges(); selection.addRange(range);
      notify('Email selected. Use your device’s Copy command.');
    }
  }));

  const year = new Intl.DateTimeFormat('en', {year:'numeric', timeZone:'Asia/Kolkata'}).format(new Date());
  $$('[data-year]').forEach(element => { element.textContent = year; });

  $$('[data-tour-view]').forEach(button => button.addEventListener('click', () => {
    const tour = button.closest('.project-tour');
    $$('[data-tour-view]', tour).forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    $$('[data-tour-panel]', tour).forEach(panel => {
      panel.hidden = panel.dataset.tourPanel !== button.dataset.tourView;
      if (!panel.hidden && panel.dataset.previewUrl && !panel.querySelector('iframe')) {
        const frame = document.createElement('iframe');
        frame.src = panel.dataset.previewUrl;
        frame.title = `${panel.dataset.previewTitle} interactive demo`;
        frame.loading = 'lazy';
        frame.referrerPolicy = 'no-referrer';
        frame.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups');
        panel.append(frame);
      }
    });
  }));

  // Cache only public activity; a failed request keeps the last useful result visible.
  const activityList = $('#activity-list');
  if (activityList) {
    const status = $('#activity-status');
    const refresh = $('#activity-refresh');
    const cacheKey = 'anoorag-public-activity-v1';
    let cached;
    try { cached = JSON.parse(localStorage.getItem(cacheKey)); } catch {}
    function renderActivity(data, stale = false) {
      activityList.replaceChildren();
      data.items.forEach(item => {
        const row = document.createElement('li');
        const link = document.createElement('a');
        link.href = item.url; link.target = '_blank'; link.rel = 'noopener noreferrer';
        const title = document.createElement('span'); title.textContent = item.label;
        const repo = document.createElement('small'); repo.textContent = item.repo;
        const time = document.createElement('time'); time.dateTime = item.date;
        time.textContent = new Date(item.date).toLocaleDateString('en', {month:'short',day:'numeric'});
        link.append(title, repo, time); row.append(link); activityList.append(row);
      });
      status.textContent = `${stale ? 'Saved activity' : 'Public activity'} · Updated ${new Date(data.fetchedAt).toLocaleString('en', {month:'short',day:'numeric',hour:'numeric',minute:'2-digit'})}`;
    }
    const validCache = cached && Array.isArray(cached.items) && Number.isFinite(cached.fetchedAt);
    if (validCache) renderActivity(cached, true);
    let busy = false;
    async function loadActivity(force = false) {
      if (busy) return;
      if (!force && validCache && Date.now() - cached.fetchedAt < 900000) { renderActivity(cached); refresh.hidden = false; return; }
      busy = true; refresh.disabled = true;
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      try {
        const response = await fetch('https://api.github.com/users/anooragsingh07/events/public?per_page=30', {signal:controller.signal,headers:{Accept:'application/vnd.github+json'}});
        if (!response.ok) throw new Error('Activity unavailable');
        const events = await response.json();
        const labels = {PushEvent:'Pushed code',CreateEvent:'Created something new',PullRequestEvent:'Worked on a pull request',IssuesEvent:'Worked on an issue',ReleaseEvent:'Published a release',ForkEvent:'Forked a repository'};
        const items = events.filter(event => labels[event.type] && /^[\w.-]+\/[\w.-]+$/.test(event.repo?.name) && Number.isFinite(Date.parse(event.created_at))).slice(0,4).map(event => ({label:labels[event.type],repo:event.repo.name.replace('anooragsingh07/',''),date:event.created_at,url:`https://github.com/${event.repo.name}`}));
        if (!items.length) { status.textContent = 'No recent public activity to show. Explore my repositories above.'; return; }
        cached = {items,fetchedAt:Date.now()};
        renderActivity(cached);
        try { localStorage.setItem(cacheKey, JSON.stringify(cached)); } catch {}
      } catch {
        if (cached?.items) renderActivity(cached,true);
        else status.textContent = 'Live activity is unavailable right now. You can still explore my GitHub profile.';
      } finally { clearTimeout(timeout); busy = false; refresh.disabled = false; refresh.hidden = false; }
    }
    refresh.addEventListener('click', () => loadActivity(true));
    loadActivity();
  }

  // Anchor URLs open their corresponding native disclosure, even from another page.
  let category = 'All';
  if ($('#project-search')) {
    $('#project-search').value = new URLSearchParams(location.search).get('skill') || '';
  }
  function revealLinkedProject(fragment = location.hash.slice(1)) {
    let id;
    try { id = decodeURIComponent(fragment); } catch { return; }
    const project = document.getElementById(id);
    if (project?.matches('details.project-row')) {
      if (project.hidden) {
        category = 'All';
        if ($('#project-search')) $('#project-search').value = '';
        $$('[data-filter]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === 'All')));
        applyProjectFilters();
      }
      project.open = true;
      project.scrollIntoView({block:'start', behavior:'instant'});
      $('summary', project)?.focus({preventScroll:true});
    }
  }
  window.addEventListener('hashchange', () => revealLinkedProject());
  revealLinkedProject();

  function applyProjectFilters() {
    const query = normalize(($('#project-search')?.value || '').trim());
    let count = 0;
    $$('.project-archive .project-row').forEach(project => {
      const show = (category === 'All' || project.dataset.category === category) && normalize(project.dataset.search).includes(query);
      project.hidden = !show;
      if (show) count++;
    });
    if ($('#project-count')) $('#project-count').textContent = `${count} ${count === 1 ? 'project' : 'projects'}${category !== 'All' ? ` · ${category}` : ''}`;
    if ($('#project-empty')) $('#project-empty').hidden = count !== 0;
  }
  $('#project-search')?.addEventListener('input', applyProjectFilters);
  if ($('#project-search')) applyProjectFilters();
  $$('[data-filter]').forEach(button => button.addEventListener('click', () => {
    category = button.dataset.filter;
    $$('[data-filter]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    applyProjectFilters();
  }));

  const commands = [
    {title:'Home',href:`${base}index.html#home`,icon:'home',type:'Page'},
    {title:'All projects',href:`${base}projects.html`,icon:'folder',type:'Page'},
    {title:'About & education',href:`${base}index.html#about`,icon:'graduation',type:'Section'},
    {title:'Writing & notes',href:`${base}blog/index.html`,icon:'book',type:'Page'},
    {title:'Get in touch',href:`${base}index.html#contact`,icon:'mail',type:'Section'},
    {title:'View résumé',href:`${base}resume/Resume.pdf`,icon:'file',type:'PDF',external:true},
    ...(pageData.projects || []).map(project => ({title:project.title,keywords:project.id,href:`${base}projects.html#${project.id}`,icon:project.icon,type:'Project'}))
  ];
  function renderCommands() {
    const query = normalize($('#command-search').value.trim());
    const found = commands.filter(command => normalize(`${command.title} ${command.keywords || ''}`).includes(query));
    $('#command-results').innerHTML = found.length ? found.map(command => `<a class="command-option" href="${escape(command.href)}" ${command.external ? 'target="_blank" rel="noopener noreferrer"' : ''}>${icon(command.icon)}<span>${escape(command.title)}</span><small>${command.type}</small></a>`).join('') : '<p class="empty-state">No matches. Try a project name or “résumé”.</p>';
  }
  function openCommands() {
    if ($('#orbit-dialog')?.open) return;
    const dialog = $('#command-dialog');
    if (!dialog || dialog.open) return;
    $('#command-search').value = '';
    renderCommands();
    dialog.showModal();
    $('#command-search').focus();
  }
  $$('[data-command]').forEach(button => button.addEventListener('click', openCommands));
  $('#command-search')?.addEventListener('input', renderCommands);
  $('#command-search')?.addEventListener('keydown', event => {
    if (event.key === 'ArrowDown') { event.preventDefault(); $('.command-option')?.focus(); }
    if (event.key === 'Enter') { event.preventDefault(); $('.command-option')?.click(); }
  });
  $('#command-results')?.addEventListener('keydown', event => {
    const options = $$('.command-option');
    const index = options.indexOf(document.activeElement);
    if (event.key === 'ArrowDown') { event.preventDefault(); options[Math.min(index + 1, options.length - 1)]?.focus(); }
    if (event.key === 'ArrowUp') { event.preventDefault(); if (index <= 0) $('#command-search').focus(); else options[index - 1].focus(); }
  });
  $('#command-results')?.addEventListener('click', event => {
    const link = event.target.closest('.command-option');
    if (!link) return;
    $('#command-dialog').close();
    const target = new URL(link.href);
    if (target.origin === location.origin && target.pathname === location.pathname && target.hash) revealLinkedProject(target.hash.slice(1));
  });
  $('[data-close-dialog]')?.addEventListener('click', () => $('#command-dialog').close());
  $('#command-dialog')?.addEventListener('click', event => {
    if (event.target !== event.currentTarget) return;
    const bounds = event.currentTarget.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right || event.clientY < bounds.top || event.clientY > bounds.bottom) event.currentTarget.close();
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && $('#command-dialog')?.open) {
      event.preventDefault();
      $('#command-dialog').close();
      return;
    }
    if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault();
      if ($('#command-dialog')?.open) $('#command-dialog').close(); else openCommands();
    }
  });
})();
