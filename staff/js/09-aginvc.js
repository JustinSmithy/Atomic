/* ===== Atomic Garage: Invoicing (staff) =====
   Every rule (who may act, one live invoice per booking, gapless numbers, drafts-only edits, no overpayment, void needs reversed payments, audit)
   is enforced by the database. This file only presents what the server allows. Payments are GTA World in-character records. */
(function(){
"use strict";
var X=window.AGX,D=window.AGDOC;if(!X||!D)return;
var esc=X.esc,ST=X.ST,money=D.money;
var IV={list:null,sum:null,ids:null,q:"",status:"all",from:"",to:"",err:"",ok:"",busy:false,cur:null,ed:null,bk:{},bkL:{},prev:false,arm:"",rev:null,voidOpen:false,pf:{},f:{},set:null,setOpen:false,setErr:"",setOk:"",lerr:"",loaded:false};
var STL={draft:"Draft",issued:"Issued",paid:"Paid",voided:"Void"},PSL={paid:"Paid",partial:"Partially paid",unpaid:"Unpaid"};
var EVL={created:"Draft created from job records",regenerated:"Regenerated from job records",edited:"Draft edited",issued:"Invoice issued",published:"Made available on Track Booking",unpublished:"Removed from Track Booking",payment_recorded:"Payment recorded",payment_reversed:"Payment reversed",voided:"Invoice voided",settings_changed:"Invoice settings changed"};
function num(v){var n=parseFloat(v);return isNaN(n)?0:n}
function r2(n){return Math.round(n*100)/100}
function has(v){return v!==""&&v!=null}
function call(n,a){return X.rpc(n,a).catch(function(e){var m=(e&&e.message)||"";if(m==="auth"){try{X.authErr(e)}catch(x){}return{ok:false,error:"auth",message:"Your session has ended. Please sign in again."}}
 var net=!m||/failed to fetch|networkerror|load failed|network request|timeout/i.test(m)||(e&&e.name==="TypeError");
 try{console.error("[AG] "+n+" failed:",e)}catch(x){}
 return{ok:false,error:net?"network":"api",message:net?"Could not reach the server. Check your connection and try again.":m}})}
function msg(r,d){return(r&&r.message)||d||"That was not allowed."}
function pill(s){return'<span class="pill ivc-'+s+'">'+esc(STL[s]||s)+'</span>'}
function ppill(s){return s?'<span class="pill ivc-p-'+s+'">'+esc(PSL[s]||s)+'</span>':""}
function payStatus(i){return i.pay_status||(i.status==="issued"?(num(i.paid_total)>0?"partial":"unpaid"):i.status==="paid"?"paid":"")}
function fv(k,d){return IV.f[k]!=null?IV.f[k]:(d==null?"":d)}
function refresh(){if(document.getElementById("invc"))draw();else{try{X.render()}catch(e){}}}
function inject(){if(document.getElementById("ivc-css"))return;var s=document.createElement("style");s.id="ivc-css";
 s.textContent='.ivc-draft{border-color:#8a8f98}.ivc-issued{border-color:#d9a400;color:#d9a400}.ivc-paid{border-color:#2fa36b;color:#2fa36b}.ivc-voided{border-color:#c0504d;color:#c0504d}.ivc-p-paid{border-color:#2fa36b;color:#2fa36b}.ivc-p-partial{border-color:#d9a400;color:#d9a400}.ivc-p-unpaid{border-color:#c0504d;color:#c0504d}'+
 '.ivc-lines td,.ivc-lines th{vertical-align:middle}.ivc-lines input{min-width:0;width:100%}.ivc-lines td.d{min-width:200px}.ivc-lines td.n{width:90px}.ivc-lines td.p{width:120px}.ivc-lines td.a{text-align:right;white-space:nowrap;width:110px}'+
 '.ivc-tot{margin-left:auto;max-width:340px}.ivc-tot div{display:flex;justify-content:space-between;gap:16px;padding:3px 0}.ivc-tot .g{font-weight:700;font-size:1.1em;border-top:1px solid rgba(128,128,128,.4);margin-top:4px;padding-top:6px}'+
 '.ivc-bal{font-size:1.3em;font-weight:700}.ivc-box{border:1px solid rgba(128,128,128,.35);border-radius:10px;padding:14px;margin-top:14px}.ivc-box h4{margin:0 0 8px}'+
 '.ivc-prev{margin-top:14px;overflow:auto;background:rgba(128,128,128,.18);padding:12px;border-radius:10px}.ivc-ev li small{display:block;opacity:.75}.ivc-chg{font-size:.8em}'+
 '.ivc-head{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center}.ivc-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}.ivc-tabs{display:flex;gap:6px;margin:10px 0}.ivc-tabs button.on{outline:2px solid currentColor}'+
 '.ivc-f{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px}.ivc-tools{display:grid;grid-template-columns:2fr 1fr 1fr 1fr auto;gap:10px;align-items:end}@media(max-width:820px){.ivc-tools{grid-template-columns:1fr 1fr}}';
 document.head.appendChild(s)}

/* ---------- calculations (display only; the server recalculates and is authoritative) ---------- */
function calc(L){var p=0,sv=0,lb=0,c=0,miss=0;L.forEach(function(l){if(l.kind==="discount")return;var u=has(l.unit_price)?num(l.unit_price):null;if(u==null)miss++;var t=r2((u||0)*num(l.quantity));if(l.kind==="part")p+=t;else if(l.kind==="service")sv+=t;else if(l.kind==="labour")lb+=t;else c+=t});
 var base=r2(p+sv+lb+c),d=0;L.forEach(function(l){if(l.kind!=="discount")return;d+=l.pc?r2(base*num(l.percent)/100):r2(num(l.unit_price)*num(l.quantity))});
 d=r2(d);return{parts:r2(p),services:r2(sv),labour:r2(lb),charges:r2(c),base:base,disc:d,total:r2(base-d),miss:miss}}
function lineAmt(l,base){if(l.kind==="discount")return-(l.pc?r2(base*num(l.percent)/100):r2(num(l.unit_price)*num(l.quantity)));return has(l.unit_price)?r2(num(l.unit_price)*num(l.quantity)):null}
function mkEd(r){var i=r.invoice;return{id:i.id,notes:i.notes||"",internal:i.internal_note||"",dirty:false,lines:(r.lines||[]).map(function(l){return{id:l.id,kind:l.kind,description:l.description,quantity:String(parseFloat(l.quantity)),unit_price:l.unit_price==null?"":String(l.unit_price),percent:l.percent==null?"":String(l.percent),pc:l.percent!=null,source:l.source,oq:l.orig_quantity,ou:l.orig_unit_price}})}}
function docFrom(r){var i=r.invoice,s=r.settings||{},lines,tot,notes=i.notes;
 if(i.status==="draft"&&IV.ed&&IV.ed.id===i.id){var c=calc(IV.ed.lines);notes=IV.ed.notes;
  lines=IV.ed.lines.map(function(l){return{kind:l.kind,description:l.description,quantity:num(l.quantity),unit_price:has(l.unit_price)?num(l.unit_price):null,percent:l.pc?num(l.percent):null,line_total:lineAmt(l,c.base)||0}});
  tot={parts_total:c.parts,services_total:c.services,labour_total:c.labour,charges_total:c.charges,discount_total:c.disc,total:c.total,paid_total:0,balance:c.total}}
 else{lines=r.lines;tot={parts_total:i.parts_total,services_total:i.services_total,labour_total:i.labour_total,charges_total:i.charges_total,discount_total:i.discount_total,total:i.total,paid_total:i.paid_total,balance:i.balance}}
 return Object.assign({business:{name:s.business_name,payment_terms:s.payment_terms,footer_note:s.footer_note},number:i.number,status:i.status,issued_at:i.issued_at,booking_reference:i.booking_reference,customer_name:i.customer_name,vehicle:i.vehicle,vehicle_reg:i.vehicle_reg,
  service_type:X.SVC[i.service_type]||i.service_type,notes:notes,lines:lines,payments:(r.payments||[]).filter(function(p){return!p.reversed}).map(function(p){return{amount:p.amount,method:p.method,reference:p.reference,at:p.recorded_at}})},tot)}

/* ---------- data ---------- */
function loadCur(id){return call("invoice_get",{p_id:id}).then(function(r){
  if(!r||!r.ok){IV.err=msg(r,"Could not open that invoice.");return}
  IV.cur=r;IV.ed=r.invoice.status==="draft"?mkEd(r):null;IV.pf={amount:String(r.invoice.balance||"")};IV.rev=null;IV.voidOpen=false;IV.arm="";IV.prev=false;IV.f={}})}
function loadBk(id){if(IV.bkL[id])return;IV.bkL[id]=1;call("invoice_for_booking",{p_booking:id}).then(function(r){delete IV.bkL[id];IV.bk[id]=r&&r.ok?r:{ok:false,message:msg(r)};refresh()})}
var IPS=X.pgState("invoices",function(){loadPage().then(draw)});
function loadPage(){var f={q:IV.q,status:IV.status,from:IV.from||null,to:IV.to||null,limit:IPS.ps,offset:IPS.pg*IPS.ps};
 return call("invoice_list",{p:f}).then(function(r){
  if(r&&r.ok&&!r.rows.length&&r.total>0&&IPS.pg>0){IPS.pg=Math.max(0,Math.ceil(r.total/IPS.ps)-1);return loadPage()}
  IV.lerr=r&&r.ok?"":msg(r,"Could not load invoices.");IV.list=r&&r.ok?r.rows:[];IV.total=r&&r.ok?r.total:0;if(r&&r.ok)IV.sum=r.summary})}
function loadList(){
 return Promise.all([loadPage(),call("invoice_invoiced_booking_ids",{}),call("invoice_settings_get",{}),X.loadList?X.loadList().catch(function(){}):0]).then(function(a){
  IV.ids={};if(a[1]&&a[1].ok)(a[1].ids||[]).forEach(function(id){IV.ids[id]=1});IV.set=a[2]&&a[2].ok?a[2].settings:null;IV.loaded=true})}
function after(id,okText,bk){IV.ok=okText||"";IV.err="";var p=id?loadCur(id):Promise.resolve();
  return p.then(function(){var b=bk||(IV.cur&&IV.cur.invoice.booking_id),q=[];
   if(b){delete IV.bk[b];q.push(call("invoice_for_booking",{p_booking:b}).then(function(r){if(r&&r.ok)IV.bk[b]=r}))}
   if(document.getElementById("invc"))q.push(loadList());return Promise.all(q)}).then(refresh)}
function act(name,args,okText,bk){if(IV.busy)return;IV.busy=true;IV.ok="";IV.err="";var id=IV.cur&&IV.cur.invoice.id;
 call(name,args).then(function(r){IV.busy=false;IV.arm="";
  if(!r||r.ok===false){IV.err=msg(r);if(r&&r.error==="exists"&&r.id){IV.err="";return after(r.id,"This booking already has an invoice, opened below.",bk)}refresh();return}
  return after(r.id||id,okText,bk)})}

/* ---------- invoice detail ---------- */
function eventText(e){var d=e.detail||{};
 switch(e.action){case"payment_recorded":return money(d.amount)+" ("+(D.METHOD[d.method]||d.method)+")"+(d.reference?" ref "+d.reference:"")+", balance after "+money(d.balance_after);
  case"payment_reversed":return money(d.amount)+" reversed: "+d.reason;case"voided":return"Reason: "+d.reason;case"issued":return d.number+" for "+money(d.total);
  case"created":case"regenerated":return(d.parts||0)+" part line(s), "+(d.labour||0)+" labour line(s)"+(d.rate==null?" (hourly rate not set)":" at "+money(d.rate)+"/h");
  case"edited":var c=d.changed||[],a=d.added||[];return(c.length?c.length+" line(s) changed":"")+(c.length&&a.length?", ":"")+(a.length?a.length+" added":"")+(d.notes_changed?(c.length||a.length?", ":"")+"notes changed":"");
  case"settings_changed":return"Hourly rate "+(d.hourly_rate&&d.hourly_rate[0]!=null?money(d.hourly_rate[0]):"unset")+" to "+(d.hourly_rate&&d.hourly_rate[1]!=null?money(d.hourly_rate[1]):"unset");
  default:return d.number||""}}
function editRows(){var E=IV.ed,c=calc(E.lines);
 return'<div class="tw"><table class="ivc-lines"><tr><th>Type</th><th>Description</th><th>Qty</th><th>Price / %</th><th>Amount</th><th></th></tr>'+E.lines.map(function(l,i){
  var pc=l.kind==="discount"&&l.pc,chg=l.source!=="manual"&&(num(l.quantity)!==num(l.oq)||(has(l.unit_price)?num(l.unit_price):null)!==(l.ou==null?null:num(l.ou))),a=lineAmt(l,c.base);
  var ty={part:"Part",labour:"Labour",charge:"Charge",discount:pc?"Discount %":"Discount $"}[l.kind];
  return'<tr><td><small>'+ty+'</small>'+(l.source!=="manual"?'<br><small class="ivc-chg">from job</small>':"")+'</td><td class="d"><input data-ivl="description" data-i="'+i+'" maxlength="200" value="'+esc(l.description)+'" aria-label="Description"></td>'+
   '<td class="n"><input data-ivl="quantity" data-i="'+i+'" type="number" min="0" step="'+(l.kind==="labour"?"0.25":"1")+'" value="'+esc(l.quantity)+'" aria-label="Quantity"></td>'+
   '<td class="p">'+(pc?'<input data-ivl="percent" data-i="'+i+'" type="number" min="0" max="100" step="0.5" value="'+esc(l.percent)+'" aria-label="Discount percent">':'<input data-ivl="unit_price" data-i="'+i+'" type="number" min="0" step="0.01" value="'+esc(l.unit_price)+'" placeholder="'+(l.kind==="labour"?"Set price":"")+'" aria-label="Unit price">')+'</td>'+
   '<td class="a" id="ivc-a'+i+'">'+(a==null?'<span class="pill ivc-issued">No price</span>':esc(money(a)))+'</td><td><button class="alt sm" data-invc="rm" data-i="'+i+'" aria-label="Remove line">Remove</button>'+(chg?'<br><small class="ivc-chg">Edited (job record: '+(l.ou==null?"no price":esc(money(l.ou)))+' x '+esc(String(parseFloat(l.oq)))+')</small>':"")+'</td></tr>'}).join("")+'</table></div>'}
function totBox(c){return'<div class="ivc-tot" id="ivc-tot"><div><span>Parts</span><span>'+money(c.parts)+'</span></div><div><span>Labour</span><span>'+money(c.labour)+'</span></div>'+(c.charges?'<div><span>Additional charges</span><span>'+money(c.charges)+'</span></div>':"")+(c.disc?'<div><span>Discounts</span><span>-'+money(c.disc)+'</span></div>':"")+'<div class="g"><span>Total</span><span>'+money(c.total)+'</span></div></div>'}
function readRows(r){return'<div class="tw"><table class="ivc-lines"><tr><th>Description</th><th>Qty</th><th>Price</th><th>Amount</th></tr>'+r.lines.map(function(l){
  return'<tr><td>'+esc(l.description)+(l.source!=="manual"?' <small class="ivc-chg">from job</small>':"")+(l.source!=="manual"&&(num(l.quantity)!==num(l.orig_quantity)||num(l.unit_price)!==num(l.orig_unit_price))?' <span class="pill ivc-issued">edited</span>':"")+'</td><td>'+esc(String(parseFloat(l.quantity)))+(l.kind==="labour"?" h":"")+'</td><td>'+(l.percent!=null?esc(String(parseFloat(l.percent)))+"%":l.unit_price==null?"":esc(money(l.unit_price)))+'</td><td>'+esc(money(l.line_total))+'</td></tr>'}).join("")+'</table></div>'}
function detail(scope){var r=IV.cur;if(!r)return"";var i=r.invoice,E=IV.ed,dr=i.status==="draft",doc=docFrom(r),c=dr&&E?calc(E.lines):null;
 var h='<div class="ivc-box" id="ivc-detail"><div class="ivc-head"><div><h3 class="hd bk-h3" style="margin:0">'+(i.number?esc(i.number):"Draft invoice")+' '+pill(i.status)+' '+ppill(i.status==="issued"?payStatus(i):i.status==="paid"?"paid":"")+'</h3><small>Booking '+esc(i.booking_reference)+' · '+esc(i.customer_name)+(i.vehicle?' · '+esc(i.vehicle):"")+'</small></div><div class="ivc-btns" style="margin:0">'+
  (scope==="central"?'<button class="alt sm" data-invc="gobook" data-id="'+esc(i.booking_id)+'">Open booking</button>':"")+'<button class="alt sm" data-invc="close">Close</button></div></div>';
 if(IV.err)h+='<div class="jb-err" role="alert" style="margin-top:10px">'+esc(IV.err)+'</div>';if(IV.ok)h+='<div class="bk-note good" role="status" style="margin-top:10px">'+esc(IV.ok)+'</div>';
 if(dr&&E){
  var rate=r.settings&&r.settings.hourly_rate;
  h+='<p class="note">Built from the job record: parts used and labour logged, billed in '+(r.settings&&r.settings.billing_step_minutes||15)+'-minute steps'+(rate!=null?' at '+money(rate)+' per hour':'')+'. Review and adjust, then issue. Nothing is visible to the customer until you issue it and send it to Track Booking.</p>';
  if(c.miss)h+='<div class="jb-err" role="status">'+c.miss+' line(s) have no price'+(rate==null?'. The hourly labour rate is not set: set it under Invoice settings and Regenerate, or type a price on the line yourself':"")+'. An invoice cannot be issued with unpriced lines.</div>';
  h+=editRows()+'<div class="ivc-btns"><button class="alt sm" data-invc="addline" data-k="charge">+ Charge</button><button class="alt sm" data-invc="addline" data-k="part">+ Part / item</button><button class="alt sm" data-invc="addline" data-k="discount">+ Discount ($)</button><button class="alt sm" data-invc="addline" data-k="discount" data-pct="1">+ Discount (%)</button></div>'+
   '<div class="ivc-f sp"><div><label for="ivc-notes">Note for the customer (shown on the invoice)</label><textarea id="ivc-notes" data-ivn="notes" maxlength="1000" rows="3">'+esc(E.notes)+'</textarea></div><div><label for="ivc-int">Internal note (staff only)</label><textarea id="ivc-int" data-ivn="internal" maxlength="1000" rows="3">'+esc(E.internal)+'</textarea></div></div>'+
   '<div class="sp">'+totBox(c)+'</div><p class="note" id="ivc-dirty"'+(E.dirty?"":" hidden")+'><b>Unsaved changes.</b> Save the draft before issuing.</p>'+
   '<div class="ivc-btns"><button data-invc="save"'+(IV.busy?" disabled":"")+'>Save draft</button><button class="alt" data-invc="prev">'+(IV.prev?"Hide preview":"Preview invoice")+'</button>'+
   '<button class="alt'+(IV.arm==="regen"?" bk-danger":"")+'" data-invc="regen">'+(IV.arm==="regen"?"Click again: discards your edits to job lines":"Regenerate from job")+'</button>'+
   '<button data-invc="issue"'+(E.dirty||c.miss||IV.busy?" disabled":"")+(IV.arm==="issue"?' class="bk-danger"':"")+'>'+(IV.arm==="issue"?"Click again to issue (cannot be edited afterwards)":"Issue invoice")+'</button></div>'}
 else{
  h+=readRows(r)+'<div class="sp">'+'<div class="ivc-tot"><div><span>Parts</span><span>'+money(i.parts_total)+'</span></div>'+(num(i.services_total)?'<div><span>Services</span><span>'+money(i.services_total)+'</span></div>':'')+'<div><span>Labour</span><span>'+money(i.labour_total)+'</span></div>'+(num(i.charges_total)?'<div><span>Additional charges</span><span>'+money(i.charges_total)+'</span></div>':"")+(num(i.discount_total)?'<div><span>Discounts</span><span>-'+money(i.discount_total)+'</span></div>':"")+'<div class="g"><span>Total</span><span>'+money(i.total)+'</span></div><div><span>Paid</span><span>'+money(i.paid_total)+'</span></div><div class="g"><span>Balance</span><span class="ivc-bal">'+money(i.status==="voided"?0:i.balance)+'</span></div></div></div>';
  if(i.notes)h+='<p class="note"><b>Customer note:</b> '+esc(i.notes)+'</p>';if(i.internal_note)h+='<p class="note"><b>Internal note:</b> '+esc(i.internal_note)+'</p>';
  if(i.status==="voided")h+='<div class="bk-note" role="status"><b>Voided</b> '+esc(X.ft(i.voided_at))+(i.voided_by_name?' by '+esc(i.voided_by_name):"")+'. Reason: '+esc(i.void_reason||"")+'</div>';
  /* customer availability */
  if(i.status!=="voided")h+='<div class="ivc-box"><h4>Customer access</h4>'+(i.published_at?'<p>Available on Track Booking since '+esc(X.ft(i.published_at))+(i.published_by_name?' ('+esc(i.published_by_name)+')':"")+'. The customer sees it when they open Track Booking with their reference and access code.</p><button class="alt sm" data-invc="unpub">Remove from Track Booking</button>':
   '<p>Not visible to the customer yet.</p><button data-invc="pub">Send to Track Booking</button><p class="note">This only publishes the invoice on the customer’s Track Booking page. It does not send an email or message, so let them know in character.</p>')+'</div>';
  /* payments */
  var pays=r.payments||[];
  h+='<div class="ivc-box"><h4>Payments (in character)</h4>'+(pays.length?'<div class="tw"><table><tr><th>Date</th><th>Method</th><th>Reference</th><th>Amount</th><th>By</th><th></th></tr>'+pays.map(function(p){
    return'<tr'+(p.reversed?' style="opacity:.6"':"")+'><td>'+esc(X.ft(p.recorded_at))+'</td><td>'+esc(D.METHOD[p.method]||p.method)+'</td><td>'+esc(p.reference||"—")+(p.note?'<br><small>'+esc(p.note)+'</small>':"")+'</td><td>'+(p.reversed?'<s>'+money(p.amount)+'</s>':money(p.amount))+'</td><td>'+esc(p.recorded_by_name)+'</td><td>'+
     (p.reversed?'<small>Reversed '+esc(X.ft(p.reversed_at))+' by '+esc(p.reversed_by_name||"")+': '+esc(p.reverse_reason||"")+'</small>':(i.status!=="voided"?(IV.rev===p.id?'<input data-ivf="rev" placeholder="Reason (required)" maxlength="300" value="'+esc(fv("rev"))+'" aria-label="Reason for reversing"> <button class="alt sm bk-danger" data-invc="revgo" data-id="'+p.id+'">Confirm reversal</button>':'<button class="alt sm" data-invc="revopen" data-id="'+p.id+'">Reverse</button>'):""))+'</td></tr>'}).join("")+'</table></div>':'<p class="note">No payments recorded.</p>');
  if(i.status==="issued")h+='<p class="ivc-bal sp">Balance remaining: '+money(i.balance)+'</p><div class="ivc-f"><div><label for="ivc-pa">Amount ($)</label><input id="ivc-pa" data-ivp="amount" type="number" min="0.01" step="0.01" value="'+esc(IV.pf.amount||"")+'"></div><div><label for="ivc-pm">Paid by (in character)</label><select id="ivc-pm" data-ivp="method"><option value="cash">Cash</option><option value="bank_transfer">Bank transfer</option><option value="card">Card</option><option value="other">Other</option></select></div><div><label for="ivc-pr">Reference (optional)</label><input id="ivc-pr" data-ivp="reference" maxlength="200" value="'+esc(IV.pf.reference||"")+'"></div><div><label for="ivc-pn">Note (optional)</label><input id="ivc-pn" data-ivp="note" maxlength="500" value="'+esc(IV.pf.note||"")+'"></div></div><div class="ivc-btns"><button data-invc="pay"'+(IV.busy?" disabled":"")+'>Record payment</button><button class="alt" data-invc="payall">Fill full balance</button></div><p class="note">Partial payments are allowed. The invoice becomes Paid when the balance reaches zero.</p>';
  h+='</div>';
  /* document */
  h+='<div class="ivc-btns"><button data-invc="pdf">Download PDF</button><button class="alt" data-invc="print">Print</button><button class="alt" data-invc="prev">'+(IV.prev?"Hide preview":"Preview")+'</button></div>';
  /* void */
  if(i.status!=="voided")h+='<div class="ivc-box"><h4>Void invoice</h4>'+(IV.voidOpen?'<p class="note">Voiding keeps the invoice and its number on record. '+((r.payments||[]).some(function(p){return!p.reversed})?'<b>Recorded payments must be reversed first</b> so the money is accounted for.':'')+'</p><label for="ivc-vr">Reason (required, at least 5 characters)</label><input id="ivc-vr" data-ivf="void" maxlength="300" value="'+esc(fv("void"))+'"><div class="ivc-btns"><button class="alt bk-danger" data-invc="voidgo">Void this invoice</button><button class="alt" data-invc="voidclose">Cancel</button></div>':'<button class="alt sm" data-invc="voidopen">Void invoice…</button>')+'</div>'}
 if(IV.prev)h+='<div class="ivc-prev">'+D.html(doc)+'</div>';
 var ev=r.events||[];h+='<div class="ivc-box"><h4>History</h4>'+(ev.length?'<ol class="bk-tl ivc-ev">'+ev.slice().reverse().map(function(e){return'<li><b>'+esc(EVL[e.action]||e.action)+'</b><small>'+esc(X.ft(e.at))+' · '+esc(e.actor_name)+'</small>'+(eventText(e)?'<span>'+esc(eventText(e))+'</span>':"")+'</li>'}).join("")+'</ol>':'<p class="note">No history.</p>')+'</div></div>';
 if(window.AGFIN3&&i.booking_id)h+=window.AGFIN3.jobHtml({id:i.booking_id});
 return h}

/* ---------- booking tab ---------- */
function eligible(b){return X.isMgr()&&b&&(b.status==="completed"||(IV.bk[b.id]&&IV.bk[b.id].invoices&&IV.bk[b.id].invoices.length))}
function tabsHtml(b){if(!eligible(b))return"";inject();var t=ST.dtab==="invoices"?"invoices":"overview",n=IV.bk[b.id]&&IV.bk[b.id].invoices?IV.bk[b.id].invoices.filter(function(x){return x.status!=="voided"}).length:0;
 return'<div class="ivc-tabs" role="tablist"><button type="button" class="alt sm'+(t==="overview"?" on":"")+'" role="tab" aria-selected="'+(t==="overview")+'" data-invc="tab" data-t="overview">Overview</button><button type="button" class="alt sm'+(t==="invoices"?" on":"")+'" role="tab" aria-selected="'+(t==="invoices")+'" data-invc="tab" data-t="invoices">Invoices'+(n?' ('+n+')':"")+'</button></div>'}
function bookingHtml(b){inject();var d=IV.bk[b.id];if(!d){loadBk(b.id);return'<section class="bk-sec"><h3 class="hd bk-h3">Invoices</h3><div class="sk" style="height:90px"></div></section>'}
 if(!d.ok)return'<section class="bk-sec"><h3 class="hd bk-h3">Invoices</h3><div class="jb-err">'+esc(d.message||"Could not load invoices.")+'</div></section>';
 var h='<section class="bk-sec"><h3 class="hd bk-h3">Invoices</h3>';
 if(IV.err&&!IV.cur)h+='<div class="jb-err" role="alert">'+esc(IV.err)+'</div>';
 if(d.invoices.length)h+='<div class="tw"><table><tr><th>Invoice</th><th>Status</th><th>Total</th><th>Balance</th><th>Customer</th><th></th></tr>'+d.invoices.map(function(x){
  return'<tr><td><b>'+esc(x.number||"Draft")+'</b></td><td>'+pill(x.status)+(x.status==="issued"?" "+ppill(payStatus(x)):"")+'</td><td>'+money(x.total)+'</td><td>'+(x.status==="voided"?"—":money(x.balance))+'</td><td>'+(x.published_at?"On Track Booking":(x.status==="draft"||x.status==="voided"?"—":"Not sent"))+'</td><td><button class="alt sm" data-invc="open" data-id="'+esc(x.id)+'">Open</button></td></tr>'}).join("")+'</table></div>';
 else h+='<p class="note">No invoice yet for this booking.</p>';
 if(d.can_create)h+='<div class="ivc-btns"><button data-invc="create" data-id="'+esc(b.id)+'"'+(IV.busy?" disabled":"")+'>Create invoice draft from job</button></div>'+(d.rate_set?"":'<p class="note"><b>The hourly labour rate is not set.</b> Labour lines will be created without a price. Set the rate under Operations › Invoices › Invoice settings, or type a price yourself before issuing.</p>')+'<p class="note">The draft is built from the parts used and labour logged on the job. You can review and adjust it before issuing.</p>';
 else if(d.reason)h+='<p class="note">'+esc(d.reason)+'</p>';
 h+='</section>';
 if(IV.cur&&IV.cur.invoice.booking_id===b.id)h+=detail("booking");
 return h}

/* ---------- central view ---------- */
function chip(n,l,f,money_){return'<button type="button" class="alt iv-chip'+(IV.status===f?" on":"")+'" data-invc="flt" data-f="'+f+'"><b>'+n+'</b> '+l+'</button>'}
function settingsHtml(){var s=IV.set||{};inject();
 return'<div class="card sp"><div class="ivc-head"><h3 class="hd" style="font-size:26px;margin:0">Invoice settings</h3><button class="alt sm" data-invc="setopen">'+(IV.setOpen?"Hide":(s.hourly_rate==null?"Set hourly rate":"Edit"))+'</button></div>'+
  '<p class="note">Hourly labour rate: <b>'+(s.hourly_rate==null?'Not set — labour lines are created without a price and invoices cannot be issued until you set the rate or enter prices':money(s.hourly_rate)+' per hour')+'</b> · billed in '+(s.billing_step_minutes||15)+'-minute steps (time is rounded up).</p>'+
  (IV.setOpen?(window.AGHELP?window.AGHELP.html("labour-rate"):"")+(IV.setErr?'<div class="jb-err" role="alert">'+esc(IV.setErr)+'</div>':"")+(IV.setOk?'<div class="bk-note good" role="status">'+esc(IV.setOk)+'</div>':"")+'<div class="ivc-f"><div><label for="ivs-r">Hourly labour rate ($, empty = not set)</label><input id="ivs-r" data-ivs="hourly_rate" type="number" min="0" step="0.01" value="'+esc(fv("s_hourly_rate",s.hourly_rate==null?"":s.hourly_rate))+'"></div>'+
   '<div><label for="ivs-s">Billing increment</label><select id="ivs-s" data-ivs="billing_step_minutes">'+[5,10,15,30,60].map(function(m){return'<option value="'+m+'"'+(String(fv("s_billing_step_minutes",s.billing_step_minutes||15))===String(m)?" selected":"")+'>'+m+' minutes</option>'}).join("")+'</select></div>'+
   '<div><label for="ivs-b">Business name on invoices</label><input id="ivs-b" data-ivs="business_name" maxlength="80" value="'+esc(fv("s_business_name",s.business_name||""))+'"></div></div>'+
   '<div class="ivc-f sp"><div><label for="ivs-t">Payment terms (optional)</label><textarea id="ivs-t" data-ivs="payment_terms" maxlength="500" rows="2">'+esc(fv("s_payment_terms",s.payment_terms||""))+'</textarea></div><div><label for="ivs-f">Footer note (optional)</label><textarea id="ivs-f" data-ivs="footer_note" maxlength="500" rows="2">'+esc(fv("s_footer_note",s.footer_note||""))+'</textarea></div></div>'+
   '<p class="note">Changing the rate does not alter existing invoices. Drafts pick up the new rate when regenerated. Every change is recorded.</p><div class="ivc-btns"><button data-invc="setsave">Save settings</button></div>':"")+'</div>'}
function ready(){var L=(ST.list||[]).filter(function(b){return b.status==="completed"&&IV.ids&&!IV.ids[b.id]});
 if(!L.length)return"";return'<div class="card sp"><h3 class="hd" style="font-size:26px">Completed bookings without an invoice</h3><div class="tw"><table><tr><th>Booking</th><th>Customer</th><th>Vehicle</th><th></th></tr>'+L.map(function(b){return'<tr><td><b>'+esc(b.reference)+'</b></td><td>'+esc(b.character_name)+'</td><td>'+esc(b.vehicle||"")+'</td><td><button class="alt sm" data-invc="gobook" data-id="'+esc(b.id)+'">Open booking</button></td></tr>'}).join("")+'</table></div></div>'}
function draw(){var el=document.getElementById("invc");if(!el)return;inject();
 if(!X.hasSession()){el.innerHTML='<div class="card">'+X.sec("▤","Invoices","Sign in to see invoices")+'<p class="note">Sign in on the Bookings page with a manager account.</p><a class="btn" href="#bookings">Go to sign in</a></div>';return}
 if(ST.me===undefined){el.innerHTML='<div class="card"><div class="sk" style="height:160px"></div></div>';return}
 if(!X.isMgr()){el.innerHTML='<div class="card">'+X.sec("▤","Invoices","Managers only")+'<p class="note">Invoices are managed by managers. The database will not return invoice data to other accounts.</p><a class="btn alt" href="#operations">Back to Operations</a></div>';return}
 if(!IV.loaded){el.innerHTML='<div class="card"><div class="sk" style="height:200px"></div></div>';return}
 var s=IV.sum||{};
 var h='<div class="card">'+X.sec("▤","Invoices","Draft, issue and track payments (in character)")+
  '<div class="iv-chips">'+chip(s.drafts||0,"drafts","draft")+chip(s.issued||0,"issued","issued")+chip(s.paid||0,"paid","paid")+chip(s.voided||0,"void","voided")+'<span class="pill">Outstanding <b>'+money(s.outstanding_total||0)+'</b></span><span class="pill">Paid in <b>'+money(s.paid_total||0)+'</b></span></div>'+
  '<div class="ivc-tools sp"><div><label for="ivc-q">Search</label><input id="ivc-q" type="search" data-ivq="q" placeholder="Invoice no., booking, customer, vehicle, registration" value="'+esc(IV.q)+'"></div>'+
  '<div><label for="ivc-st">Status</label><select id="ivc-st" data-ivq="status">'+[["all","All"],["draft","Draft"],["issued","Issued"],["paid","Paid"],["voided","Void"],["outstanding","Outstanding balance"],["partial","Partially paid"],["unpaid","Unpaid"],["unsent","Not sent to customer"]].map(function(o){return'<option value="'+o[0]+'"'+(IV.status===o[0]?" selected":"")+'>'+o[1]+'</option>'}).join("")+'</select></div>'+
  '<div><label for="ivc-fr">From</label><input id="ivc-fr" type="date" data-ivq="from" value="'+esc(IV.from)+'"></div><div><label for="ivc-to">To</label><input id="ivc-to" type="date" data-ivq="to" value="'+esc(IV.to)+'"></div><div><button class="alt" data-invc="search">Search</button></div></div>';
 if(IV.lerr)h+='<div class="jb-err" role="alert">'+esc(IV.lerr)+'</div>';
 var L=IV.list||[];
 h+=L.length?'<div class="tw sp"><table class="ds-dt"><thead><tr><th>Invoice</th><th>Booking</th><th>Customer</th><th>Status</th><th class="r">Total</th><th class="r">Paid</th><th class="r">Balance</th><th>Issued</th><th>Customer view</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+L.map(function(x){
   return'<tr'+(IV.cur&&IV.cur.invoice&&IV.cur.invoice.id===x.id?' class="s-review"':'')+'><td data-label="Invoice"><b class="ds-ref">'+esc(x.number||"Draft")+'</b></td><td data-label="Booking">'+esc(x.booking_reference)+'</td><td data-label="Customer">'+esc(x.customer_name)+(x.vehicle?'<small>'+esc(x.vehicle)+(x.vehicle_reg?" ("+esc(x.vehicle_reg)+")":"")+'</small>':"")+'</td><td data-label="Status">'+pill(x.status)+(x.pay_status&&x.status==="issued"?' '+ppill(x.pay_status):"")+'</td><td class="r" data-label="Total">'+money(x.total)+'</td><td class="r" data-label="Paid">'+money(x.paid_total)+'</td><td class="r" data-label="Balance">'+(x.status==="voided"||x.status==="draft"?"—":'<b>'+money(x.balance)+'</b>')+'</td><td data-label="Issued">'+(x.issued_at?esc(X.ft(x.issued_at)):"—")+'</td><td data-label="Customer view">'+(x.published_at?"On Track Booking":(x.status==="issued"||x.status==="paid"?"Not sent":"—"))+'</td><td class="ds-act"><button class="alt sm" data-invc="open" data-id="'+esc(x.id)+'">Open</button></td></tr>'}).join("")+'</tbody></table></div>':'<div class="empty sp">No invoices match. Create a draft from a completed booking’s Invoices tab.</div>';
 if(L.length&&IV.total>25)h+=X.pgBar("invoices",IV.total,"invoices");
 h+='</div>';if(IV.cur)h+='<div class="ds-scrim" data-scrim="1"></div><aside class="card ds-drawer" role="dialog" aria-modal="false" aria-label="Invoice detail">'+detail("central")+'</aside>';
 h+=ready()+settingsHtml();el.innerHTML=h}
