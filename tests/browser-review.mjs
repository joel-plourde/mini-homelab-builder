import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url));
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
const saveScreenshots=process.env.MHL_WRITE_SCREENSHOTS==='1';
const capture=(target,options)=>saveScreenshots?target.screenshot(options):Promise.resolve();
async function checkRackGuide(legend,desktop,width,phase){
 const geometry=await legend.evaluate((el,atLeft)=>{
    const svg=el.ownerSVGElement,rack=svg.querySelector('.mount-hit'),l=el.getBoundingClientRect(),r=rack.getBoundingClientRect();
    if(!atLeft)return {clear:l.top>r.bottom};
    const unitMarks=[...svg.querySelectorAll('text')].filter(t=>/^[0-9]+U$/.test(t.textContent)).map(t=>t.getBoundingClientRect());
    const notes=[...el.querySelectorAll('text')].map(t=>t.getBoundingClientRect());
    const collides=notes.some(n=>unitMarks.some(u=>n.bottom>u.top&&u.bottom>n.top&&n.right+4>u.left));
    const bounds=el.getBBox(),labels=[...svg.querySelectorAll('text')];
    const heading=labels.find(t=>t.textContent==='PORT GUIDE'),technical=labels.find(t=>t.textContent.startsWith('TECHNICAL ELEVATION')),platform=labels.find(t=>t.textContent==='10-INCH PLATFORM');
    const fontProps=['fontSize','fontFamily','fontWeight','fontStyle'];
    const aligned=[technical,platform].every(t=>heading.getAttribute('y')===t.getAttribute('y')&&fontProps.every(p=>getComputedStyle(heading)[p]===getComputedStyle(t)[p]));
    const edge=svg.querySelector('.rack-outline').getBoundingClientRect(),headingBounds=technical.getBoundingClientRect();
    const centerError=Math.abs(headingBounds.left+headingBounds.width/2-edge.left-edge.width/2);
    const rows=[...el.querySelectorAll('[data-port-key]')].map(e=>Number(e.querySelector('text').getAttribute('y'))),step=rows.slice(1).map((y,i)=>y-rows[i]);
    const grid=svg.closest('#stage').getBoundingClientRect(),gridGap=l.left-grid.left;
    return {clear:l.right+8<r.left&&!collides&&aligned&&centerError<=1&&gridGap>=17&&gridGap<=29&&step.every(n=>n>=39&&n<=41)&&bounds.height<270,collides,aligned,centerError,gridGap,step,height:bounds.height,rackGap:r.left-l.right};
   },desktop);
 assert.ok(geometry.clear,'Legend geometry at '+width+'px Phase '+phase+': '+JSON.stringify(geometry));
 return geometry;
}
let browser;
try{
browser=await chromium.launch({headless:true,...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});mkdirSync('test-results',{recursive:true});
for(const [width,height] of [[1024,768],[1440,900],[1920,1080],[390,844],[360,800]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/functions/v1/minihomelab-api',route=>{if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,apikey','Access-Control-Allow-Methods':'POST,OPTIONS'}});let action=route.request().postDataJSON().action;return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(action==='theme'?{colors:{}}:[])})});
 await page.goto(url);await page.locator('#stage svg').waitFor();await page.locator('.topo-node').first().waitFor();
 assert.equal(await page.locator('.port-cell.assigned').count(),10);
 assert.equal(await page.locator('.bench-device').count(),3);assert.equal(await page.locator('.platform-badge').count(),36);assert.equal(await page.locator('.platform-quadrants .platform-group').count(),4);assert.deepEqual(await page.locator('.platform-quadrants .platform-group').evaluateAll(gs=>gs.map(g=>g.querySelectorAll('a.platform-badge').length)),[6,6,6,6]);assert.equal(await page.locator('.platform-extras .platform-badge').count(),12);assert.equal(await page.locator('.ai-stack .platform-badge').count(),6);assert.equal(await page.locator('.platform-mini:not(.ai-stack) .platform-badge').count(),6);assert.match(await page.locator('.ai-stack').innerText(),/preferred \/ evaluation/);assert.equal(await page.locator('.ai-stack [data-tech="Codex"]').count(),1);assert.ok(await page.locator('[data-tech="kagent"] img').evaluate(i=>i.getBoundingClientRect().width>=27));assert.equal(await page.locator('.wan-heading').evaluate(e=>getComputedStyle(e,'::before').content),'none');const arch=page.locator('.ai-architecture');assert.equal(await arch.getAttribute('open'),'');assert.ok(await arch.locator('.ai-cluster').isVisible());assert.ok(await page.locator('.software-row .ai-architecture').count()===1);assert.ok(await arch.locator('.ai-openai-logo').evaluateAll(imgs=>imgs.every(i=>i.complete&&i.naturalWidth>0&&getComputedStyle(i).backgroundColor==='rgba(0, 0, 0, 0)')));assert.equal(await arch.locator('.ai-services>div').count(),6);await page.waitForFunction(()=>[...document.querySelectorAll('.ai-diagram img')].every(i=>i.complete&&i.naturalWidth>0));assert.ok(await arch.locator('.ai-diagram').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'AI architecture fits');await arch.locator('summary').click();assert.equal(await arch.getAttribute('open'),null);await arch.locator('summary').click();const tiles=await page.locator('.platform-quadrants .platform-group').evaluateAll(gs=>gs.map(g=>{let r=g.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));assert.ok(Math.abs(tiles[0].y-tiles[1].y)<2&&Math.abs(tiles[2].y-tiles[3].y)<2&&tiles[0].x<tiles[1].x&&tiles[2].x<tiles[3].x,'Two by two platform tiles');assert.ok(tiles.every(t=>Math.abs(t.w-tiles[0].w)<2&&Math.abs(t.h-tiles[0].h)<3),'Equal platform tile dimensions');assert.equal(await page.locator('.platform-badge[data-tech="KEDA"]').getAttribute('href'),'https://keda.sh/');assert.equal(await page.locator('.cluster-strip img').count(),2);await page.waitForFunction(()=>[...document.querySelectorAll('.platform-badge img,.bench-art img')].every(i=>i.complete&&i.naturalWidth>0));assert.doesNotMatch(await page.locator('#stage').innerHTML(),/EXTERNAL \/ 0U|1500 VA/);assert.match(decodeURIComponent(await page.locator('[data-external="mac"] img').getAttribute('src')),/viewBox="0 0 207 103"/);assert.match(decodeURIComponent(await page.locator('[data-external="gt"] img').getAttribute('src')),/width="182" height="178"/);

 const openCodeLink=page.getByRole('link',{name:/^OpenCode.*evaluation/});
 assert.equal(await openCodeLink.getAttribute('href'),'https://opencode.ai/docs/mcp-servers/');
 assert.equal(await openCodeLink.innerText(),'');
 const openCodeWordmark=arch.getByRole('img',{name:'OpenCode',exact:true});
 assert.ok(await openCodeWordmark.isVisible());
 assert.ok(await openCodeWordmark.evaluate(img=>img.naturalWidth>5*img.naturalHeight));
 assert.ok(await arch.getByText('Coding agent · evaluation',{exact:true}).isVisible());
 assert.match(await page.locator('link[rel="icon"]').getAttribute('href'),/^data:image\/svg\+xml,/);
 assert.ok(await page.locator('.cluster-strip img').first().isVisible());assert.match(await page.locator('#cluster-description').innerText(),/High-availability/);
 const rackGroup=page.locator('#parts details[data-group="Rack"]');assert.equal(await rackGroup.getAttribute('open'),'');await rackGroup.locator('summary').click();assert.equal(await rackGroup.getAttribute('open'),'');
 const scrollInfo=await page.locator('#parts').evaluate(e=>({overflow:e.scrollHeight>e.clientHeight+1}));assert.equal(await page.locator('#bom-scroll-cue').isVisible(),scrollInfo.overflow);
 assert.match(await page.locator('#topology').innerText(),/Helix XB7 · rev\. 2\.0/);assert.match(await page.locator('#topology').innerText(),/Bridge mode planned/);assert.match(await page.locator('#isp-comparison').innerText(),/DOCSIS 3\.1 \/ Wi-Fi 6/);assert.match(await page.locator('#isp-comparison').innerText(),/Port 4 · 2\.5 GbE/);assert.equal(await page.locator('.port-cell.assigned').count(),10);
 const gatewayDetails=page.locator('#isp-comparison');await gatewayDetails.locator('summary').click();assert.match(await gatewayDetails.innerText(),/Bridge mode has not been confirmed active/);await gatewayDetails.locator('summary').click();

 assert.equal(await page.locator('#settings').isVisible(),false);assert.equal(await page.locator('#save').isVisible(),false);assert.equal(await page.locator('#saved').isVisible(),false);assert.equal(await page.locator('#build-version').isVisible(),false);assert.equal(await page.locator('#name').innerText(),'Reference homelab');
 assert.equal(await page.locator('.section-icon').count(),11);assert.equal(await page.locator('.finish-visual svg').count(),3);
 if(width>950){let catalog=await page.locator('.component-column').boundingBox(),preview=await page.locator('.preview-column').boundingBox();assert.ok(preview.x<catalog.x);assert.ok(Math.abs(catalog.y-preview.y)<3);assert.equal(await page.locator('.component-column .relation').count(),3);await page.waitForFunction(()=>{let p=document.querySelector('.bom-panel'),l=document.querySelector('#parts');return p.style.getPropertyValue('--bom-scroll-height')&&l.clientHeight>0});const sizes=await page.evaluate(()=>({scroll:document.querySelector('#parts').clientHeight,content:document.querySelector('#parts').scrollHeight,left:document.querySelector('.preview-column').getBoundingClientRect().height,right:document.querySelector('.component-column').getBoundingClientRect().height}));assert.ok(sizes.scroll<=782,'BOM maximum useful height');assert.ok(sizes.scroll>=Math.min(278,sizes.content)-2,'BOM remains usable');console.log('Rail heights '+width+': '+JSON.stringify(sizes))}
 const rail=await page.evaluate(()=>{const result={};for(const name of ['preview-column','component-column']){const parent=document.querySelector('.'+name),bounds=parent.getBoundingClientRect();result[name]={width:bounds.width,left:bounds.left,right:bounds.right,panels:[...parent.children].map(e=>{const b=e.getBoundingClientRect();return {cls:e.className,left:b.left,right:b.right,top:b.top,bottom:b.bottom,width:b.width,height:b.height}})}}return result});
 for(const [name,info] of Object.entries(rail)){
   assert.ok(info.width>0,name+' rail must have nonzero width');
   for(const [i,p] of info.panels.entries()){
     assert.ok(Math.abs(p.left-info.left)<2&&Math.abs(p.right-info.right)<2,name+' '+p.cls+' must occupy the full rail width: '+JSON.stringify(p));
     if(i)assert.ok(Math.abs(p.top-info.panels[i-1].bottom)<2,name+' '+p.cls+' has unexpected gap or overlap');
     if(p.cls==='relation')assert.ok(p.height>=24&&p.height<=32,'Connector spacing: '+p.height);
   }
 }
 assert.deepEqual(rail['component-column'].panels.filter(p=>p.cls.startsWith('panel')).map(p=>p.cls.split(' ')[1]),['assembly','notes','estimate','power']);
 assert.deepEqual(rail['preview-column'].panels.filter(p=>p.cls.startsWith('panel')).map(p=>p.cls.split(' ')[1]),['visual','appearance','external-infra','network']);

 if(width===1440||width===390){
  await capture(page.locator('.network-contained > .head'),{path:'test-results/network-'+width+'.png'});
  await capture(page.locator('.visual'),{path:'test-results/rack-panel-'+width+'.png'});
  await capture(page.locator('.external-infra'),{path:'test-results/external-'+width+'.png'});
  await capture(page.locator('.software-row'),{path:'test-results/software-'+width+'.png'});
 }
 const pqc=page.locator('#pqc-readiness');assert.equal(await pqc.getAttribute('open'),null);assert.equal(await pqc.locator('.pqc-body').isVisible(),false);await pqc.locator('summary').click();assert.equal(await pqc.locator('.pqc-item').count(),15);assert.ok(await pqc.locator('.pqc-body').isVisible());assert.ok(await pqc.evaluate(e=>e.scrollWidth<=e.clientWidth+1),'PQC disclosure fits viewport');await pqc.locator('summary').click();assert.equal(await pqc.getAttribute('open'),null);
 const architecture=await page.locator('.software-row').evaluate(e=>{const [platform,ai]=[...e.children].map(c=>c.getBoundingClientRect()),row=e.getBoundingClientRect(),hardware=document.querySelector('.builder-top').getBoundingClientRect(),adr=document.querySelector('.decision-wide').getBoundingClientRect();return {platform:platform.toJSON(),ai:ai.toJSON(),row:row.toJSON(),hardware:hardware.toJSON(),adr:adr.toJSON()}});
 assert.ok(architecture.row.top>=architecture.hardware.bottom,'Software follows both hardware rails');
 assert.ok(architecture.adr.top>=architecture.row.bottom,'Software directly precedes ADR');
 if(width>950){assert.ok(Math.abs((architecture.platform.top+architecture.platform.bottom)-(architecture.ai.top+architecture.ai.bottom))<3,'Platform and AI are vertically centered');assert.ok(architecture.platform.right<architecture.ai.left,'Platform precedes AI horizontally')}else{assert.ok(architecture.ai.top>=architecture.platform.bottom,'Software stacks on mobile')}
 assert.equal(await page.locator('.isp-brand img[alt="Vidéotron"]').count(),1);assert.equal(await page.locator('[data-isp]').count(),0);assert.doesNotMatch(await page.locator('.network-contained').innerText(),/Bell|Giga Hub|50 Mbps/);
 assert.ok(await page.locator('#parts').evaluate(e=>{const bounds=e.getBoundingClientRect(),gutter=parseFloat(getComputedStyle(e).paddingRight);return getComputedStyle(e).scrollbarGutter==='stable'&&gutter>=12&&[...e.querySelectorAll('.part')].every(p=>p.getBoundingClientRect().right<=bounds.right-gutter)}),'Scrollbar has its own gutter outside component rows');
 assert.doesNotMatch(await page.locator('#stage .mount-hit').allTextContents().then(ts=>ts.join(' ')),/PRODESK|ELITE MINI|MIKROTIK|MINI PC/);
 console.log('Rail alignment PASS '+width+'px');
 const layout=await page.evaluate(()=>{let n=document.querySelector('.network-contained').getBoundingClientRect(),d=document.querySelector('.decision-wide').getBoundingClientRect(),w=document.querySelector('.workspace').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth+1,network:n.top,records:d.top,networkBottom:n.bottom,networkWidth:n.width,previewWidth:document.querySelector('.preview-column').getBoundingClientRect().width,workspaceWidth:w.width,railsBottom:document.querySelector('.builder-top').getBoundingClientRect().bottom,last:document.querySelector('.workspace').lastElementChild.classList.contains('decision-wide')}});
 if(layout.overflow){console.error('Overflow elements:',await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el instanceof HTMLElement&&el.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(el).position!=='fixed'&&!el.closest('.scroll,.parts-scroll,.stage')).slice(0,20).map(el=>({tag:el.tagName,cls:el.className,id:el.id,right:Math.round(el.getBoundingClientRect().right),width:Math.round(el.getBoundingClientRect().width)}))));await capture(page,{path:'test-results/overflow-'+width+'.png',fullPage:true})}assert.equal(layout.overflow,false,'Horizontal page overflow at '+width);assert.ok(layout.records>=layout.networkBottom,'Records must follow topology');assert.ok(Math.abs(layout.networkWidth-layout.previewWidth)<3,'Topology matches visual column width');assert.ok(layout.last,'Records must be final workspace section');assert.ok(layout.records>=layout.railsBottom,'Records follow both rails');assert.equal(await page.locator('.bom-panel').count(),1);assert.equal(await page.locator('.bom-detail').getAttribute('open'),null);await page.locator('.bom-detail summary').click();assert.ok(await page.locator('#sheet table').isVisible());await page.locator('.bom-detail summary').click();
 assert.equal(await page.locator('.adr-lane').count(),3);assert.equal(await page.locator('.adr').count(),25);assert.equal(await page.locator('[data-lane="rejected"]').count(),0);await page.locator('[data-filter="open"]').click();assert.equal(await page.locator('.adr').count(),8);assert.equal(await page.locator('#adr-visible-count').innerText(),'8 of 31 records');
 await page.getByRole('searchbox',{name:'Search decisions'}).fill('ECC');assert.equal(await page.locator('.adr').count(),1);assert.equal(await page.locator('.adr-lane').count(),1);assert.equal(await page.locator('.adr').getAttribute('data-category'),'Storage');await page.locator('[data-adr-view="categories"]').click();assert.equal(await page.locator('.adr-group').count(),1);assert.equal(await page.locator('.adr-group').getAttribute('data-category'),'Storage');await page.locator('[data-adr-view="board"]').click();
 await page.getByRole('searchbox',{name:'Search decisions'}).fill('');await page.getByRole('button',{name:'All',exact:true}).click();assert.equal(await page.locator('.adr').count(),31);assert.equal(await page.locator('.adr-lane').count(),4);await page.locator('[data-adr-category="Storage"]').click();assert.ok(await page.locator('.adr').count()>0);assert.ok(await page.locator('.adr').evaluateAll(els=>els.every(e=>e.dataset.category==='Storage')));const card=page.locator('.adr-card').first();await card.locator('summary').click();assert.ok(await card.locator('.adr-outcome').isVisible());assert.equal(await card.locator('summary').innerText(),await card.locator('h3').innerText());if(width===390||width===1440)await capture(page.locator('.decision-panel'),{path:'test-results/adr-'+width+'.png'});await card.locator('summary').click();await page.locator('[data-adr-category="all"]').click();await page.locator('[data-adr-status="open"]').click();assert.equal(await page.locator('.adr').count(),8);await page.locator('[data-adr-status="open"]').click();assert.equal(await page.locator('.adr').count(),25);await page.locator('[data-adr-status="rejected"]').click();assert.equal(await page.locator('.adr').count(),6);await page.locator('[data-filter="active"]').click();assert.equal(await page.locator('.finish-color').count(),3);assert.ok(await page.locator('.finish-color').evaluateAll(es=>es.every(e=>Math.abs(e.getBoundingClientRect().width-e.getBoundingClientRect().height)<1)));assert.equal(await page.locator('.bench-device-icon').count(),3);
 await page.locator('[data-view="rear"]').click();assert.match(await page.locator('#stage').innerHTML(),/REAR/);
 await page.locator('[data-view="front"]').click();
 if(await page.locator('#stage .mount-hit[data-drag="patch-0"]').count()&&await page.locator('#stage [data-drag="router-0"]').count()&&!(await page.locator('#rack-controls').count())){
   const order=()=>page.locator('#stage .mount-hit').evaluateAll(els=>els.map(e=>e.dataset.drag));
   const before=await order(),source=page.locator('#stage [data-drag="patch-0"]'),target=page.locator('#stage [data-drag="router-0"]');
   await source.scrollIntoViewIfNeeded();const a=await source.boundingBox(),b=await target.boundingBox();
   await page.mouse.move(a.x+a.width/2,a.y+a.height/2);await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:12});await page.mouse.up();
   assert.notDeepEqual(await order(),before,'Direct rack drag changes the order');
   await page.locator('#stage [data-drag="patch-0"]').focus();await page.keyboard.press('ArrowDown');assert.deepEqual(await order(),before,'Keyboard reordering restores the order');
 }
