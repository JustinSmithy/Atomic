/* ===== Atomic Garage: Business Setup Centre (v1.0.2) =====
   Management's launch-readiness page. Every setting is read from the live system and reported as Configured, Incomplete or Needs attention.
   The simple settings (company information, labour rate, payment terms) can be entered right here through the SAME save functions the
   existing screens use; everything else links to its existing screen. Nothing is invented or filled in automatically, and nothing
   here blocks bookings, jobs or invoices. */
(function(){"use strict";
var X=window.AGX;if(!X||!window.V)return;
var esc=X.esc,SU={rows:null,busy:false,open:"",msg:"",err:"",data:{}};
function q(s){return document.querySelector(s)}
function safe(p){return p.then(function(r){return{ok:true,r:r}},function(e){if(e&&e.message==="auth")throw e;return{ok:false}})}
function api(path){return safe(X.api(path))}
function rpc(n,a){return safe(X.rpc(n,a).then(function(r){if(r&&r.ok===false)throw new Error(r.message||"x");return r}))}
function blank(v){return v==null||String(v).trim()===""}
var CAPKEY="ag_cap_reviewed";
function capReviewed(){try{return localStorage.getItem(CAPKEY)==="1"}catch(e){return false}}
function load(){SU.busy=true;
  return Promise.all([rpc("invoice_settings_get",{}),api("booking_config?select=*&id=eq.1"),api("booking_hours?select=*&order=weekday"),
    api("site_settings?select=business_name,tagline,phone,email,location_text,hours_text,contact_text,discord_url,service_prices,booking_note&id=eq.1"),
    api("site_services?select=key,title,published,featured"),api("gallery_items?select=id,published,featured"),api("site_team?select=*&limit=50"),
    api("recruitment_roles?select=role,title,is_open,is_public,responsibilities,requirements"),rpc("hr_ranks_list",{}),rpc("hr_prog_list",{}),rpc("fin_account_list",{}),rpc("fin_comp_overview",{}),rpc("fin_inventory_costs",{p:{page:0,per:1}})]).then(function(a){
    var rows=[],D=SU.data={};
    function T(id,grp,st,label,detail,acts,form,help){rows.push({id:id,g:grp,s:st,label:label,detail:detail,acts:acts||[],form:form||"",help:help||""})}
    var inv=a[0].ok&&a[0].r&&a[0].r.settings;D.inv=inv||{};
    if(!inv){T("labour","ess","attention","Hourly labour rate","Could not be checked.",[["Open invoice settings","#invoices/settings"]]);T("terms","ess","attention","Invoice payment terms","Could not be checked.",[["Open invoice settings","#invoices/settings"]])}
    else{T("labour","ess",blank(inv.hourly_rate)?"incomplete":"ok","Hourly labour rate",blank(inv.hourly_rate)?"Not set. Labour is shown as hours only on quotations and cannot be priced on invoices until management enters a rate.":"Set to $"+Number(inv.hourly_rate).toFixed(2)+" per hour.",[["Open invoice settings","#invoices/settings"]],"labour","labour-rate");
      T("terms","ess",blank(inv.payment_terms)?"incomplete":"ok","Invoice payment terms",blank(inv.payment_terms)?"Not set. Invoices will print without payment terms.":"Set: "+String(inv.payment_terms).slice(0,140)+(String(inv.payment_terms).length>140?"…":""),[["Open invoice settings","#invoices/settings"]],"terms")}
    var site=a[3].ok&&a[3].r&&a[3].r[0];D.site=site||{};
    if(site){var need=[["business_name","business name"],["phone","phone"],["email","email"],["location_text","address or location"],["hours_text","opening hours text"],["contact_text","contact text"]],m=need.filter(function(n){return blank(site[n[0]])}).map(function(n){return n[1]});
      T("company","ess",m.length===0?"ok":m.length===need.length?"incomplete":"incomplete","Company information and contact details",m.length?"Not set: "+m.join(", ")+". The public Contact page and footer only show what is filled in.":"Business name, phone, email, location and contact text are all filled in.",[["Full website editor","#manager/website"]],"company")}
    else T("company","ess","attention","Company information and contact details","Could not be checked.",[["Full website editor","#manager/website"]]);
    var hrs=a[2].ok?(a[2].r||[]):null,open=hrs?hrs.filter(function(h){return h.is_open}):[];
    if(!hrs)T("hours","ess","attention","Workshop opening hours","Could not be checked.",[["Open booking calendar settings","#manager/staff"]]);
    else T("hours","ess",open.length>0?"ok":"incomplete","Workshop opening hours",open.length?open.length+" day"+(open.length===1?"":"s")+" a week are open for booking.":"No day is marked open, so no appointment slots can be offered.",[["Set opening hours","#manager/staff"]]);
    var cfg=a[1].ok&&a[1].r&&a[1].r[0];D.cfg=cfg||{};
    if(!cfg)T("capacity","ess","attention","Booking capacity","Could not be checked.",[["Open booking calendar settings","#manager/staff"]],"","capacity");
    else{var rv=capReviewed();T("capacity","ess",rv?"ok":"attention","Booking capacity",cfg.capacity+" job"+(cfg.capacity===1?"":"s")+" can be booked into the same "+cfg.slot_minutes+"-minute slot; default appointment length "+(cfg.default_duration_minutes||cfg.slot_minutes)+" min; "+cfg.min_notice_hours+" h minimum notice; up to "+cfg.max_days_ahead+" days ahead."+(rv?" Marked as reviewed in this browser.":" Please check this matches how many vehicles the workshop can really work on at once. It has not been changed by this update."),[["Review booking capacity","#manager/staff"]],"","capacity")}
    var svcs=a[4].ok?(a[4].r||[]).filter(function(s){return s.published}):null;
    if(!site||!svcs)T("pricing","ess","attention","Service pricing and durations","Could not be checked.",[["Service pricing","#manager/services"]]);
    else{var pr=site.service_prices||{},miss=svcs.filter(function(s){return blank(pr[s.key])}).map(function(s){return s.title}),sd=cfg&&cfg.service_durations?Object.keys(cfg.service_durations).filter(function(k){return cfg.service_durations[k]}).length:0;
      T("pricing","ess",svcs.length>0&&!miss.length?"ok":"incomplete","Service pricing and durations",(!svcs.length?"No published services.":miss.length?miss.length+" of "+svcs.length+" published services have no starting price: "+miss.join(", ")+".":"All "+svcs.length+" published services show a starting price.")+" Appointment lengths: "+(sd?sd+" service"+(sd===1?"":"s")+" with their own length, others use the default.":"all services use the default length."),[["Service pricing","#manager/services"],["Appointment lengths","#manager/staff"]])}
    var rk=a[8].ok&&a[8].r?(a[8].r.ranks||[]):null,rka=rk?rk.filter(function(r){return r.active}):null;
    if(!rka)T("ranks","work","attention","Employee ranks and departments","Could not be checked.",[["Manage ranks","#hr/ranks"]]);
    else{var deps={};rka.forEach(function(r){if(r.department)deps[r.department]=1});var dl=Object.keys(deps);
      T("ranks","work",rka.length>0?"ok":"incomplete","Employee ranks and departments",rka.length?rka.length+" active rank"+(rka.length===1?"":"s")+(dl.length?" across "+dl.length+" department"+(dl.length===1?"":"s")+": "+dl.join(", "):" (none assigned to a department)")+".":"No ranks yet. Employees show \"Rank not set\". Create only the ranks your garage uses.",[["Manage ranks","#hr/ranks"]],"","ranks")}
    var pgAll=a[9].ok&&a[9].r?(a[9].r.rows||[]):null;
    if(!pgAll)T("training","work","attention","Training programmes","Could not be checked.",[["Manage training","#hr/train"]]);
    else{var pa=pgAll.filter(function(r){return r.active}).length,dr=pgAll.length-pa;
      T("training","work",pa>0?"ok":dr>0?"attention":"incomplete","Training programmes",(pa?pa+" published programme"+(pa===1?"":"s")+". ":"No published programmes. ")+(dr?dr+" draft/unpublished programme"+(dr===1?"":"s")+" waiting for review.":(pa?"":"Create one, optionally from a Mechanical Training Library page.")),[["Manage training programmes","#hr/train"]],"","training")}
    var roles=a[7].ok?(a[7].r||[]):null,ro=roles?roles.filter(function(r){return r.is_open&&r.is_public!==false}):[];
    if(!roles)T("recruit","work","attention","Recruitment vacancies","Could not be checked.",[["Open recruitment","#recruitment"]]);
    else{var thin=ro.filter(function(r){return blank(r.responsibilities)||blank(r.requirements)}).map(function(r){return r.title||r.role});
      T("recruit","work",ro.length===0?"incomplete":thin.length?"attention":"ok","Recruitment vacancies",ro.length?ro.length+" open and public"+(thin.length?". Missing description or requirements: "+thin.join(", ")+".":"."):"No vacancy is open and public, so Careers shows no positions. Only open one when you are actually hiring.",[["Open recruitment","#recruitment"]])}
    var gal=a[5].ok?(a[5].r||[]):null,gp=gal?gal.filter(function(g){return g.published}).length:0;
    T("web","web",!site?"attention":blank(site.tagline)?"incomplete":"ok","Website content",!site?"Could not be checked.":(blank(site.tagline)?"No tagline yet. ":"Tagline is set. ")+(blank(site.booking_note)?"No booking note.":"Booking note is set."),[["Edit website content","#manager/website"]]);
    T("gallery","web",!gal?"attention":gp>0?"ok":"incomplete","Gallery photographs",gal?gp+" published, "+gal.filter(function(g){return g.featured&&g.published}).length+" featured. The homepage shows only published photographs.":"Could not be checked.",[["Manage gallery","#manager/gallery"]]);
    var team=a[6].ok?(a[6].r||[]).filter(function(t){return t.public_visible}):null;T("team","web",!team?"attention":team.length>0?"ok":"incomplete","Public team section",team?team.length+" team member"+(team.length===1?"":"s")+" listed.":"Could not be checked.",[["Manage team section","#manager/team"]]);
    /* ---- finance (Phase 11): nothing is pre-filled; each row only reports what has actually been entered ---- */
    var fa=a[10]&&a[10].ok&&a[10].r&&a[10].r.accounts?a[10].r:null;
    if(!fa)T("fin-acc","fin","attention","Business accounts","Could not be checked.",[["Open Finance accounts","#finance/accounts"]]);
    else{var fac=fa.accounts.filter(function(x){return x.active}).length;
      T("fin-acc","fin",fac>0?"ok":"incomplete","Business accounts",fac?fac+" active account"+(fac===1?"":"s")+" with opening balances you entered.":"No business account yet. Add one, with its real opening balance, before recording income or expenses.",[["Open accounts","#finance/accounts"]]);
      var fs=fa.settings||{},fm=fs.method_accounts||{},fmap=!!fs.default_account_id||Object.keys(fm).some(function(k){return fm[k]});
      T("fin-route","fin",fmap?"ok":"attention","Where customer payments are recorded",fmap?"Payments recorded on invoices go to the account you chose.":"No default account is chosen. Invoice payments are still recorded, but they do not change any account balance until an account is assigned.",[["Finance settings","#finance/settings"]])}
    var fc=a[11]&&a[11].ok&&a[11].r&&a[11].r.plans?a[11].r:null;
    if(!fc)T("fin-comp","fin","attention","Employee pay arrangements","Could not be checked.",[["Open compensation","#finance/compensation"]]);
    else T("fin-comp","fin",fc.plans.length>0?"ok":"incomplete","Employee pay arrangements",fc.plans.length?fc.plans.length+" arrangement"+(fc.plans.length===1?"":"s")+" recorded.":"None recorded. No wage rate or commission is assumed, so earnings estimates stay at zero until you add them.",[["Open compensation","#finance/compensation"]]);
    var fi=a[12]&&a[12].ok&&a[12].r&&a[12].r.totals?a[12].r.totals:null;
    if(!fi)T("fin-cost","fin","attention","Inventory costs","Could not be checked.",[["Open inventory costs","#finance/inventory-costs"]]);
    else T("fin-cost","fin",fi.uncosted_parts>0?"attention":"ok","Inventory costs",fi.uncosted_parts>0?fi.uncosted_parts+" stocked part"+(fi.uncosted_parts===1?"":"s")+" have no cost, so profit and stock value are incomplete for them.":"Every stocked part has a recorded cost.",[["Open inventory costs","#finance/inventory-costs"]]);
    SU.rows=rows;SU.busy=false})}
var ST={ok:["ok","Configured"],incomplete:["bad","Incomplete"],attention:["a","Needs attention"]};
var GR={ess:["Essential operations","Needed to take bookings, price work and issue invoices."],work:["Workforce","Recommended for running the team."],fin:["Finance","Optional. Needed only to record the garage's money and profit. Nothing here is pre-filled."],web:["Website content","Optional. Improves the public site; nothing depends on it."]};
function fld(id,label,val,o){o=o||{};return'<div class="su-f'+(o.wide?" wide":"")+'"><label for="'+id+'">'+esc(label)+'</label>'+(o.area?'<textarea id="'+id+'" rows="3" maxlength="'+(o.max||500)+'">'+esc(val||"")+'</textarea>':'<input id="'+id+'" '+(o.type?'type="'+o.type+'" ':"")+(o.step?'step="'+o.step+'" min="0" ':"")+'maxlength="'+(o.max||200)+'" value="'+esc(val==null?"":val)+'">')+'</div>'}
function formHtml(r){var s=SU.data.site||{},i=SU.data.inv||{},h="";
  if(r.form==="company")h=fld("su-bn","Business name",s.business_name)+fld("su-tg","Tagline (public)",s.tagline)+fld("su-ph","Phone",s.phone)+fld("su-em","Email",s.email)+fld("su-lo","Address or location",s.location_text,{wide:1,area:1})+fld("su-hx","Opening hours text (shown publicly)",s.hours_text,{wide:1,area:1})+fld("su-ct","Contact text",s.contact_text,{wide:1,area:1})+fld("su-dc","Discord link (https://…)",s.discord_url,{wide:1});
  else if(r.form==="labour")h=fld("su-hr","Hourly labour rate ($ per hour)",i.hourly_rate,{type:"number",step:"0.01"});
  else if(r.form==="terms")h=fld("su-pt","Payment terms printed on invoices",i.payment_terms,{wide:1,area:1,max:500});
  return'<form class="su-form" data-su-form="'+r.form+'"><div class="su-fg">'+h+'</div><p class="note">Saved with the same function the existing settings screen uses. Leave a field empty to keep it unset.</p><div class="su-act"><button class="sm" type="submit">Save</button> <button class="alt sm" type="button" data-su="close">Cancel</button></div></form>'}
function draw(){var el=q("#setup");if(!el)return;
  if(!X.hasSession()||!X.isMgr()){el.innerHTML='<div class="card"><p class="note">Business setup is available to managers only.</p></div>';return}
  var R=SU.rows;
  var head='<div class="p5-head"><div class="sec"><div class="ico">✔</div><div><h2>Business Setup</h2><small>Launch readiness: what is configured, what is not, and how to fix it</small></div></div><div class="p5-right"><button class="alt" data-su="refresh"'+(SU.busy?" disabled":"")+'>'+(SU.busy?"Checking…":"Refresh")+'</button></div></div>';
  if(!R){el.innerHTML=head+'<div class="card"><div class="sk" style="height:220px"></div></div>';return}
  var ess=R.filter(function(r){return r.g==="ess"}),eok=ess.filter(function(r){return r.s==="ok"}).length,pc=ess.length?Math.round(eok/ess.length*100):0;
  var tot={ok:0,incomplete:0,attention:0};R.forEach(function(r){tot[r.s]++});
  var h=head+'<div class="card sp su-sum"><div><b class="su-big">'+eok+' of '+ess.length+'</b> essential settings configured</div><div class="su-bar" role="progressbar" aria-valuenow="'+pc+'" aria-valuemin="0" aria-valuemax="100" aria-label="Essential settings configured"><i style="width:'+pc+'%"></i></div><p class="ds-count" role="status"><b>'+tot.ok+'</b> configured · <b>'+tot.incomplete+'</b> incomplete · <b>'+tot.attention+'</b> need attention</p><p class="note">Nothing is filled in for you. Incomplete items stay incomplete until management enters them, and none of them stops bookings, jobs or invoices from working. '+(SU.msg?'<b role="status">'+esc(SU.msg)+'</b>':"")+'</p>'+(SU.err?'<p class="jb-err" role="alert">'+esc(SU.err)+'</p>':"")+'</div>';
  ["ess","work","fin","web"].forEach(function(g){var rs=R.filter(function(r){return r.g===g});if(!rs.length)return;
    h+='<div class="card sp"><h3 class="hd su-gh">'+GR[g][0]+'</h3><p class="note">'+GR[g][1]+'</p><ul class="su-list">'+rs.map(function(r){var p=ST[r.s],op=SU.open===r.id;
      return'<li class="su-row su-'+r.s+'"><div class="su-main"><div><b>'+esc(r.label)+'</b> <span class="pill '+p[0]+'">'+p[1]+'</span></div><p>'+esc(r.detail)+'</p>'+(window.AGHELP&&r.help?window.AGHELP.html(r.help):"")+(op&&r.form?formHtml(r):"")+'</div><div class="su-btns">'+(r.form?'<button class="sm" data-su="open" data-k="'+r.id+'" aria-expanded="'+op+'">'+(op?"Close":"Enter here")+'</button>':"")+(r.id==="capacity"&&r.s==="attention"?'<button class="alt sm" data-su="cap-ok">I have reviewed this</button>':"")+r.acts.map(function(a){return'<a class="btn alt sm" href="'+esc(a[1])+'">'+esc(a[0])+'</a>'}).join("")+'</div></li>'}).join("")+'</ul></div>'});
  el.innerHTML=h}
function reload(){SU.busy=true;draw();return load().then(draw).catch(function(){SU.busy=false;SU.rows=null;var el=q("#setup");if(el)el.innerHTML='<div class="card"><p class="note">Could not load the setup centre. <button class="alt sm" data-su="refresh">Try again</button></p></div>'})}
V.setup=function(){SU.msg="";SU.err="";SU.open="";setTimeout(function(){draw();if(X.hasSession()&&X.isMgr())reload()},0);return'<div id="setup"><div class="card"><div class="sk" style="height:220px"></div></div></div>'};
function val(id){var e=q("#"+id);return e?e.value:""}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-su]");if(!b||!q("#setup"))return;var a=b.getAttribute("data-su");
  if(a==="refresh"){SU.rows=null;SU.msg=SU.err="";reload()}
  else if(a==="open"){var k=b.getAttribute("data-k");SU.open=SU.open===k?"":k;SU.err=SU.msg="";draw()}
  else if(a==="close"){SU.open="";draw()}
  else if(a==="cap-ok"){try{localStorage.setItem(CAPKEY,"1")}catch(x){}SU.msg="Capacity marked as reviewed in this browser. The value itself was not changed.";SU.rows=null;draw();reload()}});