document.addEventListener("click",function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute("data-scrim")==="1"){var b=document.querySelector('.ds-drawer [data-invc="close"]');if(b)b.click()}});
document.addEventListener("keydown",function(e){if(e.key==='Escape'&&IV.cur&&document.getElementById('invc')){var b=document.querySelector('.ds-drawer [data-invc="close"]');if(b)b.click()}});
function mount(){var el=document.getElementById("invc");if(!el)return;if(/^#invoices\/settings/.test(location.hash||""))IV.setOpen=true;IV.loaded=false;draw();var n=0,w=setInterval(function(){n++;if(ST.me!==undefined||n>60){clearInterval(w);
  if(!X.hasSession()||!X.isMgr()){draw();return}loadList().then(draw).catch(function(){IV.lerr="Could not load invoices.";IV.loaded=true;draw()})}},200)}
window.V=window.V||{};window.V.invoices=function(){setTimeout(mount,0);return'<div id="invc"></div>'};
/* The portal routes once while its first script runs, before this module has registered its view.
   If the address is one of the late-registered views, route again now so a direct link or refresh opens it. */
(function(){var h=(location.hash||"").slice(1).split("/")[0];if(h==="invoices"||h==="parts")setTimeout(function(){try{window.dispatchEvent(new Event("hashchange"))}catch(e){}},0)})();

