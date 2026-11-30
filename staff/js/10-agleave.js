/* ===== Atomic Garage: Leave of Absence =====
   One general leave type. Every rule (who may decide, no self-approval, overlap checks, cancellation approval, audit, blocking assignments
   during approved leave) is enforced by the database. This file presents what the server allows. */
(function(){
"use strict";
var X=window.AGX;if(!X)return;
var esc=X.esc,ST=X.ST;
var L={mine:null,all:null,sum:null,today:null,f:{},err:"",ok:"",busy:false,open:null,det:null,flt:"needs_action",q:"",cx:null,nf:[],loaded:false,cache:{rows:[],cov:[],busy:false},lastNf:0};
var SL={pending:"Pending",approved:"Approved",declined:"Declined",cancelled:"Cancelled"};
var EVL={submitted:"Request submitted",approved:"Approved",declined:"Declined",cancelled_by_employee:"Cancelled by the employee",cancel_requested:"Cancellation requested",cancel_approved:"Cancellation approved",cancel_declined:"Cancellation declined"};
function pad(n){return(n<10?"0":"")+n}
function dstr(k){if(!k)return"";var d=new Date(String(k).slice(0,10)+"T12:00:00Z");return isNaN(d)?"":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}
function range(r){return r.from_date===r.to_date?dstr(r.from_date):dstr(r.from_date)+" to "+dstr(r.to_date)}
function days(r){var n=Math.round((Date.parse(r.to_date+"T00:00:00Z")-Date.parse(r.from_date+"T00:00:00Z"))/864e5)+1;return n+(n===1?" day":" days")}
function call(n,a){return X.rpc(n,a).catch(function(e){var m=(e&&e.message)||"";if(m==="auth"){try{X.authErr(e)}catch(x){}return{ok:false,error:"auth",message:"Your session has ended. Please sign in again."}}
 var net=!m||/failed to fetch|networkerror|load failed|network request|timeout/i.test(m)||(e&&e.name==="TypeError");
 try{console.error("[AG] "+n+" failed:",e)}catch(x){}
 return{ok:false,error:net?"network":"api",message:net?"Could not reach the server. Check your connection and try again.":m}})}
function msg(r,d){return(r&&r.message)||d||"That was not allowed."}
function stPill(r){var s=r.status,t=SL[s]||s,c=s;if(s==="approved"&&r.cancel_requested_at){t="Approved, cancellation requested";c="pending"}return'<span class="pill lv-'+c+'">'+esc(t)+'</span>'}
function fv(k,d){return L.f[k]!=null?L.f[k]:(d==null?"":d)}
function active(){return X.hasSession()&&ST.me&&ST.me.active}
function inject(){if(document.getElementById("lv-css"))return;var s=document.createElement("style");s.id="lv-css";
 s.textContent='.lv-pending{border-color:#d9a400;color:#d9a400}.lv-approved{border-color:#2fa36b;color:#2fa36b}.lv-declined,.lv-cancelled{border-color:#8a8f98;color:#8a8f98}.lv-declined{border-color:#c0504d;color:#c0504d}'+
 '.lv-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:12px}.lv-box{border:1px solid rgba(128,128,128,.35);border-radius:10px;padding:14px;margin-top:14px}.lv-box h4{margin:0 0 8px}'+
 '.lv-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.lv-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}.lv-tools{display:grid;grid-template-columns:2fr 1fr auto;gap:10px;align-items:end}'+
 '.lv-row{border:1px solid rgba(128,128,128,.3);border-radius:10px;padding:12px;margin-top:10px}.lv-row small{display:block;opacity:.8}@media(max-width:700px){.lv-tools{grid-template-columns:1fr}}';
 document.head.appendChild(s)}

/* ---------- data ---------- */
function loadAll(){
 if(!active())return Promise.resolve();var mgr=X.isMgr();
 var jobs=[call("leave_list",{p:mgr?{mine:true,status:"all"}:{status:"all"}})];
 if(mgr)jobs.push(call("leave_list",{p:{status:L.flt,q:L.q||null}}));
 return Promise.all(jobs).then(function(a){
  L.mine=a[0]&&a[0].ok?a[0].rows:[];L.today=a[0]&&a[0].ok?a[0].today:L.today;
  if(mgr){L.all=a[1]&&a[1].ok?a[1].rows:[];L.sum=a[1]&&a[1].ok?a[1].summary:null;if(a[1]&&!a[1].ok)L.err=msg(a[1])}
  else if(a[0]&&!a[0].ok)L.err=msg(a[0]);
  L.loaded=true;buildNf()})}
function openDet(id){return call("leave_get",{p_id:id}).then(function(r){if(!r||!r.ok){L.err=msg(r);return}L.det=r;L.open=id;L.cx={ack:false};L.f.note=""})}
function done(okText,id){L.ok=okText||"";L.err="";pollNf(true);return loadAll().then(function(){return id?openDet(id):0}).then(draw)}
function act(name,args,okText,keep){if(L.busy)return;L.busy=true;L.ok="";L.err="";
 call(name,args).then(function(r){L.busy=false;
  if(!r||r.ok===false){L.err=msg(r);if(r&&r.error==="conflicts_need_ack"){L.det=L.det||{};L.det.conflicts=r.conflicts;L.cx={ack:false,need:true}}draw();return}
  return done(okText,keep&&L.open).then(function(){return L.open&&!keep?(L.open=null,L.det=null,draw()):0})})}

/* ---------- notifications for the bell (read state is per device, like the others) ---------- */
function buildNf(){var out=[],mgr=X.isMgr(),uid=ST.me&&ST.me.user_id,cut=Date.now()-30*864e5;
 if(mgr&&L.all!==null){/* needs-action rows are loaded when the filter is needs_action; otherwise use summary only */}
 (L.nfRows||[]).forEach(function(r){
  if(mgr&&r.user_id!==uid){
   if(r.status==="pending")out.push({t:r.created_at,title:"Leave request",text:r.user_name+" · "+range(r),href:"#loa"});
   if(r.status==="approved"&&r.cancel_requested_at)out.push({t:r.cancel_requested_at,title:"Leave cancellation requested",text:r.user_name+" · "+range(r),href:"#loa"});
  }
  if(r.user_id===uid){
   if(r.decided_at&&new Date(r.decided_at)>cut)out.push({t:r.decided_at,title:"Leave "+(r.status==="declined"?"declined":"approved"),text:range(r)+(r.decision_note?" · "+r.decision_note:""),href:"#loa"});
   if(r.cancel_decided_at&&new Date(r.cancel_decided_at)>cut)out.push({t:r.cancel_decided_at,title:"Leave cancellation "+r.cancel_decision,text:range(r)+(r.cancel_decision_note?" · "+r.cancel_decision_note:""),href:"#loa"});
  }});
 L.nf=out}
function pollNf(force){if(!active())return;if(!force&&Date.now()-L.lastNf<60000)return;L.lastNf=Date.now();
 call("leave_list",{p:{status:"all"}}).then(function(r){if(!r||!r.ok)return;L.nfRows=r.rows;buildNf();try{window.AGTB&&window.AGTB.draw(true)}catch(e){}})}
setInterval(function(){pollNf(false)},5000);

/* ---------- calendar and mechanic availability (approved leave only) ---------- */
function need(from,to){var c=L.cache;if(!active()||c.busy)return;
 for(var i=0;i<c.cov.length;i++)if(c.cov[i][0]<=from&&c.cov[i][1]>=to)return;
 var f=new Date(Date.parse(from+"T12:00:00Z")-30*864e5).toISOString().slice(0,10),t=new Date(Date.parse(to+"T12:00:00Z")+30*864e5).toISOString().slice(0,10);
 if(Date.parse(t)-Date.parse(f)>118*864e5)t=new Date(Date.parse(f)+118*864e5).toISOString().slice(0,10);
 c.busy=true;call("leave_calendar",{p_from:f,p_to:t}).then(function(r){c.busy=false;
  /* always record what was asked for so a failure or a clamped range can never trigger the same request again (it caused a redraw loop) */
  c.cov.push([from,to]);if(!r||!r.ok)return;
  var before=JSON.stringify(c.rows);
  c.rows=c.rows.filter(function(x){return!(x.to_date>=f&&x.from_date<=t)}).concat(r.leave);c.cov.push([f,t]);
  if(JSON.stringify(c.rows)===before)return;
  try{if(window.AGSCHED&&document.getElementById("cl"))X.calRender();else X.render()}catch(e){}})}
function invalidate(){L.cache.cov=[]}
function on(k,uid){return L.cache.rows.filter(function(r){return r.from_date<=k&&r.to_date>=k&&(!uid||r.user_id===uid)})}
/* label for the mechanic picker: " · on leave" when approved leave covers the booking day */
function tag(uid,b){var iso=b&&(b.scheduled_at||b.proposed_at||b.preferred_at);if(!iso)return"";var k;try{k=X.wallParts(iso,ST.tz||"UTC").d}catch(e){return""}
 if(!k)return"";need(k,k);return on(k,uid).length?" · on leave that day":""}

/* ---------- page ---------- */
function dayCountNote(){return'<p class="note">Leave is for whole days in the workshop time zone ('+esc(ST.tz||"UTC")+'). Approved leave stops you being assigned appointments on those days. Existing bookings are not moved automatically: a manager reviews any clash.</p>'}
function formHtml(){var min=L.today||new Date().toISOString().slice(0,10);
 return'<div class="card">'+X.sec("✈","Leave of absence","Ask for time away and follow the decision")+(L.err&&!L.open?'<div class="jb-err" role="alert">'+esc(L.err)+'</div>':"")+(L.ok&&!L.open?'<div class="bk-note good" role="status">'+esc(L.ok)+'</div>':"")+
  '<div class="lv-f"><div><label for="lv-from">From</label><input id="lv-from" type="date" data-lvf="from" min="'+esc(min)+'" value="'+esc(fv("from"))+'"></div><div><label for="lv-to">Until (last day away)</label><input id="lv-to" type="date" data-lvf="to" min="'+esc(min)+'" value="'+esc(fv("to"))+'"></div></div>'+
  '<label for="lv-reason">Reason</label><textarea id="lv-reason" data-lvf="reason" maxlength="500" rows="3" placeholder="A short reason for the managers">'+esc(fv("reason"))+'</textarea>'+dayCountNote()+
  '<div class="lv-btns"><button data-lv="submit"'+(L.busy?" disabled":"")+'>Submit request</button></div></div>'}
function histNote(r){var h="";
 if(r.decision_note&&r.status!=="pending")h+='<small>'+esc(r.decided_by_name||"A manager")+': “'+esc(r.decision_note)+'”</small>';
 if(r.cancel_requested_at)h+='<small>Cancellation requested '+esc(X.ft(r.cancel_requested_at))+(r.cancel_reason?": "+esc(r.cancel_reason):"")+'. Waiting for a manager.</small>';
 if(r.cancel_decision==="declined"&&r.cancel_decision_note)h+='<small>Cancellation declined by '+esc(r.cancel_decided_by_name||"a manager")+': “'+esc(r.cancel_decision_note)+'”</small>';
 if(r.cancel_decision==="approved")h+='<small>Cancellation approved by '+esc(r.cancel_decided_by_name||"a manager")+'.</small>';return h}
function mineHtml(){var rows=L.mine||[],today=L.today||"";
 var h='<div class="card sp"><h3 class="hd" style="font-size:26px;margin-bottom:6px">My requests</h3>';
 if(!rows.length)return h+'<p class="note">You have not requested any leave yet.</p></div>';
 h+=rows.map(function(r){var past=r.to_date<today,ask=L.cx&&L.cx.ask===r.id;
  return'<div class="lv-row"><div class="lv-head"><div><b>'+esc(range(r))+'</b> <small style="display:inline">('+days(r)+')</small></div>'+stPill(r)+'</div><small>Reason: '+esc(r.reason)+'</small>'+histNote(r)+
   (r.status==="pending"?'<div class="lv-btns"><button class="alt sm" data-lv="cancel" data-id="'+esc(r.id)+'">Cancel request</button></div>':"")+
   (r.status==="approved"&&!r.cancel_requested_at&&!past?(ask?'<label for="lv-cr">Why do you need to cancel? (a manager must approve)</label><input id="lv-cr" data-lvf="cr" maxlength="500" value="'+esc(fv("cr"))+'"><div class="lv-btns"><button class="alt sm" data-lv="askgo" data-id="'+esc(r.id)+'">Send cancellation request</button><button class="alt sm" data-lv="askno">Never mind</button></div>':'<div class="lv-btns"><button class="alt sm" data-lv="ask" data-id="'+esc(r.id)+'">Request cancellation</button></div>'):"")+'</div>'}).join("");
 return h+'</div>'}
function mgrHtml(){var s=L.sum||{},rows=L.all||[],uid=ST.me&&ST.me.user_id;
 function chip(n,l,f){return'<button type="button" class="alt iv-chip'+(L.flt===f?" on":"")+'" data-lv="flt" data-f="'+f+'"><b>'+(n==null?"":n)+'</b> '+l+'</button>'}
 var h='<div class="card sp"><h3 class="hd" style="font-size:26px;margin-bottom:6px">Team leave</h3><div class="iv-chips">'+
  chip((s.pending||0)+(s.cancel_requests||0),"need a decision","needs_action")+chip(s.pending||0,"pending","pending")+chip(s.cancel_requests||0,"cancellation requests","cancel_requested")+chip(s.upcoming||0,"upcoming approved","upcoming")+'<span class="pill">On leave today <b>'+(s.on_leave_today||0)+'</b></span>'+chip("","all","all")+'</div>'+
  '<div class="lv-tools sp"><div><label for="lv-q">Search</label><input id="lv-q" type="search" data-lvq="q" placeholder="Name or reason" value="'+esc(L.q)+'"></div><div></div><div><button class="alt" data-lv="search">Search</button></div></div>';
 h+=rows.length?'<div class="tw sp"><table><tr><th>Employee</th><th>Dates</th><th>Reason</th><th>Status</th><th>Booking clashes</th><th></th></tr>'+rows.map(function(r){
   return'<tr><td><b>'+esc(r.user_name)+'</b>'+(r.user_id===uid?' <em class="you">You</em>':"")+'</td><td>'+esc(range(r))+'<br><small>'+days(r)+'</small></td><td>'+esc(r.reason)+'</td><td>'+stPill(r)+'</td><td>'+(r.conflict_count?'<span class="pill lv-pending">'+r.conflict_count+' to review</span>':"—")+'</td><td><button class="alt sm" data-lv="open" data-id="'+esc(r.id)+'">Review</button></td></tr>'}).join("")+'</table></div>':'<div class="empty sp">Nothing here.</div>';
 return h+'</div>'}
function detailHtml(){var d=L.det;if(!d||!d.leave)return"";var r=d.leave,conf=d.conflicts||[],own=ST.me&&r.user_id===ST.me.user_id,cr=r.status==="approved"&&r.cancel_requested_at;
 var h='<div class="card sp" id="lv-detail"><div class="lv-head"><h3 class="hd" style="font-size:26px;margin:0">'+esc(r.user_name)+' · '+esc(range(r))+'</h3><div>'+stPill(r)+' <button class="alt sm" data-lv="close">Close</button></div></div>'+
  (L.err?'<div class="jb-err" role="alert">'+esc(L.err)+'</div>':"")+(L.ok?'<div class="bk-note good" role="status">'+esc(L.ok)+'</div>':"")+
  '<p><b>'+days(r)+'</b> · requested '+esc(X.ft(r.created_at))+'</p><p><b>Reason:</b> '+esc(r.reason)+'</p>';
 if(conf.length)h+='<div class="lv-box"><h4>'+conf.length+' booking'+(conf.length===1?"":"s")+' assigned to '+esc(r.user_name)+' fall inside these dates</h4><div class="tw"><table><tr><th>Booking</th><th>Customer</th><th>When</th><th>Status</th><th></th></tr>'+conf.map(function(c){return'<tr><td><b>'+esc(c.reference)+'</b></td><td>'+esc(c.customer)+'</td><td>'+esc(X.ft(c.starts))+'</td><td>'+esc(X.STAT[c.status]||c.status)+'</td><td><button class="alt sm" data-lv="gobook" data-id="'+esc(c.booking_id)+'">Open booking</button></td></tr>'}).join("")+'</table></div><p class="note">These bookings are not changed automatically. Reassign or reschedule them from the booking.</p></div>';
 var can=d.can_decide&&(r.status==="pending"||cr);
 if(own&&(r.status==="pending"||cr)&&X.isMgr())h+='<p class="note">You cannot decide your own request. Another manager must review it.</p>';
 if(can){h+='<div class="lv-box"><h4>'+(cr?"Cancellation request: "+esc(r.cancel_reason||""):"Decision")+'</h4><label for="lv-note">Note to the employee'+(cr?" (required to keep the leave)":" (required to decline)")+'</label><textarea id="lv-note" data-lvf="note" maxlength="500" rows="2">'+esc(fv("note"))+'</textarea>';
  if(!cr&&conf.length)h+='<label class="lv-ack"><input type="checkbox" data-lvf="ack" '+(L.cx&&L.cx.ack?"checked":"")+'> I have seen the '+conf.length+' clashing booking'+(conf.length===1?"":"s")+'. They stay assigned and I will review them.</label>';
  h+='<div class="lv-btns">'+(cr?'<button data-lv="cdec" data-d="approve">Approve cancellation</button><button class="alt" data-lv="cdec" data-d="decline">Keep the leave</button>':'<button data-lv="dec" data-d="approve"'+(L.busy?" disabled":"")+'>Approve</button><button class="alt" data-lv="dec" data-d="decline">Decline</button>')+'</div></div>'}
 var ev=d.events||[];h+='<div class="lv-box"><h4>History</h4><ol class="bk-tl">'+ev.slice().reverse().map(function(e){return'<li><b>'+esc(EVL[e.action]||e.action)+'</b><small>'+esc(X.ft(e.at))+' · '+esc(e.actor_name)+'</small>'+(e.note?'<span>'+esc(e.note)+'</span>':"")+'</li>'}).join("")+'</ol></div></div>';
 return h}
function draw(){var el=document.getElementById("lv");if(!el)return;inject();
 if(!X.hasSession()){el.innerHTML='<div class="card">'+X.sec("✈","Leave of absence","Sign in to request leave")+'<p class="note">Sign in on the Bookings page with your staff account.</p><a class="btn" href="#bookings">Go to sign in</a></div>';return}
 if(ST.me===undefined||!L.loaded){el.innerHTML='<div class="card"><div class="sk" style="height:200px"></div></div>';return}
 if(!ST.me||!ST.me.active){el.innerHTML='<div class="card">'+X.sec("✈","Leave of absence","Active staff only")+'<p class="note">Your account is not active, so leave cannot be requested.</p></div>';return}
 el.innerHTML=formHtml()+mineHtml()+(X.isMgr()?mgrHtml():"")+detailHtml()}
function mount(){var el=document.getElementById("lv");if(!el)return;L.loaded=false;L.open=null;L.det=null;L.err="";L.ok="";draw();var n=0,w=setInterval(function(){n++;if(ST.me!==undefined||n>60){clearInterval(w);
  if(!active()){draw();return}loadAll().then(draw).catch(function(){L.loaded=true;L.err="Could not load leave.";draw()});pollNf(true)}},200)}
window.V=window.V||{};window.V.loa=function(){setTimeout(mount,0);return'<div id="lv"></div>'};
(function(){var h=(location.hash||"").slice(1).split("/")[0];if(h==="loa")setTimeout(function(){try{window.dispatchEvent(new Event("hashchange"))}catch(e){}},0)})();

/* ---------- events ---------- */
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-lv]");if(!t)return;var a=t.getAttribute("data-lv"),id=t.getAttribute("data-id");
 switch(a){
  case"submit":if(L.busy)break;L.busy=true;L.err="";L.ok="";call("leave_submit",{p:{from:L.f.from||null,to:L.f.to||null,reason:L.f.reason||""}}).then(function(r){L.busy=false;
    if(!r||r.ok===false){L.err=msg(r);draw();return}L.f={};invalidate();return done("Request sent. A manager will review it and you will be notified here.")});break;
  case"cancel":act("leave_cancel",{p:{id:id}},"Request cancelled.");break;
  case"ask":L.cx={ask:id};L.f.cr="";draw();break;case"askno":L.cx=null;draw();break;
  case"askgo":L.busy=false;if(!L.f.cr||L.f.cr.trim().length<3){L.err="Give a short reason for cancelling approved leave.";draw();break}
    act("leave_cancel",{p:{id:id,reason:L.f.cr}},"Cancellation requested. Your leave stays in place until a manager approves.");L.cx=null;break;
  case"flt":L.flt=t.getAttribute("data-f");L.open=null;L.det=null;loadAll().then(draw);break;
  case"search":loadAll().then(draw);break;
  case"open":L.err="";L.ok="";openDet(id).then(function(){draw();setTimeout(function(){var d=document.getElementById("lv-detail");if(d&&d.scrollIntoView)d.scrollIntoView({block:"nearest"})},50)});break;
  case"close":L.open=null;L.det=null;L.err="";L.ok="";draw();break;
  case"dec":{var dc=t.getAttribute("data-d");act("leave_decide",{p:{id:L.open,decision:dc,note:L.f.note||null,acknowledge_conflicts:!!(L.cx&&L.cx.ack)}},dc==="approve"?"Leave approved. Mechanic availability and the calendar now reflect it.":"Leave declined.",true);invalidate();break}
  case"cdec":{var cc=t.getAttribute("data-d");act("leave_decide_cancel",{p:{id:L.open,decision:cc,note:L.f.note||null}},cc==="approve"?"Cancellation approved. The leave is cancelled.":"Cancellation declined. The leave stays in place.",true);invalidate();break}
  case"gobook":ST.open=id;ST.filter="all";ST.dtab="overview";location.hash="#bookings";break}});
document.addEventListener("input",function(e){var t=e.target,k;if(!t||!t.getAttribute)return;
 if(k=t.getAttribute("data-lvf")){if(t.type==="checkbox"){L.cx=L.cx||{};L.cx.ack=t.checked}else L.f[k]=t.value;return}
 if(t.getAttribute("data-lvq")==="q")L.q=t.value});
document.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target&&e.target.getAttribute&&e.target.getAttribute("data-lvq")==="q"){e.preventDefault();loadAll().then(draw)}});

window.AGLEAVE={need:need,on:on,tag:tag,notifs:function(){return L.nf},invalidate:invalidate,state:L};
})();
