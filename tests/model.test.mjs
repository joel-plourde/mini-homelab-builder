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
const source=js.slice(0,js.lastIndexOf('render();const initialLoad=loadLink();'));
return new Function('document','window','location','confirm',source+'\nreturn {render,preset,setQty,normalize,networkPlan,warnings,used,capacity,sum,mounts,moveMount,reorderMount,draw,decisionRecords,renderDecisions,filter(v){decisionFilter=v},decisionLayout(v){decisionView=v},category(v){decisionCategory=v},setView(v){view=v;draw()},el:$,refreshAccess,access(a,e,id,rev){admin=a;editVerified=e;activeId=id;revision=rev;refreshAccess()}};')(doc,{addEventListener(){}},{hash:'',origin:'https://example.test',pathname:'/'},()=>true)}
test('initial reference build and all ten switch ports',()=>{let a=fixture();a.render();assert.equal(a.used(),7);assert.equal(a.capacity(),8);assert.equal(a.networkPlan().ports.filter(x=>x.assigned).length,10);assert.equal(a.networkPlan().overflow.length,0);assert.match(a.el('topology').innerHTML,/Talos cluster/);assert.match(a.el('notes').innerHTML,/fit-admonition blocking/)});
test('phase 1 and phase 2 reference configurations',()=>{let a=fixture();a.preset(-1);assert.equal(a.sum(),0);assert.match(a.el('topology').innerHTML,/Virtual lab/);a.preset(1);assert.equal(a.used(),4);assert.equal(a.networkPlan().ports.filter(x=>x.assigned).length,4)});
test('rack and switch capacity overflow is reported',()=>{let a=fixture();a.preset(3);a.setQty('g9',10);assert.ok(a.used()>a.capacity());assert.ok(a.networkPlan().overflow.length);assert.match(a.el('port-plan').innerHTML,/Unassigned/);assert.ok(a.warnings().some(x=>x.includes('capacity exceeded')))});
test('front, rear, side and rack reordering',()=>{let a=fixture();a.preset(3);for(const view of ['front','rear','side']){a.setView(view);assert.match(a.el('stage').innerHTML,/rack-canvas/)}let key=a.mounts()[0].key;a.moveMount(key,1);assert.equal(a.mounts()[1].key,key)});
test('architecture records filter and search',()=>{let a=fixture();assert.equal(a.decisionRecords.length,31);assert.equal(new Set(a.decisionRecords.map(x=>x.id)).size,31);a.filter('open');a.renderDecisions();assert.match(a.el('decisions').innerHTML,/Third-party OS/);assert.doesNotMatch(a.el('decisions').innerHTML,/HP Mini chassis/);a.filter('all');a.el('decision-search').value='ECC';a.renderDecisions();assert.match(a.el('decisions').innerHTML,/Verify active ECC memory on the UGREEN DXP4800 GT NAS/);assert.doesNotMatch(a.el('decisions').innerHTML,/WLED health lighting/)});
test('network resides in visual rail and records follow both columns',()=>{assert.ok(html.indexOf('class="preview-column"')<html.indexOf('class="component-column"'));assert.ok(html.indexOf('panel network linked network-contained')<html.indexOf('class="component-column"'));assert.equal((html.match(/class="relation"/g)||[]).length,6);assert.ok(html.indexOf('panel decision-panel decision-wide')>html.indexOf('panel network linked network-contained'));assert.ok(html.indexOf('panel decision-panel decision-wide')<html.indexOf('</main>'))});