/* ---------- events ---------- */
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-invc]");if(!t)return;var a=t.getAttribute("data-invc"),E=IV.ed,r=IV.cur,id=t.getAttribute("data-id");
 if(a!=="issue"&&a!=="regen")IV.arm="";
 switch(a){
  case"tab":ST.dtab=t.getAttribute("data-t");IV.err="";IV.ok="";refresh();break;
  case"open":IV.err="";IV.ok="";loadCur(id).then(function(){refresh();setTimeout(function(){var d=document.getElementById("ivc-detail");if(d&&d.scrollIntoView)d.scrollIntoView({block:"nearest"})},50)});break;
  case"close":IV.cur=null;IV.ed=null;IV.err="";IV.ok="";refresh();break;
  case"create":act("invoice_create_draft",{p_booking:id},"Draft created from the job records. Review it before issuing.",id);break;
  case"addline":if(!E)break;var k=t.getAttribute("data-k"),pct=t.getAttribute("data-pct");E.lines.push({id:null,kind:k,description:k==="discount"?(pct?"Discount":"Discount"):k==="part"?"Item":"Additional charge",quantity:"1",unit_price:"",percent:pct?"10":"",pc:!!pct,source:"manual",oq:null,ou:null});E.dirty=true;refresh();break;
  case"rm":if(!E)break;E.lines.splice(parseInt(t.getAttribute("data-i"),10),1);E.dirty=true;refresh();break;
  case"save":if(!E)break;saveDraft();break;
  case"regen":if(IV.arm!=="regen"){IV.arm="regen";refresh();break}IV.arm="";act("invoice_regenerate",{p_id:E.id},"Regenerated from the job records (current hourly rate applied).");break;
  case"issue":if(!E||E.dirty)break;if(IV.arm!=="issue"){IV.arm="issue";refresh();break}act("invoice_issue",{p_id:E.id},"Invoice issued. Use “Send to Track Booking” when you want the customer to see it.");break;
  case"prev":IV.prev=!IV.prev;refresh();break;
  case"pub":act("invoice_publish",{p_id:r.invoice.id,p_publish:true},"Now available on the customer’s Track Booking page. No email or message was sent.");break;
  case"unpub":act("invoice_publish",{p_id:r.invoice.id,p_publish:false},"Removed from Track Booking.");break;
  case"pay":act("invoice_record_payment",{p:{id:r.invoice.id,amount:IV.pf.amount,method:IV.pf.method||"cash",reference:IV.pf.reference||null,note:IV.pf.note||null}},"Payment recorded.");break;
  case"payall":IV.pf.amount=String(r.invoice.balance);refresh();break;
  case"revopen":IV.rev=parseInt(id,10);IV.f.rev="";refresh();break;
  case"revgo":act("invoice_reverse_payment",{p:{payment_id:parseInt(id,10),reason:fv("rev")}},"Payment reversed.");IV.rev=null;break;
  case"voidopen":IV.voidOpen=true;IV.f.void="";refresh();break;
  case"voidclose":IV.voidOpen=false;refresh();break;
  case"voidgo":act("invoice_void",{p:{id:r.invoice.id,reason:fv("void")}},"Invoice voided.");break;
  case"pdf":D.download(docFrom(r));break;
  case"print":D.print(docFrom(r));break;
  case"gobook":ST.open=id;ST.dtab="invoices";IV.cur=null;location.hash="#bookings";break;
  case"flt":IV.status=t.getAttribute("data-f");IV.cur=null;X.pgReset("invoices");loadPage().then(draw);break;
  case"search":X.pgReset("invoices");loadPage().then(draw);break;
  case"setopen":IV.setOpen=!IV.setOpen;IV.setErr="";IV.setOk="";draw();break;
  case"setsave":saveSettings();break}});