await page.locator('[data-finish="silver"] .finish-visual svg').click();assert.equal(await page.locator('[data-finish="silver"]').getAttribute('aria-pressed'),'true');await page.locator('[data-finish="black"]').click();
 await capture(page,{path:'test-results/studio-'+width+'.png',fullPage:true});
 page.on('dialog',d=>d.accept());await page.locator('[data-phase="1"]').click();assert.match(await page.locator('#phase-caption').innerText(),/no NAS or UPS/);assert.equal(await page.locator('.port-cell.assigned').count(),4);assert.equal(await page.locator('#parts details[data-group="Rack"]').getAttribute('open'),'');assert.doesNotMatch(await page.locator('#external-bench').innerHTML(),/1500 VA/);
 await page.locator('[data-phase="2"]').click();assert.doesNotMatch(await page.locator('#external-bench').innerHTML(),/1500 VA/);assert.equal(await page.locator('.port-cell.assigned').count(),5);
 await page.locator('[data-phase="-1"]').click();assert.match(await page.locator('#topology').innerText(),/Virtual lab/);assert.match(await page.locator('#topology').innerText(),/Router mode assumed/);assert.doesNotMatch(await page.locator('#topology').innerText(),/RB5009/);assert.equal(await page.locator('.poc-canvas').count(),1);assert.equal(await page.locator('.bench-device').count(),1);assert.match(await page.locator('#cluster-description').innerText(),/Virtual proof of concept/);await capture(page,{path:'test-results/poc-'+width+'.png',fullPage:true});
 assert.match(await page.locator('#cabling-routes .wire-run[data-wire-role="wan"]').textContent(),/12 m · 1 ordered/);
 assert.equal(await page.locator('#parts [data-qty="unifi12"]').inputValue(),'1');
 await page.locator('[data-phase="3"]').click();assert.equal(await page.locator('.port-cell.assigned').count(),8);
 await page.locator('[data-phase="4"]').click();assert.equal(await page.locator('.port-cell.assigned').count(),10);
 const wiring=page.locator('#cabling-view');assert.equal(await wiring.getAttribute('open'),null);
 assert.match(await page.locator('#cabling-routes .wire-run[data-wire-role="uplink"]').textContent(),/S\+DA0001/);
 assert.match(await page.locator('#cabling-routes .wire-run[data-wire-role="wan"]').textContent(),/Separate UniFi Premium.*planned/);
 assert.doesNotMatch(await page.locator('#cabling-routes .wire-run[data-wire-role="wan"]').textContent(),/12 m/);
 assert.match(await page.locator('#cabling-routes .wire-run[data-wire-role="desk"]').filter({hasText:'Mac Studio'}).textContent(),/Reuse the ordered 12 m/);
 await wiring.locator('summary').click();assert.ok(await page.locator('.wire-runs').isVisible());
 assert.equal(await page.locator('.wire-run').count(),11);
 assert.ok(await page.locator('.wire-run[data-wire-role="nas"]').isVisible());
 assert.ok(await page.locator('.wire-run').evaluateAll(es=>es.every(e=>e.scrollWidth<=e.clientWidth+1)));
 const check=page.locator('#notes input[type="checkbox"]').first();await check.check();assert.ok(await check.isChecked());
 await page.locator('[data-view="rear"]').click();assert.ok(await page.locator('#stage [data-port="g6-0-ethernet"]').count());
 await page.locator('[data-view="front"]').click();assert.ok(await page.locator('#stage [data-port="router-ether1"]').count());
 for(const phase of [2,3,4]){
  await page.locator('[data-phase="'+phase+'"]').click();assert.ok(await page.locator('[data-external="gt"] img').evaluate(i=>i.complete&&i.naturalWidth>0));
  assert.equal(await page.locator('[data-external="ups"]').count(),phase===4?1:0);
 }
 assert.ok(await page.locator('[data-external="ups"] img').evaluate(i=>i.complete&&i.naturalWidth>0));
 for(const phase of [-1,1,2,3,4]){
  await page.locator('[data-phase="'+phase+'"]').click();
  const diagram=page.locator('#stage svg');
  assert.equal(await diagram.locator('[data-port-callout]').count(),phase===-1?1:{1:4,2:5,3:5,4:6}[phase]);
  if(phase>0){
   const legend=diagram.locator('.rack-port-guide');
   const desktop=width>=951;
   assert.equal(await legend.getAttribute('data-guide-position'),desktop?'left':'below');
   if(desktop) assert.equal(await legend.locator(':scope > rect').count(),0);
   await checkRackGuide(legend,desktop,width,phase);
  }
  assert.ok(await diagram.locator('[data-port-callout]').evaluateAll(els=>els.every(el=>{
   const target=el.ownerSVGElement.querySelector('[data-port="'+el.dataset.portCallout+'"]'),line=el.querySelector('path'),start=line?.getAttribute('d')?.match(/^M([\d.]+) ([\d.]+)/);
   return target&&start&&Math.abs(Number(start[1])-(Number(target.getAttribute('x'))+Number(target.getAttribute('width'))/2))<=1&&Math.abs(Number(start[2])-(Number(target.getAttribute('y'))+Number(target.getAttribute('height'))))<=2;
  })));
  if(phase>0){
   await page.locator('[data-view="rear"]').click();
   await checkRackGuide(diagram.locator('.rack-port-guide'),width>=951,width,phase+' rear');
   const adapters=diagram.locator('[data-mounted-adapter]');
   assert.ok(await adapters.count()>0);
   assert.ok(await adapters.evaluateAll(els=>els.every(a=>{
    const port=a.querySelector('[data-port]'),enclosure=a.querySelector('rect'),shelf=a.closest('[data-drag]').querySelector('rect');
    if(!port||!enclosure||!shelf)return false;
    const p=port.getBBox(),b=enclosure.getBBox(),s=shelf.getBBox();
    return p.x>=b.x&&p.x+p.width<=b.x+b.width&&p.y>=b.y&&p.y+p.height<=b.y+b.height&&p.x>=s.x&&p.x+p.width<=s.x+s.width;
   })));
   await page.locator('[data-view="front"]').click();
  }
  const beside=page.locator('#rack-companions');
  assert.equal(await beside.locator('[data-rack-companion="gt"]').count(),phase>=2?1:0);
  assert.equal(await beside.locator('[data-rack-companion="ups"]').count(),phase===4?1:0);
  if(phase>=2){
   await page.waitForFunction(()=>[...document.querySelectorAll('#rack-companions img')].every(i=>i.complete&&i.naturalWidth>0));
   const stage=await page.locator('#stage').boundingBox(),rail=await beside.boundingBox();
   assert.ok(stage&&rail,'Rack companion artwork visible');
   if(width>610){assert.ok(rail.x>=stage.x+stage.width-1&&rail.x-stage.x-stage.width<=12);assert.ok(Math.abs(rail.y-stage.y)<2);}
   if(width>=951){
    const top=await beside.locator('h3').boundingBox(),cards=await beside.locator('.rack-companion').evaluateAll(els=>els.map(e=>{const b=e.getBoundingClientRect();return {top:b.top,bottom:b.bottom,height:b.height}}));
    assert.ok(top.y-rail.y<20,'Rack companion heading starts at top');
    const afterHeading=cards[0].top-top.y-top.height,bottomInset=rail.y+rail.height-cards.at(-1).bottom;
    assert.ok(afterHeading>=-2&&afterHeading<14&&bottomInset>=-2&&bottomInset<20,'Companion rail at '+width+'px Phase '+phase+': '+JSON.stringify({afterHeading,bottomInset}));
    if(phase===4)assert.ok(Math.abs(cards[0].height-cards[1].height)<2,'Both devices get balanced rail space');
   }
   else{assert.ok(rail.y>=stage.y+stage.height-1&&rail.y-stage.y-stage.height<=12);assert.ok(Math.abs(rail.x-stage.x)<2);}
   assert.equal(await page.locator('.panel.visual #rack-companions').count(),1);
  }
 }
 assert.ok(await page.locator('.bom-panel .part input,.bom-panel .part>strong').evaluateAll(es=>es.length>0&&es.every(e=>getComputedStyle(e).textAlign==='center')));
 if(width===390||width===1440){
  await capture(page.locator('#rack-layout'),{path:'test-results/rack-guide-front-'+width+'.png'});
  await page.locator('[data-view="rear"]').click();
  await capture(page.locator('#rack-layout'),{path:'test-results/rack-guide-rear-'+width+'.png'});
  await page.locator('[data-view="front"]').click();
 }
 if(width===390||width===1440){await capture(wiring,{path:'test-results/wiring-'+width+'.png'});await capture(page.locator('.external-infra'),{path:'test-results/bench-'+width+'.png'});await capture(page.locator('#notes'),{path:'test-results/checklist-'+width+'.png'});}
 await wiring.locator('summary').click();assert.equal(await wiring.getAttribute('open'),null);
 const bomEdit=page.locator('#bom-edit'),partQty=id=>page.locator('#parts [data-qty="'+id+'"]'),row=id=>page.locator('#parts .part').filter({has:page.locator('[data-qty="'+id+'"]')}),remove=id=>row(id).getByRole('button',{name:/toggle removal/i});
 if(width>=951){
  assert.equal(await bomEdit.isVisible(),true);
  assert.equal(await page.locator('#parts [data-bom-remove]').count(),0);
  assert.equal(await partQty('t1plus').getAttribute('type'),'text');
  const columns=await page.locator('#parts details[open] .part').evaluateAll(rows=>rows.map(r=>{
   const i=r.querySelector('input').getBoundingClientRect(),p=r.querySelector('strong').getBoundingClientRect();
   return [i.x+i.width/2,p.x+p.width/2];
  }));
  assert.ok(columns.length>1&&columns.every(c=>c.every((x,i)=>Math.abs(x-columns[0][i])<=1)),'Desktop quantities and line totals form aligned numeric columns');
  if(width===1440){
   const networking=page.locator('#parts details[data-group="Network"]');await networking.evaluate(d=>d.open=true);
   const qty=partQty('router'),switchQty=partQty('switch'),subtotal=page.locator('#bom-subtotal');
   const totalBefore=await subtotal.innerText();
   await qty.focus();await qty.press('ArrowUp');await qty.press('ArrowDown');assert.equal(await qty.inputValue(),'1');
   await qty.fill('0');await qty.press('Enter');assert.equal(await qty.inputValue(),'1');assert.equal(await subtotal.innerText(),totalBefore);
   await qty.fill('2');await qty.press('Enter');assert.equal(await qty.inputValue(),'2');assert.notEqual(await subtotal.innerText(),totalBefore);
   const quickSubtotal=await subtotal.innerText();
   await bomEdit.click();assert.ok(await page.locator('#bom-edit-tools').isVisible());
   await qty.fill('4');await remove('switch').focus();await remove('switch').press('Space');assert.equal(await switchQty.inputValue(),'0');
   assert.equal(await remove('switch').getAttribute('aria-pressed'),'true');assert.equal(await subtotal.innerText(),quickSubtotal);
   if(saveScreenshots){await page.locator('#bom-edit-tools').evaluate(el=>window.scrollTo(0,window.scrollY+el.getBoundingClientRect().top-190));await page.screenshot({path:'test-results/bom-edit-1440.png'});}
   await page.locator('#bom-cancel').click();assert.equal(await qty.inputValue(),'2');assert.equal(await switchQty.inputValue(),'1');assert.equal(await subtotal.innerText(),quickSubtotal);
   await bomEdit.click();await qty.fill('100');await page.locator('#bom-apply').click();assert.equal(await qty.getAttribute('aria-invalid'),'true');assert.equal(await subtotal.innerText(),quickSubtotal);
   await qty.fill('1');await remove('switch').click();await remove('switch').click();assert.equal(await switchQty.inputValue(),'1');
   await remove('switch').click();await page.locator('#bom-apply').click();assert.equal(await qty.inputValue(),'1');assert.equal(await switchQty.count(),0);assert.notEqual(await subtotal.innerText(),quickSubtotal);
   assert.equal(await page.locator('#stage [data-drag="switch-0"]').count(),0);assert.equal(await page.locator('#bom-edit-tools').isVisible(),false);
   await page.locator('[data-phase="4"]').click();
   assert.equal(await switchQty.inputValue(),'1','The preset itself was not changed');
  }
 }else{
  assert.equal(await bomEdit.isVisible(),false);
  assert.equal(await partQty('t1plus').getAttribute('type'),'number');
  assert.equal(await page.locator('#parts [data-bom-remove]').count(),0);
 }
 if(width===1440){
  await page.setViewportSize({width:390,height});
  await page.locator('.rack-port-guide[data-guide-position="below"]').waitFor();
  await page.setViewportSize({width,height});
  await page.locator('.rack-port-guide[data-guide-position="left"]').waitFor();
 }
 if(width===1440||width===390){await page.evaluate(()=>window.scrollTo(0,Math.min(900,document.documentElement.scrollHeight-innerHeight)));const before=await page.evaluate(()=>window.scrollY);await page.reload();await page.waitForFunction(()=>!document.documentElement.classList.contains('restoring-scroll')&&document.querySelector('#stage svg'));await page.waitForFunction(y=>Math.abs(window.scrollY-y)<8,before);assert.ok(Math.abs(await page.evaluate(()=>window.scrollY)-before)<8,'Reload restores position');}assert.deepEqual(errors,[],'Browser errors at '+width);await page.close();
 console.log('PASS '+width+' × '+height);
}

