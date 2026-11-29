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
 assert.equal(await page.locator('#save').isVisible(),false);assert.equal(await page.locator('#saved').isVisible(),false);assert.match(await page.locator('#build-version').innerText(),/Phase 3 · Unsaved/);
 assert.equal(await page.locator('.section-icon').count(),9);assert.equal(await page.locator('.finish-visual svg').count(),3);
 if(width>950){let catalog=await page.locator('.component-column').boundingBox(),preview=await page.locator('.preview-column').boundingBox(),review=await page.locator('.review-grid').boundingBox();assert.ok(catalog.x<preview.x);assert.ok(Math.abs(catalog.y+catalog.height-preview.y-preview.height)<3);assert.ok(review.y-Math.max(catalog.y+catalog.height,preview.y+preview.height)<40)}
 const layout=await page.evaluate(()=>{let n=document.querySelector('.network-wide').getBoundingClientRect(),d=document.querySelector('.decision-wide').getBoundingClientRect(),w=document.querySelector('.workspace').getBoundingClientRect();return {overflow:document.documentElement.scrollWidth>innerWidth+1,network:n.top,records:d.top,networkBottom:n.bottom,networkWidth:n.width,workspaceWidth:w.width,last:document.querySelector('.workspace').lastElementChild.classList.contains('decision-wide')}});
 assert.equal(layout.overflow,false,'Horizontal page overflow at '+width);assert.ok(layout.records>=layout.networkBottom,'Records must follow topology');assert.ok(Math.abs(layout.networkWidth-layout.workspaceWidth)<3,'Full width topology');assert.ok(layout.last,'Records must be final workspace section');
 await page.getByRole('button',{name:'Open',exact:true}).click();assert.equal(await page.locator('.adr').count(),8);
 await page.getByRole('searchbox',{name:'Search decisions'}).fill('ECC');assert.equal(await page.locator('.adr').count(),1);assert.equal(await page.locator('.adr-group').count(),1);assert.equal(await page.locator('.adr-group').getAttribute('data-category'),'Storage');
 await page.getByRole('searchbox',{name:'Search decisions'}).fill('');await page.getByRole('button',{name:'All',exact:true}).click();assert.equal(await page.locator('.adr').count(),30);
 await page.locator('[data-view="rear"]').click();assert.match(await page.locator('#stage').innerHTML(),/REAR/);
 await page.locator('[data-view="front"]').click();await page.locator('[data-finish="silver"] .finish-visual svg').click();assert.equal(await page.locator('[data-finish="silver"]').getAttribute('aria-pressed'),'true');await page.locator('[data-finish="black"]').click();
 await page.screenshot({path:'test-results/studio-'+width+'.png',fullPage:true});
 page.on('dialog',d=>d.accept());await page.locator('[data-phase="1"]').click();assert.match(await page.locator('#topology').innerText(),/Virtual lab/);
 assert.deepEqual(errors,[],'Browser errors at '+width);await page.close();
 console.log('PASS '+width+' × '+height);
}
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve))}
