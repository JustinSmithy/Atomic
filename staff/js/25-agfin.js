/* ===== Atomic Garage staff portal: Business Finance (Phase 11) — core: shared helpers, overview, transactions, income, accounts, expenses =====
   Manager only. Every figure comes from the fin_* database functions, which enforce manager access themselves; hidden buttons are cosmetic.
   All money is in-game and recorded by the team. Nothing here connects to a bank, to GTA World or to any payment service.
   Actual figures (recorded payments and expenses) are always labelled apart from estimated ones (profit, inventory value). Nothing is invented. */
(function(){"use strict";
var X=window.AGX;if(!X||!window.V)return;
var esc=X.esc,ST=X.ST,V=window.V;
function q(s,r){return(r||document).querySelector(s)}
function qa(s,r){return[].slice.call((r||document).querySelectorAll(s))}
function isM(){return X.hasSession()&&ST.me&&ST.me.active&&ST.me.role==="manager"}
function okr(r){return!!r&&typeof r==="object"&&!Array.isArray(r)&&r.ok!==false}
/* Database functions take either no argument, one named id argument (p_id, p_part, p_booking), or a single jsonb argument called p; call sites pass them in exactly that shape. */
function call(n,a){ return X.rpc(n,a).then(function(r){return r&&typeof r==="object"&&!Array.isArray(r)?r:{ok:false,message:"This is not available right now."}},function(e){var m=(e&&e.message)||"";if(m==="auth"){try{X.authErr(e)}catch(x){}return{ok:false,error:"auth",message:"Your session has ended. Sign in again."}}
 var net=!m||/failed to fetch|networkerror|load failed|network request|timeout/i.test(m)||(e&&e.name==="TypeError");return{ok:false,error:net?"network":"api",message:net?"Could not reach the server. Check your connection and try again.":m}})}
function whenReady(fn){if(!X.hasSession()){fn();return}var n=0,w=setInterval(function(){n++;if(ST.me!==undefined||n>80){clearInterval(w);fn()}},250);if(ST.me===undefined)try{X.boot()}catch(e){}}
var MT=0;function ticket(){return++MT}function cur(){return MT}
function msg(r,d){return(r&&r.message)||d||"Something went wrong."}
function dstr(k){if(!k)return"—";var d=new Date(String(k).length<=10?k+"T12:00:00Z":k);return isNaN(d)?"—":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric",timeZone:"UTC"})}
function dtstr(k){if(!k)return"—";var d=new Date(k);return isNaN(d)?"—":d.toLocaleString("en-GB",{day:"numeric",month:"short",year:"numeric",hour:"2-digit",minute:"2-digit",timeZone:"UTC"})+" UTC"}
function money(n,blank){if(n==null||n==="")return blank==null?"—":blank;n=Number(n);if(!isFinite(n))return"—";return(n<0?"-":"")+"$"+Math.abs(n).toLocaleString("en-US",{minimumFractionDigits:2,maximumFractionDigits:2})}
function num(n){return Number(n||0)}
var UUID=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function iso(d){return d.toISOString().slice(0,10)}
function today(){return iso(new Date())}
function gv(id){var e=document.getElementById(id);return e?e.value:""}
function pill(t,c){return'<span class="pill'+(c?" "+c:"")+'">'+esc(t)+'</span>'}
function empty(t){return'<p class="note fn-empty">'+esc(t)+'</p>'}
function sub(){var h=(location.hash||"").slice(1).split("/");return{a:h[1]||"",b:h[2]||""}}
var METH=[["cash","Cash"],["bank_transfer","Bank transfer"],["card","Card"],["other","Other"]];
var METHN={cash:"Cash",bank_transfer:"Bank transfer",card:"Card",other:"Other"};
var AKIND=[["bank","Bank account"],["cash_register","Cash register"],["reserve","Reserve fund"],["other","Other"]];
var AKINDN={bank:"Bank account",cash_register:"Cash register",reserve:"Reserve fund",other:"Other"};
var SRCN={invoice_payment:"Invoice payment",invoice_payment_reversal:"Payment reversal",expense:"Expense",expense_reversal:"Expense reversal",manual:"Manual entry",transfer:"Transfer",adjustment:"Adjustment",parts_order:"Parts order",po_payment:"Supplier payment",po_payment_reversal:"Supplier payment reversal",statement:"Employee payout",statement_reversal:"Payout reversal",reversal:"Reversal"};
function srcn(s){return SRCN[s]||(s?String(s).replace(/_/g," "):"Manual entry")}

/* ---------- reference data (accounts, categories) ---------- */
var REF={acc:[],cat:[],settings:null,at:0};
function loadRef(force){if(!force&&REF.at&&Date.now()-REF.at<20000)return Promise.resolve(REF);
 return Promise.all([call("fin_account_list",{}),call("fin_category_list",{})]).then(function(a){if(okr(a[0])){REF.acc=a[0].accounts||[];REF.settings=a[0].settings||null;REF.accRes=a[0]}if(okr(a[1]))REF.cat=a[1].categories||[];REF.at=Date.now();return REF})}
function accOpts(blank,all){return[["",blank||"Choose an account"]].concat(REF.acc.filter(function(a){return all||a.active}).map(function(a){return[a.id,a.name+(a.active?"":" (archived)")]}))}
function catOpts(kind,blank){return[["",blank||"Choose a category"]].concat(REF.cat.filter(function(c){return c.active&&(!kind||c.kind===kind)}).map(function(c){return[String(c.id),c.name]}))}

/* ---------- form helpers ---------- */
function field(id,label,val,o){o=o||{};var h=o.help?'<small class="fn-help">'+esc(o.help)+'</small>':"";
 if(o.type==="checkbox")return'<div class="fn-f fn-chk'+(o.wide?" wide":"")+'"><label><input id="'+id+'" type="checkbox"'+(val?" checked":"")+'> '+esc(label)+'</label>'+h+'</div>';
 return'<div class="fn-f'+(o.wide?" wide":"")+'"><label for="'+id+'">'+esc(label)+'</label>'+(o.area?'<textarea id="'+id+'" rows="3" maxlength="'+(o.max||1000)+'"'+(o.ph?' placeholder="'+esc(o.ph)+'"':"")+'>'+esc(val||"")+'</textarea>':o.sel?'<select id="'+id+'">'+o.sel.map(function(x){return'<option value="'+esc(x[0])+'"'+(String(x[0])===String(val==null?"":val)?" selected":"")+'>'+esc(x[1])+'</option>'}).join("")+'</select>':'<input id="'+id+'" type="'+(o.type||"text")+'" value="'+esc(val==null?"":val)+'" maxlength="'+(o.max||120)+'"'+(o.step?' step="'+o.step+'"':"")+(o.min!=null?' min="'+o.min+'"':"")+(o.ph?' placeholder="'+esc(o.ph)+'"':"")+(o.type==="number"?' inputmode="decimal"':"")+'>')+h+'</div>'}
function val(id){var e=document.getElementById(id);if(!e)return"";return e.type==="checkbox"?e.checked:e.value}
function numv(id){var v=String(val(id)).trim();return v===""?null:Number(v)}
function head(title,subtitle,right,ico){return'<div class="p5-head"><div class="sec"><div class="ico">'+(ico||"$")+'</div><div><h2>'+esc(title)+'</h2><small>'+esc(subtitle||"")+'</small></div></div>'+(right?'<div class="p5-btns">'+right+'</div>':"")+'</div>'}
function tag(kind){return kind==="est"?'<span class="fn-tag est" title="Calculated from recorded data and costs. It is an estimate, not a bank figure.">Estimated</span>':'<span class="fn-tag act" title="Recorded actual amounts.">Actual</span>'}
function failCard(m){return'<div class="card"><p class="note" role="alert">'+esc(m)+'</p><div class="p5-btns"><button type="button" data-fn="retry">Try again</button></div></div>'}
function tbl(cols,rows,o){o=o||{};if(!rows.length)return empty(o.empty||"Nothing to show yet.");
 return'<div class="fn-scroll"><table class="fn-tbl"><thead><tr>'+cols.map(function(c){return'<th'+(c[2]&&/r/.test(c[2])?' class="r"':"")+'>'+esc(c[0])+'</th>'}).join("")+'</tr></thead><tbody>'+rows.map(function(r){return'<tr'+(o.row?o.row(r):"")+'>'+cols.map(function(c){return'<td'+(c[2]?' class="'+c[2].replace(/[^a-z ]/g,"")+'"':"")+(c[0]?' data-label="'+esc(c[0])+'"':"")+'>'+c[1](r)+'</td>'}).join("")+'</tr>'}).join("")+'</tbody></table></div>'}

/* ---------- modal ---------- */
var MOD=null;
function closeModal(){var m=q("#fn-modal");if(m)m.remove();document.removeEventListener("keydown",modKey);if(MOD&&MOD.back&&MOD.back.focus)try{MOD.back.focus()}catch(e){}MOD=null}
function modKey(e){if(e.key==="Escape")closeModal()}
function openModal(title,body,o){o=o||{};closeModal();var m=document.createElement("div");m.id="fn-modal";m.className="fn-modal";m.setAttribute("role","dialog");m.setAttribute("aria-modal","true");m.setAttribute("aria-label",title);
 m.innerHTML='<div class="fn-mbox'+(o.wide?" wide":"")+'"><div class="fn-mh"><h3>'+esc(title)+'</h3><button type="button" class="sm" data-fn="mclose" aria-label="Close">✕</button></div><div class="fn-mb">'+body+'</div><p class="note fn-err" id="fn-err" role="alert" hidden></p></div>';
 document.body.appendChild(m);MOD={back:document.activeElement,submit:o.submit||null};document.addEventListener("keydown",modKey);var f=q("input,select,textarea",m);if(f)try{f.focus()}catch(e){}return m}
function mErr(t){var e=q("#fn-err");if(e){e.textContent=t||"";e.hidden=!t}}
/* generic form modal: handler gets nothing; read values with val(). It returns a promise of the rpc result. */
function formModal(title,fields,label,handler,o){o=o||{};var h='<div class="fn-fg">'+fields+'</div>'+(o.note?'<p class="note">'+esc(o.note)+'</p>':"")+'<div class="p5-btns"><button type="button" class="pri" data-fn="msubmit">'+esc(label||"Save")+'</button><button type="button" data-fn="mclose">Cancel</button></div>';
 openModal(title,h,{wide:o.wide});MOD.submit=handler}
function doSubmit(btn){if(!MOD||!MOD.submit)return;mErr("");btn.disabled=true;var done=function(){btn.disabled=false};
 var pr;try{pr=MOD.submit()}catch(e){pr=null}
 if(pr===false){done();return}
 Promise.resolve(pr).then(function(r){done();if(r&&r.__stop)return;if(!okr(r)){mErr(msg(r,"That could not be saved."));return}var after=MOD&&MOD.after;closeModal();toast(r&&r.toast||"Saved.");if(after)after(r);else reload()})}
function toast(t){var e=q("#fn-toast");if(!e){e=document.createElement("div");e.id="fn-toast";e.className="fn-toast";e.setAttribute("role","status");document.body.appendChild(e)}e.textContent=t;e.hidden=false;clearTimeout(toast.t);toast.t=setTimeout(function(){e.hidden=true},3500)}
function confirmModal(title,text,label,handler,withReason){var h=(text?'<p>'+esc(text)+'</p>':"")+(withReason?'<div class="fn-fg">'+field("fn-reason","Reason",withReason.val||"",{wide:true,area:true,max:300,ph:withReason.ph||""})+'</div>':"")+'<div class="p5-btns"><button type="button" class="pri" data-fn="msubmit">'+esc(label)+'</button><button type="button" data-fn="mclose">Cancel</button></div>';openModal(title,h);MOD.submit=handler}

/* ---------- date range ---------- */
var PRESETS=[["today","Today"],["week","This week"],["month","This month"],["last","Last month"],["year","This year"],["all","All time"],["custom","Custom range"]];
var FR={preset:"month",from:"",to:""};
function monday(d){var x=new Date(d.getTime());var w=(x.getUTCDay()+6)%7;x.setUTCDate(x.getUTCDate()-w);return x}
function calcRange(p){var n=new Date(),y=n.getUTCFullYear(),m=n.getUTCMonth(),t=today();
 if(p==="today")return[t,t];
 if(p==="week")return[iso(monday(n)),t];
 if(p==="month")return[iso(new Date(Date.UTC(y,m,1))),t];
 if(p==="last")return[iso(new Date(Date.UTC(y,m-1,1))),iso(new Date(Date.UTC(y,m,0)))];
 if(p==="year")return[iso(new Date(Date.UTC(y,0,1))),t];
 if(p==="all"){var s=iso(new Date(Date.UTC(y,m-71,1)));return[s<"2024-01-01"?"2024-01-01":s,t]}
 return[FR.from||iso(new Date(Date.UTC(y,m,1))),FR.to||t]}
function setPreset(p){FR.preset=p;if(p!=="custom"){var r=calcRange(p);FR.from=r[0];FR.to=r[1]}}
setPreset("month");
function rangeBar(){return'<div class="fn-range" role="group" aria-label="Date range">'+PRESETS.map(function(p){return'<button type="button" class="sm'+(FR.preset===p[0]?" on":"")+'" data-fn="range" data-v="'+p[0]+'"'+(FR.preset===p[0]?' aria-pressed="true"':' aria-pressed="false"')+'>'+esc(p[1])+'</button>'}).join("")+
 (FR.preset==="custom"?'<span class="fn-cust"><label>From <input id="fn-rf" type="date" value="'+esc(FR.from)+'"></label><label>To <input id="fn-rt" type="date" value="'+esc(FR.to)+'"></label><button type="button" class="sm pri" data-fn="rangego">Apply</button></span>':"")+
 '<span class="fn-rl">'+esc(dstr(FR.from))+' – '+esc(dstr(FR.to))+(FR.preset==="all"?' <em>(last 6 years at most)</em>':"")+'</span></div>'}

/* ---------- charts (inline SVG, with a text table alternative) ---------- */
function niceMax(v){if(v<=0)return 1;var p=Math.pow(10,Math.floor(Math.log10(v))),f=v/p;return(f<=1?1:f<=2?2:f<=5?5:10)*p}
function short(n){n=Math.abs(n);return n>=1e6?(n/1e6).toFixed(1)+"M":n>=1e3?(n/1e3).toFixed(n>=1e4?0:1)+"k":String(Math.round(n))}
function chartFrame(title,desc,inner,legend){return'<figure class="fn-chart" role="group" aria-label="'+esc(title)+'"><figcaption><strong>'+esc(title)+'</strong>'+(desc?'<small>'+esc(desc)+'</small>':"")+'</figcaption>'+inner+(legend||"")+'</figure>'}
function legend(ss){return'<p class="fn-leg">'+ss.map(function(s,i){return'<span><i class="c'+(i+1)+'"></i>'+esc(s.name)+'</span>'}).join("")+'</p>'}
function barChart(title,desc,labels,ss){var W=640,H=220,L=48,B=26,T=10,R=8,all=[];ss.forEach(function(s){all=all.concat(s.vals)});
 var mx=niceMax(Math.max.apply(null,all.concat([0]))),mn=Math.min.apply(null,all.concat([0])),lo=mn<0?-niceMax(-mn):0,rng=mx-lo,pw=W-L-R,ph=H-T-B;
 if(!labels.length||!all.some(function(v){return v!==0}))return chartFrame(title,desc,empty("No recorded figures in this period."));
 function y(v){return T+ph-(v-lo)/rng*ph}var g=(pw/labels.length),bw=Math.max(2,Math.min(26,(g-6)/ss.length)),s="";
 for(var i=0;i<=4;i++){var v=lo+rng*i/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v).toFixed(1)+'" y2="'+y(v).toFixed(1)+'" class="gr"/><text x="'+(L-6)+'" y="'+(y(v)+4).toFixed(1)+'" text-anchor="end">'+short(v)+'</text>'}
 var step=Math.ceil(labels.length/8);
 labels.forEach(function(lb,i){var x0=L+g*i+(g-bw*ss.length)/2;ss.forEach(function(se,k){var v=se.vals[i]||0,y0=y(0),yy=y(v);s+='<rect class="c'+(k+1)+'" x="'+(x0+bw*k).toFixed(1)+'" y="'+Math.min(y0,yy).toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+Math.max(1,Math.abs(y0-yy)).toFixed(1)+'"><title>'+esc(lb+" – "+se.name+": "+money(v))+'</title></rect>'});
  if(i%step===0)s+='<text x="'+(L+g*i+g/2).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle">'+esc(lb)+'</text>'});
 return chartFrame(title,desc,'<svg viewBox="0 0 '+W+' '+H+'" class="fn-svg" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+s+'</svg>',legend(ss))}
function lineChart(title,desc,labels,ss){var W=640,H=220,L=48,B=26,T=10,R=12,all=[];ss.forEach(function(s){all=all.concat(s.vals)});
 if(!labels.length||!all.some(function(v){return v!==0}))return chartFrame(title,desc,empty("No recorded figures in this period."));
 var mx=niceMax(Math.max.apply(null,all.concat([0]))),mn=Math.min.apply(null,all.concat([0])),lo=mn<0?-niceMax(-mn):0,rng=mx-lo,pw=W-L-R,ph=H-T-B;function y(v){return T+ph-(v-lo)/rng*ph}function x(i){return L+(labels.length<2?pw/2:pw*i/(labels.length-1))}
 var s="";for(var i=0;i<=4;i++){var v=lo+rng*i/4;s+='<line x1="'+L+'" x2="'+(W-R)+'" y1="'+y(v).toFixed(1)+'" y2="'+y(v).toFixed(1)+'" class="gr"/><text x="'+(L-6)+'" y="'+(y(v)+4).toFixed(1)+'" text-anchor="end">'+short(v)+'</text>'}
 var step=Math.ceil(labels.length/8);labels.forEach(function(lb,i){if(i%step===0)s+='<text x="'+x(i).toFixed(1)+'" y="'+(H-8)+'" text-anchor="middle">'+esc(lb)+'</text>'});
 ss.forEach(function(se,k){s+='<polyline class="ln c'+(k+1)+'" fill="none" points="'+se.vals.map(function(v,i){return x(i).toFixed(1)+","+y(v||0).toFixed(1)}).join(" ")+'"/>';se.vals.forEach(function(v,i){s+='<circle class="c'+(k+1)+'" cx="'+x(i).toFixed(1)+'" cy="'+y(v||0).toFixed(1)+'" r="3"><title>'+esc(labels[i]+" – "+se.name+": "+money(v))+'</title></circle>'})});
 return chartFrame(title,desc,'<svg viewBox="0 0 '+W+' '+H+'" class="fn-svg" preserveAspectRatio="xMidYMid meet" aria-hidden="true">'+s+'</svg>',legend(ss))}
function hbars(title,desc,items,note){items=(items||[]).filter(function(i){return i.v>0});if(!items.length)return chartFrame(title,desc,empty("No recorded figures in this period."));
 var mx=Math.max.apply(null,items.map(function(i){return i.v})),tot=items.reduce(function(a,i){return a+i.v},0);
 return chartFrame(title,desc,'<ul class="fn-hb">'+items.slice(0,10).map(function(i){return'<li><span class="n">'+esc(i.n)+'</span><span class="b"><i style="width:'+Math.max(2,i.v/mx*100).toFixed(1)+'%"></i></span><span class="v">'+money(i.v)+' <small>'+(tot?Math.round(i.v/tot*100):0)+'%</small></span></li>'}).join("")+'</ul>'+(items.length>10?'<p class="note">Showing the 10 largest of '+items.length+'.</p>':"")+(note?'<p class="note">'+esc(note)+'</p>':""))}

/* ---------- shell: grouped navigation ---------- */
var NAV=[["Overview",[["overview","Financial Overview"]]],
 ["Money",[["transactions","Transactions"],["income","Income"],["expenses","Expenses"],["accounts","Accounts"]]],
 ["Purchasing",[["suppliers","Suppliers"],["purchase-orders","Purchase Orders"],["inventory-costs","Inventory Costs"]]],
 ["People",[["compensation","Employee Compensation"],["earnings","Earnings"]]],
 ["Analysis",[["profitability","Profitability"],["budgets","Budgets"],["reports","Financial Reports"],["periods","Financial Periods"]]],
 ["Setup",[["settings","Finance Settings"]]]];
var PAGES={},ACT={};
function pageKey(a){return{"po":"purchase-orders","purchase_orders":"purchase-orders"}[a]||a||"overview"}
function topNav(cur){return'<nav class="fn-nav" aria-label="Finance sections">'+NAV.map(function(g){return'<div class="fn-ng"><span class="fn-gl">'+esc(g[0])+'</span>'+g[1].map(function(p){var on=cur===p[0]||(p[0]==="suppliers"&&cur==="supplier")||(p[0]==="purchase-orders"&&cur==="po");return'<a class="fn-tab'+(on?" on":"")+'" href="#finance/'+p[0]+'"'+(on?' aria-current="page"':"")+'>'+esc(p[1])+'</a>'}).join("")+'</div>'}).join("")+'</nav>'}
V.finance=function(){var t=ticket();setTimeout(function(){whenReady(function(){route(t)})},0);return'<div id="fin"></div>'};
function route(t){var el=q("#fin");if(!el||t!==MT)return;
 if(!X.hasSession()){el.innerHTML='<div class="card">'+head("Finance","Business finance")+'<p class="note">Sign in on the Bookings page with your staff account.</p><a class="btn" href="#bookings">Go to sign in</a></div>';return}
 if(!isM()){el.innerHTML='<div class="card">'+head("Finance","Business finance")+'<p class="note">Finance is available to managers only.</p></div>';return}
 var s=sub(),k=pageKey(s.a);
 el.innerHTML=topNav(k)+'<div id="fin-body" class="fn-main"><p class="note" role="status">Loading…</p></div>';
 var body=q("#fin-body");
 loadRef().then(function(){if(t!==MT)return;var fn=PAGES[k];if(!fn){body.innerHTML='<div class="card">'+head("Finance","")+'<p class="note">That finance page does not exist.</p></div>';return}fn(body,t,s.b)})}
function reload(){var t=ticket();route(t)}
function pg(tag,cb){return X.pgState(tag,cb)}

/* ---------- delegated clicks (data-fn / data-fn2 / data-fn3 share one factory) ---------- */
function bind(attr,reg,root){document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("["+attr+"]");if(!b)return;if(!q("#fin")&&!q("#fn-modal"))return;var a=b.getAttribute(attr);if(reg[a]){e.preventDefault();reg[a](b,e)}})}
ACT.mclose=function(){closeModal()};ACT.msubmit=function(b){doSubmit(b)};ACT.retry=function(){reload()};
ACT.range=function(b){setPreset(b.getAttribute("data-v"));reload()};
ACT.rangego=function(){var f=gv("fn-rf"),t=gv("fn-rt");if(!f||!t||t<f){toast("Choose a valid start and end date.");return}FR.from=f;FR.to=t;FR.preset="custom";reload()};
bind("data-fn",ACT);

/* ---------- documents (private bucket) ---------- */
function docUpload(file){return new Promise(function(res){if(!file){res({ok:true,path:null});return}
 if(file.size>10000000){res({ok:false,message:"That file is larger than 10 MB."});return}
 if(!/^(image\/(png|jpeg|webp)|application\/pdf)$/.test(file.type)){res({ok:false,message:"Attach a PNG, JPG, WebP or PDF file."});return}
 var ext=(file.name.split(".").pop()||"bin").replace(/[^A-Za-z0-9]/g,"").slice(0,5)||"bin",id=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():"xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx".replace(/x/g,function(){return(Math.random()*16|0).toString(16)}),path=id+"/doc-"+Date.now().toString(36)+"."+ext;
 X.token().then(function(t){return fetch(X.base+"/storage/v1/object/finance-documents/"+path,{method:"POST",headers:{apikey:X.key,Authorization:"Bearer "+t,"Content-Type":file.type,"x-upsert":"false"},body:file})})
  .then(function(r){res(r.ok?{ok:true,path:path}:{ok:false,message:"The document could not be uploaded."})},function(){res({ok:false,message:"The document could not be uploaded. Check your connection."})})})}
function docOpen(path){X.token().then(function(t){return fetch(X.base+"/storage/v1/object/sign/finance-documents/"+path,{method:"POST",headers:{apikey:X.key,Authorization:"Bearer "+t,"Content-Type":"application/json"},body:JSON.stringify({expiresIn:600})})})
 .then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&j.signedURL)window.open(X.base+"/storage/v1"+j.signedURL,"_blank","noopener");else toast("The document could not be opened.")},function(){toast("The document could not be opened.")})}
ACT.doc=function(b){docOpen(b.getAttribute("data-p"))};

/* ======================= Financial Overview ======================= */
var OV=null;
var KPIS=[["revenue","Total revenue","est","Invoiced revenue plus collected parts orders, accrual basis."],["payments_received","Payments received","act","Customer payments recorded on invoices in the period."],["expenses","Total expenses","act","Paid expenses recorded in the period."],
 ["gross_profit","Gross profit","est","Revenue minus the recorded cost of parts used."],["net_operating_profit","Net operating profit","est","Gross profit minus paid operating expenses."],["outstanding_invoices","Outstanding invoices","act","Balance still owed on issued invoices (today)."],
 ["compensation_costs","Employee compensation costs","act","Wages, commission and bonuses actually paid out."],["parts_acquisition","Parts acquisition costs","act","Value of parts received on purchase orders in the period."],["inventory_value","Inventory value","est","Stock on hand at weighted average cost. Parts without a cost are excluded."],["funds","Available recorded funds","act","Total of business account balances as recorded (today)."]];
function kpiVal(k,v){if(v==null)return"—";if(typeof v==="object")return money(v.total!=null?v.total:v.amount);return money(v)}
function banners(s){var o="";if(!s)return o;
 if(!s.accounts)o+='<div class="fn-ban"><strong>No business account yet.</strong> Add an account and its opening balance before recording income or expenses. <a href="#finance/accounts">Add an account</a></div>';
 if(s.payments_not_in_finance>0)o+='<div class="fn-ban"><strong>'+s.payments_not_in_finance+' earlier invoice payment'+(s.payments_not_in_finance===1?"":"s")+' not in Finance.</strong> Payments recorded before Finance was switched on are not counted until you review and import them. <a href="#finance/transactions/backfill">Review them</a></div>';
 if(s.unassigned_transactions>0)o+='<div class="fn-ban"><strong>'+s.unassigned_transactions+' transaction'+(s.unassigned_transactions===1?"":"s")+' have no account.</strong> They do not change any account balance until you assign one. <a href="#finance/transactions/assign">Assign an account</a></div>';
 if(s.uncosted_parts>0)o+='<div class="fn-ban"><strong>'+s.uncosted_parts+' stocked part'+(s.uncosted_parts===1?" has":"s have")+' no cost.</strong> Profit and inventory value are incomplete until a cost is recorded. <a href="#finance/inventory-costs">Record costs</a></div>';
 return o}
PAGES.overview=function(el,t){el.innerHTML=head("Financial Overview","Recorded figures for the garage. All money is in-game.",'<a class="btn" href="#finance/reports">Reports</a>')+(window.AGHELP?window.AGHELP.html("fin-overview"):"")+rangeBar()+'<div id="fn-ovb"><p class="note" role="status">Loading…</p></div>';
 call("fin_overview",{p:{from:FR.from,to:FR.to}}).then(function(r){if(t!==MT)return;var b=q("#fn-ovb");if(!b)return;if(!okr(r)){b.innerHTML=failCard(msg(r,"The overview could not be loaded."));return}OV=r;b.innerHTML=ovHtml(r)})};
function ovHtml(r){var k=r.kpi||{},h=banners(r.setup);
 h+='<div class="fn-kpis">'+KPIS.map(function(d){var v=k[d[0]],e=d[2]==="est";return'<div class="fn-kpi'+(e?" est":"")+'" title="'+esc(d[3])+'"><span class="l">'+esc(d[1])+'</span><strong>'+esc(kpiVal(d[0],v))+'</strong>'+tag(d[2])+'<small>'+esc(d[3])+'</small></div>'}).join("")+'</div>';
 var s=r.series||[],lb=s.map(function(x){return x.label}),pl=r.pl||{},ca=pl.cash||{},ec=(ca.expense_by_category||[]).map(function(x){return{n:x.category,v:num(x.amount)}});
 h+='<div class="fn-charts">'+barChart("Income vs expenses","Recorded money in and out (actual).",lb,[{name:"Income",vals:s.map(function(x){return num(x.income)})},{name:"Expenses",vals:s.map(function(x){return num(x.expenses)})}])+
  lineChart("Net operating profit over time","Estimated, accrual basis.",lb,[{name:"Profit (estimated)",vals:s.map(function(x){return num(x.profit)})}])+
  hbars("Revenue by service","Invoiced revenue by booking service type.",(r.by_service||[]).map(function(x){return{n:x.service,v:num(x.invoiced)}}))+
  hbars("Expense breakdown","Paid expenses by category (actual).",ec)+
  barChart("Employee costs","Wages and commission paid out (actual).",lb,[{name:"Wages",vals:s.map(function(x){return num(x.wages)})},{name:"Commission",vals:s.map(function(x){return num(x.commission)})}])+'</div>';
 h+='<div class="card"><h3>Monthly performance</h3>'+tbl([[s.length&&r.step==="day"?"Day":"Month",function(x){return esc(x.label)}],["Revenue (est.)",function(x){return money(x.revenue)},"r"],["Money in (actual)",function(x){return money(x.income)},"r"],["Money out (actual)",function(x){return money(x.expenses)},"r"],["Net cash (actual)",function(x){return money(x.net)},"r"],["Operating profit (est.)",function(x){return money(x.profit)},"r"]],s,{empty:"No recorded figures in this period."})+
  '<p class="note">Revenue and profit are on an accrual basis (when work is invoiced and when parts are used). Money in and out are on a cash basis (when it was recorded as received or paid). They are shown side by side and are never added together.</p></div>';
 return h}

/* ======================= Transactions ======================= */
var TX={q:"",kind:"",account_id:"",source:"",rows:null,total:0,inc:0,exp:0,err:""};
PAGES.transactions=function(el,t,arg){
 if(arg==="backfill")return backfillPage(el,t);if(arg==="assign")return assignPage(el,t);
 var S=pg("fin-tx",txLoad);
 el.innerHTML=head("Transactions","Every recorded movement of money. Entries are never edited; mistakes are reversed.",'<button type="button" class="pri" data-fn="newincome">Record income</button><button type="button" data-fn="newtransfer">Transfer</button><button type="button" data-fn="newadjust">Adjustment</button>')+(window.AGHELP?window.AGHELP.html("fin-transactions"):"")+rangeBar()+
  '<div class="card"><div class="fn-bar">'+field("fn-tq","Search","",{ph:"Reference or description",max:60})+field("fn-tk","Type",TX.kind,{sel:[["","All types"],["income","Income"],["expense","Expense"],["transfer","Transfers"],["adjustment","Adjustments"]]})+field("fn-ta","Account",TX.account_id,{sel:accOpts("All accounts",true)})+field("fn-ts","Source",TX.source,{sel:[["","All sources"],["invoice_payment","Invoice payments"],["expense","Expenses"],["manual","Manual entries"]]})+'<button type="button" data-fn="txgo">Search</button></div><div id="fn-txb"><p class="note" role="status">Loading…</p></div></div>';
 var qq=q("#fn-tq");if(qq)qq.value=TX.q;txLoad()};
function txLoad(){var S=pg("fin-tx",txLoad);var b=q("#fn-txb");if(!b)return;var tk=MT;
 call("fin_txn_list",{p:{from:FR.from,to:FR.to,q:TX.q,kind:TX.kind||null,account_id:TX.account_id||null,source:TX.source||null,page:S.pg,per:S.ps}}).then(function(r){if(tk!==MT||!q("#fn-txb"))return;if(!okr(r)){q("#fn-txb").innerHTML=failCard(msg(r));return}TX.rows=r.rows||[];TX.total=r.total||0;TX.inc=r.income;TX.exp=r.expense;q("#fn-txb").innerHTML=txHtml()})}
function txHtml(){var S=pg("fin-tx",txLoad),rows=TX.rows;
 return'<p class="note">'+TX.total+' entr'+(TX.total===1?"y":"ies")+' in this period. Income '+esc(money(TX.inc))+' · Expenses '+esc(money(TX.exp))+' (reversals already netted).</p>'+X.pgBar("fin-tx",TX.total,"transactions")+
 tbl([["Date",function(r){return esc(dstr(r.txn_date))}],["Ref",function(r){return'<span class="fn-ref">'+esc(r.ref||"")+'</span>'}],["Description",function(r){return esc(r.description||"")+(r.reverses_id?' <span class="pill">Reversal</span>':"")+(r.reversed?' <span class="pill">Reversed</span>':"")}],["Type",function(r){return esc(r.kind==="transfer"?"Transfer":r.kind==="adjustment"?"Adjustment":r.kind==="income"?"Income":"Expense")+'<br><small>'+esc(srcn(r.source_type))+'</small>'}],["Account",function(r){return esc(r.account||"Not assigned")+(r.to_account?" → "+esc(r.to_account):"")}],["Amount",function(r){var neg=r.sign<0&&r.kind!=="transfer";return'<span class="'+(neg?"fn-neg":"fn-pos")+'">'+(r.kind==="transfer"?"":neg?"−":"+")+esc(money(r.amount).replace("-",""))+'</span>'},"r"],["",function(r){return'<button type="button" class="sm" data-fn="txopen" data-id="'+r.id+'">Details</button>'}]],rows,{empty:"No transactions in this period.",row:function(r){return r.reversed||r.reverses_id?' class="fn-dim"':""}})}
ACT.txgo=function(){TX.q=gv("fn-tq").trim();TX.kind=gv("fn-tk");TX.account_id=gv("fn-ta");TX.source=gv("fn-ts");X.pgReset("fin-tx");txLoad()};
ACT.txopen=function(b){var id=Number(b.getAttribute("data-id"));call("fin_txn_get",{p_id:id}).then(function(r){if(!okr(r)){toast(msg(r));return}var t=r.txn||{};
 var rows=[["Reference",t.ref],["Date",dstr(t.txn_date)],["Type",t.kind],["Source",srcn(t.source_type)],["Amount",money(t.amount)],["Account",r.account||"Not assigned"],["Transfer to",r.to_account||""],["Category",r.category||""],["Method",METHN[t.method]||""],["Reference note",t.reference||""],["Recorded by",t.recorded_by_name||""],["Recorded at",dtstr(t.created_at)]].filter(function(x){return x[1]});
 var h='<dl class="fn-dl">'+rows.map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+esc(x[1])+'</dd>'}).join("")+'</dl>'+(t.description?'<p>'+esc(t.description)+'</p>':"")+
  (t.document_path?'<p><button type="button" class="sm" data-fn="doc" data-p="'+esc(t.document_path)+'">View attached document</button></p>':"")+
  ((r.audit||[]).length?'<h4>History</h4><ul class="fn-aud">'+r.audit.map(function(a){return'<li>'+esc(dtstr(a.at))+' — '+esc(a.action.replace(/_/g," "))+(a.by?" by "+esc(a.by):"")+'</li>'}).join("")+'</ul>':"")+
  '<div class="p5-btns">'+(!t.reverses_id&&t.kind!=="transfer"||t.kind==="transfer"&&!t.reverses_id?'<button type="button" data-fn="txrev" data-id="'+t.id+'">Reverse this entry</button>':"")+(t.document_path?"":'<button type="button" data-fn="txdoc" data-id="'+t.id+'">Attach a document</button>')+'<button type="button" data-fn="mclose">Close</button></div>';
 openModal("Transaction "+(t.ref||""),h,{wide:true})})};
