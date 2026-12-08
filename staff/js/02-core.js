/* ===== Atomic Garage: Bookings section (staff) =====
   Talks to Supabase with the PUBLISHABLE key plus the signed-in staff member's own session token.
   Every permission decision is made by the database (row-level security + role-checked functions);
   nothing here is trusted. Hiding a button is cosmetic. */
(function(){
"use strict";
var CFG=window.AG_CONFIG||{url:"https://rkovryktdzhaqjikuzpi.supabase.co",key:"sb_publishable_PJtBZWilVibJbtV62hU8WA_iSVXD3Ac"};
var SK="ag_sb_session";
var sess=null;try{sess=JSON.parse(localStorage.getItem(SK)||"null")}catch(e){}
function saveSess(s){sess=s;try{if(s)localStorage.setItem(SK,JSON.stringify(s));else localStorage.removeItem(SK)}catch(e){}}

var SVC={repairs:"Repairs",tuning:"Tuning",custom_builds:"Custom builds",towing:"Towing",other:"Other"};
var STAT={pending:"Pending",alternative_proposed:"Time proposed",alternative_accepted:"Customer accepted time",approved:"Approved",in_progress:"In progress",completed:"Completed",declined:"Declined",cancelled:"Cancelled"};
var EVT={submitted:"Request submitted",approved:"Approved",declined:"Declined",alternative_proposed:"New time proposed",alternative_accepted:"Customer accepted the new time",alternative_declined:"Customer declined the new time",cancelled:"Cancelled",in_progress:"Work started",completed:"Work completed",status_changed:"Status changed",assigned:"Assignment",note:"Internal note",reschedule_proposed:"Change proposed to customer",reschedule_accepted:"Customer accepted the change",reschedule_declined:"Customer declined the change",reschedule_withdrawn:"Change withdrawn",schedule_change:"Schedule changed",schedule_override:"Capacity override"};
var MGR_FILTERS=[["pending","Pending",["pending"]],["review","Needs final approval",["alternative_accepted"]],["proposed","Awaiting customer",["alternative_proposed"]],["approved","Approved",["approved"]],["progress","In progress",["in_progress"]],["history","History",["completed","declined","cancelled"]],["all","All",null]];
var MECH_FILTERS=[["active","My active jobs",["approved","in_progress"]],["history","History",["completed","declined","cancelled"]],["all","All",null]];
var CLOSED=["declined","cancelled","completed"];
var COLS="id,reference,character_name,contact,vehicle,vehicle_reg,service_type,preferred_at,description,status,proposed_at,scheduled_at,assigned_to,customer_message,created_at,updated_at,duration_minutes,reschedule_proposed_at";

var ST={authMode:"in",me:undefined,tab:"bookings",filter:null,list:[],staff:[],invites:[],settings:null,open:null,events:{},err:"",info:"",newCode:null,booting:false,armed:null,busy:false};

/* ---------- http ---------- */
function raw(path,o){o=o||{};var h={apikey:CFG.key||CFG.SUPABASE_KEY,"Content-Type":"application/json"};
  if(o.token)h.Authorization="Bearer "+o.token;if(o.prefer)h.Prefer=o.prefer;
  var base=(CFG.url||CFG.SUPABASE_URL).replace(/\/$/,"");
  return fetch(base+path,{method:o.method||"GET",headers:h,body:o.body?JSON.stringify(o.body):undefined,cache:"no-store",credentials:"omit"})
   .then(function(r){return r.text().then(function(t){var j=null;try{j=t?JSON.parse(t):null}catch(e){}return{ok:r.ok,status:r.status,json:j,range:r.headers.get("content-range")}})});}
function authCall(grant,body){return raw("/auth/v1/token?grant_type="+grant,{method:"POST",body:body}).then(function(r){
  if(!r.ok||!r.json||!r.json.access_token)throw new Error((r.json&&(r.json.msg||r.json.error_description||r.json.message))||"Sign-in failed");
  saveSess({access_token:r.json.access_token,refresh_token:r.json.refresh_token,expires_at:Math.floor(Date.now()/1000)+(r.json.expires_in||3600)});});}
var refreshing=null;
function ensureToken(){if(!sess)return Promise.reject(new Error("auth"));
  if(sess.expires_at-Date.now()/1000>60)return Promise.resolve(sess.access_token);
  if(!refreshing)refreshing=authCall("refresh_token",{refresh_token:sess.refresh_token}).then(function(){refreshing=null;return sess.access_token},function(){refreshing=null;saveSess(null);throw new Error("auth")});
  return refreshing;}
/* Pages through a table in 500-row requests (stable order, id tiebreak) until the last short page, so lists are never silently capped. */
function apiAll(path,size){size=size||500;var out=[],sep=path.indexOf("?")>=0?"&":"?";function page(n){return api(path+sep+"limit="+size+"&offset="+n).then(function(r){r=r||[];out=out.concat(r);if(r.length>=size&&n<size*60)return page(n+size);return out})}return page(0)}
/* Phase 9E: server-side page of a table (exact count from the Content-Range header). */
function apiPage(path,limit,offset){var sep=path.indexOf("?")>=0?"&":"?";
  return ensureToken().then(function(t){return raw("/rest/v1/"+path+sep+"limit="+limit+"&offset="+offset,{token:t,prefer:"count=exact"})}).then(function(r){
    if(r.status===401){saveSess(null);throw new Error("auth")}
    if(!r.ok)throw new Error((r.json&&r.json.message)||("Request failed ("+r.status+")"));
    var m=/\/(\d+)$/.exec(r.range||"");var rows=r.json||[];return{rows:rows,total:m?+m[1]:(offset+rows.length)}})}
/* Phase 9E: one pagination component for every directory (page sizes 25 / 50 / 100, remembered per browser). */
var PG={},PG_SIZES=[25,50,100];
function pgSize(){try{var v=+localStorage.getItem("ag_pgsize");if(PG_SIZES.indexOf(v)>=0)return v}catch(e){}return 25}
function pgState(tag,cb){var S=PG[tag]&&PG[tag].S||{pg:0,ps:pgSize(),total:0};PG[tag]={S:S,cb:cb};return S}
function pgReset(tag){if(PG[tag])PG[tag].S.pg=0}
function pgSlice(tag,rows){var S=PG[tag].S,np=Math.max(1,Math.ceil(rows.length/S.ps));if(S.pg>=np)S.pg=np-1;S.total=rows.length;return rows.slice(S.pg*S.ps,S.pg*S.ps+S.ps)}
function pgBar(tag,n,noun){var S=PG[tag].S;S.total=n;var np=Math.max(1,Math.ceil(n/S.ps));if(S.pg>=np)S.pg=np-1;noun=noun||"records";
  if(n<=25)return'<p class="ds-count" aria-live="polite">'+n+' '+noun+'</p>';
  var a=S.pg*S.ps+1,b=Math.min(n,S.pg*S.ps+S.ps);
  return'<div class="ds-pager" role="navigation" aria-label="Pages of '+noun+'"><span class="ds-count" aria-live="polite">Showing '+a+'\u2013'+b+' of '+n+'</span><span class="ds-pgc"><label class="sr" for="pgs-'+tag+'">Rows per page</label><select id="pgs-'+tag+'" data-pgs="'+tag+'" class="ds-pgs">'+PG_SIZES.map(function(z){return'<option value="'+z+'"'+(z===S.ps?" selected":"")+'>'+z+' per page</option>'}).join("")+'</select> <button type="button" class="alt sm" data-pgn="'+tag+'" data-d="-1"'+(S.pg<=0?" disabled":"")+'>Previous</button> <span class="ds-pg">Page '+(S.pg+1)+' of '+np+'</span> <button type="button" class="alt sm" data-pgn="'+tag+'" data-d="1"'+(S.pg>=np-1?" disabled":"")+'>Next</button></span></div>'}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-pgn]");if(!b)return;var o=PG[b.getAttribute("data-pgn")];if(!o)return;o.S.pg=Math.max(0,o.S.pg+(+b.getAttribute("data-d")||0));o.cb(o.S)});
document.addEventListener("change",function(e){var t=e.target;if(!t||!t.getAttribute||!t.getAttribute("data-pgs"))return;var o=PG[t.getAttribute("data-pgs")];if(!o)return;o.S.ps=+t.value||25;o.S.pg=0;try{localStorage.setItem("ag_pgsize",String(o.S.ps))}catch(er){}o.cb(o.S)});
function api(path,o){o=o||{};return ensureToken().then(function(t){o.token=t;return raw("/rest/v1/"+path,o)}).then(function(r){
  if(r.status===401){saveSess(null);throw new Error("auth")}
  if(!r.ok)throw new Error((r.json&&r.json.message)||("Request failed ("+r.status+")"));return r.json});}
function rpc(n,a){return api("rpc/"+n,{method:"POST",body:a||{}})}

/* ---------- helpers ---------- */
var $b=function(s){return document.querySelector(s)};
var val=function(id){var e=document.getElementById(id);return e?e.value.trim():""};
function ftz(d){if(!d)return"—";var x=new Date(d);return isNaN(x)?"—":x.toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",hour12:false,timeZone:ST.tz||"UTC"})+" "+(ST.tz||"UTC")}
function ft(d){if(!d)return"—";var x=new Date(d);return isNaN(x)?"—":x.toLocaleString(undefined,{dateStyle:"medium",timeStyle:"short"})}
function iso(local){if(!local)return null;var x=new Date(local);return isNaN(x)?null:x.toISOString()}
function say(m){if(window.toast)window.toast(m)}
function isMgr(){return ST.me&&ST.me.role==="manager"}
function isRec(){return !!(ST.me&&ST.me.active&&(ST.me.role==="manager"||ST.me.role==="hr"))}
function roleName(r){return r==="manager"?"Manager":r==="hr"?"HR":"Mechanic"}
function nameOf(uid){if(!uid)return"";var s=ST.staff.filter(function(x){return x.user_id===uid})[0];return s?s.display_name:(ST.me&&ST.me.user_id===uid?ST.me.display_name:"a mechanic")}
function authErr(e){if(e&&e.message==="auth"){ST.me=undefined;ST.err="Your session has ended. Please sign in again.";return}ST.err=(e&&e.message)||"Something went wrong."}
function filters(){return isMgr()?MGR_FILTERS:MECH_FILTERS}
function curFilter(){var f=filters();if(!ST.filter||!f.some(function(x){return x[0]===ST.filter}))ST.filter=f[0][0];return f.filter(function(x){return x[0]===ST.filter})[0]}
function pill(s){return'<span class="pill bk-s bk-'+esc(s)+'">'+esc(STAT[s]||s)+'</span>'}


/* ---------- booking calendar settings (managers) ---------- */
var WD=["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"];
function loadSched(){return Promise.all([api("booking_config?select=*&id=eq.1"),api("booking_hours?select=*&order=weekday"),api("booking_blocks?select=id,day,reason&order=day&limit=100")])
  .then(function(r){ST.sched={c:(r[0]&&r[0][0])||{},h:r[1]||[],b:r[2]||[]}}).catch(function(e){if(e&&e.message==="auth")throw e;ST.sched={missing:true}})}
function schedHtml(){var s=ST.sched;if(!s)return"";
  var h='<div class="card sp">'+sec("\u25A6","Booking calendar","Opening hours, slot length and days off");
  if(s.missing)return h+'<p class="note">The calendar is not set up yet. Run supabase/002_calendar.sql in the Supabase SQL Editor, then reload.</p></div>';
  h+=(window.AGHELP?window.AGHELP.html("capacity"):"");var c=s.c||{},hm={};s.h.forEach(function(x){hm[x.weekday]=x});
  h+='<div class="g g2"><div><label for="bk-sl">Slot length</label><select id="bk-sl">'+[15,20,30,45,60,90,120,180,240].map(function(n){return'<option value="'+n+'"'+(n===c.slot_minutes?" selected":"")+'>'+n+' minutes</option>'}).join("")+'</select>'+
    '<label for="bk-cap">Jobs per slot</label><input id="bk-cap" type="number" min="1" max="20" value="'+esc(c.capacity||1)+'"></div>'+
    '<div><label for="bk-tz">Time zone</label><input id="bk-tz" maxlength="60" value="'+esc(c.timezone||"UTC")+'"><label for="bk-mn">Minimum notice (hours)</label><input id="bk-mn" type="number" min="0" max="168" value="'+esc(c.min_notice_hours==null?2:c.min_notice_hours)+'">'+
    '<label for="bk-md">Book up to (days ahead)</label><input id="bk-md" type="number" min="1" max="180" value="'+esc(c.max_days_ahead||60)+'"></div></div>';
  h+='<div class="tw sp"><table><tr><th>Day</th><th>Open</th><th>From</th><th>To</th></tr>'+[1,2,3,4,5,6,0].map(function(n){var x=hm[n]||{};
    return'<tr><td>'+WD[n]+'</td><td><input type="checkbox" id="bk-o-'+n+'" aria-label="'+WD[n]+' open"'+(x.is_open?" checked":"")+'></td><td><input type="time" id="bk-ot-'+n+'" value="'+esc((x.open_time||"10:00").slice(0,5))+'"></td><td><input type="time" id="bk-ct-'+n+'" value="'+esc((x.close_time||"18:00").slice(0,5))+'"></td></tr>'}).join("")+'</table></div>'+
    '<h3 class="hd bk-h3">Appointment lengths</h3><p class="note">How long each service holds the workshop. Must be a multiple of the slot length. Customers are only offered times with enough room.</p><div class="g g2"><div><label for="bk-dd">Default length (minutes)</label><input id="bk-dd" type="number" min="10" max="480" step="5" value="'+esc(c.default_duration_minutes||20)+'"></div>'+Object.keys(SVC).map(function(k){var sd=c.service_durations||{};return'<div><label for="bk-sd-'+k+'">'+esc(SVC[k])+' (minutes, blank = default)</label><input id="bk-sd-'+k+'" type="number" min="10" max="480" step="5" value="'+esc(sd[k]||"")+'"></div>'}).join("")+'</div>'+
    '<div class="sp"><button data-bk="sched">Save calendar</button></div><p class="note">Customers see the calendar once at least one day is open. Until then they use the plain date box.</p>'+
    '<h3 class="hd bk-h3">Days off</h3><div class="bk-inline"><input id="bk-bd-day" type="date" aria-label="Day off"><input id="bk-bd-why" maxlength="100" placeholder="Reason (optional)"><button class="alt" data-bk="block">Block day</button></div>'+
    (s.b.length?s.b.map(function(x){return'<div class="bk-inline sp"><span>'+esc(x.day)+(x.reason?" \u2013 "+esc(x.reason):"")+'</span><button class="alt sm" data-bk="unblock" data-id="'+esc(x.id)+'">Remove</button></div>'}).join(""):"");
  return h+'</div>'}
function schedDone(r,msg){if(r&&r.ok){say(msg);return loadSched()}ST.err=(r&&r.message)||"Not saved."}


/* ---------- parts (managers) ---------- */
function loadParts(){return api("parts?select=*&order=sort.asc,created_at.asc")
  .then(function(r){ST.parts=r||[];ST.partsMissing=false;return window.AGINV&&window.AGINV.loadOrders?window.AGINV.loadOrders():0}).catch(function(e){if(e&&e.message==="auth")throw e;ST.partsMissing=true})}
function partRow(p){var i=p.id||"new";
  return'<div class="card sp"><h3 class="hd bk-h3">'+(p.id?esc(p.name):"Add a part")+'</h3>'+
  (p.image_url?'<img src="'+esc(p.image_url)+'" alt="" style="max-width:160px;max-height:110px;border-radius:8px;object-fit:cover">':"")+
  '<label for="bk-pn-'+i+'">Name</label><input id="bk-pn-'+i+'" maxlength="80" value="'+esc(p.name||"")+'">'+
  '<label for="bk-pp-'+i+'">Price ($)</label><input id="bk-pp-'+i+'" type="number" min="0" step="0.01" value="'+esc(p.price==null?"":p.price)+'">'+
  '<label for="bk-pi-'+i+'">Image link (https://...)</label><input id="bk-pi-'+i+'" maxlength="500" value="'+esc(p.image_url||"")+'">'+
  '<label for="bk-pd-'+i+'">Description</label><textarea id="bk-pd-'+i+'" maxlength="400" rows="2">'+esc(p.description||"")+'</textarea>'+
  '<label for="bk-ps-'+i+'">Sort order (lower shows first)</label><input id="bk-ps-'+i+'" type="number" value="'+esc(p.sort||0)+'">'+
  '<label><input type="checkbox" id="bk-pa-'+i+'"'+(p.active===false?"":" checked")+'> Visible on the website</label>'+
  '<div class="sp"><button data-bk="part-save" data-id="'+(p.id||"")+'">'+(p.id?"Save":"Add part")+'</button>'+
  (p.id?' <button class="alt" data-bk="part-del" data-id="'+esc(p.id)+'">Remove</button>':"")+'</div></div>'}
function partsHtml(){
  if(window.AGINV&&window.AGINV.managerHtml)return window.AGINV.managerHtml();
  if(ST.partsMissing)return'<div class="card sp"><p class="note">Parts are not set up yet. Run supabase/003_parts.sql in the Supabase SQL Editor, then reload.</p></div>';
  var h=partRow({})+(ST.parts||[]).map(partRow).join("")+'<div class="card sp"><h3 class="hd bk-h3">Part orders</h3>';
  var o=ST.porders||[];
  h+=o.length?'<div class="tw"><table><tr><th>Ref</th><th>Customer</th><th>Items</th><th>Total</th><th>Status</th></tr>'+o.map(function(x){
    return'<tr><td>'+esc(x.reference)+'</td><td>'+esc(x.character_name)+'<br><small>'+esc(x.contact)+'</small>'+(x.note?'<br><small>'+esc(x.note)+'</small>':"")+'</td><td>'+
    (x.items||[]).map(function(i){return esc(i.qty)+" \u00D7 "+esc(i.name)}).join("<br>")+'</td><td>$'+esc(Number(x.total).toFixed(2))+'</td><td><select id="bk-os-'+esc(x.id)+'" aria-label="Status for '+esc(x.reference)+'">'+
    ["new","ready","collected","cancelled"].map(function(s){return'<option'+(s===x.status?" selected":"")+'>'+s+'</option>'}).join("")+'</select> <button class="alt sm" data-bk="order-set" data-id="'+esc(x.id)+'">Update</button></td></tr>'}).join("")+'</table></div>':'<p class="note">No part orders yet.</p>';
  return h+'</div>'}
function partsDone(r,msg){if(r&&r.ok){say(msg);return loadParts()}ST.err=(r&&r.message)||"Not saved."}


function priceInputs(){var pr=(ST.settings||{}).service_prices||{};
  return'<h3 class="hd bk-h3">Service prices (optional)</h3><p class="note">Shown on the booking page only when filled in, for example "From $500". Leave empty to hide.</p><div class="g g2">'+
  [["repairs","Repairs"],["tuning","Tuning"],["custom_builds","Custom builds"],["towing","Towing"]].map(function(x){
    return'<div><label for="bk-pr-'+x[0]+'">'+x[1]+'</label><input id="bk-pr-'+x[0]+'" maxlength="40" value="'+esc(pr[x[0]]||"")+'"></div>'}).join("")+'</div>'}
function collectPrices(){var o={};["repairs","tuning","custom_builds","towing"].forEach(function(k){var v=val("bk-pr-"+k);if(v)o[k]=v});return o}

/* ---------- data ---------- */
function loadList(){return apiAll("bookings?select="+COLS+"&order=created_at.desc,id.desc").then(function(r){ST.list=r||[]})}
function loadStaff(){return api("staff_profiles?select=user_id,display_name,role,active&order=display_name").then(function(r){ST.staff=r||[]})}
function loadEvents(id){return api("booking_events?select=id,action,actor_type,actor_name,message,internal,at&booking_id=eq."+encodeURIComponent(id)+"&order=at.asc,id.asc").then(function(r){ST.events[id]=r||[]})}
function loadInvites(){return api("staff_invites?select=id,role,label,created_at,expires_at,used_at&order=created_at.desc&limit=50").then(function(r){ST.invites=r||[]})}
function loadSettings(){return api("site_settings?select=location_text,map_url,hours_text,contact_text,discord_url,service_prices&id=eq.1").then(function(r){ST.settings=(r&&r[0])||{}})}
/* Use the signed-in staff member's real name and role in the portal profile (only replaces the placeholder defaults) */
function syncProfile(m){if(!m||!m.active||typeof S==="undefined")return;var ch=false;
  if(m.display_name&&(!S.name||S.name==="New Mechanic")){S.name=m.display_name;ch=true}
  if(m.role==="manager"&&(!S.rank||S.rank==="Mechanic")){S.rank="Manager";ch=true}
  if(m.role==="hr"&&(!S.rank||S.rank==="Mechanic")){S.rank="Human Resources";ch=true}
  if(ch){try{save();route()}catch(e){}}}
function boot(){if(ST.booting)return;ST.booting=true;ST.err="";
  rpc("staff_me").then(function(m){ST.me=m;syncProfile(m);if(m&&m.active)return Promise.all([loadList(),loadTz(),m.role==="manager"?loadStaff():0])})
   .catch(authErr).then(function(){ST.booting=false;render();rcKick();calKick()});}
function refresh(id){var jobs=[loadList()];if(id)jobs.push(loadEvents(id));if(isMgr())jobs.push(loadStaff());
  return Promise.all(jobs).catch(authErr).then(render)}

/* ---------- views ---------- */
function authHtml(){var up=ST.authMode==="up";
  return'<div class="card bk-narrow">'+sec("✉","Staff sign-in","Atomic Garage staff only")+
  '<div class="bk-tabs"><button type="button" class="'+(up?"alt":"")+'" data-bk="mode" data-m="in">Sign in</button><button type="button" class="'+(up?"":"alt")+'" data-bk="mode" data-m="up">Create account</button></div>'+
  '<form data-bkform="'+(up?"signup":"signin")+'" novalidate><label for="bk-email">Email</label><input id="bk-email" type="email" autocomplete="username" maxlength="120" value="'+esc(ST.email||"")+'" required>'+
  '<label for="bk-pass">Password'+(up?" (8+ characters)":"")+'</label><input id="bk-pass" type="password" autocomplete="'+(up?"new-password":"current-password")+'" maxlength="100" required>'+
  '<div id="bk-err" class="bk-note bad" role="alert"'+(ST.err?"":" hidden")+'>'+esc(ST.err)+'</div><div id="bk-info" class="bk-note" role="status"'+(ST.info?"":" hidden")+'>'+esc(ST.info)+'</div>'+
  '<div class="sp"><button type="submit">'+(up?"Create account":"Sign in")+'</button></div></form>'+
  '<p class="note">'+(up?"After creating an account you will be asked for the staff access code a manager gave you. An account without one cannot see anything.":"New staff: create an account first, then enter your access code.")+'</p></div>'}
function redeemHtml(){return'<div class="card bk-narrow">'+sec("★","Staff access code","Enter the code a manager gave you")+
  '<form data-bkform="redeem" novalidate><label for="bk-name">Your name (as shown to colleagues)</label><input id="bk-name" maxlength="60" autocomplete="off">'+
  '<label for="bk-code">Access code</label><input id="bk-code" maxlength="40" autocomplete="off" placeholder="AG-XXXXXXXXXXXXXXXXXXXX" style="text-transform:uppercase">'+
  '<div id="bk-err" class="bk-note bad" role="alert"'+(ST.err?"":" hidden")+'>'+esc(ST.err)+'</div>'+
  '<div class="sp"><button type="submit">Activate staff access</button> <button type="button" class="alt" data-bk="signout">Sign out</button></div></form></div>'}
function inactiveHtml(){return'<div class="card bk-narrow">'+sec("⛔","Access disabled","This staff account is not active")+'<p class="note">A manager has deactivated your staff access. Ask them to restore it.</p><div class="sp"><button class="alt" data-bk="signout">Sign out</button></div></div>'}
function chips(){var f=filters(),cur=curFilter()[0];
  return'<div class="bk-chips" role="group" aria-label="Filter bookings">'+f.map(function(x){var n=x[2]?ST.list.filter(function(b){return x[2].indexOf(b.status)>=0}).length:ST.list.length;
    return'<button type="button" class="sm '+(x[0]===cur?"":"alt")+'" data-bk="filter" data-f="'+x[0]+'" aria-pressed="'+(x[0]===cur)+'">'+esc(x[1])+' <b>'+n+'</b></button>'}).join("")+'</div>'}
function appHtml(){var mgr=isMgr();
  var tabs=(mgr&&ST.ctx==="manager"&&window.AGMGTABS)?window.AGMGTABS():"";var h=tabs?'<div class="card bk-bar">'+tabs+'</div>':"";
  if(ST.err)h+='<div class="bk-note bad" role="alert">'+esc(ST.err)+'</div>';
  return h+(mgr&&ST.tab==="apps"?appsHtml():mgr&&ST.tab==="parts"?partsHtml():mgr&&ST.tab==="team"?teamHtml():listHtml())}
function nextAction(b){var m=isMgr(),s=b.status;
  if(s==="pending")return m?["Needs a decision","bad"]:["Awaiting approval",""];
  if(s==="alternative_accepted")return m?["Customer accepted a time: confirm it","bad"]:["Awaiting confirmation",""];
  if(s==="alternative_proposed")return["Waiting for the customer",""];
  if(s==="approved"){if(!b.assigned_to)return m?["Assign a mechanic","bad"]:["Not assigned yet",""];return["Ready to start","ok"]}
  if(s==="in_progress")return["Work in progress","ok"];
  return null}
function bkMatch(b,toks){var h=[b.reference,b.character_name,b.vehicle,b.vehicle_reg,b.contact,SVC[b.service_type]||b.service_type,b.description,STAT[b.status]||b.status,b.assigned_to?nameOf(b.assigned_to):""].join(" ").toLowerCase();return toks.every(function(t){return h.indexOf(t)>-1})}
function visibleRows(){var f=curFilter(),rows=f[2]?ST.list.filter(function(b){return f[2].indexOf(b.status)>=0}):ST.list,toks=String(ST.q||"").toLowerCase().split(/\s+/).filter(Boolean);return toks.length?rows.filter(function(b){return bkMatch(b,toks)}):rows}
function emptyMsg(){if(String(ST.q||"").trim()&&ST.list.length)return"No bookings match your search. Try a reference, a name, a registration or a service.";
  return ST.list.length?"Nothing in this view.":(isMgr()?"No bookings yet. Requests from the public website appear here as Pending.":ST.me&&ST.me.role==="hr"?"Bookings are handled by managers and mechanics. Use the Recruitment section for applications and interviews.":"No bookings are assigned to you yet. A manager will assign work to you.")}
pgState("bookings",function(){var r=document.getElementById("bk2-rows");if(r){r.innerHTML=rowsHtml();var t=document.getElementById("bk-q");if(r.scrollIntoView&&!(t&&document.activeElement===t))r.scrollIntoView({block:"start"})}});
function rowsHtml(){var r=visibleRows();return r.length?pgBar("bookings",r.length,"bookings")+pgSlice("bookings",r).map(cardHtml).join("")+(r.length>25?pgBar("bookings",r.length,"bookings").replace(/ id="pgs-bookings"/,' id="pgs-bookings-b"').replace(/for="pgs-bookings"/,'for="pgs-bookings-b"'):""):'<div class="empty">'+emptyMsg()+'</div>'}
function bkStats(){var L=ST.list||[],now=Date.now(),eod=new Date();eod.setUTCHours(24,0,0,0);var e=eod.getTime(),m=isMgr();
 var dec=L.filter(function(b){return b.status==="pending"||b.status==="alternative_accepted"}).length,wait=L.filter(function(b){return b.status==="alternative_proposed"||(b.status==="approved"&&b.reschedule_proposed_at)}).length,un=L.filter(function(b){return b.status==="approved"&&!b.assigned_to}).length,
  td=L.filter(function(b){var t=Date.parse(b.scheduled_at);return(b.status==="approved"||b.status==="in_progress")&&t<e&&t>=e-864e5}).length,wk=L.filter(function(b){var t=Date.parse(b.scheduled_at);return b.status==="approved"&&t>=e&&t<e+6*864e5}).length;
 var t=function(l,n,sub,hot){return'<div class="ds-stat'+(hot&&n?" hot":"")+'"><b>'+n+'</b><span>'+l+'</span>'+(sub?'<small>'+sub+'</small>':"")+'</div>'};
 return'<div class="ds-stats" aria-label="Booking summary">'+(m?t("Need a decision",dec,"pending or time accepted",1)+t("Unassigned",un,"approved, no mechanic",1):"")+t("Awaiting customer",wait,"proposal sent")+t("Appointments today",td,"")+t("Next 6 days",wk,"approved")+'</div>'}
function listHtml(){var head=sec("\u2709","Bookings",isMgr()?"Review requests, propose times, assign mechanics":"Jobs assigned to you")+'<div class="bk-btns bk-refresh"><button type="button" class="alt sm" data-bk="reload">Refresh</button></div>'+(isMgr()?'<div class="bk-help">'+(window.AGHELP?window.AGHELP.html("flow"):"")+'</div>':"");
  var sel=ST.open?ST.list.filter(function(b){return b.id===ST.open})[0]:null;
  return'<div class="card">'+head+bkStats()+'<div class="bk-find"><label for="bk-q" class="bk-sr">Search bookings</label><input id="bk-q" type="search" autocomplete="off" placeholder="Search reference, customer, vehicle, registration, service\u2026" value="'+esc(ST.q||"")+'"></div>'+chips()+
   '<div class="bk2'+(sel?" has-open":"")+'"><div class="bk2-list" id="bk2-rows">'+rowsHtml()+'</div><aside class="bk2-pane" id="bk2-pane" aria-label="Booking details">'+
   (sel?detailHtml(sel):'<div class="bk2-empty"><b>No booking selected</b><p>Choose a booking to see the customer, vehicle, schedule, assignment, notes and history.</p></div>')+'</aside></div></div>'}
function cardHtml(b){var open=ST.open===b.id,na=nextAction(b),when=(b.status==="approved"||b.status==="in_progress"||b.status==="completed")?"Appointment "+ftz(b.scheduled_at):"Requested "+ftz(b.preferred_at);
  return'<button type="button" class="bk-row2'+(open?" on":"")+(na&&na[1]==="bad"?" urgent":"")+'" data-bk="toggle" data-id="'+esc(b.id)+'" aria-pressed="'+open+'">'+
   '<span class="bk-r1"><b class="bk-ref">'+esc(b.reference)+'</b>'+pill(b.status)+'</span>'+(na?'<span class="bk-na '+na[1]+'">'+esc(na[0])+'</span>':"")+
   '<span class="bk-r2">'+esc(b.character_name)+' \u00b7 '+esc(b.vehicle)+(b.vehicle_reg?' ('+esc(b.vehicle_reg)+')':"")+'</span>'+
   '<span class="bk-r3">'+esc(SVC[b.service_type]||b.service_type)+' \u00b7 '+esc(when)+(b.status==="alternative_proposed"||b.status==="alternative_accepted"?" \u00b7 Proposed "+esc(ftz(b.proposed_at)):"")+(b.reschedule_proposed_at&&b.status==="approved"?" \u00b7 Change awaiting customer":"")+(b.assigned_to?" \u00b7 "+esc(nameOf(b.assigned_to)):"")+'</span></button>'}
function detailHtml(b){var ev=ST.events[b.id],na=nextAction(b),appr=b.scheduled_at&&(b.status==="approved"||b.status==="in_progress"||b.status==="completed")?ftz(b.scheduled_at):"";
  function row(l,v){return v?'<div><dt>'+esc(l)+'</dt><dd>'+esc(v)+'</dd></div>':""}
  var head='<div class="bk-dh"><div><b class="bk-ref">'+esc(b.reference)+'</b> '+pill(b.status)+(na?' <span class="bk-na '+na[1]+'">'+esc(na[0])+'</span>':"")+'</div><button type="button" class="alt sm" data-bk="toggle" data-id="'+esc(b.id)+'" aria-label="Close details">Close</button></div>';
  var cust='<section class="bk-sec"><h3 class="hd bk-h3">Customer &amp; vehicle</h3><dl class="bk-dl2">'+row("Character",b.character_name)+row("Contact (in-character)",b.contact)+row("Vehicle",b.vehicle)+row("Registration",b.vehicle_reg)+'</dl></section>';
  var req='<section class="bk-sec"><h3 class="hd bk-h3">Request &amp; schedule</h3><dl class="bk-dl2">'+row("Service",SVC[b.service_type]||b.service_type)+row("Submitted",ftz(b.created_at))+row("Requested time",ftz(b.preferred_at))+row("Proposed time",b.proposed_at?ftz(b.proposed_at):"")+row("Approved appointment",appr)+row("New time (awaiting customer)",b.reschedule_proposed_at?ftz(b.reschedule_proposed_at):"")+row("Length",(b.duration_minutes||20)+" minutes")+row("Time zone",ST.tz||"UTC")+'</dl>'+
   (b.description?'<div class="bk-wr"><b>Work requested</b><p>'+esc(b.description)+'</p></div>':"")+(b.customer_message?'<div class="bk-wr"><b>Message shown to customer</b><p>'+esc(b.customer_message)+'</p></div>':"")+'</section>';
  var tl='<section class="bk-sec"><h3 class="hd bk-h3">Activity history</h3>'+(ev?'<ol class="bk-tl">'+ev.map(function(e){return'<li class="'+(e.internal?"int":"")+'"><b>'+esc(EVT[e.action]||e.action)+'</b>'+(e.internal?' <span class="pill">Staff only</span>':"")+'<small>'+esc(ftz(e.at))+(e.actor_name?" \u00b7 "+esc(e.actor_name):"")+'</small>'+(e.message?'<span>'+esc(e.message)+'</span>':"")+'</li>'}).join("")+'</ol>':'<div class="sk" style="height:80px"></div>')+'</section>';
  var ivt=window.AGINVC?window.AGINVC.tabsHtml(b):"";
  if(ivt&&ST.dtab==="invoices")return'<div class="bk-detail bk-d2">'+head+ivt+window.AGINVC.bookingHtml(b)+'</div>';
  return'<div class="bk-detail bk-d2">'+head+ivt+cust+(window.AGCRM2?window.AGCRM2.bkHtml(b):"")+(window.AGFIN3?window.AGFIN3.jobHtml(b):"")+req+actionsHtml(b)+noteHtml(b)+tl+cancelHtml(b)+'</div>'}
function arm(key,label,extra){var on=ST.armed===key;return'<button type="button" class="alt sm'+(on?" bk-danger":"")+'" data-bk="'+(on?"act":"arm")+'" data-act="'+key.split(":")[0]+'"'+(extra||"")+' data-key="'+esc(key)+'">'+(on?"Click again to confirm":label)+'</button>'}
function actionsHtml(b){var mgr=isMgr(),s=b.status,closed=CLOSED.indexOf(s)>=0,h="";
  if(closed)return'<section class="bk-sec"><p class="note">This booking is closed.</p></section>';
  if(mgr&&(s==="pending"||s==="alternative_accepted"||s==="alternative_proposed"||s==="approved")){
    h+='<section class="bk-sec bk-next"><h3 class="hd bk-h3">Scheduling</h3>'+
      (b.reschedule_proposed_at&&s==="approved"?'<div class="bk-note" role="status"><b>Change awaiting customer confirmation.</b> Stays at '+esc(ftz(b.scheduled_at))+' until they confirm '+esc(ftz(b.reschedule_proposed_at))+'. Both times are held.</div>':"")+
      (s==="alternative_proposed"?'<div class="bk-note" role="status">A time is already waiting for the customer\u2019s reply.</div>':"")+
      '<h4 class="bk-h4">'+(s==="approved"?"Reschedule":"Pick a time")+'</h4>'+(window.AGSCHED?window.AGSCHED.schedulerHtml(b):"")+
      '<p class="note">Nothing is confirmed to the customer until you approve. Changes to an approved appointment are sent to the customer to confirm.</p></section>'}
  if(mgr)h+='<section class="bk-sec"><h3 class="hd bk-h3">Assigned mechanic</h3><div class="bk-inline"><select id="bk-mech" aria-label="Mechanic"><option value="">Unassigned</option>'+
      ST.staff.filter(function(x){return x.active&&x.role!=="hr"}).map(function(x){return'<option value="'+esc(x.user_id)+'"'+(x.user_id===b.assigned_to?" selected":"")+'>'+esc(x.display_name)+' ('+esc(x.role)+')'+(window.AGLEAVE?esc(window.AGLEAVE.tag(x.user_id,b)):"")+'</option>'}).join("")+
      '</select><button class="alt" data-bk="act" data-act="assign">Save assignment</button></div></section>';
  else if(b.assigned_to)h+='<section class="bk-sec"><h3 class="hd bk-h3">Assigned mechanic</h3><p>'+esc(nameOf(b.assigned_to))+'</p></section>';
  if(s==="approved"||s==="in_progress"){h+='<section class="bk-sec bk-next"><h3 class="hd bk-h3">Work</h3><div class="bk-btns"><a class="btn" href="#jobs/'+esc(b.id)+'">Open job</a>'+
      (mgr&&s==="in_progress"?'<button class="alt" data-bk="act" data-act="set_status" data-status="approved">Back to approved</button>':"")+'</div><p class="note">Starting, pausing and completing work is done on the Jobs page, so the time, parts and notes are recorded and a manager can review them.</p></section>'}
  return h}
function noteHtml(b){return'<section class="bk-sec"><h3 class="hd bk-h3">Internal notes</h3><div class="bk-inline"><input id="bk-note" maxlength="500" placeholder="Visible to staff only" aria-label="Internal note"><button class="alt" data-bk="act" data-act="note">Add note</button></div><p class="note">Notes appear in the activity history, marked Staff only.</p></section>'}
function cancelHtml(b){if(!isMgr()||CLOSED.indexOf(b.status)>=0)return"";
  return'<section class="bk-sec bk-dz"><h3 class="hd bk-h3">Cancel booking</h3><p class="note">Cancelling ends this booking and, if work has started, cancels the job too. It cannot be undone.</p>'+arm("set_status:cancelled","Cancel this booking",' data-status="cancelled"')+'</section>'}
function teamHtml(){
  var staff=ST.staff.length?'<div class="tw"><table><tr><th>Name</th><th>Role</th><th>Status</th><th></th></tr>'+ST.staff.map(function(s){
    return'<tr><td>'+esc(s.display_name)+(ST.me.user_id===s.user_id?' <em class="you">You</em>':"")+'</td><td><select id="bk-r-'+esc(s.user_id)+'" aria-label="Role for '+esc(s.display_name)+'"><option value="mechanic"'+(s.role==="mechanic"?" selected":"")+'>Mechanic</option><option value="hr"'+(s.role==="hr"?" selected":"")+'>HR</option><option value="manager"'+(s.role==="manager"?" selected":"")+'>Manager</option></select></td>'+
    '<td><select id="bk-a-'+esc(s.user_id)+'" aria-label="Status for '+esc(s.display_name)+'"><option value="1"'+(s.active?" selected":"")+'>Active</option><option value="0"'+(s.active?"":" selected")+'>Deactivated</option></select></td><td><button class="alt sm" data-bk="member" data-uid="'+esc(s.user_id)+'">Save</button></td></tr>'}).join("")+'</table></div>':'<div class="empty">No staff yet.</div>';
  var inv=ST.invites.length?'<div class="tw"><table><tr><th>For</th><th>Role</th><th>Expires</th><th>State</th><th></th></tr>'+ST.invites.map(function(i){var used=!!i.used_at,exp=new Date(i.expires_at)<new Date();
    return'<tr><td>'+esc(i.label||"—")+'</td><td>'+esc(roleName(i.role))+'</td><td>'+esc(ft(i.expires_at))+'</td><td>'+(used?"Used":exp?"Expired":"Waiting")+'</td><td>'+(used?"":'<button class="alt sm" data-bk="revoke" data-id="'+esc(i.id)+'">Remove</button>')+'</td></tr>'}).join("")+'</table></div>':'<div class="empty">No invitations yet.</div>';
  var s=ST.settings||{};
  return'<div class="card">'+sec("☰","Staff","Roles and access")+staff+'</div>'+
  '<div class="card sp">'+sec("+","Invite staff","Give the one-time code to the person privately. It expires in 7 days.")+
   '<div class="g g3"><div><label for="bk-inv-label">Who is it for?</label><input id="bk-inv-label" maxlength="60"></div><div><label for="bk-inv-role">Role</label><select id="bk-inv-role"><option value="mechanic">Mechanic</option><option value="hr">HR</option><option value="manager">Manager</option></select></div></div>'+
   '<div class="sp"><button data-bk="invite">Create access code</button></div>'+
   (ST.newCode?'<div class="bk-note good" role="status"><b>Code (shown once):</b> <code class="bk-code">'+esc(ST.newCode)+'</code> <button class="alt sm" data-bk="copycode">Copy</button></div>':"")+
   '<div class="sp">'+inv+'</div></div>'+
  '<div class="card sp">'+sec("⌂","Public site details","Shown on the public Contact page. Leave a box empty to hide it.")+
   '<div class="g g2"><div><label for="bk-s-loc">Location</label><textarea id="bk-s-loc" maxlength="300" rows="3">'+esc(s.location_text||"")+'</textarea></div><div><label for="bk-s-hours">Opening hours</label><textarea id="bk-s-hours" maxlength="500" rows="3">'+esc(s.hours_text||"")+'</textarea></div>'+
   '<div><label for="bk-s-contact">Contact details</label><textarea id="bk-s-contact" maxlength="500" rows="3">'+esc(s.contact_text||"")+'</textarea></div><div><label for="bk-s-map">Map link (https)</label><input id="bk-s-map" maxlength="500" value="'+esc(s.map_url||"")+'"><label for="bk-s-discord">Discord link (https)</label><input id="bk-s-discord" maxlength="300" value="'+esc(s.discord_url||"")+'"></div></div>'+
   ''+priceInputs()+'<div class="sp"><button data-bk="settings">Save public details</button></div></div>'+schedHtml()}
function render(){var h,bkls=(document.getElementById("bk2-rows")||{}).scrollTop||0;
  if(!sess)h=authHtml();else if(ST.me===undefined)h=ST.err?'<div class="card bk-narrow">'+sec("\u26A0","Could not load bookings","")+'<div class="bk-note bad" role="alert">'+esc(ST.err)+'</div><div class="sp"><button data-bk="retry">Try again</button> <button class="alt" data-bk="signout">Sign out</button></div></div>':'<div class="sk" style="height:220px"></div>';else if(ST.me===null)h=redeemHtml();else if(!ST.me.active)h=inactiveHtml();else h=appHtml();
  var authed=!!(sess&&ST.me&&ST.me.active);
  document.body.classList.toggle("ag-in",authed);
  var g=$b("#bkg"),root=$b("#bk");
  if(g)g.innerHTML=authed?"":'<div class="ag-gate-brand">Atomic Garage<small>Staff portal</small></div>'+h+'<a href="../" class="ag-back">← Back to customer site</a>';
  if(root)root.innerHTML=authed?h:"";var bkl2=document.getElementById("bk2-rows");if(bkl2&&bkls)bkl2.scrollTop=bkls}

/* ---------- actions ---------- */
function doAct(id,action,extra){if(ST.busy)return;ST.busy=true;ST.err="";var p=extra||{},m=val("bk-msg");if(m)p.message=m;
  rpc("staff_booking_action",{p_id:id,p_action:action,p:p}).then(function(r){
    ST.busy=false;ST.armed=null;
    if(r&&r.ok){say("Saved");return refresh(id)}
    ST.err=(r&&r.message)||"That change was not allowed.";return refresh(id).then(function(){ST.err=(r&&r.message)||"";render()})
  }).catch(function(e){ST.busy=false;ST.armed=null;authErr(e);render()})}
function signOut(){var t=sess&&sess.access_token;saveSess(null);if(t)raw("/auth/v1/logout",{method:"POST",token:t}).catch(function(){});
  ST.me=undefined;ST.list=[];ST.staff=[];ST.events={};ST.open=null;ST.err="";ST.info="";ST.newCode=null;render()}
function submitForm(kind){ST.err="";ST.info="";
  if(kind==="signin"||kind==="signup"){var em=val("bk-email");ST.email=em;var pw=document.getElementById("bk-pass").value;
    if(!/^\S+@\S+\.\S+$/.test(em)){ST.err="Enter a valid email address.";return render()}
    if(pw.length<(kind==="signup"?8:1)){ST.err=kind==="signup"?"Use a password of at least 8 characters.":"Enter your password.";return render()}
    var p=kind==="signin"?authCall("password",{email:em,password:pw}):raw("/auth/v1/signup",{method:"POST",body:{email:em,password:pw}}).then(function(r){
      if(!r.ok)throw new Error((r.json&&(r.json.msg||r.json.message||r.json.error_description))||"Could not create the account");
      if(r.json&&r.json.access_token){saveSess({access_token:r.json.access_token,refresh_token:r.json.refresh_token,expires_at:Math.floor(Date.now()/1000)+(r.json.expires_in||3600)});return}
      ST.authMode="in";ST.info="Account created. If you were sent a confirmation email, confirm it first, then sign in here.";return"pending"});
    p.then(function(x){if(x==="pending"){render();return}ST.me=undefined;render();boot()}).catch(function(e){ST.err=e.message;render()});
  }else if(kind==="redeem"){
    rpc("staff_redeem_invite",{p_code:val("bk-code"),p_name:val("bk-name")}).then(function(r){
      if(r&&r.ok){say("Staff access activated");ST.me=undefined;render();boot()}else{ST.err=(r&&r.message)||"Could not activate.";render()}}).catch(function(e){authErr(e);render()})}}

document.addEventListener("submit",function(e){var f=e.target.closest&&e.target.closest("[data-bkform]");if(!f)return;e.preventDefault();submitForm(f.dataset.bkform)});
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-bk]");if(!b||!($b("#bk")||$b("#bkg")))return;var a=b.dataset.bk;
  if(a==="retry"){ST.err="";render();boot()}
  else if(a==="mode"){ST.authMode=b.dataset.m;ST.err="";ST.info="";render()}
  else if(a==="signout")signOut();
  else if(a==="reload"){ST.err="";refresh(ST.open).then(function(){if(isMgr()&&ST.tab==="team")return Promise.all([loadInvites(),loadSettings(),loadSched()]).then(render)}).catch(function(){})}
  else if(a==="cal-open"){ST.tab="bookings";ST.filter=null;ST.armed=null;ST.open=b.dataset.id;location.hash="#bookings";loadEvents(b.dataset.id).then(render).catch(function(er){authErr(er);render()})}
  else if(a==="gd-import"){var secs=gdParse(document.getElementById("gd-in").value);
    if(!secs.length){say("No sections found. Each section must start with a line like :tag: ALARM");return}
    if(!confirm("Replace the whole guide with "+secs.length+" sections?"))return;
    rpc("staff_import_guide",{p:secs}).then(function(r){if(r&&r.ok){say("Guide imported ("+r.count+" sections)");return gdLoad()}say((r&&r.message)||"Import failed")}).catch(authErr).then(gdRender)}
  else if(a==="app-filter"){ST.af=b.dataset.f;render()}
  else if(a==="app-set"){rpc("staff_set_application",{p_id:b.dataset.id,p_status:val("bk-as-"+b.dataset.id),p_note:val("bk-an-"+b.dataset.id)}).then(function(r){if(r&&r.ok){say("Application updated");return loadApps()}ST.err=(r&&r.message)||"Not saved."}).catch(authErr).then(render)}
  else if(a==="part-save"){var i=b.dataset.id||"new";
    rpc("staff_save_part",{p:{id:b.dataset.id||"",name:val("bk-pn-"+i),price:val("bk-pp-"+i),image_url:val("bk-pi-"+i),description:val("bk-pd-"+i),sort:+val("bk-ps-"+i)||0,active:document.getElementById("bk-pa-"+i).checked}}).then(function(r){return partsDone(r,"Part saved")}).catch(authErr).then(render)}
  else if(a==="part-del"){if(!confirm("Remove this part from the website?"))return;rpc("staff_delete_part",{p_id:b.dataset.id}).then(function(r){return partsDone(r,"Part removed")}).catch(authErr).then(render)}
  else if(a==="order-set"){rpc("staff_set_part_order",{p_id:b.dataset.id,p_status:val("bk-os-"+b.dataset.id)}).then(function(r){return partsDone(r,"Order updated")}).catch(authErr).then(render)}
  else if(a==="tab"){ST.tab=b.dataset.t;ST.err="";ST.newCode=null;render();if(ST.tab==="apps")loadApps().then(render).catch(function(er){authErr(er);render()});if(ST.tab==="parts")loadParts().then(render).catch(function(er){authErr(er);render()});if(ST.tab==="team")Promise.all([loadStaff(),loadInvites(),loadSettings(),loadSched()]).then(render).catch(function(er){authErr(er);render()})}
  else if(a==="filter"){pgReset("bookings");ST.filter=b.dataset.f;ST.open=null;ST.armed=null;render()}
  else if(a==="toggle"){var id=b.dataset.id;ST.armed=null;if(ST.open===id){ST.open=null;render()}else{ST.open=id;render();loadEvents(id).then(render).catch(function(er){authErr(er);render()})}}
  else if(a==="arm"){ST.armed=b.dataset.key;render();var k=ST.armed;setTimeout(function(){if(ST.armed===k){ST.armed=null;render()}},5000)}
  else if(a==="act"){var act=b.dataset.act,bid=ST.open,x={};if(!bid)return;
    if(act==="assign")x.mechanic_id=val("bk-mech")||null;
    if(act==="set_status")x.status=b.dataset.status;
    if(act==="note"){x.message=val("bk-note");if(!x.message){ST.err="Write a note first.";return render()}}
    doAct(bid,act,x)}
  else if(a==="member"){var u=b.dataset.uid;rpc("staff_update_member",{p_user:u,p_role:val("bk-r-"+u),p_active:val("bk-a-"+u)==="1"}).then(function(r){if(r&&r.ok){say("Saved");return loadStaff()}ST.err=(r&&r.message)||"Not saved.";}).catch(authErr).then(render)}
  else if(a==="invite"){rpc("staff_create_invite",{p_role:val("bk-inv-role"),p_label:val("bk-inv-label")}).then(function(r){if(r&&r.ok){ST.newCode=r.code;return loadInvites()}ST.err=(r&&r.message)||"Could not create the code."}).catch(authErr).then(render)}
  else if(a==="sched"){var hrs=[0,1,2,3,4,5,6].map(function(n){return{weekday:n,is_open:document.getElementById("bk-o-"+n).checked,open_time:val("bk-ot-"+n)||"10:00",close_time:val("bk-ct-"+n)||"18:00"}});
    rpc("staff_save_schedule",{p:{slot_minutes:+val("bk-sl"),capacity:+val("bk-cap"),timezone:val("bk-tz")||"UTC",min_notice_hours:+val("bk-mn"),max_days_ahead:+val("bk-md"),hours:hrs,default_duration_minutes:+val("bk-dd")||20,service_durations:Object.keys(SVC).reduce(function(o,k){var v=+val("bk-sd-"+k);if(v)o[k]=v;return o},{})}}).then(function(r){return schedDone(r,"Calendar saved")}).catch(authErr).then(render)}
  else if(a==="block"){rpc("staff_block_day",{p_day:val("bk-bd-day")||null,p_reason:val("bk-bd-why")}).then(function(r){return schedDone(r,"Day blocked")}).catch(authErr).then(render)}
  else if(a==="unblock"){rpc("staff_unblock_day",{p_id:b.dataset.id}).then(function(r){return schedDone(r,"Day reopened")}).catch(authErr).then(render)}
  else if(a==="revoke"){rpc("staff_revoke_invite",{p_id:b.dataset.id}).then(loadInvites).catch(authErr).then(render)}
  else if(a==="copycode"){var t=ST.newCode||"";(navigator.clipboard?navigator.clipboard.writeText(t):Promise.reject()).then(function(){say("Copied")},function(){say("Select the code and copy it")})}
  else if(a==="settings"){var body={location_text:val("bk-s-loc")||null,hours_text:val("bk-s-hours")||null,contact_text:val("bk-s-contact")||null,map_url:val("bk-s-map")||null,discord_url:val("bk-s-discord")||null,service_prices:collectPrices(),updated_at:new Date().toISOString()};
    if((body.map_url&&!/^https:\/\//.test(body.map_url))||(body.discord_url&&!/^https:\/\//.test(body.discord_url))){ST.err="Links must start with https://";return render()}
    api("site_settings?id=eq.1",{method:"PATCH",body:body,prefer:"return=representation"}).then(function(r){if(r&&r.length===1){ST.settings=r[0];ST.err="";say("Public details saved")}else ST.err="Not saved. Only managers can change these."}).catch(authErr).then(render)}
});

/* ---------- hook into the existing portal router without touching it ---------- */
/* ---------- mechanical guide ---------- */
function gdParse(t){var secs=[],cur=null,blk=null,H=/^(tools required|disassembly|installation\s*\/\s*replacement|attention)$/i;
  String(t).split(/\r?\n/).forEach(function(raw){var l=raw.replace(/\u00a0/g," ").trim();
    if(!l||l==="."||l==="OP"||/^\[[^\]]+\]\s/.test(l)||/^[\u2014\u2013-]\s*\d{1,2}\/\d{1,2}\/\d{4}/.test(l))return;
    var m=l.match(/^:[a-z0-9_]+:\s*(.+)$/i);
    if(m){cur={title:m[1].trim().replace(/&I NSTALLATION/,"& INSTALLATION"),body:[]};secs.push(cur);blk=null;return}
    if(!cur)return;
    if(H.test(l)){blk={h:l,lines:[]};cur.body.push(blk);return}
    if(!blk){blk={h:"",lines:[]};cur.body.push(blk)}
    blk.lines.push(l)});
  return secs}
