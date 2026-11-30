/* Phase 9: quick search / quick navigation and breadcrumbs.
   Pages come from the same navigation list the menus use (so they respect role permissions).
   Records are fetched with the signed-in user's own token, so row-level security decides what appears. */
(function(){"use strict";
var X=window.AGX;if(!X||!X.navPages)return;
function q(s,r){return(r||document).querySelector(s)}
var esc=X.esc,box=null,inp=null,list=null,items=[],sel=0,tm=0,seq=0,lastFocus=null;
function role(){return X.ST&&X.ST.me&&X.ST.me.role}
function live(){return X.hasSession&&X.hasSession()&&X.ST&&X.ST.me}
function clean(s){return String(s||"").replace(/[,()*%\\"'`]/g," ").replace(/\s+/g," ").trim().slice(0,40)}
function mount(){var a=q("#ag-actions");if(!a||q("#ag-search"))return;
 var b=document.createElement("button");b.type="button";b.id="ag-search";b.className="ag-bell ag-find";b.setAttribute("aria-label","Quick search (press Control and K)");b.setAttribute("aria-haspopup","dialog");
 b.innerHTML='<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>';
 a.insertBefore(b,a.firstChild);b.addEventListener("click",open)}
function build(){if(box)return;box=document.createElement("div");box.id="ds-qs";box.hidden=true;
 box.innerHTML='<div class="ds-qs-back" data-qs="x"></div><div class="ds-qs-box" role="dialog" aria-modal="true" aria-label="Quick search"><label class="sr" for="ds-qs-in">Search pages and records</label><input id="ds-qs-in" type="search" autocomplete="off" placeholder="Search pages, bookings, vehicles…" role="combobox" aria-expanded="true" aria-controls="ds-qs-list"><div id="ds-qs-list" role="listbox" aria-label="Results"></div><p class="ds-qs-hint">↑ ↓ to move · Enter to open · Esc to close</p></div>';
 document.body.appendChild(box);inp=q("#ds-qs-in",box);list=q("#ds-qs-list",box);
 inp.addEventListener("input",function(){clearTimeout(tm);tm=setTimeout(run,220);draw(pages(inp.value),[])});
 box.addEventListener("click",function(e){if(e.target.closest("[data-qs=x]"))close();else if(e.target.closest("[data-qs-i]"))close(true)});
 box.addEventListener("keydown",function(e){if(e.key==="Escape"){e.preventDefault();close();return}
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();if(!items.length)return;sel=(sel+(e.key==="ArrowDown"?1:-1)+items.length)%items.length;mark()}
  else if(e.key==="Enter"){e.preventDefault();var el=q("[data-qs-i='"+sel+"']",list);if(el){el.click()}}
  else if(e.key==="Tab"){e.preventDefault()}})}
function open(){if(!live())return;build();lastFocus=document.activeElement;box.hidden=false;inp.value="";draw(pages(""),[]);inp.focus()}
function close(keep){if(!box||box.hidden)return;box.hidden=true;if(!keep&&lastFocus&&lastFocus.focus)try{lastFocus.focus()}catch(e){}}
function pages(t){t=t.trim().toLowerCase();var all=X.navPages();
 if(!t)return all.slice(0,8).map(function(p){return{g:"Pages",t:p[1],s:p[2]||p[3],h:p[0]}});
 return all.filter(function(p){return(p[1]+" "+p[2]+" "+p[3]).toLowerCase().indexOf(t)>=0}).slice(0,6).map(function(p){return{g:"Pages",t:p[1],s:p[3]+(p[2]?" · "+p[2]:""),h:p[0]}})}
function run(){var t=clean(inp.value),my=++seq;if(t.length<2){draw(pages(inp.value),[]);return}
 var jobs=[],can=X.navPages().some(function(p){return p[0]==="#vehicles"});
 jobs.push(X.api("bookings?select=id,reference,character_name,vehicle,vehicle_reg,status&or=("+["reference","character_name","vehicle_reg","vehicle"].map(function(c){return c+".ilike.*"+t+"*"}).join(",")+")&order=created_at.desc&limit=6").then(function(r){return(r||[]).map(function(b){return{g:"Bookings",t:b.reference+" · "+(b.character_name||""),s:[b.vehicle,b.vehicle_reg,String(b.status||"").replace(/_/g," ")].filter(Boolean).join(" · "),b:b.id}})}).catch(function(){return[]}));
 if(can)jobs.push(X.rpc("vehicle_list",{p:{q:t,limit:5}}).then(function(r){return((r&&r.rows)||[]).slice(0,5).map(function(v){return{g:"Vehicles",t:[v.manufacturer,v.model].filter(Boolean).join(" ")||"Vehicle",s:[v.plate||v.registration,v.owner_name].filter(Boolean).join(" · "),h:"#vehicles/"+v.id}})}).catch(function(){return[]}));
 Promise.all(jobs).then(function(r){if(my!==seq||box.hidden)return;draw(pages(inp.value),r.reduce(function(a,b){return a.concat(b)},[]))})}
function draw(p,r){items=p.concat(r);sel=0;var g="",h="";
 items.forEach(function(it,i){if(it.g!==g){g=it.g;h+='<div class="ds-qs-g" role="presentation">'+esc(g)+'</div>'}
  var inner='<b>'+esc(it.t)+'</b><small>'+esc(it.s||"")+'</small>';
  h+=it.b?'<button type="button" role="option" class="ds-qs-i" data-qs-i="'+i+'" data-bk="cal-open" data-id="'+esc(it.b)+'">'+inner+'</button>':'<a role="option" class="ds-qs-i" data-qs-i="'+i+'" href="'+esc(it.h)+'">'+inner+'</a>'});
 list.innerHTML=h||'<p class="empty">No matches. Try a booking reference, plate or page name.</p>';mark()}
function mark(){list.querySelectorAll("[data-qs-i]").forEach(function(e){var on=+e.dataset.qsI===sel;e.classList.toggle("on",on);e.setAttribute("aria-selected",on?"true":"false");if(on)try{e.scrollIntoView({block:"nearest"})}catch(x){}})}
document.addEventListener("keydown",function(e){
 if((e.ctrlKey||e.metaKey)&&String(e.key).toLowerCase()==="k"){if(live()){e.preventDefault();if(box&&!box.hidden)close();else open()}return}
 if(e.key==="/"&&!/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement||{}).tagName||"")&&!(document.activeElement&&document.activeElement.isContentEditable)&&live()){e.preventDefault();open()}});
window.addEventListener("hashchange",function(){close(true)});
mount();
/* Breadcrumb under the navigation for pages inside a group (not for Home or Dashboard). */
function crumbs(){var v=(location.hash||"#home").slice(1).split("/")[0]||"home",m=q("main");if(!m)return;var old=q("#ds-crumb");
 var hit=null;X.navPages().forEach(function(p){if(p[0].replace(/^#/,"").split("/")[0]===v&&p[3]!=="Home"&&!hit)hit=p});
 if(!hit){if(old)old.remove();return}
 var html='<a href="#home">Home</a><i aria-hidden="true">/</i><span>'+esc(hit[3])+'</span><i aria-hidden="true">/</i><span aria-current="page">'+esc(hit[1])+'</span>';
 if(!old){old=document.createElement("div");old.setAttribute("role","navigation");old.id="ds-crumb";old.setAttribute("aria-label","Breadcrumb");var v2=q("#v");m.insertBefore(old,v2)}
 old.innerHTML=html}
window.addEventListener("hashchange",function(){setTimeout(crumbs,0)});setTimeout(crumbs,600);
})();