ACT.txrev=function(b){var id=Number(b.getAttribute("data-id"));confirmModal("Reverse this entry","A reversal adds a new opposite entry. The original stays in the history. Entries made from invoice payments or expenses must be reversed at their source.","Reverse entry",function(){var r=gv("fn-reason").trim();if(r.length<5){mErr("Give a reason (at least 5 characters).");return false}return call("fin_txn_reverse",{p:{id:id,reason:r}}).then(function(x){if(okr(x))x.toast="Entry reversed.";return x})},{ph:"Why is this being reversed?"})};
ACT.txdoc=function(b){var id=Number(b.getAttribute("data-id"));formModal("Attach a document",field("fn-file","Receipt or document (PNG, JPG, WebP or PDF, up to 10 MB)","",{type:"file",wide:true}),"Upload",function(){var f=q("#fn-file").files[0];if(!f){mErr("Choose a file.");return false}return docUpload(f).then(function(u){if(!u.ok)return u;return call("fin_attach_document",{p:{kind:"txn",id:id,path:u.path}})})})};
function accSel(id,label,v,blank){return field(id,label,v,{sel:accOpts(blank)})}
ACT.newincome=function(){if(!REF.acc.some(function(a){return a.active})){toast("Add a business account first.");location.hash="#finance/accounts";return}
 formModal("Record income",accSel("fn-ia","Received into account","")+field("fn-ic","Category","",{sel:catOpts("income")})+field("fn-im","Method","cash",{sel:METH})+field("fn-iam","Amount ($)","",{type:"number",step:"0.01",min:0})+field("fn-id","Date",today(),{type:"date"})+field("fn-ir","Reference (optional)","",{max:60})+field("fn-ids","Description","",{wide:true,max:200}),"Record income",function(){return call("fin_income_post",{p:{account_id:val("fn-ia")||null,category_id:val("fn-ic")||null,method:val("fn-im"),amount:numv("fn-iam"),txn_date:val("fn-id"),reference:val("fn-ir")||null,description:val("fn-ids")}})},{note:"Customer invoice payments are recorded automatically from the invoice. Use this for other income only, so nothing is counted twice."})};