test('ADR categories appear only for matching records',()=>{let a=fixture();a.filter('all');a.renderDecisions();assert.match(a.el('decisions').innerHTML,/data-category="Rack"/);assert.match(a.el('decisions').innerHTML,/data-category="Storage"/);a.el('decision-search').value='ECC';a.renderDecisions();assert.match(a.el('decisions').innerHTML,/data-category="Storage"/);assert.doesNotMatch(a.el('decisions').innerHTML,/data-category="Rack"/)});
test('private capability controls and build version',()=>{let a=fixture();a.render();assert.equal(a.el('save').hidden,true);assert.equal(a.el('build-version').hidden,true);assert.equal(a.el('name').textContent,'Reference homelab');a.access('validated',false,'',0);assert.equal(a.el('save').hidden,false);assert.equal(a.el('savecopy').hidden,false);a.access('',true,'saved-build',3);assert.equal(a.el('savecopy').hidden,true);assert.equal(a.el('update').hidden,false);assert.match(a.el('save').textContent,/v4/);a.access('',false,'saved-build',3);assert.equal(a.el('save').hidden,true);assert.match(a.el('build-version').textContent,/Revision 3/)});

test('direct reordering preserves inventory, rack allocation and cost',()=>{let a=fixture();a.preset(3);let before=a.mounts().map(x=>x.key),u=a.used(),cost=a.sum();assert.equal(a.reorderMount(before[0],before[2]),true);assert.equal(a.mounts()[2].key,before[0]);assert.equal(a.used(),u);assert.equal(a.sum(),cost);assert.equal(a.reorderMount('missing',before[0]),false);assert.equal(a.reorderMount(before[0],before[0]),false);assert.doesNotMatch(html,/id="rack-controls"/)});

test('unified BOM subtotal follows editable inventory',()=>{let a=fixture();a.preset(3);const before=a.el('bom-subtotal').textContent,sub=a.sum();assert.match(a.el('sheet').innerHTML,/Component subtotal/);a.setQty('g9',4);assert.ok(a.sum()>sub);assert.ok(a.el('bom-subtotal').textContent!==before);assert.doesNotMatch(html,/panel build linked/);assert.match(html,/id="bom-export"/)});

test('XB7 is the only WAN gateway, with phase-dependent routing',()=>{const a=fixture();a.render();assert.match(a.el('topology').innerHTML,/Helix XB7 · rev\. 2\.0/);assert.match(a.el('topology').innerHTML,/Bridge mode planned/);const specs=a.el('isp-comparison').innerHTML;for(const fact of [/DOCSIS 3\.1/,/Wi-Fi 6/,/Port 4 · 2\.5 GbE/,/ports 1–3: 1 GbE LAN/,/not the Internet plan speed/,/not been confirmed active/])assert.match(specs,fact);a.preset(-1);assert.match(a.el('topology').innerHTML,/Router mode assumed/);assert.match(a.el('topology').innerHTML,/Mac Studio/);assert.doesNotMatch(a.el('topology').innerHTML,/RB5009/)}); 
test('legacy Bell builds retain their build data and use the owned Vidéotron gateway',()=>{const a=fixture();const payload={version:1,phaseSchema:2,phase:3,items:{g9:3,t1plus:1},isp:'bell',order:['g9-1'],overrides:{g9:200},finish:'white',tax:true,fees:45,rate:.11,name:'My reference'};assert.deepEqual(a.normalize(payload),{...payload,isp:'videotron'});assert.doesNotMatch(html,/Giga Hub|Advanced DMZ|data-isp=/)});

test('POC uses detailed Mac Studio artwork without a rack',()=>{let a=fixture();a.preset(-1);assert.match(a.el('stage').innerHTML,/poc-canvas/);assert.match(a.el('stage').innerHTML,/FRONT I\/O/);assert.match(a.el('racktitle').textContent,/Mac Studio/);assert.equal(a.used(),0)});

test('Kubernetes identity reflects phase and compute',()=>{let a=fixture();a.preset(3);assert.match(a.el('cluster-description').textContent,/High-availability/);a.preset(-1);assert.match(a.el('cluster-description').textContent,/Virtual proof of concept/);a.preset(1);assert.match(a.el('cluster-description').textContent,/Physical lab/);assert.match(html,/class="navtag k8s-brand"/)});

test('BOM describes both distinct parts and unit counts',()=>{let a=fixture();a.preset(3);assert.match(a.el('bom-list-count').textContent,/component types · \d+ units/);assert.match(html,/aria-label="Scrollable hardware components"/)});

