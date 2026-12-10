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

  // Anchor URLs open their corresponding native disclosure, even from another page.
  let category = 'All';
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