ACT.newtransfer=function(){formModal("Transfer between accounts",accSel("fn-tf","From account","")+accSel("fn-tt","To account","")+field("fn-tam","Amount ($)","",{type:"number",step:"0.01",min:0})+field("fn-td","Date",today(),{type:"date"})+field("fn-tds","Description (optional)","",{wide:true,max:200}),"Transfer",function(){return call("fin_transfer",{p:{from_account_id:val("fn-tf")||null,to_account_id:val("fn-tt")||null,amount:numv("fn-tam"),txn_date:val("fn-td"),description:val("fn-tds")||null}})},{note:"A transfer moves money between your own accounts. It is not income and not an expense."})};
ACT.newadjust=function(){formModal("Balance adjustment",accSel("fn-aa","Account","")+field("fn-ad","Direction","in",{sel:[["in","Balance goes up"],["out","Balance goes down"]]})+field("fn-aam","Amount ($)","",{type:"number",step:"0.01",min:0})+field("fn-adt","Date",today(),{type:"date"})+field("fn-ar","Reason","",{wide:true,area:true,max:300}),"Post adjustment",function(){return call("fin_adjust",{p:{account_id:val("fn-aa")||null,direction:val("fn-ad"),amount:numv("fn-aam"),txn_date:val("fn-adt"),reason:val("fn-ar")}})},{note:"Adjustments correct a balance. They are kept apart from income and expenses and are always audited."})};
function backfillPage(el,t){el.innerHTML=head("Earlier invoice payments","Payments recorded before Finance existed.",'<a class="btn" href="#finance/transactions">Back</a>')+'<div class="card" id="fn-bf"><p class="note" role="status">Loading…</p></div>';
 call("fin_backfill_review",{}).then(function(r){if(t!==MT)return;var b=q("#fn-bf");if(!b)return;if(!okr(r)){b.innerHTML=failCard(msg(r));return}var rows=r.rows||[];
  b.innerHTML='<p>These customer payments exist on invoices but have no finance transaction yet. Review them, then import them into one business account. Nothing is imported until you confirm. The invoice payment stays the authoritative record.</p>'+(r.reversed_skipped?'<p class="note">'+r.reversed_skipped+' reversed payment'+(r.reversed_skipped===1?" is":"s are")+' skipped.</p>':"")+
  tbl([["Date",function(x){return esc(dstr(x.recorded_at))}],["Invoice",function(x){return esc(x.number||"—")}],["Customer",function(x){return esc(x.customer||"—")}],["Method",function(x){return esc(METHN[x.method]||x.method)}],["Amount",function(x){return esc(money(x.amount))},"r"]],rows,{empty:"Every recorded payment is already in Finance."})+
  (rows.length?'<div class="fn-fg">'+field("fn-bfa","Account these payments were received into","",{sel:accOpts()})+'</div><div class="fn-chk"><label><input type="checkbox" id="fn-bfc"> I have reviewed this list and want to import '+rows.length+' payment'+(rows.length===1?"":"s")+'.</label></div><p class="note" id="fn-bfe" role="alert" hidden></p><div class="p5-btns"><button type="button" class="pri" data-fn="bfapply">Import reviewed payments</button></div>':"")})};