test('foundation excludes storage and UPS; NAS and HA precede UPS upgrades',()=>{let a=fixture();a.preset(1);assert.ok(!a.networkPlan().nas);assert.doesNotMatch(a.el('stage').innerHTML,/1500 VA|EXTERNAL \/ 0U/);assert.match(a.el('phase-caption').textContent,/no NAS or UPS/);const base=a.sum();a.preset(2);assert.ok(a.networkPlan().nas);assert.doesNotMatch(a.el('external-bench').innerHTML,/1500 VA/);assert.equal(a.networkPlan().ports.filter(x=>x.assigned).length,5);assert.equal(a.used(),4);assert.ok(a.sum()>base);a.preset(3);assert.equal(a.used(),7);assert.ok(a.networkPlan().nas);assert.doesNotMatch(a.el('external-bench').innerHTML,/1500 VA/)});

test('rack category stays expanded for every physical preset',()=>{let a=fixture();for(const phase of [1,2,3,4]){a.preset(phase);assert.match(a.el('parts').innerHTML,/data-group="Rack" open/)}a.preset(-1);assert.doesNotMatch(a.el('parts').innerHTML,/data-group="Rack"/)});

test('architecture record register reports filtered results and structured rationale',()=>{let a=fixture();a.filter('all');a.renderDecisions();assert.equal(a.el('adr-visible-count').textContent,'31 of 31 records');assert.match(a.el('decisions').innerHTML,/class="adr-context"/);assert.match(a.el('decisions').innerHTML,/Purchase gate/);a.filter('open');a.renderDecisions();assert.equal(a.el('adr-visible-count').textContent,'8 of 31 records');a.el('decision-search').value='no-matching-text';a.renderDecisions();assert.equal(a.el('adr-visible-count').textContent,'0 of 31 records');assert.doesNotMatch(a.el('decisions').innerHTML,/data-category=/)});

test('external bench follows phase inventory and keeps hardware out of rack elevation',()=>{let a=fixture();a.preset(4);assert.match(a.el('external-bench').innerHTML,/data-external="gt"/);assert.match(a.el('external-bench').innerHTML,/data-external="ups"/);assert.match(a.el('external-bench').innerHTML,/data-external="mac"/);assert.doesNotMatch(a.el('stage').innerHTML,/EXTERNAL \/ 0U|1500 VA/);a.preset(1);assert.doesNotMatch(a.el('external-bench').innerHTML,/data-external="gt"|data-external="ups"/);a.preset(-1);assert.equal(a.el('external-count').textContent,'1 system');assert.equal((html.match(/class="platform-badge"/g)||[]).length,36)});

test('platform badges reflect the homelab profile with grouped architecture layers',()=>{for(const name of ['Dex','OpenBao','Fluent Bit','Kyverno','Falco','Kargo','Docker','Istio','Thanos','OpenTelemetry'])assert.ok(html.includes('data-tech="'+name+'"'),name);assert.equal((html.match(/class="platform-group"/g)||[]).length,4);assert.match(html,/Longhorn · Phase 3 storage/);assert.match(html,/class="platform-extras"/)});

test('compact platform tiles preserve all technologies and project links',()=>{const tech=[...html.matchAll(/class="platform-badge" data-tech="([^"]+)" href="(https:\/\/[^"]+)"/g)];assert.equal(tech.length,36);assert.equal(new Set(tech.map(x=>x[1])).size,36);assert.match(html,/KEDA · Agent track/);assert.match(html,/class="platform-quadrants"/)});

test('AI and LLMOps groups documented agent tools separately from access tools',()=>{const ai=html.slice(html.indexOf('class="platform-mini ai-stack"'),html.indexOf('class="platform-mini"'));for(const n of ['KEDA','kagent','OpenAI Agents SDK','MCP','Codex','OpenCode'])assert.ok(ai.includes('data-tech="'+n+'"'),n);assert.match(ai,/preferred \/ evaluation/);assert.match(ai,/OpenAPPA/);assert.doesNotMatch(ai,/data-tech="Tailscale"/)});

