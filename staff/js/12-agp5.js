/* ===== Atomic Garage staff portal: Home, Dashboard, Management Dashboard, Employee Management, Employee ID, navigation =====
   Every figure comes from Supabase (dashboard_me, dashboard_manage, employee_directory, attendance_history, profile_get, profile_stats).
   Permissions are enforced by the database; hiding a link or button here is cosmetic. Browser storage is never used as a source of truth. */
(function(){
"use strict";
var X=window.AGX;if(!X||!window.V)return;
var esc=X.esc,ST=X.ST,V=window.V;
function q(s,r){return(r||document).querySelector(s)}
function qa(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function active(){return X.hasSession()&&ST.me&&ST.me.active}
function role(){return ST.me&&ST.me.role}
function isM(){return active()&&role()==="manager"}
function call(n,a){return X.rpc(n,a).catch(function(e){var m=(e&&e.message)||"";if(m==="auth"){try{X.authErr(e)}catch(x){}return{ok:false,error:"auth",message:"Your session has ended. Please sign in again."}}
 var net=!m||/failed to fetch|networkerror|load failed|network request|timeout/i.test(m)||(e&&e.name==="TypeError");
 if(net)try{console.warn("[AG] "+n+" failed:",e)}catch(x){}
 return{ok:false,error:net?"network":"api",message:net?"Could not reach the server. Check your connection and try again.":m}})}
function msg(r,d){return(r&&r.message)||d||"Something went wrong."}
function whenReady(fn){if(!X.hasSession()){fn();return}var n=0,w=setInterval(function(){n++;if(ST.me!==undefined||n>80){clearInterval(w);fn()}},250);if(ST.me===undefined)try{X.boot()}catch(e){}}
var MT=0;function ticket(){return++MT}
/* ---------- formatting ---------- */
function p2(n){return(n<10?"0":"")+n}
function todayStr(){return new Date().toISOString().slice(0,10)}
function addDays(s,n){var d=new Date(s+"T00:00:00Z");d.setUTCDate(d.getUTCDate()+n);return d.toISOString().slice(0,10)}
function weekStart(s){var d=new Date(s+"T00:00:00Z");return addDays(s,-((d.getUTCDay()+6)%7))}
function monthStart(s){return s.slice(0,8)+"01"}
function dstr(k){if(!k)return"—";var d=new Date(String(k).slice(0,10)+"T12:00:00Z");return isNaN(d)?"—":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}
function dshort(k){var d=new Date(String(k).slice(0,10)+"T12:00:00Z");return isNaN(d)?"":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",timeZone:"UTC"})}
function ft(x){if(!x)return"—";var d=new Date(x);return isNaN(d)?"—":d.toLocaleString("en-GB",{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC"}
function hh(n){n=Number(n||0);return(Math.round(n*10)/10).toFixed(1)}
function hrs(n){return hh(n)+" h"}
function money(n){n=Number(n||0);return"$"+n.toLocaleString("en-US",{minimumFractionDigits:0,maximumFractionDigits:2})}
function hms(ms){var s=Math.max(0,Math.floor(ms/1000));return p2(Math.floor(s/3600))+":"+p2(Math.floor(s/60)%60)+":"+p2(s%60)}
function dur(a,b){if(!a)return"—";var ms=(b?Date.parse(b):Date.now())-Date.parse(a);var m=Math.round(ms/6e4);return Math.floor(m/60)+"h "+p2(m%60)+"m"}
function mins(m){m=Math.round(m||0);var h=Math.floor(m/60);return h?h+"h "+p2(m%60)+"m":m+"m"}
function ini(n){return String(n||"?").trim().split(/\s+/).slice(0,2).map(function(x){return x.charAt(0).toUpperCase()}).join("")}
var SVCN={repairs:"Repairs",tuning:"Tuning",custom_builds:"Custom build",towing:"Towing",other:"Other"};
var STATUS={active:"Active",probation:"Probation",on_leave:"On leave",suspended:"Suspended",terminated:"Terminated"};
function statusPill(s,activeFlag){if(activeFlag===false)return'<span class="pill bad">Account inactive</span>';return'<span class="pill'+(s==="active"?" ok":s==="terminated"||s==="suspended"?" bad":"")+'">'+esc(STATUS[s]||s||"Active")+'</span>'}
function dutyPill(since,onLeave){return since?'<span class="pill ok"><span class="dur" data-s="'+Date.parse(since)+'">'+hms(Date.now()-Date.parse(since))+'</span> On duty</span>':onLeave?'<span class="pill">On leave</span>':'<span class="pill">Off duty</span>'}
/* ---------- photos (private bucket, signed URLs) ---------- */
var AV={};
function sign(path){if(!path)return Promise.resolve(null);if(AV[path])return Promise.resolve(AV[path]);return X.signedAvatar?X.signedAvatar(path).then(function(u){if(u)AV[path]=u;return u}):Promise.resolve(null)}
function avatar(url,name,cls){return url?'<img class="p5-av '+(cls||"")+'" src="'+esc(url)+'" alt="Photo of '+esc(name)+'">':'<span class="p5-av '+(cls||"")+'" aria-hidden="true">'+esc(ini(name))+'</span>'}
function head(icon,title,sub,right){return'<div class="p5-head"><div class="sec"><div class="ico">'+icon+'</div><div><h2>'+esc(title)+'</h2><small>'+esc(sub||"")+'</small></div></div>'+(right?'<div class="p5-right">'+right+'</div>':"")+'</div>'}
function signCard(title,sub){return'<div class="card">'+X.sec("▤",title,sub)+'<p class="note">Sign in on the Bookings page with your staff account.</p><a class="btn" href="#bookings">Go to sign in</a></div>'}
function denied(title){return'<div class="card">'+X.sec("⚒",title,"Managers only")+'<p class="note">Only managers can open this page.</p><a class="btn alt" href="#dashboard">Back to my dashboard</a></div>'}
function failCard(m){return'<div class="card"><p class="note">'+esc(m||"Could not load this page.")+'</p><button class="alt" data-p5="reload">Try again</button></div>'}
function tile(label,value,sub,href,icon){var inner='<i aria-hidden="true">'+(icon||"◆")+'</i><h3>'+esc(label)+'</h3><div class="big">'+value+'</div>'+(sub?'<small>'+sub+'</small>':"");
 return href?'<a class="card stat p5-tile" href="'+esc(href)+'">'+inner+'</a>':'<div class="card stat p5-tile">'+inner+'</div>'}

/* ======================= navigation ======================= */
var GROUPS=[
 {id:"operations",label:"Operations",ico:"▤",items:[["#calendar","Calendar","calendar","Day, week and month schedule"],["#bookings","Bookings","bookings","Requests, approvals, assignments"],["#jobs","Mechanic Jobs","jobs","Start, submit and review work","job"],["#vehicles","Vehicles","vehicles","Records and service history","job"],["#inspections","Inspections","inspections","Digital vehicle inspections","job"],["#quotations","Quotations","quotations","Estimates and customer approval","job"],["#invoices","Invoices","invoices","Bill jobs and record payments","mgr"],["#customers","Customers","customers","Customer records, feedback and follow-ups","mgr"]]},
 {id:"workshop",label:"Workshop",ico:"⚙",items:[["#parts","Parts Store","parts","Catalogue and stock"],["#handbook/library","Mechanic Handbook","handbook","Training library and procedures"],["#handbook","Employee Handbook","handbook","Rules and policies"]]},
 {id:"personnel",label:"Personnel",ico:"☺",items:[["#id","Employee ID","id","Your identification card"],["#loa","Leave of Absence","loa","Request and track leave"],["#profile","My Profile","profile","Your details and attendance","staff"],["#my-training","My Training","my-training","Assignments, qualifications, assessments","staff"],["#my-earnings","My Earnings","my-earnings","Your own estimated, approved and paid earnings","staff"]]},
 {id:"finance",label:"Finance",ico:"$",items:[["#finance","Financial Overview","finance","Revenue, expenses, profit and funds","mgr"],["#finance/transactions","Transactions","finance","Money in, out and transfers","mgr"],["#finance/expenses","Expenses","finance","Approve and pay expenses","mgr"],["#finance/suppliers","Suppliers","finance","Supplier records and spend","mgr"],["#finance/purchase-orders","Purchase Orders","finance","Order, receive and pay for stock","mgr"],["#finance/compensation","Employee Compensation","finance","Pay plans, earnings and payouts","mgr"],["#finance/profitability","Profitability","finance","Job and service profit","mgr"],["#finance/budgets","Budgets","finance","Monthly budgets and warnings","mgr"],["#finance/reports","Financial Reports","finance","CSV and PDF reports","mgr"],["#finance/settings","Finance Settings","finance","Accounts, methods and thresholds","mgr"]]},
 {id:"management",label:"Management",ico:"★",items:[["#mdash","Management Dashboard","mdash","Finance, workshop, people, alerts","mgr"],["#employees","Employee Management","employees","Directory, ranks, attendance","mgr"],["#hr","HR & Personnel","hr","People, ranks, reviews, training, records","rec"],["#inspection-templates","Inspection Templates","inspection-templates","Checklists without code","mgr"],["#recruitment","Recruitment","recruitment","Applications and interviews","rec"],["#setup","Business Setup","setup","Configure the business and check launch readiness","mgr"],["#guide","Management Guide","guide","How the whole business workflow runs","mgr"],["#manager/gallery","Gallery Management","manager","Website photographs","mgr"],["#manager/services","Services Management","manager","Service catalogue and prices","mgr"],["#manager/team","Team Management","manager","Public team section","mgr"],["#manager/website","Website Management","manager","Announcements and business details","mgr"],["#manager","Management Settings","manager","Staff, attendance, parts, settings","mgr"]]}];
function allowed(it){var r=role(),a=active(),k=it[4];if(!k)return true;if(!a)return false;
 if(k==="mgr")return r==="manager";if(k==="rec")return r==="manager"||r==="hr";if(k==="job")return r==="manager"||r==="mechanic";if(k==="staff")return true;return true}
function groupItems(g){return g.items.filter(allowed)}
X.navPages=function(){var o=[["#home","Home","Overview of the workshop today","Home"],["#dashboard","Dashboard","Your personal workspace","Home"]];GROUPS.forEach(function(g){groupItems(g).forEach(function(i){o.push([i[0],i[1],i[3]||"",g.label])})});return o};
var navSig="",menuOpen=null;
function mobile(){return window.matchMedia&&window.matchMedia("(max-width:1419px)").matches}
function viewOf(){var h=(location.hash||"#home").slice(1).split("/");return h[0]||"home"}
function groupOf(v){for(var i=0;i<GROUPS.length;i++)for(var j=0;j<GROUPS[i].items.length;j++){var d=GROUPS[i].items[j][2];if(d===v)return GROUPS[i].id}return v==="operations"?"operations":""}
function buildNav(force){var box=q("#ag-links");if(!box)return;
 var sig=[active()?role():"guest",mobile()?"m":"d"].join("|");if(!force&&sig===navSig)return;navSig=sig;closeGMenu();
 var h='<a href="#home" data-v="home"><i aria-hidden="true">⌂</i>Home</a><a href="#dashboard" data-v="dashboard"><i aria-hidden="true">◫</i>Dashboard</a>';
 GROUPS.forEach(function(g){var it=groupItems(g);if(!it.length)return;
  if(mobile()){h+='<div class="ag-gh" role="presentation">'+esc(g.label)+'</div>'+it.map(function(i){return'<a href="'+i[0]+'" data-v="'+i[2]+'" class="ag-sublink">'+esc(i[1])+'</a>'}).join("")}
  else h+='<button type="button" class="ag-gb" data-g="'+g.id+'" aria-haspopup="menu" aria-expanded="false"><i aria-hidden="true">'+g.ico+'</i>'+esc(g.label)+'<i class="ag-caret" aria-hidden="true">▾</i></button>'});
 box.innerHTML=h;mark()}
function mark(){var v=viewOf(),g=groupOf(v);qa("#ag-links a").forEach(function(a){a.classList.toggle("on",a.dataset.v===v&&(a.getAttribute("href")||"").replace(/^#/,"").split("/")[0]===v)});
 qa("#ag-links .ag-gb").forEach(function(b){b.classList.toggle("on",b.dataset.g===g)})}
function closeGMenu(refocus){var m=q("#ag-gmenu");if(m)m.hidden=true;qa(".ag-gb[aria-expanded=true]").forEach(function(b){b.setAttribute("aria-expanded","false");if(refocus)b.focus()});menuOpen=null}
function openGMenu(btn){var g=GROUPS.filter(function(x){return x.id===btn.dataset.g})[0];if(!g)return;
 var m=q("#ag-gmenu");if(!m){m=document.createElement("div");m.id="ag-gmenu";m.className="ag-menu";m.setAttribute("role","menu");document.body.appendChild(m)}
 m.innerHTML=groupItems(g).map(function(i){return'<a role="menuitem" href="'+i[0]+'"><b>'+esc(i[1])+'</b><small>'+esc(i[3]||"")+'</small></a>'}).join("");
 var r=btn.getBoundingClientRect();m.hidden=false;m.style.top=Math.round(r.bottom)+"px";m.style.left=Math.max(8,Math.min(Math.round(r.left),window.innerWidth-m.offsetWidth-8))+"px";
 qa(".ag-gb").forEach(function(b){b.setAttribute("aria-expanded",b===btn?"true":"false")});menuOpen=g.id;var f=m.querySelector("a");if(f)f.focus()}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest(".ag-gb");
 if(b){e.preventDefault();if(menuOpen===b.dataset.g)closeGMenu();else openGMenu(b);return}
 if(menuOpen&&!(e.target.closest&&e.target.closest("#ag-gmenu")))closeGMenu();else if(menuOpen)closeGMenu()});
document.addEventListener("keydown",function(e){var m=q("#ag-gmenu");if(!m||m.hidden)return;
 if(e.key==="Escape"){closeGMenu(true);return}
 if(e.key==="ArrowDown"||e.key==="ArrowUp"){e.preventDefault();var it=qa("a",m),i=it.indexOf(document.activeElement);i=e.key==="ArrowDown"?(i+1)%it.length:(i-1+it.length)%it.length;it[i].focus()}});
window.addEventListener("resize",function(){closeGMenu();buildNav(false)});
window.addEventListener("hashchange",function(){closeGMenu();setTimeout(mark,350)});
window.AGNAV=function(){mark();var p=q('#ag-links a[data-v="profile"]');if(p)p.hidden=!active()};
setInterval(function(){buildNav(false)},700);

/* ======================= Home ======================= */
var HO={};
V.home=function(){var t=ticket();setTimeout(function(){whenReady(function(){homeLoad(t)})},0);return'<div id="p5-home"></div>'};
function homeLoad(t){var el=q("#p5-home");if(!el||t!==MT)return;
 if(!active()){el.innerHTML=signCard("Home","Company overview and announcements");return}
 el.innerHTML='<div class="ds-skel"><div class="sk" style="height:92px"></div><div class="sk" style="height:300px"></div></div>';
 var d0=new Date().toISOString().slice(0,10),
  bk=X.api("bookings?select=id,reference,character_name,vehicle,service_type,status,scheduled_at,assigned_to&status=in.(approved,in_progress)&scheduled_at=gte."+d0+"T00:00:00Z&order=scheduled_at.asc&limit=40").catch(function(){return null}),
  nf=call("notif_list",{p:{unread:true,limit:5}}).catch(function(){return null});
 Promise.all([call("home_overview",{}),call("announcement_list",{}),bk,nf]).then(function(r){if(t!==MT||!q("#p5-home"))return;
  if(r[0].ok===false||!r[0].on_duty){q("#p5-home").innerHTML=failCard(msg(r[0],"Could not load the company overview."));return}
  HO={o:r[0],a:(r[1]&&r[1].rows)||[],err:"",bk:Array.isArray(r[2])?r[2]:null,nf:r[3]&&r[3].ok!==false&&r[3].rows?r[3]:null};homeDraw()})}
function annHtml(){var rows=HO.a,shown=rows.slice(0,4);
 var comp=isM()?'<details class="ds-fold"'+(HO.err?" open":"")+'><summary>Post an announcement</summary><div class="p5-form"><label for="an-t">Title</label><input id="an-t" maxlength="120"><label for="an-b">Message (optional)</label><textarea id="an-b" maxlength="1000" rows="3"></textarea><div class="p5-inl"><label class="p5-ck"><input type="checkbox" id="an-p"> Pin to the top</label><button data-p5="ann-post">Post announcement</button></div>'+(HO.err?'<div class="jb-err" role="alert">'+esc(HO.err)+'</div>':'')+'</div></details>':'';
 return'<div class="card">'+X.sec("◈","Announcements","Updates from management")+
  (shown.length?shown.map(function(a){return'<div class="row p5-ann"><div style="flex:1"><b>'+(a.pinned?'<span class="pill a">Pinned</span> ':'')+esc(a.title)+'</b>'+(a.body?'<p>'+esc(a.body)+'</p>':'')+'<small>'+esc(a.created_by_name||"Management")+' · '+esc(ft(a.created_at))+'</small></div>'+(isM()?'<button class="alt sm" data-p5="ann-del" data-id="'+esc(a.id)+'" aria-label="Delete announcement">×</button>':'')+'</div>'}).join(""):'<div class="empty">No announcements yet.'+(isM()?" Use the form below to post the first one.":"")+'</div>')+
  (rows.length>shown.length?'<small class="note">'+(rows.length-shown.length)+' older announcement(s) not shown.</small>':"")+comp+'</div>'}
function bkRow(b){var go=(role()==="manager"||role()==="mechanic")&&b.status==="in_progress"?"#jobs/"+b.id:"#calendar";
 return'<a class="row p5-link" href="'+esc(go)+'"><div style="flex:1"><b>'+esc(ft(b.scheduled_at))+' · '+esc(SVCN[b.service_type]||b.service_type)+'</b><small>'+esc(b.reference)+' · '+esc(b.vehicle||"")+(b.character_name?' · '+esc(b.character_name):'')+'</small></div><span class="pill'+(b.status==="in_progress"?" a":"")+'">'+(b.status==="in_progress"?"In progress":"Approved")+'</span></a>'}
function homeDraw(){var el=q("#p5-home");if(!el)return;var o=HO.o,me=(ST.me&&ST.me.display_name)||"";
 var duty=(o.on_duty||[]),B=HO.bk,now=Date.now(),eod=new Date();eod.setUTCHours(24,0,0,0);
 var today=B?B.filter(function(b){var s=Date.parse(b.scheduled_at);return s<eod.getTime()}):null,
  later=B?B.filter(function(b){var s=Date.parse(b.scheduled_at);return s>=eod.getTime()&&s<eod.getTime()+6*864e5}):null,
  live=B?B.filter(function(b){return b.status==="in_progress"}):null;
 var unassigned=B&&isM()?B.filter(function(b){return b.status==="approved"&&!b.assigned_to}).length:0;
 var attn=[];
 if(HO.nf&&HO.nf.unread)attn.push(['#notifications',HO.nf.unread+" unread notification"+(HO.nf.unread===1?"":"s"),"Open the notification centre"]);
 if(unassigned)attn.push(['#bookings',unassigned+" approved booking"+(unassigned===1?"":"s")+" without a mechanic","Assign a mechanic"]);
 if(isM())attn.push(['#mdash',"Management dashboard","Pending approvals, invoices and stock"]);
 var attnH=attn.length?attn.map(function(a){return'<a class="row p5-link ds-attn" href="'+a[0]+'"><div style="flex:1"><b>'+esc(a[1])+'</b><small>'+esc(a[2])+'</small></div><i aria-hidden="true">›</i></a>'}).join(""):'<div class="empty">Nothing needs your attention.</div>';
 var notes=HO.nf&&HO.nf.rows&&HO.nf.rows.length?'<h3 class="ds-h3">Latest unread</h3>'+HO.nf.rows.slice(0,3).map(function(n){var m=(n.link||"").match(/^#bookings\/([0-9a-f-]{36})$/);var inner='<div style="flex:1"><b>'+esc(n.title)+'</b><small>'+esc(n.body||"")+'</small></div>';return m?'<button type="button" class="row p5-link ds-row-btn" data-bk="cal-open" data-id="'+esc(m[1])+'" data-nid="'+n.id+'">'+inner+'</button>':'<a class="row p5-link" href="'+esc(n.link||"#notifications")+'" data-nid="'+n.id+'">'+inner+'</a>'}).join(""):"";
 var acts=[["#bookings","Bookings"],["#calendar","Calendar"]];if(role()==="manager"||role()==="mechanic")acts.push(["#jobs","Mechanic jobs"]);acts.push(["#parts","Parts store"],["#loa","Request leave"]);
 var unavail=function(m){return'<div class="empty">'+m+'</div>'};
 el.innerHTML='<div class="ds-hero"><div><small class="p5-kick">Atomic Garage · '+esc(new Date().toLocaleDateString("en-GB",{weekday:"long",day:"numeric",month:"long",timeZone:"UTC"}))+'</small><h1>Workshop overview'+(me?' <span class="ds-hi">· Welcome back, '+esc(me.split(" ")[0])+'</span>':"")+'</h1></div><div class="p5-btns"><a class="btn" href="#bookings">Bookings</a><a class="btn alt" href="#dashboard">My dashboard</a>'+(isM()?'<a class="btn alt" href="#mdash">Management</a>':'')+'</div></div>'+
  '<div class="g g4 p5-tiles">'+tile("Staff on duty",o.on_duty.length,"of "+o.staff_count+" active employees","","◉")+tile("Appointments today",o.bookings_today,"approved or in progress","#calendar","▦")+tile("Next 7 days",o.bookings_week,"approved appointments","#calendar","◷")+tile("Active jobs",o.jobs_active,"in progress or paused",role()==="manager"||role()==="mechanic"?"#jobs":"","⚙")+'</div>'+
  '<div class="ds-cols sp"><div class="ds-main"><div class="card">'+X.sec("▦","Today’s appointments",today?today.length+" scheduled":"")+(today?(today.length?today.slice(0,8).map(bkRow).join(""):'<div class="empty">No appointments today.</div>'):unavail("Appointment details are not available to your account. Use the calendar."))+'</div>'+
  '<div class="card sp">'+X.sec("◷","Upcoming","Next 6 days")+(later?(later.length?later.slice(0,8).map(bkRow).join(""):'<div class="empty">Nothing booked for the next 6 days.</div>'):unavail("Not available."))+'<p class="sp"><a class="btn alt sm" href="#calendar">Open calendar</a></p></div>'+
  '<div class="card sp">'+X.sec("⚙","In the workshop now",live?live.length+" in progress":"")+(live?(live.length?live.slice(0,6).map(bkRow).join(""):'<div class="empty">No jobs are in progress.</div>'):unavail("Not available."))+'</div></div>'+
  '<div class="ds-side"><div class="card">'+X.sec("⚠","Needs attention","Your open items")+attnH+notes+'</div>'+
  '<div class="card sp">'+X.sec("◎","On duty now",duty.length+" clocked in")+(duty.length?duty.map(function(d){return'<div class="row"><div class="p5-av sm" aria-hidden="true">'+esc(ini(d.display_name))+'</div><div style="flex:1"><b>'+esc(d.display_name)+'</b><small>'+esc(d.rank_display)+' · since '+esc(ft(d.since))+'</small></div><b class="dur" data-s="'+Date.parse(d.since)+'">'+hms(Date.now()-Date.parse(d.since))+'</b></div>'}).join(""):'<div class="empty">Nobody is clocked in.</div>')+'</div>'+
  '<div class="card sp">'+X.sec("☰","Quick actions","")+'<div class="p5-links">'+acts.map(function(l){return'<a class="btn alt" href="'+l[0]+'">'+l[1]+'</a>'}).join("")+'</div></div></div></div>'+
  '<div class="sp">'+annHtml()+'</div>'}

/* ======================= Personal dashboard ======================= */
var DA={};
V.dashboard=function(){var t=ticket();setTimeout(function(){whenReady(function(){dashLoad(t)})},0);return'<div id="p5-dash"></div>'};
function dashLoad(t){var el=q("#p5-dash");if(!el||t!==MT)return;
 if(!active()){el.innerHTML=signCard("Dashboard","Your personal employee workspace");return}
 if(!DA.me)el.innerHTML='<div class="ds-skel"><div class="sk" style="height:150px"></div><div class="sk" style="height:90px"></div><div class="sk" style="height:300px"></div></div>';
 Promise.all([call("dashboard_me",{}),call("profile_stats",{}),call("announcement_list",{}),call("hr_my_summary",{}).catch(function(){return null}),call("notif_list",{p:{unread:true,limit:5}}).catch(function(){return null})]).then(function(r){if(t!==MT||!q("#p5-dash"))return;
  if(r[0].ok===false||!r[0].employee){q("#p5-dash").innerHTML=failCard(msg(r[0],"Could not load your dashboard."));return}
  DA={me:r[0],st:r[1].ok===false?null:r[1],ann:(r[2]&&r[2].rows)||[],hr:r[3]&&r[3].ok===true?r[3]:null,nf:r[4]&&r[4].ok!==false&&r[4].rows?r[4]:null};
  sign(DA.me.employee.avatar_path).then(function(u){DA.url=u;dashDraw()})})}
function todoRow(href,label,n,sub,hot){return'<a class="ds-todo'+(hot?" hot":"")+'" href="'+href+'"><b>'+n+'</b><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':"")+'</span><i aria-hidden="true">›</i></a>'}
function dashDraw(){var el=q("#p5-dash");if(!el||!DA.me)return;var d=DA.me,e=d.employee,st=DA.st,on=d.on_shift_since,A=st&&st.attendance,J=st&&st.jobs,F=st&&st.performance,S=DA.hr;
 var hero='<section class="ds-id card"><div class="ds-id-l">'+avatar(DA.url,e.display_name,"xl")+'<div><small class="p5-kick">'+esc(e.rank_display)+' · '+esc(e.employee_number||"")+'</small><h1>'+esc(e.display_name)+'</h1><div class="p5-pills">'+statusPill(e.employment_status)+(on?'<span class="pill ok">On duty</span>':'<span class="pill">Off duty</span>')+'<span class="pill">Joined '+esc(dstr(e.join_date))+'</span></div></div></div>'+
  '<div class="ds-clock'+(on?" on":"")+'"><div><small>'+(on?"Shift duration":"Not clocked in")+'</small><div class="p5-time" aria-live="off">'+(on?'<span class="dur" data-s="'+Date.parse(on)+'">'+hms(Date.now()-Date.parse(on))+'</span>':"00:00:00")+'</div><small>'+(on?"Clocked in "+esc(ft(on)):"Clock in to start recording your shift.")+'</small></div><button data-a="sess" class="ds-clockbtn'+(on?" alt":"")+'">'+(on?"Clock out":"Clock in")+'</button></div></section>';
 var hrs='<section class="ds-hours" aria-label="Hours worked"><div class="g g4 p5-tiles">'+tile("Hours today",hh(d.hours.today)+'<span class="u"> h</span>',"completed shifts today","","◷")+tile("Hours this week",hh(d.hours.week)+'<span class="u"> h</span>',"since Monday (UTC)","","◷")+tile("Hours this month",hh(d.hours.month)+'<span class="u"> h</span>',"calendar month (UTC)","","◷")+tile("Total hours worked",hh(d.hours.total)+'<span class="u"> h</span>',(A?A.shifts_completed:0)+" completed shifts (lifetime)","","Σ")+'</div></section>';
 var jobs='<div class="card">'+X.sec("⚙","My jobs",J?J.assigned+" assigned · "+J.in_progress+" in progress · "+J.awaiting_review+" in review":"Assigned, active and completed")+
  (d.my_jobs.length?d.my_jobs.map(function(j){return'<a class="row p5-link" href="#jobs/'+esc(j.id)+'"><div style="flex:1"><b>'+esc(j.reference)+' · '+esc(SVCN[j.service_type]||j.service_type)+'</b><small>'+esc(j.vehicle||"")+(j.scheduled_at?' · '+esc(ft(j.scheduled_at)):"")+'</small></div><span class="pill'+(j.status==="in_progress"?" a":"")+'">'+(j.status==="in_progress"?"In progress":"Assigned")+'</span></a>'}).join(""):'<div class="empty">No jobs are assigned to you right now.</div>')+'<p class="sp"><a class="btn alt sm" href="#jobs">Open my jobs</a></p></div>';
 var appts='<div class="card sp">'+X.sec("▦","Upcoming appointments","Assigned to you")+(d.upcoming.length?d.upcoming.map(function(u){return'<a class="row p5-link" href="#calendar"><div style="flex:1"><b>'+esc(ft(u.scheduled_at))+'</b><small>'+esc(u.reference)+' · '+esc(SVCN[u.service_type]||u.service_type)+' · '+esc(u.vehicle||"")+' · '+esc(u.character_name||"")+'</small></div><span class="pill">'+u.duration_minutes+' min</span></a>'}).join(""):'<div class="empty">No upcoming appointments assigned to you.</div>')+'</div>';
 var act=st&&st.recent_activity&&st.recent_activity.length?st.recent_activity.slice(0,6).map(function(a){return'<a class="row p5-link" href="#jobs/'+esc(a.booking_id)+'"><div style="flex:1"><b>'+esc(String(a.action).replace(/_/g," "))+'</b><small>'+esc(a.reference)+' · '+esc(ft(a.at))+'</small></div></a>'}).join(""):'<div class="empty">No recent job activity.</div>';
 var T=S&&S.training||{},Q=S&&S.qualifications||{};
 var todo='<div class="card" id="hr-sum">'+X.sec("☑","My to-do","Training and acknowledgements")+(S?
  todoRow("#my-training","Training assigned or in progress",(T.assigned||0)+(T.in_progress||0),T.overdue?T.overdue+" overdue":"none overdue",T.overdue>0)+
  todoRow("#my-training","Qualifications held",Q.active||0,Q.expired?Q.expired+" expired":Q.expiring?Q.expiring+" expiring":"all current",Q.expired>0)+
  todoRow("#profile","Reviews to acknowledge",S.reviews_to_acknowledge||0,"published to you",S.reviews_to_acknowledge>0)+
  todoRow("#profile","Formal records to acknowledge",S.records_to_acknowledge||0,"receipt only",S.records_to_acknowledge>0)+
  todoRow("#profile","Shared documents",S.documents||0,"visible to you")+todoRow("#loa","Upcoming approved leave",S.upcoming_leave||0,"")
  :'<div class="empty">Training information is not available to your account.</div>')+'</div>';
 var nf=DA.nf&&DA.nf.rows&&DA.nf.rows.length?DA.nf.rows.slice(0,4).map(function(n){var m=(n.link||"").match(/^#bookings\/([0-9a-f-]{36})$/),inner='<div style="flex:1"><b>'+esc(n.title)+'</b><small>'+esc(n.body||"")+'</small></div>';return m?'<button type="button" class="row p5-link ds-row-btn" data-bk="cal-open" data-id="'+esc(m[1])+'" data-nid="'+n.id+'">'+inner+'</button>':'<a class="row p5-link" href="'+esc(n.link||"#notifications")+'" data-nid="'+n.id+'">'+inner+'</a>'}).join("")+'<p class="sp"><a class="btn alt sm" href="#notifications">All notifications</a></p>':'<div class="empty">No unread notifications.</div>';
 var ach='<div class="card sp">'+X.sec("♕","Achievements","Recognition and performance")+'<div class="p5-mini">'+mini("Awards",S?S.awards:"—")+mini("Month rank",d.month_rank?"#"+d.month_rank.position+" of "+d.month_rank.of:"—")+mini("Approved first time",F&&F.first_time_rate!=null?F.first_time_rate+"%":"—")+mini("Jobs completed",J?J.completed:0)+'</div></div>';
 var ann=DA.ann.slice(0,3).map(function(a){return'<div class="row p5-ann"><div style="flex:1"><b>'+(a.pinned?'<span class="pill a">Pinned</span> ':'')+esc(a.title)+'</b>'+(a.body?'<p>'+esc(a.body)+'</p>':'')+'<small>'+esc(ft(a.created_at))+'</small></div></div>'}).join("")||'<div class="empty">No announcements.</div>';
 var recent=A&&A.recent&&A.recent.length?'<div class="tw"><table><tr><th>Start</th><th>End</th><th>Length</th><th></th></tr>'+A.recent.map(function(s){return'<tr><td>'+esc(ft(s.started_at))+'</td><td>'+(s.ended_at?esc(ft(s.ended_at)):'<b>running</b>')+'</td><td>'+esc(dur(s.started_at,s.ended_at))+'</td><td>'+shiftFlags(s)+'</td></tr>'}).join("")+'</table></div>':'<div class="empty">No shifts recorded yet.</div>';
 var perf=F&&(F.closed_jobs||F.labour_minutes||F.parts_lines)?'<div class="p5-mini">'+mini("Labour on jobs",mins(F.labour_minutes))+mini("Avg per job",F.avg_job_minutes!=null?mins(F.avg_job_minutes):"—")+mini("Parts logged",F.parts_lines)+mini("Average shift",A&&A.avg_shift_hours!=null?hh(A.avg_shift_hours)+" h":"—")+'</div>':'<div class="empty">Performance figures appear once you have completed jobs.</div>';
 var leave=d.leave.length?'<h3 class="ds-h3">Your leave</h3>'+d.leave.map(function(l){return'<div class="row"><div style="flex:1"><b>'+esc(dstr(l.from_date))+(l.to_date!==l.from_date?" – "+esc(dstr(l.to_date)):"")+'</b></div><span class="pill'+(l.status==="approved"?" ok":"")+'">'+esc(l.status)+'</span></div>'}).join(""):"";
 var cuts=[["#calendar","Calendar","▦"],["#jobs","Mechanic Jobs","⚙"],["#bookings","Bookings","✉"],["#loa","Leave","✈"],["#id","Employee ID","▣"],["#profile","My Profile","◉"]];
 if(role()!=="manager"&&role()!=="mechanic")cuts=cuts.filter(function(c){return c[0]!=="#jobs"});
 if(isM())cuts.unshift(["#mdash","Management Dashboard","★"]);
 var short='<div class="ds-cuts" role="group" aria-label="Shortcuts">'+cuts.map(function(c){return'<a href="'+c[0]+'"><i aria-hidden="true">'+c[2]+'</i>'+c[1]+'</a>'}).join("")+'</div>';
 el.innerHTML=hero+hrs+short+
  '<div class="ds-cols sp"><div class="ds-main">'+jobs+appts+'<div class="card sp">'+X.sec("◷","Recent activity","Latest job activity")+act+'</div>'+
  '<details class="card sp ds-fold2"><summary>Shift history and performance</summary>'+recent+(A&&A.pending_imports?'<p class="note">'+A.pending_imports+' imported shift(s) await manager approval and are not counted yet.</p>':"")+'<h3 class="ds-h3">Personal performance</h3>'+perf+leave+'</details></div>'+
  '<div class="ds-side">'+todo+'<div class="card sp">'+X.sec("●","Notifications","Unread")+nf+'</div>'+ach+'<div class="card sp">'+X.sec("◈","Announcements","Latest from management")+ann+'<p class="sp"><a class="btn alt sm" href="#home">All announcements</a></p></div></div></div>'+legacyNotice()}
function mini(l,v){return'<div class="p5-m"><b>'+v+'</b><span>'+esc(l)+'</span></div>'}
function shiftFlags(s){return(s.source==="imported"&&!s.verified?'<span class="pill">Imported · pending</span> ':s.source==="imported"?'<span class="pill">Imported</span> ':'')+(s.source==="manual"?'<span class="pill">Added by manager</span> ':'')+(s.capped&&!s.corrected?'<span class="pill bad">Auto-capped</span> ':'')+(s.corrected?'<span class="pill a">Corrected</span> ':'')}
function legacyLog(){try{var s=window.S;if(!s||!s.log)return[];return s.log.filter(function(x){return x&&(x.n===s.name||x.n===s.meName)&&x.s&&x.e&&x.e>x.s})}catch(e){return[]}}
function legacyNotice(){var L=legacyLog();if(!L.length)return"";return'<div class="card sp"><small class="p5-kick">Older records on this device</small><p>This device holds '+L.length+' shift(s) recorded before attendance moved to the server. They are not counted automatically and nothing has been deleted. Review and send them for approval from <a href="#profile">My Profile</a>.</p></div>'}

/* ======================= Employee ID ======================= */
var ID={};
V.id=function(){var t=ticket();setTimeout(function(){whenReady(function(){idLoad(t)})},0);return'<div id="p5-id"></div>'};
function idLoad(t){var el=q("#p5-id");if(!el||t!==MT)return;
 if(!active()){el.innerHTML=signCard("Employee ID","Your Atomic Garage identification");return}
 el.innerHTML='<div class="card"><div class="sk" style="height:300px"></div></div>';
 call("profile_get",{}).then(function(r){if(t!==MT||!q("#p5-id"))return;if(r.ok===false||!r.profile){q("#p5-id").innerHTML=failCard(msg(r,"Could not load your Employee ID."));return}
  ID.p=r.profile;ID.err="";ID.msg="";sign(ID.p.avatar_path).then(function(u){ID.url=u;idDraw()})})}
function idCard(p,url){return'<div class="p5-idc" id="p5-card"><div class="p5-idc-top"><span class="p5-idc-brand"><svg viewBox="0 0 48 48" fill="none" stroke="currentColor" stroke-width="2.6" aria-hidden="true"><ellipse cx="24" cy="24" rx="20" ry="8"/><ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(60 24 24)"/><ellipse cx="24" cy="24" rx="20" ry="8" transform="rotate(120 24 24)"/><circle cx="24" cy="24" r="3.4" fill="currentColor" stroke="none"/></svg><b>Atomic<br>Garage</b></span><span class="p5-idc-type">Employee ID</span></div>'+
  '<div class="p5-idc-body">'+avatar(url,p.display_name,"id")+'<div class="p5-idc-info"><h2>'+esc(p.display_name)+'</h2><div class="p5-idc-rank">'+esc(p.rank_display)+'</div>'+
  '<dl><div><dt>Employee ID</dt><dd class="mono">'+esc(p.employee_number||"Not issued")+'</dd></div><div><dt>Date joined</dt><dd>'+esc(dstr(p.join_date))+'</dd></div><div><dt>Status</dt><dd>'+esc(p.active?(STATUS[p.employment_status]||"Active"):"Account inactive")+'</dd></div><div><dt>Department</dt><dd>'+esc(p.department_display)+'</dd></div></dl></div></div>'+
  '<div class="p5-idc-foot"><span>Property of Atomic Garage</span><span class="mono">'+esc(p.employee_number||"")+'</span></div></div>'}
function idDraw(){var el=q("#p5-id");if(!el||!ID.p)return;var p=ID.p;
 el.innerHTML=head("▣","Employee ID","Your official Atomic Garage identification")+(ID.msg?'<div class="bk-note good" role="status">'+esc(ID.msg)+'</div>':'')+(ID.err?'<div class="jb-err" role="alert">'+esc(ID.err)+'</div>':'')+
  '<div class="g p5-idgrid">'+idCard(p,ID.url)+'<div class="card"><h3 class="hd" style="font-size:26px">Your photograph</h3><p class="note" style="margin-top:8px">Upload a photo directly. It is cropped square, resized, and stored privately in Supabase Storage for staff only. No external image links are needed.</p>'+
  '<label for="p5-photo">Choose a photo (JPG, PNG or WebP)</label><input id="p5-photo" type="file" accept="image/jpeg,image/png,image/webp"><div class="p5-btns sp"><button data-p5="id-upload"'+(ID.busy?" disabled":"")+'>Upload photo</button>'+(p.avatar_path?'<button class="alt" data-p5="id-remove"'+(ID.busy?" disabled":"")+'>Remove photo</button>':"")+'</div>'+(window.AGIDC?window.AGIDC.buttons({uid:"me",name:p.display_name,number:p.employee_number,rank:p.rank_display,dept:p.department_display,start:p.join_date,photoUrl:ID.url,photoPath:p.avatar_path}):"")+''+
  '<h3 class="hd sp" style="font-size:22px">Your details</h3><p class="note">Name, phone number and biography are edited in <a href="#profile">My Profile</a>. Rank, employee number, department, join date and employment status are set by management and cannot be changed here.</p><p class="sp"><a class="btn alt" href="#profile">Open My Profile</a></p></div></div>'}
function prepPhoto(file){
 if(["image/jpeg","image/png","image/webp"].indexOf(file.type)<0)return Promise.reject(new Error("Choose a JPG, PNG or WebP image."));
 if(file.size>8*1024*1024)return Promise.reject(new Error("That file is too large (8 MB at most)."));
 return createImageBitmap(file).then(function(bm){var s=Math.min(bm.width,bm.height),c=document.createElement("canvas");c.width=c.height=Math.min(512,s);c.getContext("2d").drawImage(bm,(bm.width-s)/2,(bm.height-s)/2,s,s,0,0,c.width,c.height);
  return new Promise(function(res,rej){c.toBlob(function(b){b&&b.size<=2*1024*1024?res(b):rej(new Error("Could not prepare that image."))},"image/jpeg",.85)})},function(){throw new Error("That file could not be read as an image.")})}
function putAvatar(path,blob){return X.token().then(function(t){return fetch(X.base+"/storage/v1/object/staff-avatars/"+path,{method:"POST",headers:{apikey:X.key,Authorization:"Bearer "+t,"Content-Type":"image/jpeg","x-upsert":"false","cache-control":"3600"},body:blob})}).then(function(r){if(!r.ok)throw new Error("The photo could not be uploaded.")})}
function delAvatar(path){if(!path)return Promise.resolve();return X.token().then(function(t){return fetch(X.base+"/storage/v1/object/staff-avatars/"+path,{method:"DELETE",headers:{apikey:X.key,Authorization:"Bearer "+t}})}).catch(function(){})}
function idPhoto(){var f=q("#p5-photo"),file=f&&f.files&&f.files[0];if(!file){ID.err="Choose a photo first.";ID.msg="";return idDraw()}
 if(ID.busy)return;ID.busy=true;ID.err=ID.msg="";var path=ID.p.user_id+"/avatar-"+Date.now().toString(36)+".jpg";
 prepPhoto(file).then(function(b){return putAvatar(path,b)}).then(function(){return call("profile_update_self",{p:{avatar_path:path}})}).then(function(r){
  if(r&&r.ok===false){delAvatar(path);throw new Error(msg(r))}AV={};ID.msg="Photo updated.";return delAvatar(r.old_avatar_path)}).then(function(){return call("profile_get",{})}).then(function(r){if(r.ok!==false){ID.p=r.profile;return sign(r.profile.avatar_path).then(function(u){ID.url=u})}})
  .catch(function(e){ID.err=e.message||"Could not update the photo."}).then(function(){ID.busy=false;idDraw();try{window.AGTB&&window.AGTB.draw(true)}catch(e){}})}
function idRemove(){if(ID.busy||!ID.p.avatar_path)return;ID.busy=true;ID.err=ID.msg="";
 call("profile_update_self",{p:{avatar_path:null}}).then(function(r){if(r&&r.ok===false)throw new Error(msg(r));AV={};ID.msg="Photo removed.";ID.p.avatar_path=null;ID.url=null;return delAvatar(r.old_avatar_path)}).catch(function(e){ID.err=e.message}).then(function(){ID.busy=false;idDraw();try{window.AGTB&&window.AGTB.draw(true)}catch(e){}})}

/* ======================= Management dashboard ======================= */
var MD={key:"month",from:null,to:null,err:""};
function rangeFor(k){var t=todayStr();return k==="today"?{from:t,to:t}:k==="week"?{from:weekStart(t),to:t}:{from:monthStart(t),to:t}}
V.mdash=function(){var t=ticket();setTimeout(function(){whenReady(function(){mdLoad(t)})},0);return'<div id="p5-md"></div>'};
function mdLoad(t){var el=q("#p5-md");if(!el||t!==MT)return;
 if(!X.hasSession()){el.innerHTML=signCard("Management Dashboard","Finance, workshop, people and alerts");return}
 if(!isM()){el.innerHTML=denied("Management Dashboard");return}
 if(MD.key!=="custom"){var r0=rangeFor(MD.key);MD.from=r0.from;MD.to=r0.to}
 if(!MD.d)el.innerHTML='<div class="card"><div class="sk" style="height:260px"></div></div>';else mdDraw();
 call("dashboard_manage",{p_from:MD.from,p_to:MD.to}).then(function(r){if(t!==MT||!q("#p5-md"))return;
  if(r.ok===false||!r.financial){MD.err=msg(r,"Could not load the dashboard.");if(!MD.d){q("#p5-md").innerHTML=failCard(MD.err);return}}else{MD.d=r;MD.err=""}mdDraw();call("invoice_settings_get",{}).then(function(x){if(!q("#p5-md"))return;var v=x&&x.ok!==false&&x.settings?(x.settings.hourly_rate==null?null:x.settings.hourly_rate):undefined;if(v!==MD.rate){MD.rate=v;mdDraw()}})})}
function rateBanner(){return MD.rate===null?'<div class="ds-setup" role="alert"><b>Setup needed: hourly labour rate is not set</b><p>Labour on quotations and invoices is shown as hours without a price, and invoices with unpriced labour cannot be issued. A manager sets the rate under Invoices \u203a Invoice settings. No rate has been assumed.</p><a class="btn sm" href="#invoices">Open invoice settings</a></div>':""}
function filterBar(){var keys=[["today","Today"],["week","This week"],["month","This month"],["custom","Custom"]];
 return'<div class="p5-filter" role="group" aria-label="Date range">'+keys.map(function(k){return'<button type="button" class="chip'+(MD.key===k[0]?" on":"")+'" data-p5="md-range" data-k="'+k[0]+'" aria-pressed="'+(MD.key===k[0])+'">'+k[1]+'</button>'}).join("")+
  '<span class="p5-dates"><label class="sr" for="md-from">From</label><input type="date" id="md-from" value="'+esc(MD.from||"")+'" max="'+todayStr()+'"><span>to</span><label class="sr" for="md-to">To</label><input type="date" id="md-to" value="'+esc(MD.to||"")+'" max="'+todayStr()+'"><button class="alt sm" data-p5="md-apply">Apply</button></span></div>'}
function niceMax(v){if(v<=0)return 4;var raw=v/4,e=Math.pow(10,Math.floor(Math.log10(raw))),f=raw/e,st=(f<=1?1:f<=2?2:f<=2.5?2.5:f<=5?5:10)*e;return st*4}
function chartSvg(S){var W=760,H=250,pl=54,pr=12,pt=14,pb=30,n=S.length;if(!n)return"";
 var mx=niceMax(Math.max.apply(null,S.map(function(x){return Math.max(Number(x.revenue),Number(x.invoiced))}).concat([1])));
 var iw=W-pl-pr,ih=H-pt-pb;function Y(v){return pt+ih-(v/mx)*ih}
 var g='';for(var i=0;i<=4;i++){var yv=mx*i/4,yy=Y(yv);g+='<line x1="'+pl+'" x2="'+(W-pr)+'" y1="'+yy+'" y2="'+yy+'" class="gl"/><text x="'+(pl-8)+'" y="'+(yy+4)+'" text-anchor="end">'+(yv>=1000?Math.round(yv/100)/10+"k":Math.round(yv))+'</text>'}
 var body="";
 if(n<=31){var bw=iw/n,w=Math.max(2,Math.min(22,bw*.36));
  S.forEach(function(x,i){var cx=pl+bw*i+bw/2,rv=Number(x.revenue),iv=Number(x.invoiced);
   body+='<g><title>'+esc(dstr(x.day))+': payments '+esc(money(rv))+', invoiced '+esc(money(iv))+'</title><rect class="bi" x="'+(cx-w-1)+'" y="'+Y(iv)+'" width="'+w+'" height="'+Math.max(0,pt+ih-Y(iv))+'" rx="2"/><rect class="br" x="'+(cx+1)+'" y="'+Y(rv)+'" width="'+w+'" height="'+Math.max(0,pt+ih-Y(rv))+'" rx="2"/></g>'});
  var every=Math.max(1,Math.ceil(n/8));S.forEach(function(x,i){if(i%every===0||i===n-1)body+='<text x="'+(pl+bw*i+bw/2)+'" y="'+(H-8)+'" text-anchor="middle">'+esc(dshort(x.day))+'</text>'})}
 else{var step=iw/(n-1);function pts(k){return S.map(function(x,i){return(pl+step*i)+","+Y(Number(x[k]))}).join(" ")}
  body+='<polyline class="li" points="'+pts("invoiced")+'" fill="none"/><polyline class="lr" points="'+pts("revenue")+'" fill="none"/>';
  var every2=Math.ceil(n/7);S.forEach(function(x,i){if(i%every2===0||i===n-1)body+='<text x="'+(pl+step*i)+'" y="'+(H-8)+'" text-anchor="middle">'+esc(dshort(x.day))+'</text>'})}
 return'<svg class="p5-chart" viewBox="0 0 '+W+' '+H+'" role="img" aria-label="Payments received and amounts invoiced per day">'+g+body+'</svg>'}
function mdDraw(){var el=q("#p5-md");if(!el||!MD.d)return;var d=MD.d,F=d.financial,O=d.operations,E=d.employees,A=d.attention;
 var per=d.from===d.to?dstr(d.from):dstr(d.from)+" – "+dstr(d.to);
 var allClear=!(A.applications_pending||A.interviews_upcoming||A.leave_pending||A.invoices_outstanding||A.low_stock_count||A.jobs_awaiting_approval||O.bookings_unassigned);
 function al(n,label,href,sub){return'<a class="p5-al'+(n?" hot":"")+'" href="'+href+'"><b>'+n+'</b><span>'+esc(label)+(sub?'<small>'+esc(sub)+'</small>':"")+'</span><i aria-hidden="true">›</i></a>'}
 var attn='<div class="card">'+X.sec("⚠","Management attention",allClear?"Nothing needs action right now":"Items waiting for a decision")+'<div class="p5-alerts">'+
  al(A.jobs_awaiting_approval,"Jobs awaiting approval","#jobs")+al(O.bookings_unassigned,"Unassigned bookings","#bookings","approved, no mechanic")+al(O.bookings_pending,"Bookings awaiting a decision","#bookings")+al(A.leave_pending,"Pending leave requests","#loa")+
  al(A.applications_pending,"Pending applications","#recruitment")+al(A.interviews_upcoming,"Interviews in the next 7 days","#recruitment")+al(A.invoices_outstanding,"Outstanding invoices","#invoices",money(F.outstanding_total)+" unpaid")+al(A.low_stock_count,"Low-stock warnings","#manager/parts")+'</div>'+
  (A.low_stock.length?'<h3 class="hd sp" style="font-size:20px">Low stock</h3><div class="p5-chiplist">'+A.low_stock.map(function(p){return'<a class="pill'+(p.stock_qty<=0?" bad":"")+'" href="#manager/parts">'+esc(p.name)+' · '+p.stock_qty+' left</a>'}).join("")+'</div>':"")+
  (A.interviews.length?'<h3 class="hd sp" style="font-size:20px">Upcoming interviews</h3>'+A.interviews.map(function(i){return'<a class="row p5-link" href="#recruitment"><div style="flex:1"><b>'+esc(i.character_name)+'</b><small>'+esc(i.role)+' · '+esc(ft(i.scheduled_at))+'</small></div><span class="pill">'+esc(String(i.status).replace(/_/g," "))+'</span></a>'}).join(""):"")+'</div>';
 var fin='<div class="card">'+X.sec("$","Financial overview","Revenue is payments actually recorded. Invoiced amounts are shown separately.")+
  '<div class="g g3 p5-tiles">'+tile("Revenue today",money(F.revenue_today),"payments received","#invoices","$")+tile("Revenue this week",money(F.revenue_week),"payments received","#invoices","$")+tile("Revenue this month",money(F.revenue_month),"payments received","#invoices","$")+'</div>'+
  '<h3 class="hd sp" style="font-size:22px">Selected period · '+esc(per)+'</h3><div class="g g4 p5-tiles">'+tile("Payments received",money(F.revenue_range),F.payments_count+" payment"+(F.payments_count===1?"":"s"),"#invoices","✓")+tile("Total invoiced",money(F.invoiced_range),F.invoiced_count+" invoice"+(F.invoiced_count===1?"":"s")+" issued · all time "+money(F.invoiced_all),"#invoices","▤")+
  tile("Outstanding balances",money(F.outstanding_total),F.outstanding_count+" unpaid invoice"+(F.outstanding_count===1?"":"s")+" (all time)","#invoices","⚠")+tile("Average invoice value",F.avg_invoice!=null?money(F.avg_invoice):"—","issued in this period","#invoices","ø")+'</div>'+
  '<h3 class="hd sp" style="font-size:22px">Revenue trend</h3><div class="p5-legend"><span><i class="br"></i>Payments received</span><span><i class="bi"></i>Invoiced</span></div>'+chartSvg(F.series)+'</div>';
 var maxw=Math.max.apply(null,O.workload.map(function(w){return w.active+w.upcoming}).concat([1]));
 var ops='<div class="card">'+X.sec("⚙","Workshop operations","Live workshop position")+'<div class="g g3 p5-tiles">'+tile("Active jobs",O.jobs_active,"in progress or paused","#jobs","⚙")+tile("Completed jobs",O.jobs_completed,"closed in the selected period","#jobs","✓")+tile("Awaiting approval",O.jobs_awaiting_approval,"submitted by mechanics","#jobs","⚠")+
  tile("Upcoming bookings",O.bookings_upcoming,"approved, from now","#calendar","▦")+tile("Unassigned bookings",O.bookings_unassigned,"approved, no mechanic","#bookings","○")+tile("Awaiting a decision",O.bookings_pending,"pending or time accepted","#bookings","◷")+'</div>'+
  '<div class="g g2 sp"><div><h3 class="hd" style="font-size:22px">Next appointments</h3>'+(O.upcoming.length?O.upcoming.map(function(b){return'<a class="row p5-link" href="#bookings"><div style="flex:1"><b>'+esc(ft(b.scheduled_at))+'</b><small>'+esc(b.reference)+' · '+esc(SVCN[b.service_type]||b.service_type)+' · '+esc(b.vehicle||"")+'</small></div>'+(b.unassigned?'<span class="pill bad">Unassigned</span>':'<span class="pill">'+esc(b.mechanic)+'</span>')+'</a>'}).join(""):'<div class="empty">No upcoming approved appointments.</div>')+'</div>'+
  '<div><h3 class="hd" style="font-size:22px">Workshop workload</h3>'+(O.workload.length?O.workload.map(function(w){var t=w.active+w.upcoming;return'<div class="p5-wl"><div><b>'+esc(w.display_name)+'</b><small>'+w.active+' in progress · '+w.upcoming+' upcoming</small></div><div class="p5-bar" role="img" aria-label="'+t+' jobs"><i style="width:'+Math.round(100*w.active/maxw)+'%" class="a"></i><i style="width:'+Math.round(100*w.upcoming/maxw)+'%"></i></div></div>'}).join(""):'<div class="empty">No mechanics yet.</div>')+'</div></div></div>';
 var emp='<div class="card">'+X.sec("☺","Employee overview","Hours and completed jobs for "+per)+'<div class="g g3 p5-tiles">'+tile("Active employees",E.active_count,"manage in Employee Management","#employees","☺")+tile("On duty now",E.on_duty_count,"currently clocked in","#employees","◉")+tile("Upcoming leave",E.upcoming_leave.length,"approved, next 30 days","#loa","✈")+'</div>'+
  '<div class="tw sp"><table><tr><th>Employee</th><th>Rank</th><th>Availability</th><th>Hours</th><th>Jobs completed</th></tr>'+E.rows.map(function(r){return'<tr><td><a href="#employees/'+esc(r.user_id)+'"><b>'+esc(r.display_name)+'</b></a></td><td>'+esc(r.rank_display)+'</td><td>'+dutyPill(r.on_shift_since,r.on_leave_today)+'</td><td>'+hrs(r.hours_range)+'</td><td>'+r.jobs_completed+'</td></tr>'}).join("")+'</table></div>'+
  (E.upcoming_leave.length?'<h3 class="hd sp" style="font-size:22px">Upcoming approved leave</h3>'+E.upcoming_leave.map(function(l){return'<a class="row p5-link" href="#loa"><div style="flex:1"><b>'+esc(l.user_name)+'</b></div><span class="pill">'+esc(dshort(l.from_date))+(l.to_date!==l.from_date?" – "+esc(dshort(l.to_date)):"")+'</span></a>'}).join(""):"")+'</div>';
 el.innerHTML=head("★","Management Dashboard","Everything is calculated from recorded invoices, payments, jobs, bookings and shifts",'<span class="p5-stamp">Updated '+esc(ft(d.now))+'</span>')+rateBanner()+filterBar()+(MD.err?'<div class="jb-err" role="alert">'+esc(MD.err)+'</div>':'')+mdBody(d,{attn:attn,fin:fin,ops:ops,emp:emp})}
var MX={at:0,d:null,busy:false};
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("[data-md-go]");if(!a)return;e.preventDefault();var t=document.getElementById(a.getAttribute("data-md-go"));if(t){t.scrollIntoView({behavior:"smooth",block:"start"});try{t.setAttribute("tabindex","-1");t.focus({preventScroll:true})}catch(x){}}});
function mdExtra(){if(MX.busy||(MX.d&&Date.now()-MX.at<30000))return;MX.busy=true;
 Promise.all([call("phase7_stats",{}).catch(function(){return null}),call("hr_dashboard",{p:{}}).catch(function(){return null}),call("invoice_list",{p:{limit:200}}).catch(function(){return null}),X.api("part_orders?select=id,reference,status&status=eq.new&limit=100").catch(function(){return null})]).then(function(r){
  MX.busy=false;MX.at=Date.now();MX.d={qi:r[0]&&r[0].ok!==false?r[0]:null,hr:r[1]&&r[1].ok===true?r[1]:null,inv:r[2]&&r[2].ok!==false&&r[2].rows?r[2].rows:null,po:Array.isArray(r[3])?r[3]:null};if(q("#p5-md"))mdDraw()})}
function mdSec(id,ico,title,sub,body){return'<section class="ds-msec" id="md-s-'+id+'" aria-labelledby="md-h-'+id+'"><div class="ds-msec-h"><i aria-hidden="true">'+ico+'</i><div><h2 id="md-h-'+id+'">'+esc(title)+'</h2><small>'+esc(sub||"")+'</small></div></div>'+body+'</section>'}
function tl(l,v,sub,href,hot){return tile(l,v,sub,href,hot?"⚠":"◆")}
function bar(label,v,max,href,cls){var w=max>0?Math.max(2,Math.round(v/max*100)):0;return'<a class="ds-bar'+(cls?" "+cls:"")+'" href="'+href+'"><span class="ds-bl">'+esc(label)+'</span><span class="ds-bt"><i style="width:'+(v>0?w:0)+'%"></i></span><b>'+v+'</b></a>'}
function mdBody(d,P){var F=d.financial,A=d.attention,O=d.operations,x=MX.d||{},qi=x.qi,hr=x.hr;if(!MX.d)setTimeout(mdExtra,0);else if(Date.now()-MX.at>30000)setTimeout(mdExtra,0);
 var per=d.from===d.to?dstr(d.from):dstr(d.from)+" – "+dstr(d.to);
 var kpi='<div class="ds-kpis" aria-label="Headline figures for '+esc(per)+'"><div class="ds-kpi"><small>Payments received</small><b>'+money(F.revenue_range)+'</b><span>'+F.payments_count+' recorded payment'+(F.payments_count===1?"":"s")+' · '+esc(per)+'</span></div>'+
  '<div class="ds-kpi"><small>Invoiced</small><b>'+money(F.invoiced_range)+'</b><span>'+F.invoiced_count+' invoice'+(F.invoiced_count===1?"":"s")+' issued · '+esc(per)+'</span></div>'+
  '<div class="ds-kpi warn"><small>Outstanding invoices</small><b>'+money(F.outstanding_total)+'</b><span>'+F.outstanding_count+' unpaid · all time</span></div>'+
  '<div class="ds-kpi pot"><small>Potential quotation revenue</small><b>'+(qi?money(qi.potential_revenue):"…")+'</b><span>quoted, not invoiced or paid. Not income.</span></div></div>';
 /* quotations and inspections */
 var qiH=qi?(function(){var m=Math.max(qi.quotes_awaiting_approval,qi.quotes_awaiting_customer,qi.quotes_accepted,qi.quotes_declined,1);
   return'<div id="qi-stats" class="ds-two"><div><h3 class="ds-h3">Quotation pipeline</h3><div class="ds-bars" role="img" aria-label="Quotations by stage">'+bar("Awaiting manager approval",qi.quotes_awaiting_approval,m,"#quotations")+bar("Awaiting customer",qi.quotes_awaiting_customer,m,"#quotations")+bar("Accepted",qi.quotes_accepted,m,"#quotations","ok")+bar("Declined",qi.quotes_declined,m,"#quotations","bad")+'</div><p class="note">Acceptance rate: <b>'+(qi.acceptance_rate==null?"not enough answered quotations":qi.acceptance_rate+"% of answered")+'</b>. Additional repairs awaiting: <b>'+qi.supplementary_awaiting+'</b>.</p></div>'+
   '<div><h3 class="ds-h3">Inspections</h3><div class="ds-bars">'+bar("Drafts to complete",qi.inspections_draft,Math.max(qi.inspections_draft,qi.inspections_completed,1),"#inspections")+bar("Completed on record",qi.inspections_completed,Math.max(qi.inspections_draft,qi.inspections_completed,1),"#inspections","ok")+bar("Vehicles with critical faults",qi.vehicles_critical,Math.max(qi.inspections_draft,qi.inspections_completed,qi.vehicles_critical,1),"#inspections","bad")+'</div></div></div>'})():'<div class="empty" id="qi-stats">Inspection and quotation figures are loading or not available.</div>';
 /* outstanding invoices */
 var due=x.inv?x.inv.filter(function(i){return i.status==="issued"&&Number(i.balance)>0}).sort(function(a,b){return Date.parse(a.issued_at||0)-Date.parse(b.issued_at||0)}):null;
 var invH=due?(due.length?'<div class="tw"><table class="ds-tbl"><tr><th>Invoice</th><th>Customer</th><th>Issued</th><th class="r">Total</th><th class="r">Balance</th></tr>'+due.slice(0,6).map(function(i){return'<tr><td><a href="#invoices">'+esc(i.number||i.booking_reference||"Invoice")+'</a></td><td>'+esc(i.customer_name||"")+'</td><td>'+esc(i.issued_at?dstr(i.issued_at):"—")+'</td><td class="r">'+money(i.total)+'</td><td class="r"><b>'+money(i.balance)+'</b></td></tr>'}).join("")+'</table></div>'+(due.length>6?'<p class="note">Showing the 6 oldest of '+due.length+' unpaid invoices.</p>':""):'<div class="empty">No unpaid invoices.</div>'):'<div class="empty">Invoice list not available.</div>';
 invH+='<p class="sp"><a class="btn alt sm" href="#invoices">Open invoices</a></p>';
 /* HR */
 var hrH=hr?'<div id="hr-md" class="g g5 p5-tiles">'+tl("On duty now",hr.on_duty,"clocked in","#hr")+tl("On probation",hr.on_probation,hr.overdue_probation_reviews+" review(s) overdue","#hr/prob",hr.overdue_probation_reviews>0)+tl("Active disciplinary records",hr.active_discipline,"active or appealed","#hr/dir")+tl("Outstanding training",hr.outstanding_training,hr.overdue_training+" overdue","#hr/train",hr.overdue_training>0)+tl("Expiring qualifications",hr.expiring_qualifications,"or already expired","#hr/dir",hr.expiring_qualifications>0)+'</div><p class="sp"><a class="btn alt sm" href="#hr">Open HR & Personnel</a></p>':'<div class="empty" id="hr-md">HR figures are loading or not available.</div>';
 /* inventory */
 var ls=A.low_stock||[],po=x.po;
 var invt='<div class="g g3 p5-tiles">'+tl("Low or out of stock",A.low_stock_count,"parts at or below their level","#manager/parts",A.low_stock_count>0)+tl("Out of stock",ls.filter(function(p){return p.stock_qty<=0}).length,"showing now","#manager/parts",ls.some(function(p){return p.stock_qty<=0}))+tl("Parts orders to prepare",po?po.length:"—","status New","#manager/parts",po&&po.length>0)+'</div>'+(ls.length?'<div class="p5-chiplist sp">'+ls.map(function(p){return'<a class="pill'+(p.stock_qty<=0?" bad":"")+'" href="#manager/parts">'+esc(p.name)+' · '+p.stock_qty+' left</a>'}).join("")+'</div>':'<div class="empty sp">No parts are low on stock.</div>');
 var nav=[["attn","Attention"],["fin","Finance"],["ops","Workshop & bookings"],["qi","Inspections & quotes"],["inv","Invoices"],["ppl","Employees"],["hr","HR"],["stock","Inventory"]];
 return kpi+'<div class="ds-md"><div class="ds-secnav" role="navigation" aria-label="Dashboard sections">'+nav.map(function(n){return'<a href="#mdash" data-md-go="md-s-'+n[0]+'">'+n[1]+'</a>'}).join("")+'</div><div class="ds-msecs">'+
  mdSec("attn","⚠","Management attention","Items waiting for a decision",P.attn)+mdSec("fin","$","Financial performance","Revenue is payments actually recorded. Invoiced amounts are shown separately.",P.fin)+
  mdSec("ops","⚙","Workshop operations, bookings and appointments","Live workshop position",P.ops)+mdSec("qi","◎","Inspections and quotations","Potential revenue is not income",qiH)+
  mdSec("inv","$","Outstanding invoices","Oldest unpaid first",invH)+mdSec("ppl","☺","Employee activity and attendance","Hours and completed jobs for "+per,P.emp)+
  mdSec("hr","★","HR requirements","Probation, training, qualifications and records",hrH)+mdSec("stock","▦","Inventory and stock alerts","Stock levels and parts orders",invt)+'</div></div>'}

/* ======================= Employee Management ======================= */
var EM={q:"",f:"all",rows:null,sel:null,d:null,err:"",msg:"",busy:false,per:"30",tab:"daily",inv:null,newCode:null};
V.employees=function(){var t=ticket();setTimeout(function(){whenReady(function(){emLoad(t)})},0);return'<div id="p5-em"></div>'};
function emSub(){return(location.hash||"").slice(1).split("/")[1]||""}
function emLoad(t){var el=q("#p5-em");if(!el||t!==MT)return;
 if(!X.hasSession()){el.innerHTML=signCard("Employee Management","Staff directory and attendance");return}
 if(!isM()){el.innerHTML=denied("Employee Management");return}
 el.innerHTML='<div class="card"><div class="sk" style="height:240px"></div></div>';
 call("employee_directory",{}).then(function(r){if(t!==MT||!q("#p5-em"))return;if(r.ok===false||!r.rows){q("#p5-em").innerHTML=failCard(msg(r,"Could not load employees."));return}EM.rows=r.rows;EM.err=EM.msg="";
  var sub=emSub();if(sub){emOpen(sub,t)}else{EM.sel=null;EM.d=null;emSignAll().then(emList);loadInvites()}})}
function emSignAll(){return Promise.all((EM.rows||[]).map(function(r){return sign(r.avatar_path).then(function(u){r.url=u})}))}
function loadInvites(){return X.api("staff_invites?select=id,role,label,created_at,expires_at,used_at&order=created_at.desc&limit=30").then(function(r){EM.inv=r||[];if(!emSub())emList()}).catch(function(){EM.inv=[]})}
function emMatch(r){var s=EM.q.trim().toLowerCase();if(s&&(r.display_name+" "+(r.employee_number||"")+" "+r.rank_display+" "+(r.department||"")).toLowerCase().indexOf(s)<0)return false;
 if(EM.f==="active")return r.active;if(EM.f==="inactive")return!r.active;if(EM.f==="duty")return!!r.on_shift_since;return true}
X.pgState("emp",function(){emList()});
function emList(){var el=q("#p5-em");if(!el||!EM.rows)return;var rows=EM.rows.filter(emMatch),nAll=rows.length;rows=X.pgSlice("emp",rows);
 var onDuty=EM.rows.filter(function(r){return r.on_shift_since}).length;
 var tbl=rows.length?'<div class="tw"><table class="p5-dir"><tr><th>Employee</th><th>Employee ID</th><th>Status</th><th>Joined</th><th>Duty</th><th>Hours (month)</th><th>Hours (total)</th><th>Jobs done</th></tr>'+rows.map(function(r){return'<tr class="p5-rowlink" tabindex="0" data-p5="em-open" data-id="'+esc(r.user_id)+'"><td><div class="p5-who">'+avatar(r.url,r.display_name,"sm")+'<div><b>'+esc(r.display_name)+'</b><small>'+esc(r.rank_display)+'</small></div></div></td><td class="mono">'+esc(r.employee_number||"—")+'</td><td>'+statusPill(r.employment_status,r.active)+'</td><td>'+esc(dstr(r.join_date))+'</td><td>'+dutyPill(r.on_shift_since)+'</td><td>'+hrs(r.hours_month)+'</td><td>'+hrs(r.hours_total)+'</td><td>'+r.jobs_completed+'</td></tr>'}).join("")+'</table></div>'+(nAll>25?X.pgBar("emp",nAll,"employees"):""):'<div class="empty">No employees match.</div>';
 var inv='<div class="card sp">'+X.sec("✉","Invite an employee","Create a one-time sign-up code")+(EM.newCode?'<div class="bk-note good" role="status">Code created: <b class="mono">'+esc(EM.newCode)+'</b><br><small>Give this to the new employee now. It is shown once and expires in 7 days.</small></div>':"")+
  '<div class="p5-inl"><div><label for="inv-role">Role</label><select id="inv-role"><option value="mechanic">Mechanic</option><option value="hr">Human Resources</option><option value="manager">Manager</option></select></div><div style="flex:1"><label for="inv-label">Label (who is it for?)</label><input id="inv-label" maxlength="60"></div><button data-p5="inv-create">Create invite</button></div>'+
  ((EM.inv||[]).filter(function(i){return!i.used_at}).length?'<div class="tw sp"><table><tr><th>Label</th><th>Role</th><th>Expires</th><th></th></tr>'+EM.inv.filter(function(i){return!i.used_at}).map(function(i){return'<tr><td>'+esc(i.label||"—")+'</td><td>'+esc(i.role)+'</td><td>'+esc(ft(i.expires_at))+'</td><td><button class="alt sm" data-p5="inv-revoke" data-id="'+esc(i.id)+'">Revoke</button></td></tr>'}).join("")+'</table></div>':'')+'</div>';
 el.innerHTML=head("☰","Employee Management","Staff directory, ranks, attendance and accounts",'<a class="btn alt sm" href="#manager/attendance">Review imported shifts</a>')+(EM.err?'<div class="jb-err" role="alert">'+esc(EM.err)+'</div>':'')+(EM.msg?'<div class="bk-note good" role="status">'+esc(EM.msg)+'</div>':'')+
  '<div class="g g3 p5-tiles">'+tile("Employees",EM.rows.filter(function(r){return r.active}).length,EM.rows.length+" accounts in total","","☺")+tile("On duty now",onDuty,"clocked in","","◉")+tile("Hours this month",hh(EM.rows.reduce(function(n,r){return n+Number(r.hours_month)},0)),"all employees","","◷")+'</div>'+
  '<div class="card sp"><div class="p5-toolbar"><div style="flex:1;min-width:200px"><label for="em-q" class="sr">Search employees</label><input id="em-q" type="search" placeholder="Search by name, employee ID, rank or department" value="'+esc(EM.q)+'"></div><div class="p5-filter" role="group" aria-label="Filter">'+[["all","All"],["active","Active"],["inactive","Inactive"],["duty","On duty"]].map(function(f){return'<button type="button" class="chip'+(EM.f===f[0]?" on":"")+'" data-p5="em-filter" data-k="'+f[0]+'" aria-pressed="'+(EM.f===f[0])+'">'+f[1]+'</button>'}).join("")+'</div></div>'+tbl+'</div>'+inv+legacyPanel();
 var s=q("#em-q");if(s&&EM._focus){s.focus();try{s.setSelectionRange(s.value.length,s.value.length)}catch(e){}}EM._focus=false}
function legacyPanel(){var c=[],l=[];try{c=(window.S&&window.S.crew)||[];l=(window.S&&window.S.log)||[]}catch(e){}if(!c.length&&!l.length)return"";
 return'<div class="card sp">'+X.sec("▤","Older records on this device","Review before removing anything")+'<p>This browser still holds records from the earlier device-only crew roster: <b>'+c.length+'</b> roster entr'+(c.length===1?"y":"ies")+' and <b>'+l.length+'</b> logged shift'+(l.length===1?"":"s")+'. They are <b>not</b> used for payroll, hours or any figure in the portal, and nothing has been deleted. Download a backup if you want to keep them.</p><div class="p5-btns"><button class="alt" data-p5="legacy-dl">Download backup (JSON)</button></div></div>'}
function emOpen(uid,t){EM.sel=uid;EM.d=null;EM.err=EM.msg="";var el=q("#p5-em");if(el)el.innerHTML='<div class="card"><div class="sk" style="height:260px"></div></div>';
 var to=todayStr(),from=addDays(to,-(+EM.per-1));
 Promise.all([call("profile_get",{p_user:uid}),call("profile_stats",{p_user:uid}),call("attendance_history",{p_user:uid,p_from:from,p_to:to}),X.api("staff_audit?select=action,actor_name,actor_role,reason,before,after,at&subject_id=eq."+encodeURIComponent(uid)+"&order=at.desc&limit=25").catch(function(){return[]})]).then(function(r){
  if(t&&t!==MT)return;if(!q("#p5-em"))return;for(var i=0;i<3;i++)if(r[i].ok===false){q("#p5-em").innerHTML=failCard(msg(r[i]));return}
  EM.d={p:r[0].profile,s:r[1],h:r[2],a:r[3]||[],edit:null};sign(EM.d.p.avatar_path).then(function(u){EM.d.url=u;emDetail()})})}
function dtLocal(x){if(!x)return"";var d=new Date(x);return isNaN(d)?"":d.getUTCFullYear()+"-"+p2(d.getUTCMonth()+1)+"-"+p2(d.getUTCDate())+"T"+p2(d.getUTCHours())+":"+p2(d.getUTCMinutes())}
function utcIso(v){if(!v)return null;var d=new Date(v+":00Z");return isNaN(d)?null:d.toISOString()}
function opt(v,l,sel){return'<option value="'+esc(v)+'"'+(v===sel?" selected":"")+'>'+esc(l)+'</option>'}
function emDetail(){var el=q("#p5-em");if(!el||!EM.d)return;var D=EM.d,p=D.p,A=D.s.attendance,J=D.s.jobs,F=D.s.performance,H=D.h,self=ST.me&&p.user_id===ST.me.user_id;
 var f=EM.f2||{};
 var top='<div class="card"><div class="p5-me-l">'+avatar(D.url,p.display_name,"xl")+'<div style="flex:1"><small class="p5-kick">'+esc(p.rank_display)+' · '+esc(p.employee_number||"No employee ID")+'</small><h1>'+esc(p.display_name)+'</h1><div class="p5-pills">'+statusPill(p.employment_status,p.active)+dutyPill(A.on_shift_since)+'<span class="pill">'+esc(p.department_display)+'</span><span class="pill">Joined '+esc(dstr(p.join_date))+(p.join_is_recorded?"":" (account created)")+'</span></div>'+(p.bio?'<p class="note">'+esc(p.bio)+'</p>':"")+'</div></div></div>';
 var manage='<div class="card sp">'+X.sec("⚒","Employee record","Only managers can change these. Every change is audited.")+'<div class="g g3"><div><label for="ed-rank">Rank</label><input id="ed-rank" maxlength="40" value="'+esc(f.rank!=null?f.rank:(p.rank_is_set?p.rank_title:""))+'" placeholder="'+esc(p.rank_display)+'"></div>'+
  '<div><label for="ed-dept">Department</label><input id="ed-dept" maxlength="40" value="'+esc(f.dept!=null?f.dept:(p.department_is_set?p.department:""))+'" placeholder="'+esc(p.department_display)+'"></div>'+
  '<div><label for="ed-hired">Date joined</label><input id="ed-hired" type="date" value="'+esc(f.hired!=null?f.hired:(p.hired_at||""))+'" max="'+todayStr()+'"></div>'+
  '<div><label for="ed-num">Employee ID</label><input id="ed-num" maxlength="20" value="'+esc(f.num!=null?f.num:(p.employee_number||""))+'"></div>'+
  '<div><label for="ed-stat">Employment status</label><select id="ed-stat">'+Object.keys(STATUS).map(function(k){return opt(k,STATUS[k],f.stat!=null?f.stat:p.employment_status)}).join("")+'</select></div></div>'+
  '<div class="p5-btns sp"><button data-p5="em-save-profile"'+(EM.busy?" disabled":"")+'>Save employee</button></div>'+
  '<h3 class="hd sp" style="font-size:22px">Account</h3><div class="g g3"><div><label for="ed-role">Access role</label><select id="ed-role">'+[["mechanic","Mechanic"],["hr","Human Resources"],["manager","Manager"]].map(function(r){return opt(r[0],r[1],f.role!=null?f.role:p.role)}).join("")+'</select></div><div><label for="ed-act">Account</label><select id="ed-act">'+opt("1","Active",(f.act!=null?f.act:(p.active?"1":"0")))+opt("0","Deactivated (cannot sign in to the portal)",(f.act!=null?f.act:(p.active?"1":"0")))+'</select></div></div>'+
  '<div class="p5-btns sp"><button class="alt" data-p5="em-save-member"'+(EM.busy?" disabled":"")+'>Save account</button></div>'+(self?'<p class="note">This is your own account. The database always keeps at least one active manager.</p>':"")+'</div>';
 var stats='<div class="g g2 sp"><div class="card">'+X.sec("◷","Attendance summary","Verified shifts from the server clock")+'<div class="p5-mini">'+mini("Total hours",hrs(A.total_hours))+mini("This week",hrs(A.week_hours))+mini("Last 30 days",hrs(A.last30_hours))+mini("Shifts",A.shifts_completed)+'</div>'+(A.flagged_shifts?'<p class="note">'+A.flagged_shifts+' shift(s) were auto-capped and can be corrected below.</p>':"")+(A.pending_imports?'<p class="note">'+A.pending_imports+' imported shift(s) ('+hrs(A.pending_import_hours)+') await approval in <a href="#manager/attendance">Attendance &amp; profiles</a>.</p>':"")+'</div>'+
  '<div class="card">'+X.sec("★","Operational performance","From jobs and parts records")+'<div class="p5-mini">'+mini("Assigned",J.assigned)+mini("In progress",J.in_progress)+mini("Awaiting review",J.awaiting_review)+mini("Completed",J.completed)+'</div><div class="p5-mini sp">'+mini("Labour logged",mins(F.labour_minutes))+mini("Avg per job",F.avg_job_minutes!=null?mins(F.avg_job_minutes):"—")+mini("First-time approval",F.first_time_rate!=null?F.first_time_rate+"%":"—")+mini("Parts logged",F.parts_lines)+'</div></div></div>';
 var tabs=[["daily","Daily"],["weekly","Weekly"],["monthly","Monthly"],["shifts","Shifts"]];
 var agg=EM.tab==="daily"?H.daily.map(function(x){return[dstr(x.day),x.hours,x.shifts]}).reverse():EM.tab==="weekly"?H.weekly.map(function(x){return["Week of "+dstr(x.week_start),x.hours,x.shifts]}).reverse():H.monthly.map(function(x){return[new Date(x.month_start+"T12:00:00Z").toLocaleDateString("en-GB",{month:"long",year:"numeric",timeZone:"UTC"}),x.hours,x.shifts]}).reverse();
 var body=EM.tab==="shifts"?shiftTable(H.shifts):(agg.length?'<div class="tw"><table><tr><th>Period</th><th>Hours</th><th>Shifts</th></tr>'+agg.map(function(a){return'<tr><td>'+esc(a[0])+'</td><td>'+hrs(a[1])+'</td><td>'+a[2]+'</td></tr>'}).join("")+'</table></div>':'<div class="empty">No verified shifts in this period.</div>');
 var att='<div class="card sp">'+X.sec("◷","Attendance history",dstr(H.from)+" – "+dstr(H.to))+'<div class="p5-toolbar"><div class="p5-filter" role="group" aria-label="View">'+tabs.map(function(t){return'<button type="button" class="chip'+(EM.tab===t[0]?" on":"")+'" data-p5="em-tab" data-k="'+t[0]+'" aria-pressed="'+(EM.tab===t[0])+'">'+t[1]+'</button>'}).join("")+'</div><div><label for="em-per" class="sr">Period</label><select id="em-per">'+[["7","Last 7 days"],["30","Last 30 days"],["90","Last 90 days"],["365","Last 12 months"]].map(function(o){return opt(o[0],o[1],EM.per)}).join("")+'</select></div></div>'+body+
  '<h3 class="hd sp" style="font-size:22px">Add a missed shift</h3><div class="g g3"><div><label for="ad-s">Start (UTC)</label><input id="ad-s" type="datetime-local" value="'+esc(f.as||"")+'"></div><div><label for="ad-e">End (UTC)</label><input id="ad-e" type="datetime-local" value="'+esc(f.ae||"")+'"></div><div><label for="ad-r">Reason (required)</label><input id="ad-r" maxlength="300" value="'+esc(f.ar||"")+'"></div></div><div class="p5-btns sp"><button class="alt" data-p5="shift-add">Add shift</button></div></div>';
 var aud='<div class="card sp">'+X.sec("▤","Audit trail","Management actions on this employee")+(D.a.length?'<div class="tw"><table><tr><th>When</th><th>Action</th><th>By</th><th>Reason</th></tr>'+D.a.map(function(a){return'<tr><td>'+esc(ft(a.at))+'</td><td>'+esc(String(a.action).replace(/_/g," "))+'</td><td>'+esc(a.actor_name)+' ('+esc(a.actor_role)+')</td><td>'+esc(a.reason||"—")+'</td></tr>'}).join("")+'</table></div>':'<div class="empty">No management actions recorded yet.</div>')+'</div>';
 el.innerHTML='<p class="p5-back"><a href="#employees">← Staff directory</a></p>'+(EM.err?'<div class="jb-err" role="alert">'+esc(EM.err)+'</div>':'')+(EM.msg?'<div class="bk-note good" role="status">'+esc(EM.msg)+'</div>':'')+top+manage+stats+att+aud}
function shiftTable(S){if(!S.length)return'<div class="empty">No shifts in this period.</div>';
 return'<div class="tw"><table><tr><th>Start</th><th>End</th><th>Length</th><th></th><th></th></tr>'+S.map(function(s){var ed=EM.edit===s.id;
  return'<tr><td>'+esc(ft(s.started_at))+'</td><td>'+(s.ended_at?esc(ft(s.ended_at)):'<b>running</b>')+'</td><td>'+esc(dur(s.started_at,s.ended_at))+'</td><td>'+shiftFlags(s)+'</td><td>'+(s.ended_at?'<button class="alt sm" data-p5="shift-edit" data-id="'+esc(s.id)+'">'+(ed?"Close":"Correct")+'</button>':'')+'</td></tr>'+
  (ed?'<tr><td colspan="5"><div class="p5-corr"><div class="g g3"><div><label for="cr-s">Start (UTC)</label><input id="cr-s" type="datetime-local" value="'+esc(dtLocal(s.started_at))+'"></div><div><label for="cr-e">End (UTC)</label><input id="cr-e" type="datetime-local" value="'+esc(dtLocal(s.ended_at))+'"></div><div><label for="cr-r">Reason (required)</label><input id="cr-r" maxlength="300"></div></div><div class="p5-btns sp"><button data-p5="shift-save" data-id="'+esc(s.id)+'">Save correction</button><button class="alt" data-p5="shift-del" data-id="'+esc(s.id)+'">Delete shift</button></div><small>The original times are kept in the audit trail.</small></div></td></tr>':"")}).join("")+'</table></div>'}
EM.edit=null;
function emAct(fn,args,ok,after){if(EM.busy)return;EM.busy=true;EM.err=EM.msg="";var t=MT;
 call(fn,args).then(function(r){if(r&&r.ok===false){EM.err=msg(r);EM.busy=false;if(EM.sel)emDetail();else emList();return}
  EM.msg=ok;EM.busy=false;if(after)after();
  if(EM.sel)return Promise.all([call("employee_directory",{}),call("profile_get",{p_user:EM.sel}),call("profile_stats",{p_user:EM.sel}),call("attendance_history",{p_user:EM.sel,p_from:addDays(todayStr(),-(+EM.per-1)),p_to:todayStr()}),X.api("staff_audit?select=action,actor_name,actor_role,reason,before,after,at&subject_id=eq."+encodeURIComponent(EM.sel)+"&order=at.desc&limit=25").catch(function(){return[]})]).then(function(x){
    if(x[0].ok!==false)EM.rows=x[0].rows;if(x[1].ok!==false&&x[2].ok!==false&&x[3].ok!==false){EM.d.p=x[1].profile;EM.d.s=x[2];EM.d.h=x[3];EM.d.a=x[4]||[];return sign(x[1].profile.avatar_path).then(function(u){EM.d.url=u})}}).then(function(){emDetail()});
  return call("employee_directory",{}).then(function(x){if(x.ok!==false){EM.rows=x.rows;return emSignAll()}}).then(emList)})}
function gv(id){var e=document.getElementById(id);return e?e.value:""}

/* ======================= events ======================= */
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-p5]");if(!b||b.disabled)return;var a=b.dataset.p5,id=b.dataset.id,k=b.dataset.k;
 if(a==="reload"){route()}
 else if(a==="ann-post"){var t=gv("an-t").trim();if(!t){HO.err="Enter a title.";return homeDraw()}HO.err="";call("announcement_post",{p:{title:t,body:gv("an-b"),pinned:!!(q("#an-p")&&q("#an-p").checked)}}).then(function(r){if(r.ok===false){HO.err=msg(r);return homeDraw()}return call("announcement_list",{}).then(function(x){HO.a=(x&&x.rows)||[];homeDraw()})})}
 else if(a==="ann-del"){if(!window.confirm("Delete this announcement?"))return;call("announcement_delete",{p_id:id}).then(function(r){if(r.ok===false){HO.err=msg(r);return homeDraw()}return call("announcement_list",{}).then(function(x){HO.a=(x&&x.rows)||[];homeDraw()})})}
 else if(a==="id-upload")idPhoto();
 else if(a==="id-remove")idRemove();
 else if(a==="id-print")window.print();
 else if(a==="md-range"){MD.key=k;if(k==="custom"){var c=q("#md-from");if(c)c.focus();return mdDraw()}mdLoad(MT)}
 else if(a==="md-apply"){var f=gv("md-from"),t2=gv("md-to");if(!f||!t2){MD.err="Choose both dates.";return mdDraw()}if(f>t2){MD.err="The start date cannot be after the end date.";return mdDraw()}MD.key="custom";MD.from=f;MD.to=t2;mdLoad(MT)}
 else if(a==="em-filter"){EM.f=k;X.pgReset("emp");emList()}
 else if(a==="em-open"){location.hash="#employees/"+id}
 else if(a==="em-tab"){EM.tab=k;emDetail()}
 else if(a==="inv-create"){emAct("staff_create_invite",{p_role:gv("inv-role"),p_label:gv("inv-label")},"Invite created.",null);}
 else if(a==="inv-revoke"){if(!window.confirm("Revoke this invite?"))return;emAct("staff_revoke_invite",{p_id:id},"Invite revoked.",function(){loadInvites()})}
 else if(a==="em-save-profile"){EM.f2={};var pl={rank_title:gv("ed-rank"),department:gv("ed-dept"),hired_at:gv("ed-hired"),employee_number:gv("ed-num"),employment_status:gv("ed-stat")};emAct("staff_update_profile",{p_user:EM.sel,p:pl},"Employee saved.",null)}
 else if(a==="em-save-member"){var nm=gv("ed-act")==="1",wasActive=EM.d.p.active;if(wasActive&&!nm&&!window.confirm("Deactivate "+EM.d.p.display_name+"? They will no longer be able to use the portal. Their records are kept."))return;emAct("staff_update_member",{p_user:EM.sel,p_role:gv("ed-role"),p_active:nm},"Account saved.",null)}
 else if(a==="shift-edit"){EM.edit=EM.edit===id?null:id;emDetail()}
 else if(a==="shift-save"){var pp={reason:gv("cr-r")},cs=utcIso(gv("cr-s")),ce=utcIso(gv("cr-e"));if(cs)pp.started_at=cs;if(ce)pp.ended_at=ce;emAct("staff_shift_correct",{p_shift:id,p:pp},"Shift corrected. The original is kept in the audit trail.",function(){EM.edit=null})}
 else if(a==="shift-del"){if(!window.confirm("Delete this shift? The audit trail keeps a record of it."))return;emAct("staff_shift_delete",{p_shift:id,p_reason:gv("cr-r")},"Shift deleted.",function(){EM.edit=null})}
 else if(a==="shift-add"){EM.f2={as:gv("ad-s"),ae:gv("ad-e"),ar:gv("ad-r")};emAct("staff_shift_add",{p_user:EM.sel,p:{started_at:utcIso(gv("ad-s")),ended_at:utcIso(gv("ad-e")),reason:gv("ad-r")}},"Shift added.",function(){EM.f2={}})}
 else if(a==="legacy-dl"){try{var blob=new Blob([JSON.stringify({exported:new Date().toISOString(),crew:window.S.crew,log:window.S.log,legends:window.S.legends,news:window.S.news},null,1)],{type:"application/json"}),u=URL.createObjectURL(blob),l=document.createElement("a");l.href=u;l.download="atomic-garage-device-records.json";document.body.appendChild(l);l.click();l.remove();setTimeout(function(){URL.revokeObjectURL(u)},500)}catch(x){}}
});
document.addEventListener("keydown",function(e){if((e.key==="Enter"||e.key===" ")&&e.target.classList&&e.target.classList.contains("p5-rowlink")){e.preventDefault();e.target.click()}});
document.addEventListener("input",function(e){var t=e.target;if(!t)return;if(t.id==="em-q"){EM.q=t.value;X.pgReset("emp");EM._focus=true;clearTimeout(EM._t);EM._t=setTimeout(emList,120)}
 else if(/^ed-/.test(t.id||"")){EM.f2=EM.f2||{};var m={"ed-rank":"rank","ed-dept":"dept","ed-hired":"hired","ed-num":"num","ed-stat":"stat","ed-role":"role","ed-act":"act"}[t.id];if(m)EM.f2[m]=t.value}});
document.addEventListener("change",function(e){var t=e.target;if(t&&t.id==="em-per"){EM.per=t.value;if(EM.sel)emOpen(EM.sel,MT)}});
window.addEventListener("hashchange",function(){if((location.hash||"").indexOf("#employees")===0&&EM.rows&&!q("#p5-em")){}});
window.P5={buildNav:buildNav};
/* the first route() ran before this module registered: re-dispatch for the pages it owns */
buildNav(true);
(function(){var h=viewOf();if(["home","dashboard","id","mdash","employees",""].indexOf(h)>-1||!(location.hash||"").length)setTimeout(function(){try{window.dispatchEvent(new Event("hashchange"))}catch(e){}},0)})();
})();
