/* Phase 9B: mechanic worksheet workspace.
   Turns the job page into a workspace: a persistent summary and section navigation in a side column,
   with each section card tagged and reachable. It only reads and arranges the existing cards; no job logic lives here. */
(function(){"use strict";
var X=window.AGX;if(!X)return;
function q(s,r){return(r||document).querySelector(s)}function qa(s,r){return[].slice.call((r||document).querySelectorAll(s))}
var esc=X.esc,tm=0,lastSig="";
var SECT=[["vehicle","Vehicle & service history"],["quotes","Inspection, faults & quotations"],["parts","Parts & services"],["labour","Labour"],["log","Work log & notes"],["approval","Management approval"],["invoice","Invoice"],["history","Job history"]];
function headOf(c){var h=q("h3.bk-h3,.ivc-head h3,.sec h2,h3",c);return h?h.textContent.trim().toLowerCase():""}
function keyOf(c){
 if(c.querySelector(".jb-head"))return"summary";if(c.matches("[data-vh-ws]"))return"vehicle";if(c.matches("[data-qw-ws]"))return"quotes";
 var h=headOf(c);
 if(/^parts used/.test(h))return"parts";if(/^labour/.test(h))return"labour";if(/^work log/.test(h))return"log";if(/^history/.test(h))return"history";
 if(/submit for completion|work summary|assigned mechanic|review|approve|close this job|close the job/.test(h)||c.querySelector(".jb-assign"))return"approval";
 if(c.querySelector(".ivc-head,.ivj-row")||/invoice/.test(h))return"invoice";
 return"";}
function stateOf(){var m=q("#jb .jb-head .jb-st");if(!m)return"";var k=["unassigned","ready","working","paused","changes","review","closed","cancelled"];for(var i=0;i<k.length;i++)if(m.classList.contains(k[i]))return k[i];return""}
function status(key,s,present){
 if(!present)return["na","Not available yet"];
 var live=s==="working"||s==="paused"||s==="changes";
 switch(key){
  case"vehicle":return["info","Reference"];
  case"quotes":return["info","Optional"];
  case"parts":case"labour":case"log":return live?["todo","Needs attention"]:(s==="review"||s==="closed")?["done","Done"]:["na","Not started"];
  case"approval":return s==="review"?["todo","Needs attention"]:s==="closed"?["done","Done"]:["na","Not yet"];
  case"invoice":return s==="closed"?["todo","Needs attention"]:["na","After approval"];
  case"history":return["info","Reference"]}
 return["info",""]}
function run(){var h=(location.hash||"").slice(1).split("/");var jb=q("#jb");
 if(!jb||h[0]!=="jobs"||!h[1]||!q("#jb .jb-head")){if(jb)jb.classList.remove("ds-ws");return}
 var cards=qa("#jb>.card"),map={};cards.forEach(function(c){var k=keyOf(c);if(k){if(k==="approval"&&map.approval){c.dataset.ws="approval";return}if(!map[k])map[k]=c;c.dataset.ws=k;if(k!=="summary")c.id="ws-"+k+(map[k]===c?"":"-2")}});
 var sum=map.summary;if(!sum)return;
 var s=stateOf(),present=SECT.map(function(x){return!!map[x[0]]}).join(""),sig=h[1]+"|"+s+"|"+present;
 jb.classList.add("ds-ws");sum.classList.add("ds-ws-sum");
 if(q("#ds-wsnav")&&sig===lastSig)return;lastSig=sig;var old=q("#ds-wsnav");if(old)old.remove();
 var ref=(q("h2",sum)||{}).textContent||"",stt=(q(".jb-st",sum)||{}).textContent||"",next=q(".ds-stage-next span",sum),dl={};
 qa("dt",sum).forEach(function(d){var v=d.nextElementSibling;if(v)dl[d.textContent.trim()]=v.textContent.trim()});
 var veh=[dl["Vehicle"],dl["Registration"]].filter(Boolean).join(" · ");
 var items=SECT.map(function(x){var p=!!map[x[0]],st=status(x[0],s,p);
  return'<li><a href="#" class="ds-wsi '+st[0]+'" data-ws-go="'+x[0]+'"'+(p?"":' aria-disabled="true" tabindex="-1"')+'><i aria-hidden="true">'+(st[0]==="done"?"✓":st[0]==="todo"?"!":st[0]==="na"?"–":"•")+'</i><span>'+esc(x[1])+'</span><em>'+esc(st[1])+'</em></a></li>'}).join("");
 var nav=document.createElement("div");nav.id="ds-wsnav";nav.className="ds-wsnav";nav.setAttribute("role","navigation");nav.setAttribute("aria-label","Worksheet sections");
 nav.innerHTML='<div class="ds-wsnav-top"><b>'+esc(ref)+'</b><span class="pill a">'+esc(stt)+'</span></div>'+(veh?'<div class="ds-wsnav-veh">'+esc(veh)+'</div>':"")+(next?'<div class="ds-wsnav-next"><small>Next</small> '+esc(next.textContent)+'</div>':"")+'<ol>'+items+'</ol>';
 sum.insertAdjacentElement("afterend",nav)}
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-ws-go]");if(!a)return;e.preventDefault();if(a.getAttribute("aria-disabled")==="true")return;
 var t=q("#jb>.card[data-ws='"+a.getAttribute("data-ws-go")+"']");if(t){t.scrollIntoView({behavior:"smooth",block:"start"});try{t.setAttribute("tabindex","-1");t.focus({preventScroll:true})}catch(x){}}});
function sched(){clearTimeout(tm);tm=setTimeout(run,160)}
try{new MutationObserver(sched).observe(document.body,{childList:true,subtree:true})}catch(e){}
window.addEventListener("hashchange",function(){lastSig="";sched()});
})();