function gdLines(b){var o="",ul=false,tools=/tools/i.test(b.h);
  b.lines.forEach(function(l){var it=tools||(l.length<=70&&!/[.!?:]$/.test(l));
    if(it&&!ul){o+="<ul>";ul=true}if(!it&&ul){o+="</ul>";ul=false}
    o+=it?"<li>"+esc(l)+"</li>":"<p>"+esc(l)+"</p>"});
  return o+(ul?"</ul>":"")}
function gdLoad(){return api("guide_sections?select=id,sort,title,body&order=sort.asc").then(function(r){ST.guide=r||[]}).catch(function(e){if(e&&e.message==="auth")throw e;ST.guide=[]})}
function gdRender(){var d=document.getElementById("gd");if(!d)return;var g=ST.guide,h='<div class="card">'+sec("\u25A4","Mechanical guide","Removal, replacement and installation procedures")+
    '<input id="gd-q" type="search" placeholder="Search the guide (for example: brakes, torque, airbag)" aria-label="Search the guide"></div>';
  if(!g)h+='<div class="skel sp"></div>';
  else if(!g.length)h+='<div class="card sp"><p class="note">The guide has not been added yet.'+(isMgr()?" Use the import box below.":" Ask a manager to add it.")+'</p></div>';
  else h+=g.map(function(s){return'<details class="card sp gd-s"><summary><strong>'+esc(s.title)+'</strong></summary>'+(s.body||[]).map(function(b){return(b.h?'<h4>'+esc(b.h)+'</h4>':"")+gdLines(b)}).join("")+'</details>'}).join("");
  if(isMgr())h+='<details class="card sp"><summary><strong>Import or replace the guide (managers)</strong></summary><p class="note">Paste the full guide text. Every section must start with a heading line such as <em>:tag: ALARM</em>. This replaces the current guide.</p><textarea id="gd-in" rows="8" aria-label="Guide text"></textarea><div class="sp"><button data-bk="gd-import">Import guide</button></div></details>';
  d.innerHTML=h}