ACT.bfapply=function(b){var e=q("#fn-bfe");if(!gv("fn-bfa")){e.textContent="Choose the account first.";e.hidden=false;return}if(!q("#fn-bfc").checked){e.textContent="Tick the box to confirm you have reviewed the list.";e.hidden=false;return}
 b.disabled=true;call("fin_backfill_apply",{p:{confirm:true,account_id:gv("fn-bfa")}}).then(function(r){b.disabled=false;if(!okr(r)){e.textContent=msg(r);e.hidden=false;return}toast(r.created+" payment"+(r.created===1?"":"s")+" imported.");reload()})};
function assignPage(el,t){var n=(OV&&OV.setup&&OV.setup.unassigned_transactions)||0;
 el.innerHTML=head("Assign an account","Transactions without an account","<a class=\"btn\" href=\"#finance/transactions\">Back</a>")+'<div class="card"><p>Transactions created before an account existed do not change any balance. Choose the account they belong to. This affects every transaction without an account'+(n?" ("+n+")":"")+'.</p><div class="fn-fg">'+field("fn-asa","Account","",{sel:accOpts()})+'</div><p class="note" id="fn-ase" role="alert" hidden></p><div class="p5-btns"><button type="button" class="pri" data-fn="asapply">Assign account</button></div></div>'}