function saveDraft(){var E=IV.ed;if(IV.busy)return;
 var p={id:E.id,notes:E.notes,internal_note:E.internal,lines:E.lines.map(function(l){return{id:l.id,kind:l.kind,description:l.description,quantity:l.quantity,unit_price:l.pc?null:(has(l.unit_price)?l.unit_price:null),percent:l.pc?l.percent:null}})};
 IV.busy=true;IV.ok="";IV.err="";call("invoice_save_draft",{p:p}).then(function(r){IV.busy=false;if(!r||r.ok===false){IV.err=msg(r);refresh();return}after(E.id,"Draft saved.")})}
function saveSettings(){var g=function(k,d){return fv("s_"+k,d)},s=IV.set||{};
 call("invoice_settings_save",{p:{hourly_rate:g("hourly_rate",s.hourly_rate==null?"":s.hourly_rate),billing_step_minutes:g("billing_step_minutes",s.billing_step_minutes||15),business_name:g("business_name",s.business_name||""),payment_terms:g("payment_terms",s.payment_terms||""),footer_note:g("footer_note",s.footer_note||"")}}).then(function(r){
  if(!r||r.ok===false){IV.setErr=msg(r);IV.setOk="";draw();return}IV.setErr="";IV.setOk="Settings saved.";IV.f={};call("invoice_settings_get",{}).then(function(x){if(x&&x.ok)IV.set=x.settings;draw()})})}