test('Helm uses the official high contrast white icon',()=>{const badge=html.match(/<a class="platform-badge" data-tech="Helm"[\s\S]*?<\/a>/)?.[0];assert.ok(badge);const svg=decodeURIComponent(badge.match(/src="data:image\/svg\+xml,([^"]+)"/)[1]);assert.match(svg,/#fff|white/i);assert.doesNotMatch(svg,/#0f1689/i)});

test('OpenAI and MCP are preferred for the agent track',()=>{assert.match(html,/data-tech="OpenAI Agents SDK" href="https:\/\/openai.github.io\/openai-agents-python\//);assert.match(html,/data-tech="MCP" href="https:\/\/modelcontextprotocol.io\//);assert.doesNotMatch(html,/data-tech="Claude Agent SDK"/);const diagram=html.slice(html.indexOf('<details class="ai-architecture" open>'),html.indexOf('</details>',html.indexOf('<details class="ai-architecture" open>')));for(const x of ['ChatGPT','Codex','Authorized MCP access','Talos Kubernetes cluster','RBAC','read-only'])assert.ok(diagram.includes(x),x)});

test('Mac and NAS bench illustrations use proportioned hardware silhouettes',()=>{let a=fixture();a.preset(3);let bench=a.el('external-bench').innerHTML;const mac=decodeURIComponent(bench.match(/data-external="mac"[\s\S]*?src="data:image\/svg\+xml,([^"]+)"/)[1]);const nas=decodeURIComponent(bench.match(/data-external="gt"[\s\S]*?src="data:image\/svg\+xml,([^"]+)"/)[1]);assert.match(mac,/viewBox="0 0 207 103"/);assert.match(nas,/width="182" height="178"/);assert.doesNotMatch(nas,/>UGREEN</);assert.match(nas,/>04</);assert.match(html,/class="ai-architecture"/)});

test('appearance follows rack and software architecture follows hardware before ADR',()=>{const start=html.indexOf('<div class="workspace studio-workspace">'),left=html.indexOf('class="component-column"',start);const layout=html.slice(start,left);assert.ok(layout.indexOf('panel visual')<layout.indexOf('panel appearance linked')&&layout.indexOf('panel appearance linked')<layout.indexOf('panel external-infra'));const software=html.indexOf('class="software-row"');assert.ok(software>html.indexOf('panel power linked',left));assert.ok(html.indexOf('panel platform-stack',software)<html.indexOf('panel ai-integration',software));assert.ok(html.indexOf('panel ai-integration',software)<html.indexOf('panel decision-panel decision-wide',software));const badge=html.match(/<a class="platform-badge" data-tech="OpenAI Agents SDK"[\s\S]*?<\/a>/)[0];const mark=decodeURIComponent(badge.match(/src="data:image\/svg\+xml,([^"]+)"/)[1]);assert.match(mark,/viewBox="98 100 524 521"/);assert.match(mark,/fill="#e9efef"/);assert.match(html,/class="ai-openai-logo"/)});

test('decision library offers status lanes, category tiles, and expandable cards without changing records',()=>{let a=fixture();a.renderDecisions();assert.equal((a.el('decisions').innerHTML.match(/class="adr-lane"/g)||[]).length,3);assert.equal((a.el('decisions').innerHTML.match(/class="adr-card"/g)||[]).length,25);a.filter('all');a.renderDecisions();assert.equal((a.el('decisions').innerHTML.match(/class="adr-lane"/g)||[]).length,4);assert.equal((a.el('decisions').innerHTML.match(/class="adr-card"/g)||[]).length,31);assert.equal((a.el('adr-categories').innerHTML.match(/data-adr-category=/g)||[]).length,8);a.category('Storage');a.renderDecisions();assert.doesNotMatch(a.el('decisions').innerHTML,/data-category="Rack"/);a.decisionLayout('categories');a.renderDecisions();assert.match(a.el('decisions').innerHTML,/class="adr-group" data-category="Storage"/);a.category('all');a.filter('open');a.decisionLayout('board');a.renderDecisions();assert.equal((a.el('decisions').innerHTML.match(/class="adr-lane"/g)||[]).length,1);assert.equal((a.el('decisions').innerHTML.match(/class="adr-card"/g)||[]).length,8)});
test('finish swatches and external device icons preserve original art',()=>{assert.equal((html.match(/class="finish-color /g)||[]).length,3);let a=fixture();a.preset(4);assert.equal((a.el('external-bench').innerHTML.match(/class="bench-device-icon"/g)||[]).length,3);assert.match(html,/restoring-scroll body/);assert.match(html,/left.getBoundingClientRect\(\).height-tail/)});

test('polished AI and ISP artwork and ADR default filtering',()=>{let a=fixture();assert.match(html,/<details class="ai-architecture" open>/);assert.match(html,/data-tech="Codex"/);assert.match(html,/class="kicker wan-heading"/);assert.equal((html.match(/class="finish-label"/g)||[]).length,3);a.renderDecisions();assert.doesNotMatch(a.el('decisions').innerHTML,/data-lane="rejected"/);assert.equal(a.el('adr-visible-count').textContent,'25 of 31 records');a.filter('rejected');a.renderDecisions();assert.equal(a.el('adr-visible-count').textContent,'6 of 31 records');a.render();assert.match(a.el('topology').innerHTML,/isp-mark/)});

test('platform tooling is sourced from roadmap and logo treatments are distinct',()=>{for(const x of ['GitHub Actions','Task','OpenTofu','Infracost'])assert.ok(html.includes('data-tech="'+x+'"'),x);assert.match(html,/Cloud POCs \/ infrastructure as code \(post Phase 3\)/);assert.match(html,/Videotron_2017_logo\.png/);assert.match(html,/\.linked \.kicker\.wan-heading:before\{content:none/);const a=fixture();a.preset(3);assert.match(a.el('topology').innerHTML,/videotron-wordmark/);const mac=decodeURIComponent(a.el('external-bench').innerHTML.match(/data-external="mac"[\s\S]*?src="data:image\/svg\+xml,([^"]+)"/)[1]);assert.match(mac,/mac-shell/);assert.match(mac,/id="mac-intake"/);assert.doesNotMatch(mac,/matrix\(/);assert.doesNotMatch(mac,/M193\.0 111\.0v3/)});

test('phase wiring uses one role-color map and shows exact endpoint progression',()=>{
 const a=fixture();a.preset(-1);
 let plan=a.networkPlan();
 assert.deepEqual(plan.routes.map(r=>r.role),['wan']);
 assert.match(a.el('port-plan').innerHTML,/Port 4/);
 assert.match(a.el('stage').innerHTML,/data-port="mac-ethernet"/);
 assert.match(a.el('cabling-routes').innerHTML,/Helix XB7 · rev\. 2\.0/);
 for(const phase of [1,2,3,4]){
  a.preset(phase);plan=a.networkPlan();
  assert.deepEqual(plan.routes.find(r=>r.role==='uplink').via.map(p=>p.jack),['SFP+ 1','SFP+ 1']);
  const gaming=plan.routes.find(r=>r.label==='Gaming PC run');
  assert.deepEqual(gaming.via.map(p=>p.key),['switch-5','patch-2','gaming-ethernet']);
  assert.equal(new Set(plan.routes.flatMap(r=>r.via.map(p=>p.key))).size,plan.routes.flatMap(r=>r.via).length);
  assert.match(a.el('stage').innerHTML,/data-port="router-ether1"/);
  assert.match(a.el('stage').innerHTML,/data-port="patch-2"/);
  assert.doesNotMatch(a.el('parts').innerHTML,/HDMI capture/);
  assert.equal(a.mounts().filter(x=>x.id==='blank').length,1);
  assert.match(a.el('notes').innerHTML,/SESSION CHECKLIST/);
  assert.equal(!!plan.routes.find(r=>r.role==='nas'),phase>=2);
  assert.equal(!!plan.routes.find(r=>r.role==='wifi'),phase===4);
 }
 assert.equal(a.networkPlan().routes.filter(r=>r.role==='wifi').length,2);
 assert.match(a.el('rack-companions').innerHTML,/data-rack-companion="ups"/);
 a.setQty('patch',0);assert.doesNotMatch(a.el('cabling-routes').innerHTML,/Patch panel/);
});

test('one ordered 12 m Mac cable is reused, not funded twice; distinct leads and exact DAC stay planned',()=>{const a=fixture();for(const phase of [-1,1,2,3,4]){a.preset(phase);const routes=a.networkPlan().routes;const wan=routes.find(x=>x.role==='wan');assert.match(a.el('parts').innerHTML,/data-part="unifi12"[\s\S]*?value="1"[^>]*data-qty="unifi12"/);assert.match(a.el('parts').innerHTML,/No additional purchase planned/);if(phase===-1){assert.match(wan.media,/12 m · 1 ordered/);assert.equal(wan.via.at(-1).device,'Mac Studio');assert.equal(a.sum(),0);assert.match(a.el('notes').innerHTML,/Confirm delivery and link speed/);continue;}assert.match(wan.media,/Separate UniFi Premium.*planned/);assert.doesNotMatch(wan.media,/12 m|1 ordered/);assert.match(routes.find(x=>x.via.at(-1).device==='Mac Studio').media,/Reuse the ordered 12 m/);const dac=routes.find(x=>x.role==='uplink');assert.match(dac.media,/S\+DA0001.*1 m.*10 GbE target.*manufacturer-discontinued/);assert.deepEqual(dac.via.map(p=>p.key),['router-sfp1','switch-8']);assert.match(a.el('notes').innerHTML,/do not count it twice/);}const legacy={version:1,phaseSchema:2,phase:1,items:{t1plus:1,cables:2,dac:1}};assert.deepEqual(a.normalize(legacy).items,legacy.items);});
test('main rack contains external artwork and phase-specific Ethernet leaders',()=>{
 const a=fixture();
 for(const p of [-1,1,2,3,4]){
  a.preset(p);const across=a.el('rack-companions'),diagram=a.el('stage').innerHTML;
  assert.equal(across.hidden,p<2);
  assert.equal(across.innerHTML.includes('data-rack-companion="gt"'),p>=2);
  assert.equal(across.innerHTML.includes('data-rack-companion="ups"'),p===4);
  if(p>=2)assert.match(across.innerHTML,/data:image\/svg\+xml,/);
  assert.equal((diagram.match(/data-port-callout=/g)||[]).length,p===-1?1:{1:4,2:5,3:5,4:6}[p]);
  for(const [,key] of diagram.matchAll(/data-port-callout="([^"]+)"/g))assert.ok(diagram.includes('data-port="'+key+'"'));
  if(p>=1){a.setView('rear');const rear=a.el('stage').innerHTML;assert.match(rear,/data-mounted-adapter="g6-0"[\s\S]*?data-port="g6-0-ethernet"/);a.setView('front');}
 }
 assert.match(a.el('external-bench').innerHTML,/data-external="gt"/);
 assert.match(a.el('external-bench').innerHTML,/data-external="ups"/);
 assert.match(a.el('port-plan').innerHTML,/Switch port allocation/);
});

test('PQC disclosure defaults closed and records accepted policy',()=>{assert.match(html,/<details class="pqc-overview" id="pqc-readiness">/);assert.equal((html.match(/class="pqc-item"/g)||[]).length,15);assert.ok(html.indexOf('id="pqc-readiness"')>html.indexOf('class="software-row"'));assert.ok(html.indexOf('id="pqc-readiness"')<html.indexOf('panel decision-panel decision-wide'));const a=fixture();assert.ok(a.decisionRecords.some(r=>r.category==='Security'&&r.status==='accepted'&&r.title.includes('post-quantum')))});