ACT.asapply=function(b){var e=q("#fn-ase");if(!gv("fn-asa")){e.textContent="Choose an account.";e.hidden=false;return}b.disabled=true;call("fin_assign_account",{p:{account_id:gv("fn-asa")}}).then(function(r){b.disabled=false;if(!okr(r)){e.textContent=msg(r);e.hidden=false;return}toast(r.updated+" transaction"+(r.updated===1?"":"s")+" assigned.");location.hash="#finance/transactions"})};

/* ======================= Income ======================= */
PAGES.income=function(el,t){el.innerHTML=head("Income","Money received. Invoice payments arrive automatically; use Record income for anything else.",'<button type="button" class="pri" data-fn="newincome">Record income</button>')+rangeBar()+'<div id="fn-inb"><p class="note" role="status">Loading…</p></div>';
 call("fin_report",{p:{type:"income",from:FR.from,to:FR.to}}).then(function(r){if(t!==MT)return;var b=q("#fn-inb");if(!b)return;if(!okr(r)){b.innerHTML=failCard(msg(r));return}
  var rows=r.rows||[],cols=r.columns||[];b.innerHTML='<div class="card"><h3>'+esc(r.title||"Income")+'</h3>'+tbl(cols.map(function(c){return[c.l,function(x){return cell(c,x[c.k])},c.t==="money"?"r":""]}),rows,{empty:"No income recorded in this period."})+(r.totals&&r.totals.amount!=null?'<p><strong>Total income: '+esc(money(r.totals.amount))+'</strong></p>':"")+(r.notes||[]).map(function(n){return'<p class="note">'+esc(n)+'</p>'}).join("")+'</div>'})};
