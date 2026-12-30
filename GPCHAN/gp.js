(()=>{
 const ext=!!window.chrome?.runtime?.id && location.protocol==="https:";
 const base=ext?chrome.runtime.getURL("assets/gpchan/"):"assets/gpchan/";
 const defaults={enabled:true,size:140,align:"left",wait:true,blink:true,theme:true,limited:false,allowed:[]};
 const wait=document.createElement("div");
 wait.className="gp-wait";
 wait.setAttribute("aria-hidden","true");
 const root=document.documentElement;
 const motion=matchMedia("(prefers-reduced-motion: reduce)");
 let opts=defaults,scheduled=false,status={};
 const frames={};
 function scope(){
   const path=location.pathname;
   const project=path.match(/^\/g\/(g-p-[a-z0-9]+)(?:-|\/|$)/i)
     || document.querySelector('header a[href^="/g/g-p-"][href$="/project"]')?.pathname.match(/^\/g\/(g-p-[a-z0-9]+)/i);
   if(project)return "project:"+project[1];
   const chat=path.match(/^\/c\/([\w-]+)/);
   return chat?"chat:"+chat[1]:"";
 }
 function show(node,id){
   if(node.dataset.gp===id && node.classList.contains("gp-face"))return;
   node.dataset.gp=id;
   node.style.setProperty("--gp-img",'url("'+base+id+'.webp")');
   node.classList.add("gp-face");
 }
 function clear(node){
   delete node.dataset.gp;
   node.style.removeProperty("--gp-img");
   node.style.removeProperty("--gp-blink");
   node.classList.remove("gp-face","gp-closed");
 }
 const bodySelector='[data-markdown-text-style="assistant-message"]';
 const responseSelector='[data-chatgpt-assistant-response],[data-turn-response="answer"],[data-local-conversation-final-assistant="true"]';
 const legacy='[data-message-author-role="assistant"],[data-turn="assistant"]';
 const excluded='[data-message-author-role="user"],[data-turn="user"],[data-markdown-text-style="user-message"],[contenteditable="true"],[inert],[hidden],pre,code,blockquote,li,table,button,textarea';
 function answers(){
   const roots=new Set();
   for(const node of document.querySelectorAll(bodySelector+','+responseSelector+','+legacy+',main .markdown,main article')){
     if(node.closest(excluded))continue;
     const response=node.closest('[data-chatgpt-assistant-response]') || node.querySelector('[data-chatgpt-assistant-response]') || node.closest(responseSelector);
     if(response || node.matches(bodySelector)){
       const body=response?.querySelector('[data-response-body]') || response || node;
       if(!body.closest(excluded))roots.add(body);
       continue;
     }
     if(node.querySelector(bodySelector+','+responseSelector))continue;
     const owner=node.closest(legacy) || node.querySelector(legacy);
     if(owner)roots.add(owner);
     else if(node.matches('.markdown') && !node.closest('.user-message-bubble-color'))roots.add(node);
     else if(node.matches('article') && !node.querySelector('.markdown') && /^(ChatGPT|Assistant|챗GPT)(?:의 말| 답변| said)?\s*[:：]?$/i.test(node.querySelector('h4,h5,h6,.sr-only')?.textContent.trim() || ""))roots.add(node);
   }
   return roots;
 }
 // Use the visible stop control first. A live transcript can remain mounted after completion.
 const stopLabels=/^(?:중지|정지|중단|(?:응답|답변|메시지|작업|실행|생성|출력|대화|검색)(?:\s*생성)?\s*(?:중지|중단|정지)|stop(?: generating| generation| response| responding| streaming| running| task)?)(?:하기)?(?:\s*\(.*\))?$/i;
 function generationSignal(){
   const buttons=document.querySelectorAll('button[data-composer-primary-action],[data-composer-trailing-controls] button,button[data-testid*="stop" i],button[aria-label*="중"],button[aria-label*="정지"],button[aria-label*="stop" i],button[title*="중"],button[title*="stop" i],[role="button"][aria-label*="중"],[role="button"][aria-label*="stop" i],#composer-submit-button');
   for(const button of buttons){
     if(button.closest('[inert],[hidden],[aria-hidden="true"],nav,aside,pre,code') || !button.getClientRects().length || getComputedStyle(button).visibility==="hidden")continue;
     const label=(button.getAttribute("aria-label") || button.title || button.textContent).trim();
     if(button.getAttribute("data-composer-voice-start")==="true")continue;
     if(/음성|녹음|받아쓰기|낭독|읽기|재생|dictat|record|voice|audio|read aloud|playback/i.test(label))continue;
     if(button.hasAttribute("data-composer-primary-action")){
       if(/중지|중단|정지|멈추|취소|\bstop\b|\bcancel\b/i.test(label) || button.getAttributeNames().some(n=>n.startsWith("data-composer-stop") && button.getAttribute(n)!=="false"))return "입력창";
     }
     if(/^(?:composer-)?stop(?:-(?:generating|generation|response|streaming))?(?:-button)?$/i.test(button.dataset.testid || "") || stopLabels.test(label))return "중지 버튼";
   }
   const turns=document.querySelectorAll('[data-turn-transcript="live"]');
   const last=turns[turns.length-1];
   if(last && !last.closest('[hidden],[inert],[aria-hidden="true"]')){
     for(const el of [last,last.parentElement]){
       const attr=el?.getAttributeNames().find(name=>name.endsWith("-turn-state"));
       if(!attr)continue;
       const value=el.getAttribute(attr);
       if(/^(pending|in[-_]?progress|generating|running|processing|thinking|searching|streaming|responding|working|active|loading)$/i.test(value))return "답변 상태";
       break;
     }
   }
   return "";
 }

 function refresh(){
   scheduled=false;
   const key=scope(),active=opts.enabled && (!opts.limited || !!key && opts.allowed.includes(key));
   const replies=active?answers():new Set();
   const displayed=new Set();
   let blocks=0;
   for(const reply of replies){

     for(const p of reply.querySelectorAll('p,[role="paragraph"]')){
       if(displayed.has(p) || p.closest(excluded))continue;
       blocks++;
       const text=p.textContent.trim();
       if(!text.includes("[") || text.length>80 || p.querySelector("code,pre,a,button,img,svg,textarea,br,p"))continue;
       // ChatGPT can split a single tag across multiple spans.
       const id=text.replace(/[\u200b-\u200f\u2060\ufeff]/g,"").trim().match(/^\[gp:([a-z]+)\]$/)?.[1];
       if(!id || !Object.hasOwn(gpExpressions,id))continue;
       show(p,id);
       displayed.add(p);

     }
   }
   document.querySelectorAll(".gp-face[data-gp]").forEach(p=>{if(p!==wait && !displayed.has(p))clear(p)});

   const signal=active?generationSignal():"";
   const generating=!!signal;
   if(opts.wait && generating){
     show(wait,"think");
     if(!wait.isConnected)document.body.append(wait);
   }else wait.remove();
   syncBlink(displayed);
   root.classList.toggle("gp-theme",!!(active && opts.theme && (displayed.size || wait.isConnected)));
   status={key,active,count:displayed.size,generating,signal,waiting:wait.isConnected,replies:replies.size,blocks};
 }
 function schedule(){
   if(!scheduled){scheduled=true;requestAnimationFrame(refresh)}
 }
 // Each visible portrait has its own timer. A second blink is part of the same gesture.
 const timing={
   smile:[3000,6000,130],think:[3800,6500,150],focus:[5000,8000,120],
   wow:[3200,5700,95,135],oops:[3500,5800,100,170],shy:[2100,4500,140],
   wink:[3400,5800,120],sad:[4100,6800,320],tired:[2400,4900,540],
   pout:[4000,6800,185],worried:[2700,5100,175]
 };
 const resting=new Set(["laugh","proud","sorry","sleep"]);
 const tracked=new Map();
 let nextFree=0;
 function pause(el,state){
   clearTimeout(state.timer);
   state.timer=null;
   el.classList.remove("gp-closed");
 }
 function plan(el,state){
   if(!state.visible || document.hidden || motion.matches || !opts.blink || state.timer!=null)return;
   const id=state.id;
   const [min,max,duration,gap]=timing[id] || [3000,6000,130];
   const image=frames[id] ||= new Image();
   if(!image.src)image.src=base+id+"-blink.webp";
   const allowed=()=>tracked.get(el)===state && el.isConnected && el.dataset.gp===id && state.visible && !document.hidden && !motion.matches && opts.blink;
   function close(second=false){
     state.timer=null;
     if(!allowed())return;
     if(!image.naturalWidth){plan(el,state);return}
     const now=performance.now();
     if(!second && nextFree>now){
       state.timer=setTimeout(close,nextFree-now+Math.random()*180);
       return;
     }
     if(!second)nextFree=now+Math.min(240,duration+50)+(gap || 0);
     el.style.setProperty("--gp-blink",'url("'+image.src+'")');
     el.classList.add("gp-closed");
     state.timer=setTimeout(()=>{
       el.classList.remove("gp-closed");
       state.timer=null;
       if(!allowed())return;
       if(gap && !second)state.timer=setTimeout(()=>close(true),gap);
       else plan(el,state);
     },duration);
   }
   state.timer=setTimeout(close,min+Math.random()*(max-min));
 }
 const viewport=new IntersectionObserver(entries=>{
   for(const entry of entries){
     const el=entry.target,state=tracked.get(el);
     if(!state)continue;
     state.visible=entry.isIntersecting && entry.intersectionRatio>0;
     if(state.visible)plan(el,state);
     else pause(el,state);
   }
 },{threshold:[0,0.01]});
 function syncBlink(displayed){
   const enabled=opts.blink && !motion.matches && !document.hidden;
   const nodes=new Set(displayed);
   if(wait.isConnected)nodes.add(wait);
   for(const [el,state] of tracked){
     if(enabled && nodes.has(el) && state.id===el.dataset.gp)continue;
     pause(el,state);
     viewport.unobserve(el);
     tracked.delete(el);
     el.style.removeProperty("--gp-blink");
   }
   if(!enabled)return;
   for(const el of nodes){
     if(tracked.has(el) || resting.has(el.dataset.gp))continue;
     tracked.set(el,{id:el.dataset.gp,visible:false,timer:null});
     viewport.observe(el);
   }
 }
 document.addEventListener("visibilitychange",refresh);
 motion.addEventListener("change",refresh);

 function apply(settings){
   opts={...defaults,...settings};
   root.style.setProperty("--gp-size",opts.size+"px");
   root.style.setProperty("--gp-align",opts.align);
   refresh();
 }
 const watched=new Set(["data-testid","data-message-author-role","data-turn","data-chatgpt-assistant-response","data-turn-response","data-markdown-text-style","data-response-body","hidden","inert","aria-label","aria-hidden","href","title","data-turn-transcript"]);
 const observer=new MutationObserver(records=>{
   if(records.some(r=>r.type!=="attributes" || watched.has(r.attributeName) || r.attributeName.startsWith("data-composer-") || r.attributeName.endsWith("-turn-state")))schedule();
 });
 observer.observe(document.body,{subtree:true,childList:true,characterData:true,attributes:true});

 if(ext){
   const load=()=>chrome.storage.local.get(defaults,apply);
   chrome.storage.onChanged.addListener(load);
   chrome.runtime.onMessage.addListener((msg,_,respond)=>{
     if(msg!=="gp-status")return;
     refresh();
     respond(status);
   });
   window.addEventListener("popstate",schedule);
   window.navigation?.addEventListener("navigatesuccess",schedule);
   load();
 }else{
   const form=document.querySelector("form");
   form.oninput=()=>apply(Object.fromEntries(new FormData(form)));
   form.oninput();
 }
})();