document.addEventListener("input",function(e){if(e.target.id!=="gd-q")return;var q=e.target.value.trim().toLowerCase();
  document.querySelectorAll("#gd .gd-s").forEach(function(x){var hit=!q||x.textContent.toLowerCase().indexOf(q)>-1;x.hidden=!hit;x.open=!!q&&hit})});
V.guide=function(){setTimeout(function(){gdRender();if(!ST.guide&&sess&&ST.me&&ST.me.active)gdLoad().then(gdRender).catch(function(er){authErr(er);gdRender()})},0);return'<div id="gd"></div>'};
/* the guide lives under Handbook */
var hb0=V.handbook;
/* the legacy imported guide only shows to managers, or to anyone once a guide has actually been imported */
function hbLegacy(){var d=document.getElementById("hb-legacy");if(d)d.hidden=!(isMgr()||(ST.guide&&ST.guide.length))}
V.handbook=function(){setTimeout(function(){gdRender();hbLegacy();if(!ST.guide&&sess&&ST.me&&ST.me.active)gdLoad().then(function(){gdRender();hbLegacy()}).catch(function(er){authErr(er);gdRender();hbLegacy()})},0);return window.AGHB?window.AGHB.view():(hb0?hb0():"")+'<div id="gd" class="sp"></div>'};
/* ---------- applications (managers) ---------- */
var RL={mechanic_apprentice:"Mechanic Apprentice",mechanic:"Mechanic",human_resources:"Human Resources",bodywork_paint:"Bodywork and paint",tow_driver:"Tow driver",apprentice:"Apprentice",other:"Something else"};
function loadApps(){return apiAll("applications?select="+RC_COLS+"&order=created_at.desc,id.desc").then(function(r){ST.apps=r||[];ST.appsMissing=false}).catch(function(e){if(e&&e.message==="auth")throw e;ST.appsMissing=true})}
function appsHtml(){return'<div class="card sp">'+sec("\u2605","Recruitment has moved","Applications now have their own section")+'<p class="note">Review applications, add private notes and open or close roles in the Recruitment section.</p><a class="btn" href="#recruitment">Open Recruitment</a></div>'}
/* ---------- recruitment management (managers only; enforced by RLS in the database) ---------- */
var RS={new:"Pending",reviewing:"Under Review",interview:"Interview",accepted:"Accepted",rejected:"Rejected"};
var IS={invited:"Invited",confirmed:"Confirmed",reschedule_requested:"Asked for another time",completed:"Completed",cancelled:"Cancelled",no_show:"No show"};
var IV_ACTIVE=["invited","confirmed","reschedule_requested"];
var RC_ROLES=["mechanic_apprentice","mechanic","human_resources"];
var RC_COLS="id,reference,character_name,contact,role,experience,motivation,availability,status,manager_note,created_at,answers,details,updated_at,reviewer_id,recommendation,recommended_by,recommended_at,decided_by,decided_at";
var VAC_COLS="role,is_open,is_public,title,tagline,responsibilities,requirements,sort,updated_at";
var IV_COLS="id,application_id,interviewer_id,scheduled_at,ends_at,duration_minutes,location,prep_notes,status,requested_alt_at,applicant_message,outcome_notes,recommendation";
var RC={apps:[],roles:{},events:{},ivs:[],staff:[],stats:null,open:null,edit:null,role:"all",status:"all",rev:"all",from:"",to:"",q:"",token:{},err:"",loaded:false,busy:false};
function rcLoad(){return Promise.all([
  apiAll("applications?select="+RC_COLS+"&order=created_at.desc,id.desc").then(function(r){RC.apps=r||[]}),
  api("recruitment_roles?select="+VAC_COLS+"&order=sort.asc,role.asc").then(function(r){RC.roles={};(r||[]).forEach(function(x){RC.roles[x.role]=x})}),
  api("interviews?select="+IV_COLS+"&order=scheduled_at.desc&limit=500").then(function(r){RC.ivs=r||[]}),
  rpc("recruitment_stats").then(function(r){RC.stats=(r&&r.ok)?r:null}).catch(function(e){if(e&&e.message==="auth")throw e;RC.stats=null}),
  rpc("recruitment_staff").then(function(r){RC.staff=Array.isArray(r)?r:[]}).catch(function(e){if(e&&e.message==="auth")throw e;RC.staff=[]})
]).then(function(){RC.loaded=true;RC.err=""})}
function rcEvents(id){return api("application_events?select=id,action,actor_name,from_status,to_status,message,internal,at&application_id=eq."+encodeURIComponent(id)+"&order=at.asc,id.asc").then(function(r){RC.events[id]=r||[]})}
function rcFail(e){if(e&&e.message==="auth"){authErr(e);render();return}RC.err=(e&&e.message)||"Something went wrong."}
function rcDay(d){var x=new Date(d);return x.getFullYear()+"-"+("0"+(x.getMonth()+1)).slice(-2)+"-"+("0"+x.getDate()).slice(-2)}
function rcRev(id){if(!id)return"";var s=RC.staff.filter(function(x){return x.user_id===id})[0];return s?s.display_name:(ST.me&&ST.me.user_id===id?ST.me.display_name:"a colleague")}
function rcMatches(a,skipStatus){
  if(RC.role!=="all"&&a.role!==RC.role)return false;
  if(!skipStatus&&RC.status!=="all"&&a.status!==RC.status)return false;
  if(RC.rev==="none"){if(a.reviewer_id)return false}
  else if(RC.rev==="me"){if(!ST.me||a.reviewer_id!==ST.me.user_id)return false}
  else if(RC.rev!=="all"&&a.reviewer_id!==RC.rev)return false;
  if(RC.from||RC.to){var k=rcDay(a.created_at);if(RC.from&&k<RC.from)return false;if(RC.to&&k>RC.to)return false}
  var q=RC.q.trim().toLowerCase();
  return !q||(a.character_name+" "+a.reference).toLowerCase().indexOf(q)>=0}