document.addEventListener("input",function(e){var t=e.target;if(!t||!t.getAttribute)return;var E=IV.ed,k;
 if((k=t.getAttribute("data-ivl"))&&E){var i=parseInt(t.getAttribute("data-i"),10);E.lines[i][k]=t.value;mark();return}
 if((k=t.getAttribute("data-ivn"))&&E){E[k]=t.value;mark(true);return}
 if((k=t.getAttribute("data-ivp"))){IV.pf[k]=t.value;return}
 if((k=t.getAttribute("data-ivf"))){IV.f[k]=t.value;return}
 if((k=t.getAttribute("data-ivs"))){IV.f["s_"+k]=t.value;return}
 if((k=t.getAttribute("data-ivq"))&&(k==="q")){IV.q=t.value}});
document.addEventListener("change",function(e){var t=e.target,k=t&&t.getAttribute&&t.getAttribute("data-ivq");if(!k)return;IV[k]=t.value;X.pgReset("invoices");loadPage().then(draw)});
document.addEventListener("keydown",function(e){if(e.key==="Enter"&&e.target&&e.target.getAttribute&&e.target.getAttribute("data-ivq")==="q"){e.preventDefault();IV.q=e.target.value;X.pgReset("invoices");loadPage().then(draw)}});
function mark(notesOnly){var E=IV.ed;if(!E)return;E.dirty=true;IV.arm="";var c=calc(E.lines),b=document.getElementById("ivc-tot");
 if(b&&!notesOnly){b.outerHTML=totBox(c);E.lines.forEach(function(l,i){var a=document.getElementById("ivc-a"+i),v=lineAmt(l,c.base);if(a)a.innerHTML=v==null?'<span class="pill ivc-issued">No price</span>':esc(money(v))})}
 var d=document.getElementById("ivc-dirty");if(d)d.hidden=false;var is=document.querySelector('[data-invc="issue"]');if(is){is.disabled=true;is.classList.remove("bk-danger");is.textContent="Issue invoice"}}


