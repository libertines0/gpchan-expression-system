const vm=require("vm"),fs=require("fs"),assert=require("node:assert/strict");
const src=name=>fs.readFileSync(require("node:path").join(__dirname,"../GPCHAN",name+".js"),"utf8");
let clock=0,seq=0,io,load,hidden,change,stop=false,wait;
const timers=new Map(),observed=new Set(),events=[],settings={};
const setTimeout=(cb,dt)=>{timers.set(++seq,{cb,t:clock+dt});return seq};
function tick(dt){
 const until=clock+dt;
 while(timers.size){
   const [id,job]=[...timers].sort((a,b)=>a[1].t-b[1].t)[0];
   if(job.t>until)break;
   timers.delete(id);clock=job.t;job.cb();
 }
 clock=until;
}
function element(id){
 let classes=new Set();
 const p={textContent:'[gp:'+id+']',isConnected:!!id,dataset:{},style:{setProperty(){},removeProperty(){}},closest:()=>null,querySelector:()=>null,setAttribute(){},remove(){this.isConnected=false},
 classList:{add(x){classes.add(x);if(x==='gp-closed')events.push([p,clock])},remove(...xs){xs.forEach(x=>classes.delete(x))},contains:x=>classes.has(x),toggle(){}}};
 return p;
}
let ids=Object.keys(vm.runInNewContext(src('expressions')+';gpExpressions'));
const nodes=ids.map(element);nodes.push(element('wow'));
const reply={closest:q=>q.includes('assistant')?reply:null,querySelector:()=>null,querySelectorAll:()=>nodes,matches:()=>false};
const chrome={runtime:{id:"mock",getURL:x=>x,onMessage:{addListener(){}}},storage:{local:{get(d,cb){cb({...d,...settings})}},onChanged:{addListener(fn){load=fn}}}};
const media={matches:false,addEventListener(t,cb){change=cb}};
const document={hidden:false,addEventListener(t,cb){hidden=cb},createElement:()=>wait=element(),body:{append(w){w.isConnected=true}},documentElement:element(),querySelector:()=>null,querySelectorAll(q){
 if(q.startsWith('button'))return stop?[{closest:()=>null,getClientRects:()=>[1],getAttribute:()=>'중지',hasAttribute:()=>true}]:[];
 if(q.startsWith('[data-turn-transcript'))return [];
 return q.startsWith('.')?nodes:[reply];
}};
const c={window:{chrome,addEventListener(){}},chrome,document,location:{protocol:'https:',pathname:'/c/test'},getComputedStyle:()=>({}),setTimeout,clearTimeout:id=>timers.delete(id),matchMedia:()=>media,performance:{now:()=>clock},Image:class{naturalWidth=768},MutationObserver:class{observe(){}},IntersectionObserver:class{constructor(cb){io=cb}observe(x){observed.add(x)}unobserve(x){observed.delete(x)}}};
vm.runInNewContext(src("expressions")+src("gp"),c);
const see=(el,on=true)=>io([{target:el,isIntersecting:on,intersectionRatio:on?1:0}]);
assert.equal(observed.size,21);assert.equal(timers.size,0);
const wow=nodes[ids.indexOf('wow')],tired=nodes[ids.indexOf('tired')];
see(wow);tick(6100);assert.equal(events.length,2);assert.equal(events[1][1]-events[0][1],230);
see(wow,false);assert.equal(timers.size,0);
for(const el of observed)see(el);
tick(30000);
assert.equal(new Set(events.map(e=>e[0])).size,21);
assert(events.some(e=>e[0]===tired));
document.hidden=true;hidden();assert.equal(timers.size,0);assert.equal(observed.size,0);
document.hidden=false;hidden();assert.equal(observed.size,21);
stop=true;load();assert(observed.has(wait));see(wait);tick(7000);assert(events.some(e=>e[0]===wait));
stop=false;load();assert(!observed.has(wait));assert.equal(timers.size,0);
for(const el of observed)see(el);
media.matches=true;change();assert.equal(timers.size,0);
media.matches=false;change();assert.equal(observed.size,21);
settings.blink=false;load();assert.equal(observed.size,0);
settings.blink=true;load();assert.equal(observed.size,21);
see(tired);tired.textContent='[gp:sleep]';load();assert(!observed.has(tired));assert.equal(timers.size,0);
console.log('PASS 20 expressions, duplicate, double, offscreen, hidden, generating, reduced motion, toggle, replacement',events.length);