// Sample the rendered pixels in the side margins where the capped drawing used to end.
const widePage=await browser.newPage({viewport:{width:3840,height:2160}});
await widePage.goto(url);
const wideStage=widePage.locator('#stage');
for(const view of ['front','rear','side']){
 await widePage.locator('[data-view="'+view+'"]').click();
 await wideStage.locator('svg[aria-label^="'+view+' rack elevation"]').waitFor();
 if(view!=='side')await checkRackGuide(wideStage.locator('.rack-port-guide'),true,3840,view);
 const screenshot=await wideStage.screenshot(saveScreenshots?{path:'test-results/rack-4k-'+view+'.png'}:{});
 const margins=await widePage.evaluate(async encoded=>{
  const image=new Image();
  image.src='data:image/png;base64,'+encoded;
  await image.decode();
  const canvas=document.createElement('canvas');
  canvas.width=image.width;canvas.height=image.height;
  const ctx=canvas.getContext('2d');
  ctx.drawImage(image,0,0);
  const {data}=ctx.getImageData(0,0,canvas.width,canvas.height);
  const green=(x,y)=>data[4*(y*canvas.width+x)+1];
  function gridLines(x,y,dx,dy){
   let count=0;
   for(let i=1;i<100;i++){
    const px=x+i*dx,py=y+i*dy;
    if(green(px,py)>Math.max(green(px-dx,py-dy),green(px+dx,py+dy))+3)count++;
   }
   return count;
  }
  return [8,image.width-110].map(x=>[gridLines(x,83,1,0),gridLines(x+4,40,0,1)]);
 },screenshot.toString('base64'));
 for(const [vertical,horizontal] of margins){
  assert.ok(vertical>=3 && horizontal>=3,'Square grid reaches both edges in 4K '+view+' view');
 }
}
await widePage.close();
console.log('PASS 3840 × 2160 rack grid in all three elevations');