function cell(c,v){if(v==null||v==="")return"—";if(c.t==="money")return esc(money(v));if(c.t==="date")return esc(dstr(v));if(c.t==="num"||c.t==="int")return esc(String(v));if(c.t==="pct")return esc(Number(v).toFixed(1)+"%");return esc(String(v))}

/* ======================= Accounts ======================= */
PAGES.accounts=function(el,t){el.innerHTML=head("Business Accounts","Where the business money is held. Balances are calculated from the opening balance and recorded transactions.",'<button type="button" class="pri" data-fn="newacc">Add account</button>')+'<div id="fn-acb"><p class="note" role="status">Loading…</p></div>';
 loadRef(true).then(function(){if(t!==MT)return;var b=q("#fn-acb");if(!b)return;var tot=REF.acc.filter(function(a){return a.active}).reduce(function(s,a){return s+num(a.balance)},0);
  b.innerHTML=(REF.acc.length?'<div class="fn-kpis small"><div class="fn-kpi"><span class="l">Total recorded funds</span><strong>'+esc(money(tot))+'</strong>'+tag("act")+'<small>Active accounts only.</small></div></div>':"")+
  '<div class="card">'+tbl([["Account",function(a){return'<strong>'+esc(a.name)+'</strong><br><small class="fn-ref">'+esc(a.ref)+'</small>'}],["Type",function(a){return esc(AKINDN[a.kind]||a.kind)}],["Opening balance",function(a){return esc(money(a.opening_balance))+'<br><small>'+esc(dstr(a.opening_date))+'</small>'},"r"],["Current balance",function(a){return'<strong>'+esc(money(a.balance))+'</strong>'},"r"],["Status",function(a){return a.active?pill("Active","ok"):pill("Archived")}],["",function(a){return'<button type="button" class="sm" data-fn="editacc" data-id="'+a.id+'">Edit</button>'}]],REF.acc,{empty:"No accounts yet. Add your first account and enter its opening balance. Nothing is pre-filled."})+
  '<p class="note">Opening balances are whatever you enter. Finance never assumes a starting amount.</p></div>'})};