function rcIvOf(id){return RC.ivs.filter(function(i){return i.application_id===id})}
function rcActiveIv(id){return rcIvOf(id).filter(function(i){return IV_ACTIVE.indexOf(i.status)>=0})[0]}
/* ----- summary cards ----- */
function rcCards(){
  var c={new:0,reviewing:0,interview:0,accepted:0,rejected:0};RC.apps.forEach(function(a){if(c[a.status]!=null)c[a.status]++});
  var s=RC.stats||{},now=Date.now();
  var up=RC.ivs.filter(function(i){return IV_ACTIVE.indexOf(i.status)>=0&&new Date(i.scheduled_at)>=now}),
      wait=up.filter(function(i){return i.status!=="confirmed"}),conf=up.filter(function(i){return i.status==="confirmed"});
  var tot=s.total!=null?s.total:RC.apps.length;
  function stat(k,l,n,sub){return'<button type="button" class="rc-card'+(RC.status===k?" on":"")+'" data-rc="filter" data-f="'+k+'" aria-pressed="'+(RC.status===k)+'"><span>'+l+'</span><b>'+n+'</b>'+(sub?'<small>'+sub+'</small>':"")+'</button>'}
  function info(l,n,sub){return'<div class="rc-card info"><span>'+l+'</span><b>'+n+'</b>'+(sub?'<small>'+sub+'</small>':"")+'</div>'}
  var unas=RC.apps.filter(function(a){return !a.reviewer_id&&a.status!=="accepted"&&a.status!=="rejected"}).length;
  return'<div class="rc-cards">'+stat("all","All applications",tot)+stat("new",RS.new,s.pending!=null?s.pending:c.new,unas?unas+" without a reviewer":"")+stat("reviewing",RS.reviewing,s.reviewing!=null?s.reviewing:c.reviewing)+
    stat("interview",RS.interview,s.interview!=null?s.interview:c.interview)+stat("accepted",RS.accepted,s.accepted!=null?s.accepted:c.accepted)+stat("rejected",RS.rejected,s.rejected!=null?s.rejected:c.rejected)+
    info("Upcoming interviews",s.interviews_scheduled!=null?s.interviews_scheduled:up.length,"times are shown in your local time")+
    info("Awaiting applicant reply",s.interviews_awaiting_reply!=null?s.interviews_awaiting_reply:wait.length)+info("Confirmed",s.interviews_confirmed!=null?s.interviews_confirmed:conf.length)+'</div>'}
