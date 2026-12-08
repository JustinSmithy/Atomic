/* ===== Atomic Garage: Handbook UI (Employee Handbook + Mechanical Training Library) =====
   Content lives in js/handbook-data.js (window.AG_HB). This file only renders it.
   Progress (ticked checklist items, reviewed flags) is stored per device in localStorage. */
(function(){
"use strict";
var D=window.AG_HB;
var KEY="ag_hb_v1",P={},UI={q:"",cat:"all"};
try{P=JSON.parse(localStorage.getItem(KEY)||"{}")||{}}catch(e){P={}}
function save(){try{localStorage.setItem(KEY,JSON.stringify(P))}catch(e){}}
function esc(s){return String(s).replace(/[&<>"']/g,function(c){return{"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function qs(s,r){return(r||document).querySelector(s)}
function qsa(s,r){return Array.prototype.slice.call((r||document).querySelectorAll(s))}

var ICON={
 standards:'<path d="M9 5H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V7a2 2 0 0 0-2-2h-2"/><rect x="9" y="3" width="6" height="4" rx="1"/><path d="m9 14 2 2 4-4"/>',
 mechanical:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
 electrical:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
 bodywork:'<path d="M19 17h2a1 1 0 0 0 1-1v-3a2 2 0 0 0-1.5-1.9C18.7 10.6 16 10 16 10s-1.3-1.4-2.2-2.3A3 3 0 0 0 11.7 7H5a1 1 0 0 0-.9.6L2.7 10.5A3.7 3.7 0 0 0 2 12v4a1 1 0 0 0 1 1h2"/><circle cx="7" cy="17" r="2"/><path d="M9 17h6"/><circle cx="17" cy="17" r="2"/>',
 custom:'<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
 interior:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.5"/><path d="M12 14.5V21M9.5 11H3.3M14.5 11h6.2"/>'
};
function ico(k){return'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(ICON[k]||"")+'</svg>'}

var ORDER=[],BYID={},STD={},CAT={},IDX={};
if(D&&D.services){
 D.cats.forEach(function(c){CAT[c.id]=c;D.services.forEach(function(s){if(s.cat===c.id)ORDER.push(s)})});
 ORDER.forEach(function(s,i){BYID[s.id]=s;s.n=i+1});
 D.standards.forEach(function(w){STD[w.id]=w});
}
function pad(n){return n<10?"0"+n:""+n}
function plain(n){return n.replace(/^[SMT]\|/,"")}
function hay(o,key){
 if(IDX[key])return IDX[key];
 var t=[o.title,o.summary,(o.kw||[]).join(" ")];
 ["overview","equip","prep","inspect","removal","install","checks","steps"].forEach(function(k){if(o[k])t.push([].concat(o[k]).join(" "))});
 if(o.notes)t.push(o.notes.map(plain).join(" "));
 if(o.rp)t.push([].concat.apply([],o.rp.length&&Array.isArray(o.rp[0])?o.rp:[o.rp]).join(" "));
 return(IDX[key]=t.join(" ").toLowerCase());
}
function match(o,key,toks){var h=hay(o,key);return toks.every(function(t){return h.indexOf(t)>-1})}
function rank(o,toks){var t=o.title.toLowerCase(),k=(o.kw||[]).join(" ").toLowerCase();
 if(toks.every(function(x){return t.indexOf(x)>-1}))return 0;
 if(toks.every(function(x){return k.indexOf(x)>-1}))return 1;return 2}

/* progress */
function total(s){return s.equip.length+s.prep.length+s.checks.length}
function ticked(s,g){var c=(P[s.id]||{}).c||{},n=0,k;for(k in c){if(c[k]&&(!g||k.charAt(0)===g))n++}return n}
function reviewed(s){return!!(P[s.id]&&P[s.id].r)}

/* ---------- shared pieces ---------- */
function ol(a){return'<ol class="hb-steps">'+a.map(function(t){return'<li><span>'+esc(t)+'</span></li>'}).join("")+'</ol>'}
function notes(a){
 var L={S:"Safety",M:"Common mistake",T:"Specialist requirement"},o="";
 ["S","M","T"].forEach(function(k){a.forEach(function(n){if(n.charAt(0)===k)o+='<div class="hb-note n'+k+'"><div><span class="hb-tag">'+L[k]+'</span><p>'+esc(plain(n))+'</p></div></div>'})});
 return o}
function line(key,p,i,t){return'<div class="hb-rp"><p class="hb-cmd"><b>/me</b> '+esc(t)+'</p><button type="button" class="alt hb-copy" data-hb="copy" data-s="'+key+'" data-p="'+p+'" data-i="'+i+'" aria-label="Copy this /me command">Copy</button></div>'}
function rules(){return'<p class="hb-rn">Describe what your character does. Let the scene decide the outcome.</p><details class="hb-rules"><summary>Roleplay ground rules</summary><ul>'+D.rpRules.map(function(r){return'<li>'+esc(r)+'</li>'}).join("")+'</ul></details>'}
function rpBlock(key,groups,title){
 return'<div class="hb-rpp'+(title?' in':'')+'">'+(title?'<span class="hb-rt">'+title+'</span>':'')+rules()+groups.map(function(g,p){return(g.h?'<h4 class="hb-h4">'+esc(g.h)+'</h4>':'')+g.l.map(function(t,i){return line(key,g.p!=null?g.p:p,i,t)}).join("")}).join("")+'</div>'}
function tabs(lib){return'<div class="hb-tabs" role="navigation" aria-label="Handbook sections"><a class="hb-tab'+(lib?'':' on')+'" href="#handbook"'+(lib?'':' aria-current="page"')+'>Employee Handbook</a><a class="hb-tab'+(lib?' on':'')+'" href="#handbook/library"'+(lib?' aria-current="page"':'')+'>Mechanical Training Library <span class="pill">'+ORDER.length+'</span></a></div>'}
function sectionOf(){return typeof sec==="function"?sec.apply(null,arguments):'<h2>'+arguments[1]+'</h2>'}

/* ---------- Employee Handbook ---------- */
function empView(){
 var E=D.employee||[];
 return'<div class="card">'+sectionOf("\u2263","Employee Handbook","Station rules and procedures")+tabs(false)
 +'<div class="hb-chips" aria-label="Jump to a section">'+E.map(function(x){return'<button type="button" class="alt hb-chip" data-hb="toc" data-t="emp-'+x.id+'">'+esc(x.title)+'</button>'}).join("")
 +'<span style="flex:1"></span><button type="button" class="alt hb-chip" data-hb="all" data-o="1" data-sel=".hb-emp">Expand all</button><button type="button" class="alt hb-chip" data-hb="all" data-o="0" data-sel=".hb-emp">Collapse all</button></div></div>'
 +'<div class="hb-stack sp">'+E.map(function(x){return'<details class="hb-emp card" id="emp-'+x.id+'" open style="padding:0"><summary><h3>'+esc(x.title)+'</h3></summary><div class="hb-sb"><p>'+esc(x.text)+'</p>'+(x.action?'<a class="btn" href="'+esc(x.action.href)+'">'+esc(x.action.label)+'</a>':'')+'</div></details>'}).join("")+'</div>'}

/* ---------- Library home ---------- */
function svcCard(s){
 var t=total(s),d=ticked(s);
 return'<a class="hb-card" href="#handbook/library/'+s.id+'"><span class="hb-n">'+pad(s.n)+'</span><span class="ico">'+ico(s.cat)+'</span><h3>'+esc(s.title)+'</h3><p>'+esc(s.summary)+'</p><span class="hb-foot"><span class="pill">'+esc(CAT[s.cat].name)+'</span>'+(reviewed(s)?'<span class="hb-ok">\u2713 Reviewed</span>':'<span>'+(d?d+' / '+t+' ticked':t+' checklist items')+'</span>')+'</span></a>'}
function stdList(list,open){return list.map(function(w){var i=D.standards.indexOf(w);return'<details class="hb-std"'+(open?' open':'')+'><summary><span class="hb-sn">'+pad(i+1)+'</span><span class="hb-st"><b>'+esc(w.title)+'</b><small>'+esc(w.summary)+'</small></span></summary><div class="hb-sb"><h4 class="hb-h4">Procedure</h4>'+ol(w.steps)+'<h4 class="hb-h4">Notes</h4>'+notes(w.notes)+rpBlock("std:"+w.id,[{h:"",l:w.rp,p:0}],"Example /me commands")+'</div></details>'}).join("")}
function stdSection(list,open,searching){
 return'<details class="card hb-cat"'+(open?' open':'')+'><summary><span class="ico">'+ico("standards")+'</span><div><h3>Workshop Standards</h3><small>Conduct, intake, approvals, safety and handover \u00b7 '+list.length+' procedures</small></div><span class="hb-car"><span>'+list.length+'</span></span></summary><div style="padding-top:4px">'+stdList(list,searching)+'</div></details>'}
function catSection(c,list,open){
 return'<details class="card hb-cat"'+(open?' open':'')+'><summary><span class="ico">'+ico(c.id)+'</span><div><h3>'+esc(c.name)+'</h3><small>'+esc(c.blurb)+'</small></div><span class="hb-car"><span>'+list.length+' services</span></span></summary><div class="hb-grid">'+list.map(svcCard).join("")+'</div></details>'}
function libBody(){
 var toks=UI.q.trim().toLowerCase().split(/\s+/).filter(Boolean),h="";
 var all=UI.cat==="all",showStd=all||UI.cat==="standards";
 if(toks.length){
  var sv=ORDER.filter(function(s){return(all||UI.cat===s.cat)&&match(s,"s:"+s.id,toks)}).sort(function(a,b){return rank(a,toks)-rank(b,toks)||a.n-b.n});
  var st=showStd?D.standards.filter(function(w){return match(w,"w:"+w.id,toks)}):[];
  var n=sv.length+st.length;
  h+='<p class="hb-res" role="status"><b>'+n+'</b> result'+(n===1?"":"s")+' for \u201c'+esc(UI.q.trim())+'\u201d</p>';
  if(!n)return h+'<div class="empty sp">Nothing matched. Try a shorter word such as \u201cbrake\u201d or \u201cpaint\u201d, or <button type="button" class="alt sm" data-hb="clear" style="font-size:12px;padding:6px 12px">clear the search</button>.</div>';
  if(sv.length)h+='<div class="card hb-cat"><div class="hb-grid" style="padding-top:22px">'+sv.map(svcCard).join("")+'</div></div>';
  if(st.length)h+=stdSection(st,true,true);
  return h}
 if(showStd)h+=stdSection(D.standards,UI.cat==="standards",false);
 D.cats.forEach(function(c){if(all||UI.cat===c.id){var l=ORDER.filter(function(s){return s.cat===c.id});h+=catSection(c,l,true)}});
 return h}
function chips(){
 var items=[["all","All",ORDER.length+D.standards.length],["standards","Workshop Standards",D.standards.length]].concat(D.cats.map(function(c){return[c.id,c.name,ORDER.filter(function(s){return s.cat===c.id}).length]}));
 return items.map(function(x){return'<button type="button" class="alt hb-chip'+(UI.cat===x[0]?' on':'')+'" data-hb="cat" data-c="'+x[0]+'" aria-pressed="'+(UI.cat===x[0])+'">'+(x[0]==="all"?'':ico(x[0]))+esc(x[1])+' <em>'+x[2]+'</em></button>'}).join("")}
function libHome(){
 var r=ORDER.filter(reviewed).length;
 return'<div class="card hb-title">'+tabs(true)+'<div style="margin-top:24px"><small>Mechanical Training Library</small><h2>'+esc(D.title)+'</h2><p>'+esc(D.sub)+'</p></div>'
 +'<div class="hb-tools"><div><label for="hb-q">Search procedures</label><div class="hb-search"><input id="hb-q" type="search" autocomplete="off" placeholder="Try turbo, brake pads, tint, airbag\u2026" value="'+esc(UI.q)+'"><button type="button" class="alt" id="hb-clear" data-hb="clear"'+(UI.q?'':' hidden')+'>Clear</button></div></div>'
 +'<div><div class="hb-prog-t"><span>Services reviewed</span><b id="hb-rv">'+r+' of '+ORDER.length+'</b></div><div class="meter"><i id="hb-rvbar" style="width:'+Math.round(r/ORDER.length*100)+'%"></i></div></div></div>'
 +'<div class="hb-chips" id="hb-chips" aria-label="Filter by category">'+chips()+'</div></div>'
 +'<div id="hb-lib-body">'+libBody()+'</div>'
 +'<details class="card sp" id="hb-legacy" hidden style="padding:0"><summary class="hb-emp" style="list-style:none;cursor:pointer;padding:16px 20px;display:flex;align-items:center;gap:12px"><b>Imported guide (legacy)</b><small style="color:var(--mute)">Text imported by managers</small></summary><div id="gd" style="padding:0 20px 20px"></div></details>'}
function lib(){
 var b=qs("#hb-lib-body");if(!b)return;
 b.innerHTML=libBody();
 qsa(".hb-chip[data-hb=cat]").forEach(function(c){var on=c.dataset.c===UI.cat;c.classList.toggle("on",on);c.setAttribute("aria-pressed",on)});
 var cl=qs("#hb-clear");if(cl)cl.hidden=!UI.q}

/* ---------- Service page ---------- */
function ckList(s,g,arr){var c=(P[s.id]||{}).c||{};
 return'<ul class="hb-cl">'+arr.map(function(t,i){var k=g+i;return'<li><label class="hb-ck"><input type="checkbox" data-tick="'+k+'" data-s="'+s.id+'"'+(c[k]?' checked':'')+'><span>'+esc(t)+'</span></label></li>'}).join("")+'</ul>'}
function gh(s,g,t,arr){return'<div class="hb-gh"><h4 class="hb-h4">'+t+'</h4><span class="hb-gc" data-g="'+g+'" data-s="'+s.id+'">'+ticked(s,g)+' / '+arr.length+'</span></div>'}
function box(id,num,title,meta,body,open){return'<details class="card hb-sec" id="'+id+'"'+(open?' open':'')+'><summary><span class="hb-sn">'+num+'</span><h3>'+title+'</h3><span class="hb-meta">'+meta+'</span></summary><div class="hb-sb">'+body+'</div></details>'}
function svcPage(s){
 var c=CAT[s.cat],i=ORDER.indexOf(s),pv=ORDER[i-1],nx=ORDER[i+1],t=total(s),d=ticked(s);
 var rpn=s.rp.reduce(function(a,x){return a+x.length},0);
 var secs=[["sec-overview","Overview"],["sec-equip","Equipment"],["sec-inspect","Inspection"],["sec-removal","Removal"],["sec-install","Installation"],["sec-checks","Quality checks"],["sec-notes","Critical notes"],["sec-rp","/me commands"]];
 return tabs(true)
 +'<div class="hb-crumb"><a href="#handbook/library">Training Library</a><span>\u203a</span><a href="#handbook/library" data-hb="gocat" data-c="'+c.id+'">'+esc(c.name)+'</a><span>\u203a</span><b>'+esc(s.title)+'</b></div>'
 +'<div class="card sp hb-svc-h"><div class="hb-svc-top"><span class="ico">'+ico(s.cat)+'</span><div><span class="pill a">'+esc(c.name)+' \u00b7 '+pad(s.n)+'</span><h2>'+esc(s.title)+'</h2></div></div><p class="hb-lead">'+esc(s.summary)+'</p>'
 +'<div class="hb-prog-t" style="margin-top:20px"><span>Checklist progress</span><b id="hb-pt">'+d+' of '+t+' ticked</b></div><div class="meter"><i id="hb-bar" style="width:'+Math.round(d/t*100)+'%"></i></div>'
 +'<div class="hb-acts"><button type="button" class="alt'+(reviewed(s)?' on':'')+'" data-hb="review" data-s="'+s.id+'">'+(reviewed(s)?'\u2713 Reviewed':'Mark as reviewed')+'</button><button type="button" class="alt" data-hb="all" data-o="1" data-sel=".hb-sec">Expand all</button><button type="button" class="alt" data-hb="all" data-o="0" data-sel=".hb-sec">Collapse all</button><button type="button" class="alt" data-hb="reset" data-s="'+s.id+'">Reset ticks</button><a class="btn alt" href="#handbook/library" data-hb="gocat" data-c="'+c.id+'" style="background:transparent;color:var(--ink);border:1px solid var(--line)">\u2190 Back to '+esc(c.name)+'</a></div></div>'
 +'<div class="hb-layout"><div class="card hb-toc"><h4 class="hb-h4">Contents</h4><div>'+secs.map(function(x,k){return'<button type="button" data-hb="toc" data-t="'+x[0]+'"><span>'+(k+1)+'</span>'+x[1]+'</button>'}).join("")+'</div></div>'
 +'<div class="hb-main">'
 +box("sec-overview","01","Service Overview","",'<p>'+esc(s.overview)+'</p>',true)
 +box("sec-equip","02","Equipment &amp; Preparation",s.equip.length+s.prep.length+' items',gh(s,"e","Tools &amp; materials",s.equip)+ckList(s,"e",s.equip)+gh(s,"p","Preparation",s.prep)+ckList(s,"p",s.prep),true)
 +box("sec-inspect","03","Initial Inspection",s.inspect.length+' steps',ol(s.inspect),false)
 +box("sec-removal","04","Removal Procedure",s.removal.length+' steps',ol(s.removal),false)
 +box("sec-install","05","Installation &amp; Reassembly",s.install.length+' steps',ol(s.install),false)
 +box("sec-checks","06","Final Quality Checks",s.checks.length+' checks',gh(s,"q","Tick each check before handover",s.checks)+ckList(s,"q",s.checks),false)
 +box("sec-notes","07","Critical Workshop Notes",s.notes.length+' notes',notes(s.notes),false)
 +box("sec-rp","08","ROLEPLAY PROCEDURE \u2014 EXAMPLE /ME COMMANDS",rpn+' lines',rpBlock(s.id,s.rp.map(function(l,p){return{h:D.phases[p],l:l,p:p}})),true)
 +'</div></div>'
 +'<div class="hb-pager">'+(pv?'<a href="#handbook/library/'+pv.id+'"><small>\u2190 Previous</small><b>'+esc(pv.title)+'</b></a>':'<span></span>')+(nx?'<a href="#handbook/library/'+nx.id+'"><small>Next \u2192</small><b>'+esc(nx.title)+'</b></a>':'<span></span>')+'</div>'}
function refresh(s){
 var t=total(s),d=ticked(s),b=qs("#hb-bar"),p=qs("#hb-pt");
 if(b)b.style.width=Math.round(d/t*100)+"%";if(p)p.textContent=d+" of "+t+" ticked";
 var L={e:s.equip.length,p:s.prep.length,q:s.checks.length};
 qsa(".hb-gc").forEach(function(el){if(el.dataset.s===s.id)el.textContent=ticked(s,el.dataset.g)+" / "+L[el.dataset.g]})}

/* ---------- entry point used by the portal router ---------- */
function view(){
 if(!D||!D.services)return'<div class="card"><p class="note">The handbook content could not be loaded. Make sure staff/js/handbook-data.js is uploaded next to this page.</p></div>';
 var p=(location.hash||"").slice(1).split("/");
 if(p[1]!=="library")return empView();
 return BYID[p[2]]?svcPage(BYID[p[2]]):libHome()}
window.AGHB={view:view};

/* ---------- behaviour ---------- */
function copyText(t){return new Promise(function(res,rej){
 function fb(){try{var a=document.createElement("textarea");a.value=t;a.setAttribute("readonly","");a.style.cssText="position:fixed;top:0;left:0;opacity:0";document.body.appendChild(a);a.select();a.setSelectionRange(0,t.length);var ok=document.execCommand("copy");document.body.removeChild(a);ok?res():rej()}catch(e){rej()}}
 if(navigator.clipboard&&window.isSecureContext){navigator.clipboard.writeText(t).then(res,fb)}else fb()})}
function say(m){if(typeof toast==="function")toast(m)}
function getLine(b){var k=b.dataset.s,i=+b.dataset.i;
 if(k.indexOf("std:")===0)return STD[k.slice(4)].rp[i];
 return BYID[k].rp[+b.dataset.p][i]}
function doCopy(b){
 var text="/me "+getLine(b);
 copyText(text).then(function(){
  b.textContent="Copied";b.classList.add("ok");say("Copied to clipboard");
  clearTimeout(b._t);b._t=setTimeout(function(){b.textContent="Copy";b.classList.remove("ok")},1400)
 },function(){
  var el=b.parentNode.querySelector(".hb-cmd");
  if(el&&window.getSelection){var r=document.createRange();r.selectNodeContents(el);var s=window.getSelection();s.removeAllRanges();s.addRange(r)}
  say("Press Ctrl+C to copy the selected line")})}
document.addEventListener("click",function(e){
 var b=e.target.closest&&e.target.closest("[data-hb]");if(!b)return;
 var a=b.dataset.hb;
 if(a==="copy")doCopy(b);
 else if(a==="cat"){UI.cat=b.dataset.c;lib()}
 else if(a==="gocat"){UI.cat=b.dataset.c;UI.q=""}
 else if(a==="clear"){UI.q="";var q=qs("#hb-q");if(q){q.value="";q.focus()}lib()}
 else if(a==="review"){var s=BYID[b.dataset.s];P[s.id]=P[s.id]||{};P[s.id].r=P[s.id].r?0:1;save();b.classList.toggle("on",!!P[s.id].r);b.textContent=P[s.id].r?"\u2713 Reviewed":"Mark as reviewed"}
 else if(a==="reset"){if(!window.confirm("Clear every ticked item on this procedure?"))return;var s2=BYID[b.dataset.s];if(P[s2.id])P[s2.id].c={};save();qsa("[data-tick]").forEach(function(x){x.checked=false});refresh(s2)}
 else if(a==="toc"){var t=document.getElementById(b.dataset.t);if(t){t.open=true;t.scrollIntoView({behavior:"smooth",block:"start"})}}
 else if(a==="all"){qsa(b.dataset.sel).forEach(function(d){d.open=b.dataset.o==="1"})}
});
document.addEventListener("change",function(e){var t=e.target;if(!t.dataset||!t.dataset.tick||!BYID[t.dataset.s])return;
 var s=BYID[t.dataset.s];P[s.id]=P[s.id]||{};P[s.id].c=P[s.id].c||{};
 if(t.checked)P[s.id].c[t.dataset.tick]=1;else delete P[s.id].c[t.dataset.tick];save();refresh(s)});
document.addEventListener("input",function(e){if(e.target.id==="hb-q"){UI.q=e.target.value;lib()}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&e.target.id==="hb-q"&&e.target.value){e.target.value="";UI.q="";lib()}});

/* the router first ran before this file loaded, so redraw if the page was opened on the Handbook */
if((location.hash||"").indexOf("#handbook")===0&&typeof route==="function")route();
})();