function accForm(a){a=a||{};return field("fn-an","Account name",a.name||"",{max:80,wide:true})+field("fn-ak","Type",a.kind||"bank",{sel:AKIND})+field("fn-ao","Opening balance ($)",a.opening_balance!=null?a.opening_balance:"",{type:"number",step:"0.01",help:"Enter 0 if the account started empty."})+field("fn-aod","Opening balance date",a.opening_date||today(),{type:"date"})+field("fn-ano","Notes (optional)",a.notes||"",{wide:true,area:true,max:300})+(a.id?field("fn-aact","Active",a.active,{type:"checkbox",wide:true,help:"Archiving needs a zero balance. Move any remaining money out first."}):"")}
function accSave(id){var o=numv("fn-ao");if(o==null||isNaN(o)){mErr("Enter the opening balance (0 if none).");return false}return call("fin_account_save",{p:{id:id||null,name:val("fn-an"),kind:val("fn-ak"),opening_balance:o,opening_date:val("fn-aod"),notes:val("fn-ano")||null,active:id?val("fn-aact"):true}})}
ACT.newacc=function(){formModal("Add business account",accForm(),"Add account",function(){return accSave(null)})};
ACT.editacc=function(b){var a=REF.acc.filter(function(x){return x.id===b.getAttribute("data-id")})[0];if(!a)return;formModal("Edit "+a.name,accForm(a),"Save",function(){return accSave(a.id)})};

/* ======================= Expenses ======================= */
var EX={status:"",q:"",rows:null,counts:null,total:0};
var EST={draft:["Draft",""],pending:["Awaiting approval","a"],approved:["Approved","ok"],paid:["Paid","ok"],cancelled:["Cancelled","bad"]};
function epill(s){var x=EST[s]||[s,""];return pill(x[0],x[1])}
PAGES.expenses=function(el,t,arg){if(arg&&/^\d+$/.test(arg))return expOpen(el,t,Number(arg));
 pg("fin-ex",exLoad);el.innerHTML=head("Expenses","Money the garage spends. Only paid expenses change account balances.",'<button type="button" class="pri" data-fn="newexp">New expense</button>')+(window.AGHELP?window.AGHELP.html("fin-expenses"):"")+rangeBar()+
  '<div class="card"><div class="fn-bar">'+field("fn-eq","Search","",{max:60,ph:"Description or reference"})+field("fn-es","Status",EX.status,{sel:[["","All statuses"],["draft","Draft"],["pending","Awaiting approval"],["approved","Approved"],["paid","Paid"],["cancelled","Cancelled"]]})+'<button type="button" data-fn="exgo">Search</button></div><div id="fn-exb"><p class="note" role="status">Loading…</p></div></div>';
 var e=q("#fn-eq");if(e)e.value=EX.q;exLoad()};
function exLoad(){var S=pg("fin-ex",exLoad),tk=MT;call("fin_expense_list",{p:{from:FR.from,to:FR.to,status:EX.status||null,q:EX.q||null,page:S.pg,per:S.ps}}).then(function(r){var b=q("#fn-exb");if(tk!==MT||!b)return;if(!okr(r)){b.innerHTML=failCard(msg(r));return}EX.rows=r.rows||[];EX.total=r.total||EX.rows.length;EX.counts=r.counts||{};
 var c=EX.counts;b.innerHTML='<p class="note">Awaiting approval: '+(c.pending||0)+' ('+esc(money(c.pending_value))+') · Approved, unpaid: '+(c.approved||0)+' ('+esc(money(c.approved_value))+')</p>'+X.pgBar("fin-ex",EX.total,"expenses")+
 tbl([["Date",function(x){return esc(dstr(x.expense_date))}],["Ref",function(x){return'<span class="fn-ref">'+esc(x.ref||"")+'</span>'}],["Description",function(x){return esc(x.description)+(x.supplier?'<br><small>'+esc(x.supplier)+'</small>':x.recipient?'<br><small>'+esc(x.recipient)+'</small>':"")}],["Category",function(x){return esc(x.category||"—")}],["Status",function(x){return epill(x.status)}],["Amount",function(x){return esc(money(x.amount))},"r"],["",function(x){return'<a class="btn sm" href="#finance/expenses/'+x.id+'">Open</a>'}]],EX.rows,{empty:"No expenses in this period."})})}
