const section=document.querySelector("section");
const message=document.querySelector("#message");
let timer;
for(const [id,label] of Object.entries(gpExpressions)){
 const tag="[gp:"+id+"]";
 const card=document.createElement("article");
 card.dataset.messageAuthorRole="assistant";
 card.tabIndex=0;
 card.setAttribute("role","button");
 card.setAttribute("aria-label",label+" "+tag+" 복사");
 card.innerHTML="<p>"+tag+"</p><b>"+label+"</b><code>"+tag+"</code>";
 card.onclick=async()=>{
   try{
     await navigator.clipboard.writeText(tag);
     message.textContent=tag+" 복사 완료";
   }catch{
     const range=document.createRange();
     range.selectNodeContents(card.querySelector("code"));
     getSelection().removeAllRanges();
     getSelection().addRange(range);
     message.textContent="Ctrl+C로 복사하세요";
   }
   clearTimeout(timer);
   timer=setTimeout(()=>message.textContent="",1500);
 };
 card.onkeydown=e=>{
   if(e.key==="Enter" || e.key===" "){e.preventDefault();card.click()}
 };
 section.append(card);
}
document.querySelector("input").oninput=e=>document.querySelector("output").value=e.target.value+"px";
document.querySelector("#theme").onclick=function(){
 this.setAttribute("aria-pressed",document.body.classList.toggle("dark"));
};
document.querySelector("#waiting").onclick=function(){
 if(this.dataset.testid)delete this.dataset.testid;
 else this.dataset.testid="stop-button";
 this.setAttribute("aria-pressed",!!this.dataset.testid);
};
document.querySelector("#eyes").onclick=function(){
 const enabled=document.body.classList.toggle("show-closed");
 this.setAttribute("aria-pressed",enabled);
 this.textContent=enabled?"자동 깜빡임으로 돌아가기":"눈 감은 모습";
 for(const p of section.querySelectorAll("p[data-gp]")){
   if(["laugh","proud","sorry","sleep"].includes(p.dataset.gp))continue;
   p.toggleAttribute("data-closed",enabled);
   p.style.setProperty("--closed-preview",'url("assets/gpchan/'+p.dataset.gp+'-blink.webp")');
 }
};