/* ----- vacancies ----- */
function rcLines(v){return(v&&v.length)?v.join("\n"):""}
function rcVacForm(k){var r=RC.roles[k]||{};
  return'<div class="rc-vac-form"><p class="note">Leave a field empty to use the standard wording on the Careers page. One responsibility or requirement per line (up to 8 lines, 120 characters each).</p>'+
  '<label for="rc-vt-'+k+'">Title (2 to 60 characters)</label><input id="rc-vt-'+k+'" maxlength="60" value="'+esc(r.title||"")+'" placeholder="'+esc(RL[k])+'">'+
  '<label for="rc-vg-'+k+'">Short description (up to 160 characters)</label><input id="rc-vg-'+k+'" maxlength="160" value="'+esc(r.tagline||"")+'">'+
  '<label for="rc-vr-'+k+'">Responsibilities</label><textarea id="rc-vr-'+k+'" rows="5">'+esc(rcLines(r.responsibilities))+'</textarea>'+
  '<label for="rc-vq-'+k+'">Requirements</label><textarea id="rc-vq-'+k+'" rows="5">'+esc(rcLines(r.requirements))+'</textarea>'+
  '<label class="rc-chk"><input type="checkbox" id="rc-vp-'+k+'"'+(r.is_public===false?"":" checked")+'> Show this vacancy on the Careers page</label>'+
  '<div class="sp"><button data-rc="vsave" data-role="'+k+'"'+(RC.busy?" disabled":"")+'>Save vacancy</button> <button class="alt" data-rc="vcancel">Cancel</button></div></div>'}
function rcPositions(){var mgr=isMgr();
  return'<div class="card sp">'+sec("⚙","Vacancies","Open or close recruitment, edit the Careers page text and choose which vacancies are visible.")+
  '<div class="rc-pos-g">'+RC_ROLES.map(function(k){var r=RC.roles[k],open=!r||r.is_open,pub=!r||r.is_public!==false,tot=RC.apps.filter(function(a){return a.role===k}).length,pend=RC.apps.filter(function(a){return a.role===k&&a.status==="new"}).length,ed=RC.edit===k;
    return'<div class="rc-pos'+(ed?" wide":"")+'"><div class="rc-pos-t"><div><b>'+esc((r&&r.title)||RL[k])+'</b> <span class="rc-st '+(open?"open":"closed")+'">'+(open?"Open":"Closed")+'</span> <span class="rc-st '+(pub?"open":"closed")+'">'+(pub?"Visible":"Hidden")+'</span><small>'+pend+' pending · '+tot+' total</small></div>'+
      (mgr?'<div class="rc-pos-b"><button class="'+(open?"alt ":"")+'sm" data-rc="toggle" data-role="'+k+'" data-open="'+(open?"0":"1")+'"'+(RC.busy?" disabled":"")+'>'+(open?"Close recruitment":"Open recruitment")+'</button>'+
      '<button class="alt sm" data-rc="vpub" data-role="'+k+'" data-pub="'+(pub?"0":"1")+'"'+(RC.busy?" disabled":"")+'>'+(pub?"Hide from site":"Show on site")+'</button>'+
      '<button class="alt sm" data-rc="vedit" data-role="'+k+'">'+(ed?"Close editor":"Edit vacancy")+'</button></div>':"")+'</div>'+(mgr&&ed?rcVacForm(k):"")+'</div>'}).join("")+'</div>'+
  (mgr?'<p class="note">A hidden vacancy disappears from the Careers page and cannot be applied for, even if recruitment is open.</p>':'<p class="note">Only managers can change vacancies.</p>')+'</div>'}