// Exercise the owner-only UI against the same notes API contract used in production.
const ownerPage=await browser.newPage({viewport:{width:390,height:844}});
const savedNotes=new Map();
await ownerPage.route('**/functions/v1/minihomelab-api',route=>{
 const headers={'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,apikey','Access-Control-Allow-Methods':'POST, OPTIONS'};
 if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers});
 const input=route.request().postDataJSON();
 const send=(value,status=200)=>route.fulfill({status,headers,contentType:'application/json',body:JSON.stringify(value)});
 if(input.action==='theme')return send({colors:{}});
 if(input.action==='prices')return send([]);
 if(input.token!=='review-owner')return send({error:'Unauthorized'},403);
 switch(input.action){
  case 'admin':return send({ok:true});
  case 'history':return send([]);
  case 'notesList':return send({notes:[...savedNotes.values()].filter(note=>note.done===input.done),next:null});
  case 'noteAdd':{
   const row={id:1,body:input.body,done:false,created_at:'2026-11-30T00:00:00Z'};
   savedNotes.set(row.id,row);return send(row,201);
  }
  case 'noteStatus':{
   const row=savedNotes.get(input.id);row.done=input.done;return send(row);
  }
  default:return send({error:'Unknown action'},400);
 }
});
await ownerPage.goto(url+'/#admin=review-owner');
await ownerPage.getByRole('button',{name:'Admin settings'}).click();
await ownerPage.locator('#admin-notes-view').click();
const noteText='Review rack clearance <phase 2>';
await ownerPage.getByLabel('New note').fill(noteText);
await ownerPage.getByRole('button',{name:'Save note',exact:true}).click();
await ownerPage.getByText(noteText,{exact:true}).waitFor();
await ownerPage.getByRole('button',{name:'Mark done'}).click();
await ownerPage.getByText('No open notes.',{exact:true}).waitFor();
await ownerPage.reload();
await ownerPage.getByRole('button',{name:'Admin settings'}).click();
await ownerPage.locator('#admin-notes-view').click();
await ownerPage.locator('#admin-notes-done').click();
await ownerPage.getByText(noteText,{exact:true}).waitFor();
await ownerPage.getByRole('button',{name:'Reopen'}).click();
await ownerPage.getByText('No completed notes.',{exact:true}).waitFor();
await ownerPage.locator('#admin-notes-open').click();
await ownerPage.getByText(noteText,{exact:true}).waitFor();
await capture(ownerPage,{path:'test-results/admin-notes.png'});
await ownerPage.close();
console.log('PASS owner notes save, reload, complete and reopen');
}catch(error){
 if(browser){const pages=browser.contexts().flatMap(c=>c.pages());await Promise.allSettled(pages.map((page,i)=>page.screenshot({path:'test-results/failure-'+i+'.png',timeout:3000})));}
 throw error;
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