ACT.exgo=function(){EX.q=gv("fn-eq").trim();EX.status=gv("fn-es");X.pgReset("fin-ex");exLoad()};
function expForm(e){e=e||{};return field("fn-xd","Description",e.description||"",{wide:true,max:200})+field("fn-xc","Category",e.category_id!=null?String(e.category_id):"",{sel:catOpts("expense")})+field("fn-xa","Amount ($)",e.amount!=null?e.amount:"",{type:"number",step:"0.01",min:0})+field("fn-xe","Expense date",e.expense_date||today(),{type:"date"})+field("fn-xr","Paid to (optional)",e.recipient||"",{max:100})+field("fn-xm","Planned method",e.method||"",{sel:[["","Not decided"]].concat(METH)})+field("fn-xac","Planned account",e.account_id||"",{sel:accOpts("Not decided")})+field("fn-xn","Notes (optional)",e.notes||"",{wide:true,area:true,max:500})}
function expSave(id){var amt=numv("fn-xa");return call("fin_expense_save",{p:{id:id||null,description:val("fn-xd"),category_id:val("fn-xc")||null,amount:amt,expense_date:val("fn-xe"),recipient:val("fn-xr")||null,method:val("fn-xm")||null,account_id:val("fn-xac")||null,notes:val("fn-xn")||null}})}
ACT.newexp=function(){formModal("New expense",expForm(),"Save as draft",function(){return expSave(null)},{note:"Saved as a draft. Submit it for approval, then record the payment when the money has actually been spent."})};
function expOpen(el,t,id){el.innerHTML='<p class="note" role="status">Loading…</p>';call("fin_expense_get",{p_id:id}).then(function(r){if(t!==MT)return;if(!okr(r)){el.innerHTML=failCard(msg(r));return}var e=r.expense||{},s=e.status,btn="";
 if(s==="draft"){btn+='<button type="button" data-fn="exedit" data-id="'+id+'">Edit</button><button type="button" class="pri" data-fn="exact" data-id="'+id+'" data-fx="submit">Submit for approval</button>'}
 if(s==="draft"||s==="pending")btn+='<button type="button" class="pri" data-fn="exact" data-id="'+id+'" data-fx="approve">Approve</button>';
 if(s==="pending"||s==="approved")btn+='<button type="button" data-fn="exact" data-id="'+id+'" data-fx="reject">Send back to draft</button>';
 if(s==="approved")btn+='<button type="button" class="pri" data-fn="expay" data-id="'+id+'">Record payment</button>';
 if(s!=="cancelled")btn+='<button type="button" data-fn="exact" data-id="'+id+'" data-fx="cancel">Cancel'+(s==="paid"?" and reverse":"")+'</button>';
 if(s!=="cancelled"&&!e.document_path)btn+='<button type="button" data-fn="exdoc" data-id="'+id+'">Attach receipt</button>';
 var rows=[["Status",""],["Amount",money(e.amount)],["Date",dstr(e.expense_date)],["Category",r.category||""],["Supplier",r.supplier||""],["Paid to",e.recipient||""],["Account",r.account||""],["Method",METHN[e.method]||""],["Paid on",e.paid_at?dstr(e.paid_at):""],["Notes",e.notes||""]].filter(function(x){return x[0]==="Status"||x[1]});
 el.innerHTML=head(e.ref||"Expense",e.description||"",'<a class="btn" href="#finance/expenses">All expenses</a>')+'<div class="card"><dl class="fn-dl">'+rows.map(function(x){return'<dt>'+esc(x[0])+'</dt><dd>'+(x[0]==="Status"?epill(s):esc(x[1]))+'</dd>'}).join("")+'</dl>'+(e.document_path?'<p><button type="button" class="sm" data-fn="doc" data-p="'+esc(e.document_path)+'">View receipt</button></p>':"")+(e.cancelled_reason?'<p class="note">Cancelled: '+esc(e.cancelled_reason)+'</p>':"")+'<div class="p5-btns">'+btn+'</div></div>'+
  '<div class="card"><h3>History</h3>'+((r.audit||[]).length?'<ul class="fn-aud">'+r.audit.map(function(a){return'<li>'+esc(dtstr(a.at))+' — '+esc(String(a.action).replace(/_/g," "))+(a.by?" by "+esc(a.by):"")+'</li>'}).join("")+'</ul>':empty("No history yet."))+'</div>'})}
ACT.exedit=function(b){var id=Number(b.getAttribute("data-id"));call("fin_expense_get",{p_id:id}).then(function(r){if(!okr(r)){toast(msg(r));return}formModal("Edit expense",expForm(r.expense),"Save",function(){return expSave(id)})})};
ACT.exact=function(b){var id=Number(b.getAttribute("data-id")),a=b.getAttribute("data-fx");
 if(a==="cancel")return confirmModal("Cancel expense","If this expense was already paid, its transaction is reversed and the account balance is restored.","Cancel expense",function(){var r=gv("fn-reason").trim();if(r.length<5){mErr("Give a reason (at least 5 characters).");return false}return call("fin_expense_action",{p:{id:id,action:"cancel",reason:r}})},{ph:"Why is this being cancelled?"});
 b.disabled=true;call("fin_expense_action",{p:{id:id,action:a}}).then(function(r){b.disabled=false;if(!okr(r)){toast(msg(r));return}toast("Done.");reload()})};
ACT.expay=function(b){var id=Number(b.getAttribute("data-id"));var ex=null;call("fin_expense_get",{p_id:id}).then(function(r){if(!okr(r)){toast(msg(r));return}ex=r.expense||{};
 formModal("Record payment",accSel("fn-pa","Paid from account",ex.account_id||"")+field("fn-pm","Method",ex.method||"cash",{sel:METH})+field("fn-pd","Date paid",today(),{type:"date"}),"Record payment of "+money(ex.amount),function(){return call("fin_expense_action",{p:{id:id,action:"pay",account_id:val("fn-pa")||null,method:val("fn-pm"),paid_on:val("fn-pd")}})},{note:"Only record this once the money has really left the account. It will reduce that account's balance."})})};
ACT.exdoc=function(b){var id=Number(b.getAttribute("data-id"));formModal("Attach a receipt",field("fn-file","Receipt (PNG, JPG, WebP or PDF, up to 10 MB)","",{type:"file",wide:true}),"Upload",function(){var f=q("#fn-file").files[0];if(!f){mErr("Choose a file.");return false}return docUpload(f).then(function(u){if(!u.ok)return u;return call("fin_attach_document",{p:{kind:"expense",id:id,path:u.path}})})})};

/* ---------- shared export for the other finance modules ---------- */
window.AGFIN={X:X,q:q,qa:qa,esc:esc,call:call,okr:okr,msg:msg,money:money,num:num,dstr:dstr,dtstr:dtstr,iso:iso,today:today,UUID:UUID,field:field,val:val,numv:numv,gv:gv,head:head,tag:tag,pill:pill,empty:empty,tbl:tbl,failCard:failCard,
 formModal:formModal,openModal:openModal,closeModal:closeModal,confirmModal:confirmModal,mErr:mErr,toast:toast,rangeBar:rangeBar,FR:FR,loadRef:loadRef,REF:REF,accOpts:accOpts,catOpts:catOpts,METH:METH,METHN:METHN,AKINDN:AKINDN,srcn:srcn,
 pages:PAGES,act:ACT,bind:bind,reload:reload,ticket:ticket,cur:cur,whenReady:whenReady,isM:isM,sub:sub,docUpload:docUpload,docOpen:docOpen,barChart:barChart,lineChart:lineChart,hbars:hbars,cell:cell,pg:pg,epill:epill,calcRange:calcRange,setPreset:setPreset,isoDate:iso};
})();