function rcVacSave(k,pubOnly,pub){var r=RC.roles[k]||{},p={role:k};
  if(pubOnly){p.title=r.title||null;p.tagline=r.tagline||null;p.responsibilities=r.responsibilities||null;p.requirements=r.requirements||null;p.is_public=pub}
  else{
    function lines(id,l){var a=(document.getElementById(id).value||"").split(/\r?\n/).map(function(x){return x.trim()}).filter(Boolean);
      if(a.length>8)throw new Error(l+": up to 8 lines.");if(a.some(function(x){return x.length>120}))throw new Error(l+": each line can be 120 characters at most.");return a.length?a:null}
    var t=val("rc-vt-"+k),g=val("rc-vg-"+k);
    if(t&&(t.length<2||t.length>60))throw new Error("The title must be 2 to 60 characters.");
    if(g.length>160)throw new Error("The short description can be 160 characters at most.");
    p.title=t||null;p.tagline=g||null;p.responsibilities=lines("rc-vr-"+k,"Responsibilities");p.requirements=lines("rc-vq-"+k,"Requirements");p.is_public=document.getElementById("rc-vp-"+k).checked}
  return p}
/* ----- application detail ----- */
function rcQa(a){return(a.answers&&a.answers.length)?a.answers:[{q:"Experience",a:a.experience},{q:"Why join",a:a.motivation}]}
function rcEv(e){var w=e.actor_name?" by "+esc(e.actor_name):"";
  if(e.action==="submitted")return"Application submitted";
  if(e.action==="status_changed")return"Status changed"+(e.from_status?" from "+esc(RS[e.from_status]||e.from_status):"")+" to <b>"+esc(RS[e.to_status]||e.to_status)+"</b>"+w;
  if(e.action==="note")return"Private note"+w;
  if(e.action==="token_reset")return"New tracking code issued"+w;
  if(e.action==="reviewer_assigned")return esc(e.message||"Reviewer changed")+w;
  if(e.action==="recommendation")return esc(e.message||"Recommendation recorded")+w;
  if(e.action==="onboarding")return"Onboarding updated"+w;
  return esc(e.action)}
function rcIvHtml(a){var l=rcIvOf(a.id);
  if(!l.length)return'<p class="note">No interview yet. Interviews are scheduled from the Calendar.</p>';
  return l.map(function(i){return'<div class="rc-iv"><div><b>'+esc(ft(i.scheduled_at))+'</b> · '+esc(i.duration_minutes)+' min · <span class="rc-st '+(i.status==="confirmed"||i.status==="completed"?"open":IV_ACTIVE.indexOf(i.status)>=0?"":"closed")+'">'+esc(IS[i.status]||i.status)+'</span>'+
    '<small>Interviewer: '+esc(rcRev(i.interviewer_id)||"—")+(i.location?" · "+esc(i.location):"")+'</small>'+
    (i.status==="reschedule_requested"?'<small>Applicant asked for another time'+(i.requested_alt_at?": <b>"+esc(ft(i.requested_alt_at))+"</b>":"")+(i.applicant_message?" – “"+esc(i.applicant_message)+"”":"")+'</small>':"")+
    (i.recommendation?'<small>Recommendation: <b>'+esc(i.recommendation==="accept"?"Accept":"Reject")+'</b></small>':"")+'</div></div>'}).join("")}
function rcDetail(a){
  var i=esc(a.id),d=a.details||{},ev=RC.events[a.id],mgr=isMgr(),final=a.status==="accepted"||a.status==="rejected";
  function row(k,v){return v?'<dt>'+k+'</dt><dd>'+esc(v)+'</dd>':""}
  var h='<div class="rc-detail"><dl class="bk-dl">'+row("Character",a.character_name)+row("Age",d.age)+row("Contact",a.contact)+row("Discord",d.discord)+row("Time zone",d.timezone)+row("Availability",a.availability)+row("Submitted",ft(a.created_at))+row("Last update",ft(a.updated_at))+row("Reviewer",rcRev(a.reviewer_id))+
    (a.recommendation?row("Recommendation",(a.recommendation==="accept"?"Accept":"Reject")+(a.recommended_by?" (by "+rcRev(a.recommended_by)+")":"")):"")+(final&&a.decided_by?row("Decided by",rcRev(a.decided_by)+(a.decided_at?", "+ft(a.decided_at):"")):"")+'</dl>';
  h+='<h3 class="hd bk-h3">Answers</h3>'+rcQa(a).map(function(x){return'<div class="rc-qa"><b>'+esc(x.q)+'</b><p>'+esc(x.a)+'</p></div>'}).join("");
  h+='<h3 class="hd bk-h3">Reviewer</h3><div class="bk-inline"><select id="rc-rv-'+i+'" aria-label="Reviewer"><option value="">Unassigned</option>'+RC.staff.map(function(s){return'<option value="'+esc(s.user_id)+'"'+(s.user_id===a.reviewer_id?" selected":"")+'>'+esc(s.display_name)+' ('+(s.role==="hr"?"HR":"Manager")+')</option>'}).join("")+'</select>'+
    '<button data-rc="assign" data-id="'+i+'"'+(RC.busy?" disabled":"")+'>Assign</button>'+(ST.me&&a.reviewer_id!==ST.me.user_id?'<button class="alt" data-rc="assign-me" data-id="'+i+'"'+(RC.busy?" disabled":"")+'>Assign to me</button>':"")+'</div>';
  h+='<h3 class="hd bk-h3">Interview</h3>'+rcIvHtml(a);
  var lock=!mgr&&final;
  h+='<h3 class="hd bk-h3">Status</h3><div class="bk-inline"><select id="rc-st-'+i+'" aria-label="Application status"'+(lock?" disabled":"")+'>'+Object.keys(RS).map(function(k){var off=!mgr&&(k==="accepted"||k==="rejected")&&k!==a.status;return'<option value="'+k+'"'+(k===a.status?" selected":"")+(off?" disabled":"")+'>'+RS[k]+(off?" (managers only)":"")+'</option>'}).join("")+'</select><button data-rc="status" data-id="'+i+'"'+(lock?" disabled":"")+'>Update status</button></div>'+
    '<p class="note">Applicants see status changes on their tracking page.'+(mgr?"":" Only managers can accept or reject an applicant; record a recommendation after an interview instead.")+'</p>';
  h+='<h3 class="hd bk-h3">Private notes</h3><p class="note">Only managers and HR can see these notes. Applicants never see them.</p>';
  var notes=(ev||[]).filter(function(e){return e.action==="note"});
  h+=notes.length?notes.map(function(e){return'<div class="rc-note"><p>'+esc(e.message)+'</p><small>'+esc(e.actor_name||"Staff")+" · "+esc(ft(e.at))+'</small></div>'}).join(""):(ev?'<p class="note">No notes yet.</p>':"");
  h+='<textarea id="rc-nt-'+i+'" maxlength="1000" rows="3" placeholder="Add a private note" aria-label="Private note"></textarea><div class="sp"><button class="sm" data-rc="note" data-id="'+i+'">Add note</button></div>';
  h+='<h3 class="hd bk-h3">History</h3>'+(ev?'<ol class="bk-tl">'+ev.map(function(e){return'<li>'+rcEv(e)+'<small>'+esc(ft(e.at))+'</small></li>'}).join("")+'</ol>':'<p class="note">Loading history…</p>');
  if(mgr)h+='<h3 class="hd bk-h3">Tracking code</h3><p class="note">Access codes are stored hashed and cannot be viewed. If an applicant lost theirs, or applied before tracking existed, issue a new one and pass it on in character. The old code stops working.</p>'+
    (RC.token[a.id]?'<p>New code for <b>'+esc(a.reference)+'</b> (shown once):</p><code class="bk-code">'+esc(RC.token[a.id])+'</code><div class="sp"><button class="alt sm" data-rc="copy" data-id="'+i+'">Copy code</button></div>':
     '<button class="alt sm" data-rc="token" data-id="'+i+'">Issue new tracking code</button>');
  return h+'</div>'}
function rcListHtml(){
  var l=RC.apps.filter(function(a){return rcMatches(a)}),total=l.length;
  if(!l.length)return'<div class="empty">'+(RC.apps.length?"No applications match these filters.":"No applications yet. They appear here as soon as someone applies.")+'</div>';
  var openA=RC.open?RC.apps.filter(function(a){return a.id===RC.open})[0]:null;
  var tbl='<div class="tw"><table class="ds-dt"><thead><tr><th>Applicant</th><th>Role</th><th>Status</th><th>Applied</th><th>Reviewer</th><th>Interview</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+pgSlice("apps",l).map(function(a){var o=RC.open===a.id,iv=rcActiveIv(a.id);
    return'<tr class="'+(o?"s-review":"")+'"><td data-label="Applicant"><b>'+esc(a.character_name)+'</b><small>'+esc(a.reference)+'</small></td><td data-label="Role">'+esc((RC.roles[a.role]&&RC.roles[a.role].title)||RL[a.role]||a.role)+'</td><td data-label="Status"><span class="rc-b s-'+esc(a.status)+'">'+esc(RS[a.status]||a.status)+'</span></td><td data-label="Applied">'+esc(new Date(a.created_at).toLocaleDateString())+'</td><td data-label="Reviewer">'+(a.reviewer_id?esc(rcRev(a.reviewer_id)):"None")+'</td><td data-label="Interview">'+(iv?esc(ft(iv.scheduled_at)):"—")+'</td><td class="ds-act"><button type="button" class="alt sm rc-head" data-rc="open" data-id="'+esc(a.id)+'" aria-expanded="'+o+'">'+(o?"Close":"Review")+'</button></td></tr>'}).join("")+'</tbody></table></div>';
  return pgBar("apps",total,"applications")+tbl+(total>25?pgBar("apps",total,"applications").replace(/pgs-apps/g,"pgs-apps-b"):"")+(openA?'<div class="ds-scrim" data-scrim="rc"></div><aside class="card ds-drawer rc-drawer" role="dialog" aria-label="Application from '+esc(openA.character_name)+'"><div class="bk-btns" style="justify-content:space-between"><h3 class="hd bk-h3" style="margin:0">'+esc(openA.character_name)+'</h3><button type="button" class="alt sm" data-rc="open" data-id="'+esc(openA.id)+'">Close</button></div><div class="rc-app open">'+rcDetail(openA)+'</div></aside>':"")}
document.addEventListener("click",function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute("data-scrim")==="rc"){var b=document.querySelector(".rc-drawer [data-rc=open]");if(b)b.click()}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){var b=document.querySelector(".rc-drawer [data-rc=open]");if(b)b.click()}});
function rcHtml(){
  if(!isRec())return'<div class="card">'+sec("★","Recruitment","Managers and HR only")+'<p class="note">Recruitment is available to managers and HR staff only.</p></div>';
  if(!RC.loaded&&!RC.err)return'<div class="sk" style="height:200px"></div><div class="sk sp" style="height:260px"></div>';
  var cnt={};RC.apps.forEach(function(a){if(rcMatches(a,true))cnt[a.status]=(cnt[a.status]||0)+1});
  var all=RC.apps.filter(function(a){return rcMatches(a,true)}).length;
  var h=(RC.err?'<div class="bk-note bad" role="alert">'+esc(RC.err)+'</div>':"");
  if(!isMgr())h+='<div class="bk-note">Signed in as HR: you can review applications, assign reviewers, add notes, schedule interviews and recommend. Final hiring decisions, vacancies and tracking codes are managers only.</div>';
  h+=rcCards()+rcPositions();
  h+='<div class="card sp">'+sec("★","Applications","Filter by role, reviewer, date and status, then open an application to review it")+
    '<div class="rc-filters"><select id="rc-role" aria-label="Filter by role"><option value="all">All roles</option>'+RC_ROLES.map(function(k){return'<option value="'+k+'"'+(RC.role===k?" selected":"")+'>'+esc(RL[k])+'</option>'}).join("")+'</select>'+
    '<select id="rc-rev" aria-label="Filter by reviewer"><option value="all">All reviewers</option><option value="none"'+(RC.rev==="none"?" selected":"")+'>Unassigned</option><option value="me"'+(RC.rev==="me"?" selected":"")+'>Assigned to me</option>'+
      RC.staff.filter(function(s){return !ST.me||s.user_id!==ST.me.user_id}).map(function(s){return'<option value="'+esc(s.user_id)+'"'+(RC.rev===s.user_id?" selected":"")+'>'+esc(s.display_name)+'</option>'}).join("")+'</select>'+
    '<input id="rc-q" type="search" maxlength="60" placeholder="Search name or reference" aria-label="Search applications" value="'+esc(RC.q)+'"><button class="alt sm" data-rc="refresh">Refresh</button></div>'+
    '<div class="rc-filters rc-dates"><label for="rc-from">Applied from</label><input id="rc-from" type="date" value="'+esc(RC.from)+'"><label for="rc-to">to</label><input id="rc-to" type="date" value="'+esc(RC.to)+'">'+
      '<button class="alt sm" data-rc="range" data-d="7">Last 7 days</button><button class="alt sm" data-rc="range" data-d="30">Last 30 days</button><button class="alt sm" data-rc="range" data-d="0">Clear dates</button></div>'+
    '<div class="bk-chips" role="group" aria-label="Filter by status"><button type="button" class="sm '+(RC.status==="all"?"":"alt")+'" data-rc="filter" data-f="all" aria-pressed="'+(RC.status==="all")+'">All <b>'+all+'</b></button>'+
    Object.keys(RS).map(function(k){return'<button type="button" class="sm '+(RC.status===k?"":"alt")+'" data-rc="filter" data-f="'+k+'" aria-pressed="'+(RC.status===k)+'">'+RS[k]+' <b>'+(cnt[k]||0)+'</b></button>'}).join("")+'</div>'+
    '<div class="rc-list" id="rc-list">'+rcListHtml()+'</div></div>';
  return h}
