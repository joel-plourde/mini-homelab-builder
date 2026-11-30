import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {createServer} from 'node:http';
import {readFileSync,mkdirSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url));
const server=createServer((req,res)=>{res.setHeader('Content-Type','text/html; charset=utf-8');res.end(html)});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
const url='http://127.0.0.1:'+server.address().port;
let browser;
try{
browser=await chromium.launch({headless:true});mkdirSync('test-results',{recursive:true});
for(const [width,height] of [[1440,900],[1920,1080],[390,844],[360,800]]){
 const page=await browser.newPage({viewport:{width,height}}),errors=[];
 page.on('pageerror',e=>errors.push(e.message));
 await page.route('**/functions/v1/minihomelab-api',route=>{if(route.request().method()==='OPTIONS')return route.fulfill({status:204,headers:{'Access-Control-Allow-Origin':'*','Access-Control-Allow-Headers':'content-type,apikey','Access-Control-Allow-Methods':'POST,OPTIONS'}});let action=route.request().postDataJSON().action;return route.fulfill({status:200,contentType:'application/json',headers:{'Access-Control-Allow-Origin':'*'},body:JSON.stringify(action==='theme'?{colors:{}}:[])})});
 await page.goto(url);await page.locator('#stage svg').waitFor();await page.locator('.topo-node').first().waitFor();
 assert.equal(await page.locator('.port-cell.assigned').count(),10);
 assert.equal(await page.locator('.bench-device').count(),3);assert.equal(await page.locator('.platform-badge').count(),30);assert.equal(await page.locator('.platform-quadrants .platform-group').count(),4);assert.deepEqual(await page.locator('.platform-quadrants .platform-group').evaluateAll(gs=>gs.map(g=>g.querySelectorAll('a.platform-badge').length)),[6,6,6,6]);assert.equal(await page.locator('.platform-extras .platform-badge').count(),6);assert.equal(await page.locator('.ai-stack .platform-badge').count(),4);assert.equal(await page.locator('.platform-mini:not(.ai-stack) .platform-badge').count(),2);assert.match(await page.locator('.ai-stack').innerText(),/preferred \/ evaluation/);const aiBoxes=await page.locator('.ai-stack .platform-badge').evaluateAll(els=>els.map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y}}));assert.ok(Math.abs(aiBoxes[0].y-aiBoxes[1].y)<2&&Math.abs(aiBoxes[2].y-aiBoxes[3].y)<2&&aiBoxes[0].x<aiBoxes[1].x&&aiBoxes[2].x<aiBoxes[3].x,'AI two by two grid');const arch=page.locator('.ai-architecture');assert.equal(await arch.getAttribute('open'),null);await arch.locator('summary').click();assert.ok(await arch.locator('.ai-cluster').isVisible());assert.equal(await arch.locator('.ai-services>div').count(),6);await page.waitForFunction(()=>[...document.querySelectorAll('.ai-diagram img')].every(i=>i.complete&&i.naturalWidth>0));assert.ok(await arch.locator('.ai-diagram').evaluate(e=>e.scrollWidth<=e.clientWidth+1),'AI architecture fits');await arch.locator('summary').click();const tiles=await page.locator('.platform-quadrants .platform-group').evaluateAll(gs=>gs.map(g=>{let r=g.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}));assert.ok(Math.abs(tiles[0].y-tiles[1].y)<2&&Math.abs(tiles[2].y-tiles[3].y)<2&&tiles[0].x<tiles[1].x&&tiles[2].x<tiles[3].x,'Two by two platform tiles');assert.ok(tiles.every(t=>Math.abs(t.w-tiles[0].w)<2&&Math.abs(t.h-tiles[0].h)<3),'Equal platform tile dimensions');assert.equal(await page.locator('.platform-badge[data-tech="KEDA"]').getAttribute('href'),'https://keda.sh/');assert.equal(await page.locator('.cluster-strip img').count(),2);await page.waitForFunction(()=>[...document.querySelectorAll('.platform-badge img,.bench-art img')].every(i=>i.complete&&i.naturalWidth>0));assert.doesNotMatch(await page.locator('#stage').innerHTML(),/EXTERNAL \/ 0U|1500 VA/);

 assert.match(await page.locator('link[rel="icon"]').getAttribute('href'),/^data:image\/svg\+xml,/);
 assert.ok(await page.locator('.cluster-strip img').first().isVisible());assert.match(await page.locator('#cluster-description').innerText(),/High-availability/);
 const rackGroup=page.locator('#parts details[data-group="Rack"]');assert.equal(await rackGroup.getAttribute('open'),'');await rackGroup.locator('summary').click();assert.equal(await rackGroup.getAttribute('open'),'');
 const scrollInfo=await page.locator('#parts').evaluate(e=>({overflow:e.scrollHeight>e.clientHeight+1}));assert.equal(await page.locator('#bom-scroll-cue').isVisible(),scrollInfo.overflow);
 await page.locator('[data-isp="videotron"]').click();assert.match(await page.locator('#topology').innerText(),/Helix Fi 2/);assert.match(await page.locator('#isp-comparison').innerText(),/50 Mbps/);assert.equal(await page.locator('.port-cell.assigned').count(),10);
 await page.locator('[data-isp="bell"]').click();assert.match(await page.locator('#topology').innerText(),/Giga Hub 2.0/);

 assert.equal(await page.locator('#save').isVisible(),false);assert.equal(await page.locator('#saved').isVisible(),false);assert.equal(await page.locator('#build-version').isVisible(),false);assert.equal(await page.locator('#name').innerText(),'Reference homelab');
 assert.equal(await page.locator('.section-icon').count(),10);assert.equal(await page.locator('.finish-visual svg').count(),3);
 if(width>950){let catalog=await page.locator('.component-column').boundingBox(),preview=await page.locator('.preview-column').boundingBox();assert.ok(preview.x<catalog.x);assert.ok(Math.abs(catalog.y-preview.y)<3);assert.equal(await page.locator('.component-column .relation').count(),3);await page.waitForFunction(()=>{let p=document.querySelector('.bom-panel'),l=document.querySelector('#parts');return p.style.getPropertyValue('--bom-scroll-height')&&l.clientHeight>0});const sizes=await page.evaluate(()=>({bom:document.querySelector('.bom-panel').getBoundingClientRect().bottom,stack:document.querySelector('.platform-stack').getBoundingClientRect().bottom,scroll:document.querySelector('#parts').clientHeight,content:document.querySelector('#parts').scrollHeight}));assert.ok(sizes.scroll>=Math.min(500,sizes.content)-2,'BOM uses available space');if(sizes.content>sizes.scroll+2)assert.ok(Math.abs(sizes.bom-sizes.stack)<4,'Scrollable BOM aligns with platform bottom: '+JSON.stringify(sizes))}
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
 assert.deepEqual(rail['preview-column'].panels.filter(p=>p.cls.startsWith('panel')).map(p=>p.cls.split(' ')[1]),['visual','external-infra','platform-stack','appearance','network']);
 console.log('Rail alignment PASS '+width+'px');
 const layout=await page.evaluate(()=>{let n=document.querySelector('.network-contained').getBoundingClientRect(),d=document.querySelector('.decision-wide').getBoundingClientRect(),w=document.querySelector('.workspace').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth+1,network:n.top,records:d.top,networkBottom:n.bottom,networkWidth:n.width,previewWidth:document.querySelector('.preview-column').getBoundingClientRect().width,workspaceWidth:w.width,railsBottom:document.querySelector('.builder-top').getBoundingClientRect().bottom,last:document.querySelector('.workspace').lastElementChild.classList.contains('decision-wide')}});
 if(layout.overflow){console.error('Overflow elements:',await page.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el instanceof HTMLElement&&el.getBoundingClientRect().right>innerWidth+1&&getComputedStyle(el).position!=='fixed'&&!el.closest('.scroll,.parts-scroll,.stage')).slice(0,20).map(el=>({tag:el.tagName,cls:el.className,id:el.id,right:Math.round(el.getBoundingClientRect().right),width:Math.round(el.getBoundingClientRect().width)}))));await page.screenshot({path:'test-results/overflow-'+width+'.png',fullPage:true})}assert.equal(layout.overflow,false,'Horizontal page overflow at '+width);assert.ok(layout.records>=layout.networkBottom,'Records must follow topology');assert.ok(Math.abs(layout.networkWidth-layout.previewWidth)<3,'Topology matches visual column width');assert.ok(layout.last,'Records must be final workspace section');assert.ok(layout.records>=layout.railsBottom,'Records follow both rails');assert.equal(await page.locator('.bom-panel').count(),1);assert.equal(await page.locator('.bom-detail').getAttribute('open'),null);await page.locator('.bom-detail summary').click();assert.ok(await page.locator('#sheet table').isVisible());await page.locator('.bom-detail summary').click();
 await page.getByRole('button',{name:'Open',exact:true}).click();assert.equal(await page.locator('.adr').count(),8);assert.equal(await page.locator('#adr-visible-count').innerText(),'8 of 30 records');
 await page.getByRole('searchbox',{name:'Search decisions'}).fill('ECC');assert.equal(await page.locator('.adr').count(),1);assert.equal(await page.locator('.adr-group').count(),1);assert.equal(await page.locator('.adr-group').getAttribute('data-category'),'Storage');
 await page.getByRole('searchbox',{name:'Search decisions'}).fill('');await page.getByRole('button',{name:'All',exact:true}).click();assert.equal(await page.locator('.adr').count(),30);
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
 await page.screenshot({path:'test-results/studio-'+width+'.png',fullPage:true});
 page.on('dialog',d=>d.accept());await page.locator('[data-phase="2"]').click();assert.match(await page.locator('#phase-caption').innerText(),/no NAS or UPS/);assert.equal(await page.locator('.port-cell.assigned').count(),4);assert.equal(await page.locator('#parts details[data-group="Rack"]').getAttribute('open'),'');assert.doesNotMatch(await page.locator('#external-bench').innerHTML(),/1500 VA/);
 await page.locator('[data-phase="2.5"]').click();assert.match(await page.locator('#external-bench').innerHTML(),/1500 VA/);assert.equal(await page.locator('.port-cell.assigned').count(),5);
 await page.locator('[data-phase="1"]').click();assert.match(await page.locator('#topology').innerText(),/Virtual lab/);assert.equal(await page.locator('.poc-canvas').count(),1);assert.equal(await page.locator('.bench-device').count(),1);assert.match(await page.locator('#cluster-description').innerText(),/Virtual proof of concept/);await page.screenshot({path:'test-results/poc-'+width+'.png',fullPage:true});
 await page.locator('[data-phase="3"]').click();assert.equal(await page.locator('.port-cell.assigned').count(),10);
 assert.deepEqual(errors,[],'Browser errors at '+width);await page.close();
 console.log('PASS '+width+' × '+height);
}
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