/* ---------- invoice section inside the job worksheet (assigned mechanic, or a manager) ----------
   Everything here is a view over invoice_job_view; the actions call invoice_mech_prepare / invoice_mech_send,
   which the database only allows for the assigned mechanic (or a manager), after management has approved the job. */
var JV={by:{},key:{},busy:false,arm:"",err:"",ok:""};
function jvKey(b,D){var j=D&&D.job;return[b.status,j&&j.status,j&&j.updated_at,D&&D.parts?D.parts.length:0,D&&D.labour?D.labour.length:0].join("|")}
function jvLoad(id,key){if(key)JV.key[id]=key;return call("invoice_job_view",{p_booking:id}).then(function(r){JV.by[id]=r;jvDraw(id)})}
function jvDraw(id){var el=document.getElementById("ivjb");if(el&&el.getAttribute("data-id")===id)el.innerHTML=jvBody(id)}
function jobHtml(b,D){inject();if(!document.getElementById('ivj-css')){var st=document.createElement('style');st.id='ivj-css';st.textContent='.ivj-row{display:grid;grid-template-columns:1fr auto;gap:2px 12px;padding:8px 0;border-bottom:1px solid rgba(128,128,128,.25)}.ivj-d{grid-column:1/-1;overflow-wrap:anywhere}.ivj-q{opacity:.8;font-size:.92em}.ivj-a{font-weight:700;text-align:right}';document.head.appendChild(st)}var id=b.id,k=jvKey(b,D);if(JV.key[id]!==k)jvLoad(id,k);return'<div id="ivjb" data-id="'+esc(id)+'">'+jvBody(id)+'</div>'}
function jvRows(lines){return'<div class="ivj-rows">'+lines.map(function(l){
 var pr=l.percent!=null?esc(String(parseFloat(l.percent)))+"%":l.unit_price==null?'<span class="pill ivc-issued">No price</span>':esc(money(l.unit_price));
 return'<div class="ivj-row"><div class="ivj-d">'+esc(l.description)+'</div><div class="ivj-q">'+esc(String(parseFloat(l.quantity)))+(l.kind==="labour"?" h":"")+' \u00D7 '+pr+'</div><div class="ivj-a">'+(l.line_total==null?"":esc(money(l.line_total)))+'</div></div>'}).join("")+'</div>'}