function rcRender(){var d=$b("#rc");if(!d)return;
  var t=RC.open&&document.getElementById("rc-nt-"+RC.open),draft=t?t.value:"",keep=RC.open;
  var ae=document.activeElement,fid=ae&&ae.id&&/^rc-(q|vt|vg|vr|vq)/.test(ae.id)?ae.id:null,fv=fid?ae.value:null,sel=fid&&ae.selectionStart;
  /* keep unsaved vacancy edits while the page re-renders */
  var vk=RC.edit,vv=null;if(vk&&document.getElementById("rc-vt-"+vk))vv=["vt","vg","vr","vq"].map(function(p){return document.getElementById("rc-"+p+"-"+vk).value}).concat([document.getElementById("rc-vp-"+vk).checked]);
  d.innerHTML=rcHtml();
  if(vv&&document.getElementById("rc-vt-"+vk)){["vt","vg","vr","vq"].forEach(function(p,n){document.getElementById("rc-"+p+"-"+vk).value=vv[n]});document.getElementById("rc-vp-"+vk).checked=vv[4]}
  if(keep&&draft){var n=document.getElementById("rc-nt-"+keep);if(n)n.value=draft}
  if(fid&&fv!=null){var f=document.getElementById(fid);if(f){f.value=fv;f.focus();try{f.setSelectionRange(sel,sel)}catch(e){}}}}
function rcKick(){
  var l=document.querySelector('nav a[data-v="recruitment"]');if(l)l.hidden=!isRec();
  if(!$b("#rc"))return;
  if(!(sess&&ST.me&&ST.me.active&&isRec())){rcRender();return}
  var ev=function(){if(RC.open&&!RC.events[RC.open])rcEvents(RC.open).catch(rcFail).then(rcRender)};
  if(!RC.loaded&&!RC.busy){RC.busy=true;rcRender();rcLoad().catch(rcFail).then(function(){RC.busy=false;rcRender();ev()})}else{rcRender();ev()}}
function rcDo(p,okMsg,after){
  if(RC.busy)return;RC.busy=true;RC.err="";
  p.then(function(r){
    if(r&&r.ok===false)throw new Error(r.message||"That change was not allowed.");
    if(okMsg)say(okMsg);return after&&after(r)}).catch(rcFail).then(function(){RC.busy=false;rcRender()})}
V.recruitment=function(){setTimeout(function(){if(sess&&ST.me===undefined)boot();rcKick()},0);return'<div id="rc"></div>'};
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-rc]");if(!b||!$b("#rc"))return;
  var a=b.dataset.rc,id=b.dataset.id;
  if(a==="open"){RC.open=RC.open===id?null:id;rcRender();if(RC.open&&!RC.events[id])rcEvents(id).catch(rcFail).then(rcRender)}
  else if(a==="filter"){RC.status=b.dataset.f;rcRender()}
  else if(a==="refresh"){RC.loaded=false;RC.events={};RC.err="";rcKick()}
  else if(a==="range"){var n=+b.dataset.d;if(!n){RC.from="";RC.to=""}else{var t=new Date(),f=new Date();f.setDate(t.getDate()-(n-1));RC.from=rcDay(f);RC.to=rcDay(t)}rcRender()}
  else if(a==="toggle"){var open=b.dataset.open==="1";
    rcDo(rpc("staff_set_recruitment",{p_role:b.dataset.role,p_open:open}),RL[b.dataset.role]+" recruitment "+(open?"opened":"closed"),rcLoad)}
  else if(a==="vedit"){RC.edit=RC.edit===b.dataset.role?null:b.dataset.role;rcRender()}
  else if(a==="vcancel"){RC.edit=null;rcRender()}
  else if(a==="vpub"){var pub=b.dataset.pub==="1";
    rcDo(rpc("staff_save_vacancy",{p:rcVacSave(b.dataset.role,true,pub)}),RL[b.dataset.role]+" "+(pub?"is now shown on the Careers page":"is now hidden from the Careers page"),rcLoad)}
  else if(a==="vsave"){var p;try{p=rcVacSave(b.dataset.role,false)}catch(er){RC.err=er.message;rcRender();return}
    rcDo(rpc("staff_save_vacancy",{p:p}),"Vacancy saved",function(){RC.edit=null;return rcLoad()})}
  else if(a==="assign"||a==="assign-me"){var rv=a==="assign-me"?(ST.me&&ST.me.user_id):(val("rc-rv-"+id)||null);
    rcDo(rpc("staff_assign_reviewer",{p_id:id,p_reviewer:rv}),rv?"Reviewer assigned":"Reviewer removed",function(){return Promise.all([rcLoad(),rcEvents(id)])})}
  else if(a==="status"){var s=val("rc-st-"+id);
    rcDo(rpc("staff_set_application",{p_id:id,p_status:s,p_note:null}),"Status updated",function(){return Promise.all([rcLoad(),rcEvents(id)])})}
  else if(a==="note"){var n2=val("rc-nt-"+id);if(!n2){RC.err="Write a note first.";rcRender();return}
    rcDo(rpc("staff_add_application_note",{p_id:id,p_note:n2}),"Note added",function(){var t=document.getElementById("rc-nt-"+id);if(t)t.value="";return rcEvents(id)})}
  else if(a==="token"){if(!confirm("Issue a new access code? The applicant's current code will stop working."))return;
    rcDo(rpc("staff_reset_application_token",{p_id:id}),"New code issued",function(r){RC.token[id]=r.token;return rcEvents(id)})}
  else if(a==="copy"){var c=RC.token[id];(navigator.clipboard&&c?navigator.clipboard.writeText(c):Promise.reject()).then(function(){say("Copied")},function(){say("Select the code and copy it manually")})}
});
document.addEventListener("change",function(e){var t=e.target.id;
  if(t==="rc-role"){RC.role=e.target.value;rcRender()}
  else if(t==="rc-rev"){RC.rev=e.target.value;rcRender()}
  else if(t==="rc-from"||t==="rc-to"){if(t==="rc-from")RC.from=e.target.value;else RC.to=e.target.value;
    if(RC.from&&RC.to&&RC.from>RC.to){var x=RC.from;RC.from=RC.to;RC.to=x}rcRender()}});