document.addEventListener("submit",function(e){var f=e.target.closest&&e.target.closest("[data-su-form]");if(!f)return;e.preventDefault();var k=f.getAttribute("data-su-form"),call;SU.err=SU.msg="";
  if(k==="company")call=X.rpc("site_settings_save",{p:{business_name:val("su-bn"),tagline:val("su-tg"),phone:val("su-ph"),email:val("su-em"),location_text:val("su-lo"),hours_text:val("su-hx"),contact_text:val("su-ct"),discord_url:val("su-dc")}});
  else if(k==="labour")call=X.rpc("invoice_settings_save",{p:{hourly_rate:val("su-hr")}});
  else if(k==="terms")call=X.rpc("invoice_settings_save",{p:{payment_terms:val("su-pt")}});
  else return;
  call.then(function(r){if(r&&r.ok===false)throw new Error(r.message||"Not saved.");SU.msg="Saved.";SU.open="";return reload()}).catch(function(er){if(er&&er.message==="auth")return;SU.err=(er&&er.message)||"Not saved.";draw()})});
var css=document.createElement("style");css.textContent=".su-list{list-style:none;margin:0;padding:0}.su-row{display:flex;justify-content:space-between;gap:16px;align-items:flex-start;padding:14px 4px;border-bottom:1px solid var(--line)}.su-row:last-child{border-bottom:0}.su-row p{margin:4px 0 0;color:var(--mute);max-width:72ch}.su-incomplete{border-left:3px solid #ff6b6b;padding-left:12px}.su-attention{border-left:3px solid var(--y,#ffc400);padding-left:12px}.su-main{flex:1;min-width:0}.su-btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end}.su-gh{margin:0 0 4px}.su-big{font-size:28px}.su-bar{height:10px;border-radius:6px;background:var(--panel2,#222);border:1px solid var(--line);overflow:hidden;margin:10px 0}.su-bar i{display:block;height:100%;background:var(--y,#ffc400)}.su-form{margin-top:12px;padding:14px;border:1px solid var(--line);border-radius:10px}.su-fg{display:grid;grid-template-columns:1fr 1fr;gap:12px}.su-f.wide{grid-column:1/-1}.su-f label{display:block;margin-bottom:4px}.su-f input,.su-f textarea{width:100%;box-sizing:border-box}.su-act{margin-top:12px}@media(max-width:700px){.su-row{flex-direction:column}.su-btns{justify-content:flex-start}.su-fg{grid-template-columns:1fr}}";document.head.appendChild(css);
(function(){var h=(location.hash||"").slice(1).split("/")[0];if(h==="setup")setTimeout(function(){try{window.dispatchEvent(new Event("hashchange"))}catch(e){}},0)})();
})();
