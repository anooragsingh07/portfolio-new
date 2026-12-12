const fs = require('node:fs');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const config = JSON.parse(fs.readFileSync(path.join(root, 'site.config.json'), 'utf8'));
const siteUrl = (process.env.SITE_URL || config.siteUrl).replace(/\/$/, '');
if (!/^https?:\/\//.test(siteUrl)) throw new Error('SITE_URL must be an absolute HTTP(S) URL.');
const projects = JSON.parse(fs.readFileSync(path.join(root, 'content/projects.json'), 'utf8'));
const posts = JSON.parse(fs.readFileSync(path.join(root, 'content/posts.json'), 'utf8'));
const esc = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
const icon = (name, base = '') => `<svg class="icon" aria-hidden="true"><use href="${base}assets/icons.svg#${esc(name)}"/></svg>`;
const external = 'target="_blank" rel="noopener noreferrer"';
const write = (name, content) => {
  const file = path.join(root, name);
  fs.mkdirSync(path.dirname(file), {recursive:true});
  fs.writeFileSync(file, content, 'utf8');
};
const themeScript = `<script>try{document.documentElement.dataset.theme=localStorage.getItem('anoorag-minimal-theme')||'dark'}catch{}</script>`;
const projectIcons = {prms:'folder','ai-assistant':'spark','campus-care':'heart',flights:'plane','car-dealership':'car','cpu-schedsim':'cpu',shopkart:'bag','smart-shelf':'grid','mind-minute':'heart','finance-tracker':'chart','landing-pages':'code'};

function projectRow(project) {
  const search = `${project.title} ${project.category} ${project.stack.join(' ')} ${project.description}`;
  const tour = `<div class="project-tour" aria-label="Explore ${esc(project.title)}"><div class="tour-controls" role="group" aria-label="Project views"><button data-tour-view="overview" aria-pressed="true">Overview</button><button data-tour-view="features" aria-pressed="false">Features</button>${project.live?'<button data-tour-view="live" aria-pressed="false">Try it here ↗</button>':''}</div><div data-tour-panel="overview"><p>${esc(project.tagline)}</p><span class="tour-caption">${esc(project.category)} · ${esc(project.stack.join(' / '))}</span></div><div data-tour-panel="features" hidden><ul>${project.features.map(feature=>`<li>${esc(feature)}</li>`).join('')}</ul></div>${project.live?`<div data-tour-panel="live" data-preview-url="${esc(project.live)}" data-preview-title="${esc(project.title)}" hidden><p class="preview-note">Interactive preview · <a href="${esc(project.live)}" ${external}>Open full demo ↗</a></p><p class="preview-note">If the demo blocks embedding, use the full demo link.</p></div>`:''}</div>`;
  return `<details class="project-row" id="${project.id}" data-category="${esc(project.category)}" data-search="${esc(search)}">
  <summary><span class="project-mark ${project.id}">${icon(projectIcons[project.id])}</span><span class="row-content"><span class="row-top"><span class="project-name">${esc(project.title)}${icon('chevron')}</span><span class="row-date">${esc(project.date)}</span></span><span class="row-subtitle">${esc(project.subtitle || project.stack.slice(0,3).join(' · '))}</span></span></summary>
  <div class="project-details"><p>${esc(project.description)}</p>${tour}<ul class="project-tags" aria-label="Technologies">${project.stack.map(tag=>`<li><a href="projects.html?skill=${encodeURIComponent(tag)}" aria-label="Explore projects using ${esc(tag)}">${esc(tag)}</a></li>`).join('')}</ul><div class="project-links">${project.live?`<a class="primary-link" href="${esc(project.live)}" ${external}>${icon('grid')}Live demo</a>`:''}${project.code?`<a href="${esc(project.code)}" ${external}>${icon('github')}Source code</a>`:''}${project.resume?`<a href="resume/Resume.pdf" ${external}>${icon('file')}Read in résumé</a>`:''}</div></div>
</details>`;
}

function dock(base = '', current = 'home') {
  const links = [
    {name:'Home',href:`${base}index.html#home`,icon:'home',id:'home'},
    {name:'Projects',href:`${base}projects.html`,icon:'folder',id:'projects'},
    {name:'Writing',href:`${base}blog/index.html`,icon:'book',id:'writing'},
    {divider:true},
    {name:'GitHub',href:'https://github.com/anooragsingh07',icon:'github',external:true},
    {name:'LinkedIn',href:'https://linkedin.com/in/anooragsingh',icon:'linkedin',external:true},
    {name:'Email Anoorag',href:'mailto:anooragsingh0007@gmail.com',icon:'mail'},
    {divider:true}
  ];
  return `<div class="dock-wrap"><nav class="dock" aria-label="Portfolio navigation">${links.map(link=>link.divider?'<span class="dock-divider" aria-hidden="true"></span>':`<a class="dock-link" href="${link.href}" aria-label="${link.name}" ${link.external?external:''} ${link.id===current?'aria-current="location"':''}>${icon(link.icon,base)}<span class="dock-tooltip">${link.name}</span></a>`).join('')}<button class="dock-link" data-theme-toggle aria-label="Switch to light theme">${icon('sun',base)}<span class="dock-tooltip">Light theme</span></button></nav></div>`;
}

function commandDialog(base = '') {
  const data = {base,projects:projects.map(project=>({id:project.id,title:project.title,icon:projectIcons[project.id]}))};
  return `<dialog class="command-dialog" id="command-dialog" aria-labelledby="command-title"><h2 class="visually-hidden" id="command-title">Find a page or project</h2><div class="command-input-row">${icon('search',base)}<input id="command-search" type="search" aria-label="Search portfolio" placeholder="Find a page or project…" autocomplete="off"><button class="dialog-close" data-close-dialog aria-label="Close search">${icon('close',base)}</button></div><div class="command-results" id="command-results"></div><div class="command-hint">Type to search · Use arrow keys to navigate · Esc to close</div></dialog><script type="application/json" id="site-data">${JSON.stringify(data).replace(/</g,'\\u003c')}</script>`;
}

function head(title, description, route, base = '', type = 'website') {
  return `<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${esc(title)} — Anoorag Singh</title><meta name="description" content="${esc(description)}"><meta name="theme-color" content="#08090a"><link rel="canonical" href="${esc(siteUrl+route)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${type}"><meta property="og:url" content="${esc(siteUrl+route)}"><meta property="og:image" content="${esc(siteUrl)}/og-image.jpg"><meta name="twitter:card" content="summary_large_image"><link rel="icon" href="${base}assets/favicon.svg" type="image/svg+xml"><link rel="preload" href="${base}assets/fonts/InterVariable.woff2" as="font" type="font/woff2" crossorigin><link rel="stylesheet" href="${base}assets/folio.css">${themeScript}<script src="${base}assets/folio.js" defer></script>`;
}

function shell({title,description,route,base='',current='home',className='',content,type='website'}) {
  return `<!doctype html>\n<html lang="en" data-theme="dark"><head>${head(title,description,route,base,type)}</head><body><a class="skip-link" href="#main">Skip to content</a><main class="page ${className}" id="main"><a class="page-back" href="${base}index.html">${icon('home',base)}Anoorag Singh</a>${content}<footer class="footer"><span>© <span data-year>2026</span> Anoorag Singh</span><button class="search-trigger" data-command aria-label="Search portfolio (Control or Command K)">Find something <kbd>⌘ K</kbd></button></footer></main>${dock(base,current)}${commandDialog(base)}<div class="toast" id="toast" role="status" aria-live="polite"></div></body></html>\n`;
}

const featuredIds = ['prms','ai-assistant','campus-care','car-dealership','cpu-schedsim','smart-shelf'];
const replacements = {
  SITE_URL:esc(siteUrl),
  PROJECT_COUNT:projects.length,
  SKILL_LINKS:`<ul class="skill-chips" aria-label="Explore projects by technology">${['C++','JavaScript','TypeScript','Python','React','Node.js','PostgreSQL','Git','Jest'].map(skill=>`<li><a href="projects.html?skill=${encodeURIComponent(skill==='Git'?'':skill)}">${esc(skill)}</a></li>`).join('')}</ul>`,
  FEATURED_PROJECTS:featuredIds.map(id=>projectRow(projects.find(project=>project.id===id))).join('\n'),
  POST_ROWS:posts.slice(0,3).map(post=>`<a class="writing-row" href="blog/${post.slug}.html"><span>${esc(post.title)}</span><time>${esc(post.date)}</time></a>`).join('\n'),
  DOCK:dock(),
  COMMAND_DIALOG:commandDialog()
};
let home = fs.readFileSync(path.join(root,'source/index.html'),'utf8');
home = home.replace(/\{\{([A-Z_]+)\}\}/g,(_,key)=>{if(!(key in replacements))throw new Error(`Missing template value: ${key}`);return replacements[key];});
write('index.html',home);

const categories = ['All','Full stack','AI','Frontend','Systems'];
const projectContent = `<header class="page-header"><h1>Things I’ve built.</h1><p>A collection of projects, experiments, and lessons turned into software.<br>Open a project to read more and explore the available links.</p></header><div class="project-controls"><label class="project-search">${icon('search')}<input type="search" id="project-search" aria-label="Search projects" placeholder="Search projects or technologies…" autocomplete="off"></label><div class="project-filters" role="group" aria-label="Filter by category">${categories.map((category,index)=>`<button class="filter-button" data-filter="${category}" aria-pressed="${index===0}">${category}</button>`).join('')}</div><p class="project-count" id="project-count" aria-live="polite">${projects.length} projects</p></div><div class="project-list">${projects.map(projectRow).join('\n')}</div><p class="empty-state" id="project-empty" hidden>No matching projects. Try another search or category.</p><p class="archive-footer">More experiments on <a class="small-link" href="https://github.com/anooragsingh07" ${external}>GitHub</a>.</p>`;
write('projects.html',shell({title:'Projects',description:`Explore ${projects.length} projects by Anoorag Singh, from full-stack applications to C++ systems and local AI.`,route:'/projects.html',current:'projects',className:'project-archive',content:projectContent}));

posts.forEach((post,index)=>{
  const next = posts[(index+1)%posts.length];
  const content = `<article><header class="article-header"><h1>${esc(post.title)}</h1><p class="article-meta">${esc(post.date)} · Anoorag Singh</p></header><div class="article-content">${post.body}</div><div class="article-next"><span>Read next</span><a href="${next.slug}.html">${esc(next.title)}</a></div></article><p class="archive-footer"><a class="small-link" href="index.html">All writing</a></p>`;
  write(`blog/${post.slug}.html`,shell({title:post.title,description:post.excerpt,route:`/blog/${post.slug}.html`,base:'../',current:'writing',className:'article-page',content,type:'article'}));
});
const writing = `<header class="page-header"><h1>Notes along the way.</h1><p>Things I’ve learned by building, debugging, and asking better questions.</p></header><div class="writing-archive">${posts.map(post=>`<a class="archive-note" href="${post.slug}.html"><h2>${esc(post.title)}</h2><p>${esc(post.excerpt)}</p><time>${esc(post.date)}</time></a>`).join('')}</div>`;
write('blog/index.html',shell({title:'Writing & Notes',description:'Notes on C++, operating systems, and learning by building.',route:'/blog/index.html',base:'../',current:'writing',content:writing}));
write('blog/mindminute.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=mind-minute.html"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Article moved — Anoorag Singh</title><link rel="canonical" href="${esc(siteUrl)}/blog/mind-minute.html"></head><body><p>This article is now at <a href="mind-minute.html">Mind Minute</a>.</p></body></html>`);
write('404.html',`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Page not found — Anoorag Singh</title><meta name="robots" content="noindex"><style>body{font:16px/1.7 system-ui,sans-serif;background:#08090a;color:#fafafa;max-width:624px;margin:16vh auto;padding:24px}h1{font-size:48px;letter-spacing:-2px;margin:0}p{color:#a3a3a3}a{color:#fafafa;text-underline-offset:5px}</style></head><body><main><h1>Nothing here. Yet.</h1><p>This page may have moved, or the link took a wrong turn.</p><a href="${esc(siteUrl)}/">Back to Anoorag’s portfolio</a></main></body></html>`);
write('robots.txt',`User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`);
write('sitemap.xml',`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${['/','/projects.html','/blog/index.html',...posts.map(post=>`/blog/${post.slug}.html`)].map(route=>`  <url><loc>${esc(siteUrl+route)}</loc></url>`).join('\n')}\n</urlset>\n`);
write('.nojekyll','');

const files = ['index.html','projects.html','404.html','robots.txt','sitemap.xml','.nojekyll','og-image.jpg','astronaut_avatar_dark.webp','resume/Resume.pdf','assets/folio.css','assets/folio.js','assets/orbit.css','assets/orbit.js','assets/icons.svg','assets/favicon.svg','assets/fonts/InterVariable.woff2','assets/fonts/OFL.txt','blog/index.html','blog/mindminute.html',...posts.map(post=>`blog/${post.slug}.html`)];
const dist = path.resolve(root,'dist');
if(path.dirname(dist)!==root||path.basename(dist)!=='dist')throw new Error('Refusing to clean outside the project dist directory.');
if(fs.existsSync(dist)){
  if(fs.lstatSync(dist).isSymbolicLink())throw new Error('Refusing to clean a linked dist directory.');
  fs.rmSync(dist,{recursive:true});
}
for(const file of files){const destination=path.join(dist,file);fs.mkdirSync(path.dirname(destination),{recursive:true});fs.copyFileSync(path.join(root,file),destination);}
console.log(`Built ${files.length} static files for ${siteUrl}`);
