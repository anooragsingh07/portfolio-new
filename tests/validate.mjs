import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const dist=path.join(root,'dist');
const walk=dir=>fs.readdirSync(dir,{withFileTypes:true}).flatMap(entry=>entry.isDirectory()?walk(path.join(dir,entry.name)):[path.join(dir,entry.name)]);
const htmlFiles=walk(dist).filter(file=>file.endsWith('.html'));
let checks=0;
function check(condition,message){assert.ok(condition,message);checks++;}
for(const file of htmlFiles){
  const html=fs.readFileSync(file,'utf8');
  const relative=path.relative(dist,file);
  check(/<html[^>]+lang="en"/.test(html),`${relative}: missing language`);
  check(/name="viewport"/.test(html),`${relative}: missing viewport`);
  check(!/\{\{[A-Z_]+\}\}/.test(html),`${relative}: unfilled template`);
  const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(match=>match[1]);
  check(new Set(ids).size===ids.length,`${relative}: duplicate IDs`);
  for(const match of html.matchAll(/\b(?:href|src)="([^"]+)"/g)){
    const url=match[1];
    if(/^(?:https?:|mailto:|data:)/.test(url))continue;
    check(!url.startsWith('/'),`${relative}: root-relative URL breaks project Pages: ${url}`);
    const [resourceWithQuery,fragment]=url.split('#');
    const resource=resourceWithQuery.split('?')[0];
    const target=resource?path.resolve(path.dirname(file),decodeURIComponent(resource)):file;
    check(target.startsWith(dist+path.sep),`${relative}: URL escaped artifact: ${url}`);
    check(fs.existsSync(target),`${relative}: missing local resource ${url}`);
    if(fragment && (target.endsWith('.html')||target.endsWith('.svg'))){
      check(fs.readFileSync(target,'utf8').includes(`id="${fragment}"`),`${relative}: missing anchor ${url}`);
    }
  }
  for(const match of html.matchAll(/<a\b[^>]*target="_blank"[^>]*>/g))check(/rel="[^"]*noopener/.test(match[0]),`${relative}: unsafe new-tab link`);
}
const home=fs.readFileSync(path.join(dist,'index.html'),'utf8');
const archive=fs.readFileSync(path.join(dist,'projects.html'),'utf8');
const projects=JSON.parse(fs.readFileSync(path.join(root,'content/projects.json'),'utf8'));
check(projects.length===11,'Expected ten preserved projects and the supplied résumé project');
check(new Set(projects.map(p=>p.id)).size===projects.length,'Project IDs must be unique');
for(const project of projects){
  check(archive.includes(`id="${project.id}"`),`Project missing: ${project.title}`);
  if(project.code){
    check(archive.includes(`href="${project.code}"`),`Project source missing: ${project.title}`);
    check(project.code.startsWith('https://github.com/anooragsingh07/'),'Unexpected project source');
  }
  check(Boolean(project.code || project.resume),'Project needs a verified source or résumé link');
  check(!project.live||!project.live.startsWith('https://github.com/'),'A source repository must not be labelled a live demo');
}
check(fs.readFileSync(path.join(dist,'resume/Resume.pdf')).subarray(0,4).toString()==='%PDF','Resume must be a valid PDF');
check(!fs.existsSync(path.join(dist,'CNAME')),'No inherited custom domain should be deployed');
check(!fs.existsSync(path.join(dist,'node_modules')),'Development files must not be deployed');
check(!home.includes('anoorag.tech'),'Old domain should not leak into generated homepage');
check((home.match(/<details class="project-row"/g)||[]).length===6,'Homepage must have six featured projects');
check((archive.match(/<details class="project-row"/g)||[]).length===projects.length,'All projects must work as native disclosures');
check(fs.readFileSync(path.join(dist,'assets/fonts/InterVariable.woff2')).subarray(0,4).toString()==='wOF2','Inter must be a valid local WOFF2 font');
check(fs.existsSync(path.join(dist,'assets/fonts/OFL.txt')),'Font license must be bundled');
check(home.includes('data-theme="dark"'),'The reference-inspired design must default to dark');
check(!home.includes('newsletter')&&!home.includes('Subscribe'),'No nonfunctional mailing-list form should ship');
for(const script of ['assets/folio.js','assets/orbit.js','tools/build.cjs','tools/serve.cjs'])execFileSync(process.execPath,['--check',path.join(root,script)],{stdio:'pipe'});
const xml=fs.readFileSync(path.join(dist,'sitemap.xml'),'utf8');
check((xml.match(/<loc>/g)||[]).length===8,'Sitemap must cover home, projects, writing archive, and five articles');
console.log(`PASS: ${checks} assertions across ${htmlFiles.length} HTML pages; JavaScript syntax valid.`);
