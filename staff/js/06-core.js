/* Top bar: profile menu, notification bell and the responsive menu button.
   Profile data comes from the same profile_get RPC and avatar signing that My Profile uses (nothing hardcoded);
   My Profile pushes updates here after a save. Notifications are worked out from the bookings and interviews this
   person can already see; "read" status is remembered on this device only. */
(function(){
"use strict";
var X=window.AGX;if(!X)return;var ST=X.ST,esc=X.esc;
var nav=document.getElementById("ag-nav"),bell=document.getElementById("ag-bell"),pb=document.getElementById("ag-profile"),np=document.getElementById("ag-notif"),um=document.getElementById("ag-um"),burger=document.getElementById("ag-burger"),links=document.getElementById("ag-links");
if(!nav||!bell||!pb||!np||!um)return;
var P={p:null,url:null,busy:false,tried:0,at:0};
function on(){return !!(X.hasSession()&&ST.me&&ST.me.active)}
function ini(n){return String(n||"?").trim().split(/\s+/).slice(0,2).map(function(x){return x.charAt(0).toUpperCase()}).join("")||"?"}
function roleLabel(){var r=ST.me&&ST.me.role;return({manager:"Manager",mechanic:"Mechanic",hr:"Human Resources"})[r]||r||""}
function nameOf(){return(P.p&&P.p.display_name)||(ST.me&&ST.me.display_name)||"Staff"}
function rankOf(){return(P.p&&P.p.rank_display)||roleLabel()}
function when(iso){try{return new Date(iso).toLocaleString("en-GB",{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",hour12:false,timeZone:ST.tz||"UTC"})+" "+(ST.tz||"UTC")}catch(e){return""}}
function ago(t){var d=(Date.now()-new Date(t))/6e4;if(isNaN(d))return"";if(d<1)return"just now";if(d<60)return Math.floor(d)+" min ago";if(d<1440)return Math.floor(d/60)+" h ago";return Math.floor(d/1440)+" d ago"}

/* ---- profile (same source as My Profile) ---- */
function loadProfile(){
  if(P.busy||!on()||Date.now()-P.tried<60000)return;P.busy=true;P.tried=Date.now();
  X.rpc("profile_get").then(function(r){if(!r||r.ok===false||!r.profile)throw new Error("profile");P.p=r.profile;return X.signedAvatar?X.signedAvatar(r.profile.avatar_path):null})
   .then(function(u){P.url=u;P.at=Date.now();try{window.applyIdentity&&window.applyIdentity(P.p,u)}catch(e){}draw(true)}).catch(function(){}).then(function(){P.busy=false})}
function avatarHtml(){return P.url?'<img src="'+esc(P.url)+'" alt="" referrerpolicy="no-referrer">':esc(ini(nameOf()))}

/* ---- notifications ---- */
function key(){return"ag_notif_read_"+((ST.me&&ST.me.user_id)||"x")}
function lastRead(){try{return localStorage.getItem(key())||""}catch(e){return""}}
function markRead(){try{localStorage.setItem(key(),new Date().toISOString())}catch(e){}}
function items(){var m=ST.me;if(!m||!m.active)return[];var out=[],mgr=X.isMgr(),uid=m.user_id;
  (ST.list||[]).forEach(function(b){
    if(mgr){
      if(b.status==="pending")out.push({t:b.created_at,title:"New booking request",text:b.character_name+" · "+b.reference,b:b.id});
      else if(b.status==="alternative_accepted")out.push({t:b.updated_at,title:"Customer accepted the proposed time",text:b.character_name+" · "+b.reference+". Confirm it to approve.",b:b.id});
      else if(b.status==="approved"&&!b.assigned_to)out.push({t:b.updated_at,title:"Approved booking needs a mechanic",text:b.character_name+" · "+b.reference,b:b.id});
    }else if(b.assigned_to===uid&&b.status==="approved")out.push({t:b.updated_at,title:"Job assigned to you",text:b.character_name+" · "+b.reference+(b.scheduled_at?" · "+when(b.scheduled_at):""),b:b.id});
  });
  if(X.isRec()&&X.CI&&X.CI.loaded)(X.CI.ivs||[]).forEach(function(i){
    if(i.status==="reschedule_requested"&&new Date(i.scheduled_at)>Date.now()){var a=X.CI.apps[i.application_id]||{};out.push({t:i.requested_alt_at||i.scheduled_at,title:"Applicant asked for another interview time",text:(a.character_name||"Applicant")+" · "+when(i.scheduled_at),cal:true})}});
  if(window.AGLEAVE&&window.AGLEAVE.notifs)out=out.concat(window.AGLEAVE.notifs());
  out.sort(function(a,b){return String(b.t).localeCompare(String(a.t))});return out}

var lastSig="";
function draw(force){
  var live=on();
  bell.hidden=!live;pb.hidden=!live;
  if(!live){if(P.p){P.p=null;P.url=null;P.tried=0}close();lastSig="";return}
  if(!P.p)loadProfile();
  var lr=lastRead(),srv=!!(window.AGNOT&&window.AGNOT.active()),it=srv?[]:items(),unread=srv?window.AGNOT.unread():it.filter(function(x){return String(x.t)>lr}).length,n=bell.querySelector(".ag-n");
  n.hidden=!unread;n.textContent=unread>9?"9+":String(unread);
  bell.setAttribute("aria-label","Notifications"+(unread?", "+unread+" unread":""));
  var sig=[np.hidden,um.hidden,lr,nameOf(),rankOf(),P.url||"",it.map(function(x){return x.title+x.text+x.t}).join("|")].join("~");
  if(!force&&sig===lastSig)return;lastSig=sig;
  pb.innerHTML='<span class="ag-pav">'+avatarHtml()+'</span><span class="ag-pt"><b>'+esc(nameOf())+'</b><small>'+esc(rankOf())+'</small></span><svg class="ag-cv" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"/></svg>';
  pb.setAttribute("aria-label","Account menu for "+nameOf()+", "+rankOf());
  var img=pb.querySelector("img");if(img)img.onerror=function(){P.url=null;P.tried=0;draw(true)};
  if(!np.hidden&&!srv)np.innerHTML='<div class="ag-ph"><b>Notifications</b>'+(unread?'<button type="button" class="alt sm" data-agtb="read">Mark all as read</button>':"")+'</div>'+
    (it.length?'<div class="ag-pl">'+it.slice(0,12).map(function(x){var inner='<i class="'+(String(x.t)>lr?"dot":"dot off")+'"></i><span><b>'+esc(x.title)+'</b><small>'+esc(x.text)+'</small><em>'+esc(ago(x.t))+'</em></span>';
      return x.href?'<a class="ag-pi" href="'+esc(x.href)+'">'+inner+'</a>':x.cal?'<a class="ag-pi" href="#calendar">'+inner+'</a>':'<button type="button" class="ag-pi" data-bk="cal-open" data-id="'+esc(x.b)+'">'+inner+'</button>'}).join("")+'</div>':'<p class="note" style="padding:14px;margin:0">You are all caught up.</p>')+
    '<p class="ag-pf">Built from your current bookings, interviews and leave requests. Read status is saved on this device.</p>';
  if(!um.hidden)um.innerHTML='<div class="ag-ph"><span><b>'+esc(nameOf())+'</b><small>'+esc(rankOf())+'</small></span></div><a role="menuitem" href="#profile">My Profile</a><a role="menuitem" href="#notifications">Notifications</a><button type="button" role="menuitem" class="ag-mi" data-bk="signout">Sign Out</button>'}

/* ---- open / close (each menu closes the others) ---- */
function place(el){if(window.innerWidth<=560){el.style.top=(nav.getBoundingClientRect().bottom+6)+"px"}else el.style.top=""}
function closeNav(){nav.classList.remove("ag-open");if(burger)burger.setAttribute("aria-expanded","false")}
function close(except){
  if(except!=="n"){np.hidden=true;bell.setAttribute("aria-expanded","false")}
  if(except!=="u"){um.hidden=true;pb.setAttribute("aria-expanded","false")}
  if(except!=="b")closeNav();
}
function toggle(which){
  var el=which==="n"?np:um,btn=which==="n"?bell:pb,open=el.hidden;close(open?which:"");
  el.hidden=!open;btn.setAttribute("aria-expanded",String(open));if(open){place(el);draw(true)}
}
document.addEventListener("click",function(e){
  var t=e.target;if(!t.closest)return;
  if(t.closest("#ag-bell")){toggle("n");return}
  if(t.closest("#ag-profile")){toggle("u");return}
  if(t.closest("#ag-burger")){var o=!nav.classList.contains("ag-open");close(o?"b":"");nav.classList.toggle("ag-open",o);burger.setAttribute("aria-expanded",String(o));return}
  var r=t.closest("[data-agtb=read]");if(r){markRead();draw(true);return}
  if(t.closest(".ag-pop a, .ag-pop button:not([data-agtb])")){setTimeout(function(){close()},0);return}
  if(t.closest("#ag-links a")&&!t.closest("#ag-ops")){closeNav();return}
  if(!t.closest(".ag-pop")&&!t.closest("#ag-links"))close();
});
document.addEventListener("keydown",function(e){
  if(e.key!=="Escape")return;
  if(!np.hidden){close();bell.focus()}else if(!um.hidden){close();pb.focus()}else if(nav.classList.contains("ag-open")){closeNav();burger.focus()}
});
window.addEventListener("hashchange",function(){close()});
window.addEventListener("resize",function(){if(window.innerWidth>1419)closeNav()});

window.AGTB={draw:draw,setProfile:function(p,u){P.p=p;P.url=u||null;P.at=Date.now();try{window.applyIdentity&&window.applyIdentity(p,u)}catch(e){}draw(true)}};
draw(true);setInterval(draw,1500);
})();
