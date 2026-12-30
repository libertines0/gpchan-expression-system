const $=id=>document.getElementById(id);
const defaults={enabled:true,wait:true,size:140,align:"left",blink:true,theme:true,limited:false};
async function update(){
 const {allowed,limited,enabled}=await chrome.storage.local.get({allowed:[],limited:false,enabled:true});
 const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
 const result=tab && await chrome.tabs.sendMessage(tab.id,"gp-status").catch(()=>null);
 $("diagnosis").textContent=result?.active ? "답변 "+result.replies+" · 문단 "+result.blocks+(result.generating?" · 생성 중 ("+result.signal+")":" · 대기"):"";
 const key=result?.key;
 const registered=allowed.includes(key);
 const name=key?.startsWith("project:")?"이 프로젝트":"이 대화";
 $("status").textContent=result?(result.active?"연결됨 · 표정 "+result.count+"개":"연결됨 · 표시 꺼짐"):"ChatGPT 탭을 새로고침하세요";
 $("scope").disabled=!key;
 $("scope").textContent=key?name+(registered?" 등록 해제":" 등록"):"프로젝트나 대화에서 등록 가능";
 $("info").textContent=(!enabled?"전체 꺼짐":limited?"등록한 곳 "+allowed.length+"개에만 적용":"모든 대화에 적용 중");
 $("scope").onclick=async()=>{
   if(!key)return;
   await chrome.storage.local.set({allowed:registered?allowed.filter(k=>k!==key):[...allowed,key],limited:true});
   $("limited").checked=true;
   await update();
 };
}
chrome.storage.local.get(defaults,settings=>{
 for(const [id,value] of Object.entries(settings)){
   const input=$(id);
   const prop=input.type==="checkbox"?"checked":"value";
   input[prop]=value;
   input.oninput=async()=>{
     if(id==="size")document.querySelector("output").value=input.value+"px";
     await chrome.storage.local.set({[id]:input[prop]});
     await update();
   };
 }
 document.querySelector("output").value=settings.size+"px";
 update();
});