function jvBody(id){var r=JV.by[id],h='<div class="card sp"><h3 class="hd bk-h3" style="margin-top:0">Invoice</h3>';
 if(!r)return h+'<div class="sk" style="height:80px"></div></div>';
 if(r.ok===false)return h+'<p class="note" role="alert">'+esc(r.message||"The invoice could not be loaded.")+'</p></div>';
 var inv=r.invoice,P=r.preview,mgr=r.role==="manager",sent=!!(inv&&inv.published_at),ps=inv?payStatus(inv):"";
 function st(done,t){return'<li>'+(done?'✓ ':'○ ')+esc(t)+'</li>'}
 h+='<ul class="note" style="list-style:none;padding:0;margin:0 0 10px">'+st(r.job_status==="submitted"||r.job_status==="closed","Job submitted for management approval")+st(r.approved,"Approved by management")+st(sent,"Invoice sent to the customer (Track Booking)")+st(ps==="paid","Payment recorded in full")+'</ul>';
 if(JV.err)h+='<div class="jb-err" role="alert">'+esc(JV.err)+'</div>';
 if(JV.ok)h+='<div class="bk-note good" role="status">'+esc(JV.ok)+'</div>';
 var lines=inv?inv.lines:P.lines,tot=inv?inv:{parts_total:P.parts_total,labour_total:P.labour_total,charges_total:0,discount_total:0,total:P.total};
 h+='<p class="note">'+(inv?(inv.number?'<b>'+esc(inv.number)+'</b> ':'<b>Draft invoice</b> ')+pill(inv.status)+' '+ppill(inv.status==="issued"?ps:inv.status==="paid"?"paid":""):'Draft preview, built from the parts and labour recorded on this job.')+'</p>';
 h+=lines.length?jvRows(lines):'<p class="note">No parts or labour have been recorded yet.</p>';
 h+='<div class="ivc-tot"><div><span>Parts</span><b>'+esc(money(tot.parts_total))+'</b></div>'+(num(tot.services_total)?'<div><span>Services</span><b>'+esc(money(tot.services_total))+'</b></div>':'')+'<div><span>Labour</span><b>'+esc(money(tot.labour_total))+'</b></div>'+(num(tot.charges_total)?'<div><span>Additional charges</span><b>'+esc(money(tot.charges_total))+'</b></div>':'')+(num(tot.discount_total)?'<div><span>Discounts</span><b>-'+esc(money(tot.discount_total))+'</b></div>':'')+'<div class="g"><span>Total</span><b>'+esc(money(tot.total))+'</b></div></div>';
 if(!r.rate_set&&!inv)h+='<p class="note">Labour has no price until management sets the hourly labour rate. Prices and discounts are controlled by management.</p>';
 var miss=inv?lines.filter(function(l){return l.kind!=="discount"&&l.unit_price==null}).length:P.missing_prices;
 if(inv&&sent){
  h+='<p class="note">Sent to the customer on '+esc(X.ft(inv.published_at))+'. They can view it and download the PDF on their Track Booking page. No email or message was sent.</p>';
  h+='<p class="ivc-bal">'+(ps==="paid"?'Paid in full':'Balance '+esc(money(inv.balance)))+'</p><p class="note">'+(inv.payments&&inv.payments.length?'Payment recorded: '+inv.payments.map(function(p){return esc(money(p.amount))+' ('+esc(D.METHOD&&D.METHOD[p.method]||p.method)+', '+esc(X.ft(p.recorded_at))+')'}).join('; '):'No payment has been recorded yet. Payments are recorded by management.')+'</p>'}
 else if(!r.approved)h+='<p class="note">'+esc(r.reason||"")+(r.job_status==="submitted"||r.job_status==="closed"?"":" Use the submit button above when the work is finished.")+'</p>';
 else if(r.reason&&!r.can_send)h+='<p class="note" role="alert">'+esc(r.reason)+'</p>';
 if(r.can_send||r.can_prepare){
  if(miss>0)h+='<p class="note" role="alert">'+miss+' line(s) have no price yet. A manager must set the labour rate or prices before the invoice can be sent.</p>';
  h+='<div class="ivc-btns">'+(r.can_prepare?'<button class="alt" data-ivj="prep" data-id="'+esc(id)+'"'+(JV.busy?" disabled":"")+'>Generate draft invoice</button>':"")+
   '<button data-ivj="send" data-id="'+esc(id)+'" class="'+(JV.arm===id?"bk-danger":"")+'"'+(JV.busy||miss>0?" disabled":"")+'>'+(JV.arm===id?"Click again to send to the customer":"Send Invoice")+'</button></div>'+
   '<p class="note">Send Invoice issues the invoice and makes it available on the customer’s Track Booking page with a PDF download. It cannot be edited afterwards. No email or message is sent.</p>'}
 if(inv&&inv.history&&inv.history.length)h+='<details style="margin-top:10px"><summary>Invoice history</summary><ul class="ivc-ev">'+inv.history.map(function(e){return'<li>'+esc(EVL[e.action]||e.action)+'<small>'+esc(e.actor_name)+(e.by_role?' ('+esc(e.by_role)+')':'')+' · '+esc(X.ft(e.at))+'</small></li>'}).join("")+'</ul></details>';
 if(mgr&&inv)h+='<p class="note"><a href="#invoices">Open Invoices</a> to correct the draft, record payments or void.</p>';
 return h+'</div>'}
document.addEventListener("click",function(e){var t=e.target.closest&&e.target.closest("[data-ivj]");if(!t||t.disabled)return;var a=t.getAttribute("data-ivj"),id=t.getAttribute("data-id");if(JV.busy)return;
 if(a==="send"&&JV.arm!==id){JV.arm=id;JV.err="";JV.ok="";jvDraw(id);return}
 var fn=a==="send"?"invoice_mech_send":"invoice_mech_prepare";JV.arm="";JV.busy=true;JV.err="";JV.ok="";jvDraw(id);
 call(fn,{p_booking:id}).then(function(r){JV.busy=false;
  if(r&&r.ok){JV.ok=a==="send"?"Invoice "+(r.number||"")+" sent. The customer can now view and download it on their Track Booking page. No email or message was sent.":"Draft invoice generated from the job records. Review it, then use Send Invoice."}
  else if(r&&(r.error==="exists"||r.error==="already_sent")){JV.ok=r.message||""}
  else JV.err=(r&&r.message)||"That could not be done.";
  return jvLoad(id)})}) ;
window.AGINVC={tabsHtml:tabsHtml,bookingHtml:bookingHtml,jobHtml:jobHtml,state:IV};
})();
