/* ===== Atomic Garage staff portal: central notification centre =====
   Notifications are created by the database when something really happens (a booking arrives, a job is submitted, a payment is recorded ...)
   and are addressed to the people who should see them, so they follow the person across devices. This module only reads and marks them.
   Updates arrive by checking for new items every 15 seconds and whenever the tab is focused again. */
(function(){
"use strict";
var X=window.AGX;if(!X||!window.V)return;
var esc=X.esc,ST=X.ST,V=window.V;
var bell=document.getElementById("ag-bell"),np=document.getElementById("ag-notif");
function q(s,r){return(r||document).querySelector(s)}
function qa(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function live(){return X.hasSession()&&ST.me&&ST.me.active}
var CATS=[["booking","Bookings","M5 5h14a1 1 0 011 1v13a1 1 0 01-1 1H5a1 1 0 01-1-1V6a1 1 0 011-1zM4 10h16M9 3v4M15 3v4"],
 ["recruitment","Recruitment","M12 12a4 4 0 100-8 4 4 0 000 8zM4 20c.8-3.4 4-5 8-5s7.2 1.6 8 5"],
 ["workshop","Workshop","M14.7 6.3a4 4 0 01-5 5L4 17l3 3 5.7-5.7a4 4 0 005-5l-2.4 2.4-2.6-.6-.6-2.6z"],
 ["financial","Financial","M12 3v18M16 7.5c0-1.7-1.8-3-4-3s-4 1.1-4 2.8c0 4.4 8 2.2 8 6.4 0 1.7-1.8 3-4 3s-4-1.3-4-3"],
 ["personnel","Personnel","M8 11a3 3 0 100-6 3 3 0 000 6zM2 19c.6-2.6 3-4 6-4s5.4 1.4 6 4M16 11a3 3 0 100-6M18 15c2 .4 3.4 1.7 4 4"],
 ["inventory","Inventory","M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8"]];
var CAT={};CATS.forEach(function(c){CAT[c[0]]=c});
function icon(c){var d=(CAT[c]||CATS[0])[2];return'<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="'+d+'"/></svg>'}
function ago(t){var d=(Date.now()-new Date(t))/6e4;if(isNaN(d))return"";if(d<1)return"just now";if(d<60)return Math.floor(d)+" min ago";if(d<1440)return Math.floor(d/60)+" h ago";if(d<10080)return Math.floor(d/1440)+" d ago";return new Date(t).toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
function okr(r){return!!r&&typeof r==="object"&&!Array.isArray(r)&&r.ok===true}
function call(n,a){return X.rpc(n,a||{}).then(function(r){return okr(r)?r:{ok:false}},function(e){var m=(e&&e.message)||"";if(m==="auth"){try{X.authErr(e)}catch(x){}}else if(!m||/failed to fetch|network|load failed/i.test(m)||(e&&e.name==="TypeError")){try{console.warn("[AG] "+n+" failed:",e)}catch(x){}}return{ok:false}})}

var N={ok:false,unread:0,latest:-1,counts:{},rows:[],pop:"all",pg:{cat:"",unread:false,rows:[],total:0,busy:false,loaded:false},uid:null};
window.AGNOT={active:function(){return N.ok},unread:function(){return N.unread}};

/* ---- data ---- */
function cnt(){return call("notif_count").then(function(r){if(r.ok===false){return false}
  var changed=r.latest!==N.latest||r.unread!==N.unread,first=N.latest===-1;N.ok=true;N.unread=r.unread;N.counts=r.counts||{};
  var fresh=!first&&r.latest>N.latest;N.latest=r.latest;paintBell(fresh);
  if(changed||first)return loadPop().then(function(){if(onPage())loadPage(true);return true});return true})}
function loadPop(){return call("notif_list",{p:{limit:15,category:N.pop==="all"?"":N.pop}}).then(function(r){if(r.ok===false)return;N.rows=r.rows;N.unread=r.unread;N.counts=r.counts||{};paintBell(false);if(!np.hidden)drawPop()})}
function paintBell(fresh){if(!bell)return;var n=bell.querySelector(".ag-n");if(!n)return;n.hidden=!N.unread;n.textContent=N.unread>99?"99+":N.unread>9?"9+":String(N.unread);
  bell.setAttribute("aria-label","Notifications"+(N.unread?", "+N.unread+" unread":""));if(fresh){bell.classList.remove("ag-ring");void bell.offsetWidth;bell.classList.add("ag-ring")}}
var polling=0;function start(){if(polling)return;polling=1;setInterval(function(){if(document.visibilityState!=="hidden"&&live())cnt()},15000);
  document.addEventListener("visibilitychange",function(){if(document.visibilityState==="visible"&&live())cnt()});window.addEventListener("focus",function(){if(live())cnt()})}
function tick(){if(live()){if(N.uid!==ST.me.user_id){N.uid=ST.me.user_id;N.latest=-1;N.rows=[];N.ok=false}start();if(N.latest===-1)cnt()}else{N.ok=false;N.latest=-1;N.uid=null}}
setInterval(function(){if(document.visibilityState!=="hidden")tick()},3000);tick();

/* ---- marking ---- */
function setRead(ids,read){ids=ids.map(Number);var touched=0;
 [N.rows,N.pg.rows].forEach(function(a){a.forEach(function(r){if(ids.indexOf(r.id)>=0&&r.read!==read){r.read=read}})});
 var seen={};N.rows.concat(N.pg.rows).forEach(function(r){if(ids.indexOf(r.id)>=0&&!seen[r.id]){seen[r.id]=1}});
 return call("notif_mark",{p_ids:ids,p_read:read}).then(function(){return cnt()})}
function markAll(cat){return call("notif_mark_all",{p_category:cat||null}).then(function(r){N.rows.forEach(function(x){if(!cat||x.category===cat)x.read=true});N.pg.rows.forEach(function(x){if(!cat||x.category===cat)x.read=true});return cnt()})}

/* ---- item markup ---- */
function target(link){link=link||"";var m=link.match(/^#bookings\/([0-9a-f-]{36})$/);return m?{b:m[1]}:{href:link||"#notifications"}}
function item(r,cls){var t=target(r.link),inner='<span class="nt-ic c-'+esc(r.category)+'">'+icon(r.category)+'</span><span class="nt-tx"><b>'+esc(r.title)+'</b><small>'+esc(r.body||"")+'</small><em>'+esc((CAT[r.category]||["","Other"])[1])+' · '+esc(ago(r.created_at))+'</em></span><i class="'+(r.read?"dot off":"dot")+'" aria-label="'+(r.read?"Read":"Unread")+'"></i>';
 return t.b?'<button type="button" class="ag-pi nt-it '+(cls||"")+(r.read?"":" unread")+'" data-bk="cal-open" data-id="'+esc(t.b)+'" data-nid="'+r.id+'">'+inner+'</button>':'<a class="ag-pi nt-it '+(cls||"")+(r.read?"":" unread")+'" href="'+esc(t.href)+'" data-nid="'+r.id+'">'+inner+'</a>'}
function chips(active,attr,counts){var tot=0;Object.keys(counts||{}).forEach(function(k){tot+=counts[k]});
 return'<div class="nt-chips" role="tablist" aria-label="Notification categories">'+[["all","All",tot]].concat(CATS.map(function(c){return[c[0],c[1],(counts||{})[c[0]]||0]})).map(function(c){return'<button type="button" role="tab" aria-selected="'+(active===c[0])+'" class="nt-chip'+(active===c[0]?" on":"")+'" '+attr+'="'+c[0]+'">'+esc(c[1])+(c[2]?'<span class="nt-n">'+(c[2]>99?"99+":c[2])+'</span>':"")+'</button>'}).join("")+'</div>'}

/* ---- popover ---- */
function drawPop(){if(!N.ok)return;
 np.innerHTML='<div class="ag-ph"><b>Notifications</b>'+(N.unread?'<button type="button" class="alt sm" data-nt="all-read">Mark all as read</button>':"")+'</div>'+chips(N.pop,"data-ntp",N.counts)+
  (N.rows.length?'<div class="ag-pl" aria-live="polite">'+N.rows.slice(0,12).map(function(r){return item(r)}).join("")+'</div>':'<p class="note" style="padding:14px;margin:0">'+(N.pop==="all"?"You are all caught up.":"Nothing in this category.")+'</p>')+
  '<p class="ag-pf"><a href="#notifications" data-nt="close">View all notifications</a></p>'}
try{new MutationObserver(function(){if(!np.hidden&&N.ok)loadPop().then(drawPop)}).observe(np,{attributes:true,attributeFilter:["hidden"]})}catch(e){}

/* ---- full page ---- */
function onPage(){return!!q("#nt-page")}
V.notifications=function(){setTimeout(function(){if(!live()){var e=q("#nt-page");if(e)e.innerHTML='<div class="card"><p class="note">Sign in on the Bookings page to see your notifications.</p><a class="btn" href="#bookings">Go to sign in</a></div>';return}loadPage(true)},0);return'<div id="nt-page"><div class="card"><div class="sk" style="height:200px"></div></div></div>'};
var NS=X.pgState("notifs",function(){loadPage(false)});
function loadPage(reset){var P=N.pg;if(P.busy)return;P.busy=true;if(reset)X.pgReset("notifs");
 call("notif_list",{p:{category:P.cat,unread:P.unread,limit:NS.ps,offset:NS.pg*NS.ps}}).then(function(r){P.busy=false;if(r.ok===false){P.err=true;drawPage();return}if(!r.rows.length&&r.total>0&&NS.pg>0){NS.pg=Math.max(0,Math.ceil(r.total/NS.ps)-1);return loadPage(false)}P.err=false;P.rows=r.rows;P.total=r.total;P.loaded=true;N.unread=r.unread;N.counts=r.counts||{};paintBell(false);drawPage()})}
function grp(t){var d=new Date(t),n=new Date(),s=function(x){return new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime()},diff=Math.round((s(n)-s(d))/864e5);return isNaN(diff)?"Earlier":diff<=0?"Today":diff===1?"Yesterday":diff<7?"This week":"Earlier"}
function grouped(rows){var out="",last=null,cnt={};rows.forEach(function(r){var g=grp(r.created_at);cnt[g]=(cnt[g]||0)+1});
 rows.forEach(function(r){var g=grp(r.created_at);if(g!==last){if(last!==null)out+='</div>';out+='<div class="nt-grp" role="group" aria-label="'+g+'"><h3 class="nt-gh">'+g+' <small>'+cnt[g]+'</small></h3>';last=g}
  out+='<div class="nt-row">'+item(r,"page")+'<button type="button" class="alt sm nt-tg" data-nt="toggle" data-id="'+r.id+'" data-r="'+(r.read?0:1)+'" aria-label="'+(r.read?"Mark as unread: ":"Mark as read: ")+esc(r.title)+'">'+(r.read?"Mark unread":"Mark read")+'</button></div>'});
 return out+(last!==null?'</div>':"")}
function drawPage(){var el=q("#nt-page");if(!el)return;var P=N.pg;
 el.innerHTML='<div class="p5-head"><div class="sec"><div class="ico">✉</div><div><h2>Notifications</h2><small>'+(N.unread?N.unread+" unread":"You are all caught up")+'</small></div></div><div class="p5-right">'+(N.unread?'<button data-nt="page-read-all">Mark '+(P.cat?esc((CAT[P.cat]||[])[1]||"these"):"all")+' as read</button>':"")+'</div></div>'+
  '<div class="card">'+chips(P.cat||"all","data-ntf",N.counts)+'<label class="p5-ck nt-un"><input type="checkbox" data-nt="unread-only"'+(P.unread?" checked":"")+'> Unread only</label>'+
  (P.err?'<p class="note">Could not load notifications. <button class="alt sm" data-nt="retry">Try again</button></p>':P.rows.length?'<div class="nt-list">'+grouped(P.rows)+'</div>'+(P.total>25?X.pgBar("notifs",P.total,"notifications"):""):'<div class="empty">'+(P.loaded?"No notifications here yet.":"Loading…")+'</div>')+'</div>'}

/* ---- events ---- */
document.addEventListener("click",function(e){var t=e.target;if(!t.closest)return;
 var c=t.closest("[data-ntp]");if(c){N.pop=c.dataset.ntp;loadPop();e.stopPropagation();return}
 c=t.closest("[data-ntf]");if(c){N.pg.cat=c.dataset.ntf==="all"?"":c.dataset.ntf;loadPage(true);return}
 var a=t.closest("[data-nt]");if(a){var k=a.dataset.nt;
  if(k==="all-read"){markAll(null).then(function(){if(!np.hidden)loadPop()});e.stopPropagation()}
  else if(k==="page-read-all")markAll(N.pg.cat||null).then(function(){loadPage(true)});
  else if(k==="unread-only"){N.pg.unread=a.checked;loadPage(true)}
  else if(k==="toggle"){var rd=a.dataset.r==="1";setRead([a.dataset.id],rd).then(function(){loadPage(true)})}
  else if(k==="more")loadPage(false);else if(k==="retry")loadPage(true);return}
 var it=t.closest("[data-nid]");if(it&&!it.closest(".nt-row")||it&&it.classList.contains("page")){var id=+it.dataset.nid;setRead([id],true).then(function(){if(onPage())loadPage(true)})}
},true);
/* a notification that was opened on this device should not stay highlighted if the page is reloaded: nothing to do, state lives on the server */
window.AGNOT.refresh=cnt;
/* after the person does something in the portal, look for new items shortly afterwards */
document.addEventListener("click",function(e){if(e.target.closest&&e.target.closest("[data-a],[data-bk],[data-jb]"))setTimeout(function(){if(live())cnt()},2500)});
(function(){var h=(location.hash||"").slice(1).split("/")[0];if(h==="notifications")setTimeout(function(){try{window.dispatchEvent(new Event("hashchange"))}catch(e){}},0)})();
})();
