import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const js=html.match(/<script type="module">([\s\S]*?)<\/script>/)[1];
function fixture(){
const ids=[...html.matchAll(/\bid="([^"]+)"/g)].map(x=>x[1]),map=new Map();
function node(){return {innerHTML:'',textContent:'',value:'',hidden:false,checked:false,open:false,style:{setProperty(){}},dataset:{},querySelectorAll(){return[]},setAttribute(){},showModal(){this.open=true},close(){this.open=false},focus(){},click(){}}}
for(const id of ids)map.set(id,node());
const doc={getElementById(id){assert.ok(map.has(id),'Missing static element '+id);return map.get(id)},querySelectorAll(){return[]},documentElement:node()};
const source=js.slice(0,js.lastIndexOf('render();loadLink();'));
return new Function('document','window','location','confirm',source+'\nreturn {render,preset,setQty,networkPlan,warnings,used,capacity,sum,mounts,moveMount,draw,decisionRecords,renderDecisions,filter(v){decisionFilter=v},setView(v){view=v;draw()},el:$};')(doc,{addEventListener(){}},{hash:'',origin:'https://example.test',pathname:'/'},()=>true)}
test('initial reference build and all ten switch ports',()=>{let a=fixture();a.render();assert.equal(a.used(),7);assert.equal(a.capacity(),8);assert.equal(a.networkPlan().ports.filter(x=>x.assigned).length,10);assert.equal(a.networkPlan().overflow.length,0);assert.match(a.el('topology').innerHTML,/Talos cluster/);assert.match(a.el('notes').innerHTML,/fit-admonition blocking/)});
test('phase 1 and phase 2 reference configurations',()=>{let a=fixture();a.preset(1);assert.equal(a.sum(),0);assert.match(a.el('topology').innerHTML,/Virtual lab/);a.preset(2);assert.equal(a.used(),5);assert.equal(a.networkPlan().ports.filter(x=>x.assigned).length,5)});
test('rack and switch capacity overflow is reported',()=>{let a=fixture();a.preset(3);a.setQty('g9',10);assert.ok(a.used()>a.capacity());assert.ok(a.networkPlan().overflow.length);assert.match(a.el('port-plan').innerHTML,/Unassigned/);assert.ok(a.warnings().some(x=>x.includes('capacity exceeded')))});
test('front, rear, side and rack reordering',()=>{let a=fixture();a.preset(3);for(const view of ['front','rear','side']){a.setView(view);assert.match(a.el('stage').innerHTML,/rack-canvas/)}let key=a.mounts()[0].key;a.moveMount(key,1);assert.equal(a.mounts()[1].key,key)});
test('architecture records filter and search',()=>{let a=fixture();assert.equal(a.decisionRecords.length,30);assert.equal(new Set(a.decisionRecords.map(x=>x.id)).size,30);a.filter('open');a.renderDecisions();assert.match(a.el('decisions').innerHTML,/Third-party OS/);assert.doesNotMatch(a.el('decisions').innerHTML,/HP Mini chassis/);a.filter('all');a.el('decision-search').value='ECC';a.renderDecisions();assert.match(a.el('decisions').innerHTML,/Active ECC/);assert.doesNotMatch(a.el('decisions').innerHTML,/WLED health lighting/)});
test('records follow topology, both outside workspace columns',()=>{assert.ok(html.indexOf('panel network linked network-wide')>html.indexOf('</aside></div>'));assert.ok(html.indexOf('panel decision-panel decision-wide')>html.indexOf('panel network linked network-wide'));assert.ok(html.indexOf('panel decision-panel decision-wide')<html.indexOf('</main>'))});