pgState("apps",function(){var l=document.getElementById("rc-list");if(l)l.innerHTML=rcListHtml()});
document.addEventListener("change",function(e){if(e.target&&/^rc-/.test(e.target.id||""))pgReset("apps")},true);
document.addEventListener("input",function(e){if(e.target.id==="rc-q"){pgReset("apps");RC.q=e.target.value;var l=document.getElementById("rc-list");if(l)l.innerHTML=rcListHtml()}});
/* ---------- staff calendar (bookings + interviews) ---------- */
var CL={pending:"Pending",alternative_proposed:"Time proposed",alternative_accepted:"New time accepted",approved:"Approved",in_progress:"In progress",completed:"Completed",declined:"Declined",cancelled:"Cancelled"};
var DUR=[15,20,30,45,60,90,120];
var CI={ivs:[],applist:[],apps:{},staff:[],loaded:false,busy:false,err:"",edit:null,fin:null,fv:{n:{},e:{},f:{}}};
function calWhen(b){return b.status==="alternative_proposed"?b.proposed_at:(b.scheduled_at||b.preferred_at)}
function calSt(){return ST.cm=ST.cm||{mode:"month",a:Date.now(),sel:null,layer:"all"}}
function ivLoad(){return Promise.all([
  api("interviews?select="+IV_COLS+"&order=scheduled_at.asc&limit=500").then(function(r){CI.ivs=r||[]}),
  apiAll("applications?select=id,reference,character_name,role,status,reviewer_id&order=created_at.desc,id.desc").then(function(r){CI.applist=r||[];CI.apps={};CI.applist.forEach(function(a){CI.apps[a.id]=a})}),
  rpc("recruitment_staff").then(function(r){CI.staff=Array.isArray(r)?r:[]}).catch(function(e){if(e&&e.message==="auth")throw e})
]).then(function(){CI.loaded=true;CI.err=""})}
function ivWho(id){var s=CI.staff.filter(function(x){return x.user_id===id})[0];return s?s.display_name:(ST.me&&ST.me.user_id===id?ST.me.display_name:"")}
/* wall-clock <-> instant conversions in the calendar time zone (bookings use the same zone) */
function tzOff(ms,tz){var o={};new Intl.DateTimeFormat("en-US",{timeZone:tz,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",second:"2-digit"}).formatToParts(new Date(ms)).forEach(function(p){o[p.type]=p.value});
  return(Date.UTC(+o.year,+o.month-1,+o.day,+o.hour,+o.minute,+o.second)-ms)/6e4}
function wallToIso(d,t,tz){var p=(d||"").split("-"),q=(t||"").split(":");if(p.length<3||q.length<2)return null;
  var y=+p[0],mo=+p[1]-1,da=+p[2],h=+q[0],mi=+q[1];if([y,mo,da,h,mi].some(isNaN))return null;
  try{if(tz){var base=Date.UTC(y,mo,da,h,mi),g=base-tzOff(base,tz)*6e4;g=base-tzOff(g,tz)*6e4;return new Date(g).toISOString()}}catch(e){}
  var x=new Date(y,mo,da,h,mi);return isNaN(x)?null:x.toISOString()}
function wallParts(iso,tz){var o={};try{new Intl.DateTimeFormat("en-CA",{timeZone:tz||undefined,hourCycle:"h23",year:"numeric",month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"}).formatToParts(new Date(iso)).forEach(function(p){o[p.type]=p.value});return{d:o.year+"-"+o.month+"-"+o.day,t:o.hour+":"+o.minute}}catch(e){return{d:"",t:""}}}
function tzLabel(){return ST.tz||"your local time"}
function ivTm(t){return new Date(t).toLocaleTimeString([],{hour:"2-digit",minute:"2-digit",timeZone:ST.tz||undefined})}
function ivWhen(t){return new Date(t).toLocaleString([],{weekday:"short",day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:ST.tz||undefined})}
function staffOpts(sel){return CI.staff.map(function(s){return'<option value="'+esc(s.user_id)+'"'+(s.user_id===sel?" selected":"")+'>'+esc(s.display_name)+' ('+(s.role==="hr"?"HR":"Manager")+')</option>'}).join("")}
function durOpts(sel){var l=DUR.slice();if(sel&&l.indexOf(+sel)<0){l.push(+sel);l.sort(function(a,b){return a-b})}return l.map(function(n){return'<option value="'+n+'"'+(n===+sel?" selected":"")+'>'+n+' minutes</option>'}).join("")}
function ivErr(){return CI.err?'<div class="bk-note bad" role="alert">'+esc(CI.err)+'</div>':""}
/* ----- interview card ----- */
function ivCard(i){var a=CI.apps[i.application_id]||{},act=IV_ACTIVE.indexOf(i.status)>=0,past=new Date(i.scheduled_at)<=Date.now(),id=esc(i.id);
  var cls=(i.status==="confirmed"||i.status==="completed")?"open":act?"":"closed";
  var h='<div class="cl-iv i-'+esc(i.status)+'"><div class="cl-iv-h"><div><b>'+esc(a.character_name||"Applicant")+'</b> <small>'+esc(a.reference||"")+" · "+esc(RL[a.role]||a.role||"")+'</small></div><span class="rc-st '+cls+'">'+esc(IS[i.status]||i.status)+'</span></div>'+
    '<div class="cl-iv-b"><div><strong>'+esc(ivWhen(i.scheduled_at))+'</strong> · '+esc(i.duration_minutes)+' min <small>('+esc(tzLabel())+')</small></div>'+
    '<small>Interviewer: '+esc(ivWho(i.interviewer_id)||"—")+(i.location?" · "+esc(i.location):"")+'</small>'+
    (i.status==="reschedule_requested"?'<div class="cl-req">The applicant asked for another time'+(i.requested_alt_at?': <b>'+esc(ivWhen(i.requested_alt_at))+'</b>':"")+(i.applicant_message?' – “'+esc(i.applicant_message)+'”':"")+'</div>':"")+
    (i.prep_notes?'<small>Preparation (staff only): '+esc(i.prep_notes)+'</small>':"")+
    (i.outcome_notes?'<small>Interview notes: '+esc(i.outcome_notes)+'</small>':"")+
    (i.recommendation?'<small>Recommendation: <b>'+(i.recommendation==="accept"?"Accept":"Reject")+'</b></small>':"")+'</div>';
  if(CI.edit===i.id)h+=ivEditForm(i);
  else if(CI.fin&&CI.fin.id===i.id)h+=ivFinForm(i);
  else{h+='<div class="cl-iv-a">';
    if(act){
      if(i.status==="reschedule_requested"&&i.requested_alt_at&&new Date(i.requested_alt_at)>Date.now())h+='<button class="sm" data-ci="usealt" data-id="'+id+'"'+(CI.busy?" disabled":"")+'>Use their time</button>';
      h+='<button class="alt sm" data-ci="edit" data-id="'+id+'">Reschedule or edit</button>'+
        '<button class="alt sm" data-ci="complete" data-id="'+id+'"'+(past?"":' disabled title="Available once the interview has taken place"')+'>Mark completed</button>'+
        '<button class="alt sm" data-ci="noshow" data-id="'+id+'"'+(past?"":' disabled title="Available once the interview time has passed"')+'>No show</button>'+
        '<button class="alt sm" data-ci="cancel" data-id="'+id+'"'+(CI.busy?" disabled":"")+'>Cancel interview</button>'}
    h+='<button class="alt sm" data-ci="app" data-aid="'+esc(i.application_id)+'">Open application</button></div>'}
  return h+'</div>'}
function ivEditForm(i){var v=CI.fv.e;
  return'<div class="cl-form"><div class="g g2"><div><label for="ci-e-d">Date ('+esc(tzLabel())+')</label><input id="ci-e-d" type="date" value="'+esc(v.d||"")+'"><label for="ci-e-t">Time</label><input id="ci-e-t" type="time" value="'+esc(v.t||"")+'"></div>'+
   '<div><label for="ci-e-iv">Interviewer</label><select id="ci-e-iv">'+staffOpts(v.iv)+'</select><label for="ci-e-du">Length</label><select id="ci-e-du">'+durOpts(v.du)+'</select></div></div>'+
   '<label for="ci-e-lo">Location (shown to the applicant)</label><input id="ci-e-lo" maxlength="200" value="'+esc(v.lo||"")+'"><label for="ci-e-pn">Preparation notes (staff only)</label><textarea id="ci-e-pn" maxlength="2000" rows="3">'+esc(v.pn||"")+'</textarea>'+
   '<p class="note">Changing the time, interviewer, length or location asks the applicant to confirm again.</p>'+ivErr()+
   '<div class="sp"><button data-ci="esave" data-id="'+esc(i.id)+'"'+(CI.busy?" disabled":"")+'>Save changes</button> <button class="alt" data-ci="ecancel">Cancel</button></div></div>'}
function ivFinForm(i){var v=CI.fv.f,done=CI.fin.status==="completed";
  return'<div class="cl-form"><label for="ci-f-n">Interview notes (staff only)</label><textarea id="ci-f-n" maxlength="2000" rows="4">'+esc(v.n||"")+'</textarea>'+
   (done?'<label for="ci-f-r">Recommendation</label><select id="ci-f-r"><option value="">No recommendation yet</option><option value="accept"'+(v.r==="accept"?" selected":"")+'>Recommend acceptance</option><option value="reject"'+(v.r==="reject"?" selected":"")+'>Recommend rejection</option></select><p class="note">A recommendation helps managers decide. Final hiring decisions are made by managers.</p>':"")+ivErr()+
   '<div class="sp"><button data-ci="fsave" data-id="'+esc(i.id)+'"'+(CI.busy?" disabled":"")+'>'+(done?"Mark completed":"Mark no show")+'</button> <button class="alt" data-ci="fcancel">Back</button></div></div>'}
/* ----- scheduling form ----- */
function ivNewForm(){var v=CI.fv.n;
  var elig=CI.applist.filter(function(a){return["new","reviewing","interview"].indexOf(a.status)>=0&&!CI.ivs.some(function(i){return i.application_id===a.id&&IV_ACTIVE.indexOf(i.status)>=0})});
  var h='<div class="card sp" id="ci-new">'+sec("+","Schedule an interview","The applicant sees the invitation on their tracking page and can accept it or ask for another time.");
  if(!CI.loaded)return h+'<p class="note">Loading…</p></div>';
  if(!elig.length)return h+'<p class="note">No applications are waiting for an interview. Applications that already have an active interview, or a final decision, are not listed.</p></div>';
  h+='<div class="g g2"><div><label for="ci-n-app">Applicant</label><select id="ci-n-app"><option value="">Choose an applicant</option>'+elig.map(function(a){return'<option value="'+esc(a.id)+'"'+(v.app===a.id?" selected":"")+'>'+esc(a.character_name)+' ('+esc(a.reference)+') – '+esc(RL[a.role]||a.role)+' · '+esc(RS[a.status]||a.status)+'</option>'}).join("")+'</select>'+
    '<label for="ci-n-iv">Interviewer</label><select id="ci-n-iv">'+staffOpts(v.iv||(ST.me&&ST.me.user_id))+'</select></div>'+
    '<div><label for="ci-n-d">Date ('+esc(tzLabel())+')</label><input id="ci-n-d" type="date" value="'+esc(v.d||"")+'"><label for="ci-n-t">Time</label><input id="ci-n-t" type="time" value="'+esc(v.t||"")+'">'+
    '<label for="ci-n-du">Length</label><select id="ci-n-du">'+durOpts(v.du||30)+'</select></div></div>'+
    '<label for="ci-n-lo">Location or meeting point (shown to the applicant)</label><input id="ci-n-lo" maxlength="200" value="'+esc(v.lo||"")+'" placeholder="For example: Atomic Garage office">'+
    '<label for="ci-n-pn">Preparation notes (staff only)</label><textarea id="ci-n-pn" maxlength="2000" rows="3">'+esc(v.pn||"")+'</textarea>'+ivErr()+
    '<div class="sp"><button data-ci="create"'+(CI.busy?" disabled":"")+'>Send invitation</button></div></div>';
  return h}
/* ----- calendar ----- */
function calMissing(){var d=document.getElementById("cl");if(d&&!window.AGSCHED){var why=window.AGSCHED_FAIL?'The file <b>staff/'+window.AGSCHED_FAIL+'</b> could not be downloaded (404 or blocked). Check that it was uploaded to the repository with the same folder layout and exact lower-case name, then hard-refresh.':'<b>staff/js/scheduling.js</b> was downloaded but did not start. Open the browser console for the error shown there.';d.innerHTML='<div class="card"><h3 class="hd bk-h3">Calendar could not load</h3><p class="note">'+why+'</p></div>'}}
function calRender(){if(window.AGSCHED)window.AGSCHED.renderCalendar(document.getElementById("cl"));else calMissing()}
function calKick(){if(window.AGSCHED)window.AGSCHED.kick();else calMissing()}
function loadTz(){if(ST.tzLoaded)return Promise.resolve();return rpc("available_slots",{}).then(function(r){if(r&&r.tz){ST.tz=r.tz;ST.tzLoaded=true}}).catch(function(e){if(e&&e.message==="auth")throw e})}
V.calendar=function(){setTimeout(function(){if(sess&&ST.me===undefined)boot();calKick()},0);return'<div id="cl"></div>'};
/* ----- interview actions ----- */
function ciDo(p,okMsg,after){
  if(CI.busy)return;CI.busy=true;CI.err="";calRender();
  p.then(function(r){
    if(r&&r.ok===false)throw new Error(r.message||"That change was not allowed.");
    if(okMsg)say(okMsg);RC.loaded=false;return after&&after(r)}).then(function(){return ivLoad()}).catch(function(e){if(e&&e.message==="auth"){authErr(e);render();return}CI.err=(e&&e.message)||"Something went wrong."}).then(function(){CI.busy=false;calRender()})}
function ciIv(id){return CI.ivs.filter(function(i){return i.id===id})[0]}
document.addEventListener("click",function(e){
  var b=e.target.closest&&e.target.closest("[data-ci]");if(!b||!document.getElementById("cl"))return;
  var a=b.dataset.ci,id=b.dataset.id,i=id&&ciIv(id),v;
  if(a==="sched-day"){CI.fv.n.d=b.dataset.k;calRender();var f=document.getElementById("ci-new");if(f&&f.scrollIntoView)f.scrollIntoView({behavior:"smooth",block:"start"})}
  else if(a==="create"){v=CI.fv.n;CI.err="";
    var iso=wallToIso(v.d,v.t,ST.tz||null);
    if(!v.app)CI.err="Choose an applicant.";else if(!iso)CI.err="Enter a date and a time.";else if(!(v.iv||(ST.me&&ST.me.user_id)))CI.err="Choose an interviewer.";
    if(CI.err){calRender();return}
    ciDo(rpc("staff_schedule_interview",{p:{application_id:v.app,interviewer_id:v.iv||ST.me.user_id,scheduled_at:iso,duration_minutes:+(v.du||30),location:v.lo||"",prep_notes:v.pn||""}}),"Interview scheduled",function(){CI.fv.n={}})}
  else if(a==="edit"&&i){var w=wallParts(i.scheduled_at,ST.tz);CI.edit=id;CI.fin=null;CI.err="";CI.fv.e={d:w.d,t:w.t,iv:i.interviewer_id,du:i.duration_minutes,lo:i.location||"",pn:i.prep_notes||""};calRender()}
  else if(a==="ecancel"){CI.edit=null;CI.err="";calRender()}
  else if(a==="esave"&&i){v=CI.fv.e;var iso2=wallToIso(v.d,v.t,ST.tz||null);if(!iso2){CI.err="Enter a date and a time.";calRender();return}
    ciDo(rpc("staff_update_interview",{p_id:id,p:{scheduled_at:iso2,interviewer_id:v.iv,duration_minutes:+v.du,location:v.lo||"",prep_notes:v.pn||""}}),"Interview updated",function(){CI.edit=null})}
  else if(a==="usealt"&&i){ciDo(rpc("staff_update_interview",{p_id:id,p:{scheduled_at:i.requested_alt_at}}),"Interview moved to the applicant's time; they will be asked to confirm")}
  else if(a==="cancel"&&i){if(!confirm("Cancel this interview? The applicant will see it as cancelled."))return;
    ciDo(rpc("staff_set_interview_status",{p_id:id,p_status:"cancelled",p:{}}),"Interview cancelled")}
  else if((a==="complete"||a==="noshow")&&i){CI.fin={id:id,status:a==="complete"?"completed":"no_show"};CI.edit=null;CI.err="";CI.fv.f={n:i.outcome_notes||"",r:""};calRender()}
  else if(a==="fcancel"){CI.fin=null;CI.err="";calRender()}
  else if(a==="fsave"&&i){v=CI.fv.f;var p={outcome_notes:v.n||""};if(CI.fin.status==="completed"&&v.r)p.recommendation=v.r;
    var stt=CI.fin.status;ciDo(rpc("staff_set_interview_status",{p_id:id,p_status:stt,p:p}),stt==="completed"?"Interview completed":"Marked as no show",function(){CI.fin=null})}
  else if(a==="app"){RC.open=b.dataset.aid;RC.status="all";RC.role="all";RC.rev="all";RC.from="";RC.to="";RC.q="";location.hash="#recruitment"}
});
function ciField(e){var m=/^ci-([nef])-(\w+)$/.exec(e.target.id||"");if(!m)return false;CI.fv[m[1]][m[2]]=e.target.value;return m}
document.addEventListener("input",function(e){ciField(e)});
document.addEventListener("change",function(e){var m=ciField(e);
  if(m&&m[1]==="n"&&m[2]==="app"){var ap=CI.apps[e.target.value];if(ap&&ap.reviewer_id&&CI.staff.some(function(s){return s.user_id===ap.reviewer_id})){CI.fv.n.iv=ap.reviewer_id;calRender()}}});
function enterTab(){if(!sess||!ST.me||!ST.me.active||ST.me.role!=="manager")return;if(ST.tab==="team")Promise.all([loadStaff(),loadInvites(),loadSettings(),loadSched()]).then(render).catch(function(er){authErr(er);render()});if(ST.tab==="parts")loadParts().then(render).catch(function(er){authErr(er);render()})}
V.bookings=function(){var hh=(location.hash||"").split("/")[0];ST.ctx=hh==="#manager"?"manager":"bookings";if(ST.ctx==="bookings")ST.tab="bookings";setTimeout(function(){render();if(sess&&ST.me===undefined)boot();var n=0,w=setInterval(function(){n++;if(ST.me!==undefined||!sess||n>60){clearInterval(w);enterTab()}},250)},0);return'<div id="bk"></div>'};
setInterval(function(){if(location.hash!=="#bookings"||!sess||!ST.me||!ST.me.active||ST.open||ST.busy||document.hidden||ST.tab!=="bookings")return;
  loadList().then(function(){if(!ST.open&&$b("#bk")&&!(document.activeElement&&/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)))render()}).catch(authErr)},45000);
document.body.insertAdjacentHTML("beforeend",'<div id="bkg"></div>');
document.addEventListener("input",function(e){if(e.target&&e.target.id==="bk-q"){ST.q=e.target.value;pgReset("bookings");var r=document.getElementById("bk2-rows");if(r)r.innerHTML=rowsHtml()}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&ST.open&&document.getElementById("bk2-pane")&&!(e.target&&/INPUT|TEXTAREA|SELECT/.test(e.target.tagName))){ST.open=null;ST.armed=null;render()}});
window.AGX={apiAll:apiAll,apiPage:apiPage,pgState:pgState,pgBar:pgBar,pgSlice:pgSlice,pgReset:pgReset,pill:pill,isRec:isRec,CI:CI,ivLoad:ivLoad,ivCard:ivCard,ivNewForm:ivNewForm,ivWhen:ivWhen,ivWho:ivWho,IV_ACTIVE:IV_ACTIVE,IS:IS,loadEvents:loadEvents,render:render,calRender:calRender,loadTz:loadTz,esc:esc,sec:sec,wallToIso:wallToIso,wallParts:wallParts,ST:ST,rpc:rpc,api:api,isMgr:isMgr,ft:ft,SVC:SVC,STAT:STAT,EVT:EVT,nameOf:nameOf,authErr:authErr,boot:boot,loadList:loadList,loadStaff:loadStaff,say:say,hasSession:function(){return!!sess},token:ensureToken,base:(CFG.url||CFG.SUPABASE_URL).replace(/\/$/,""),key:CFG.key||CFG.SUPABASE_KEY};
render();if(sess)boot();
/* a full page refresh on any section (Calendar, Recruitment, Parts...) must reopen that section: the views above are registered after the first route() call */
if(location.hash&&location.hash!=="#home")route();
})();
