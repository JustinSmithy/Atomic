/* ===== Atomic Garage: Inventory (Parts store + manager stock control) =====
   All rules (permissions, stock never below zero, one deduction per job part, audit) are enforced by the database.
   This file only presents what the server allows. */
(function(){
"use strict";
var X=window.AGX;if(!X)return;
var esc=X.esc,ST=X.ST;
var INV={q:"",cat:"all",flt:"all",edit:null,adj:null,hist:null,hdata:null,err:"",ok:"",busy:false,cart:{},f:{},sq:"",scat:"all"};
function money(n){return"$"+Number(n||0).toLocaleString(undefined,{minimumFractionDigits:0,maximumFractionDigits:2})}
function st(p){if(!p.track_stock)return"untracked";if(p.stock_qty<=0)return"out";if(p.stock_qty<=p.low_stock_level)return"low";return"in"}
function badge(p,showQty){var s=st(p);
  if(s==="untracked")return'<span class="pill">Not tracked</span>';
  var t=s==="out"?"Out of stock":s==="low"?"Low stock":"In stock";
  return'<span class="pill iv-'+s+'">'+t+(showQty?" · "+p.stock_qty:"")+'</span>'}
function cats(list){var o={};(list||[]).forEach(function(p){if(p.category)o[p.category]=1});return Object.keys(o).sort()}
function fv(k,d){return INV.f[k]!=null?INV.f[k]:(d==null?"":d)}
var PO_COLS="id,reference,character_name,contact,note,items,total,status,created_at,stock_deducted,collection_info,customer_message,updated_at";
INV.po={rows:[],total:0,q:"",status:"all",newCount:0,loading:false,err:"",edit:null};
function poPath(){var o=INV.po,p="part_orders?select="+PO_COLS+"&order=created_at.desc,id.desc";if(o.status!=="all")p+="&status=eq."+encodeURIComponent(o.status);
  var q=String(o.q||"").replace(/[,()*%\\"]/g," ").trim();if(q)p+="&or=("+["reference","character_name","contact"].map(function(c){return c+".ilike.*"+encodeURIComponent(q)+"*"}).join(",")+")";return p}
function loadOrders(){if(!X.isMgr())return Promise.resolve();var S=X.pgState("porders",function(){loadOrders().then(function(){redrawOrders()})}),o=INV.po;o.loading=true;
  return Promise.all([X.apiPage(poPath(),S.ps,S.pg*S.ps),X.apiPage("part_orders?select=id&status=eq.new",1,0)]).then(function(r){
    if(!r[0].rows.length&&r[0].total>0&&S.pg>0){S.pg=Math.max(0,Math.ceil(r[0].total/S.ps)-1);return loadOrders()}
    o.rows=r[0].rows;o.total=r[0].total;o.newCount=r[1].total;o.loading=false;o.err=""}).catch(function(e){o.loading=false;o.err=(e&&e.message)||"Could not load orders.";if(e&&e.message==="auth")throw e})}
function redrawOrders(){var h=document.getElementById("iv-orders");if(h)h.outerHTML=orders()}
function load(){return Promise.all([X.api("parts?select=*&order=sort.asc,created_at.asc"),loadOrders()])
  .then(function(r){ST.parts=r[0]||[];ST.partsMissing=false})}
function redraw(){try{X.render()}catch(e){}}
function msg(r,def){return(r&&r.message)||def||"That was not allowed."}
function shortTxt(r){return r&&r.shortages&&r.shortages.length?" Short: "+r.shortages.map(function(x){return x.name+" (needs "+x.needed+", "+x.on_hand+" in stock)"}).join("; ")+".":""}

/* ---------- staff Parts store (live catalogue, all staff) ---------- */
function storeList(){
  var q=INV.sq.toLowerCase(),L=(ST.parts||[]).filter(function(p){return p.active&&(INV.scat==="all"||p.category===INV.scat)&&(!q||(p.name+" "+(p.category||"")+" "+(p.sku||"")).toLowerCase().indexOf(q)>-1)});
  if(!L.length)return'<div class="empty">No parts match.</div>';
  return'<div class="tw"><table><tr><th>Part</th><th>Category</th><th>Price</th><th>Availability</th><th>Qty</th></tr>'+L.map(function(p){var s=st(p),n=INV.cart[p.id]||0;
    return'<tr><td><b>'+esc(p.name)+'</b>'+(p.description?'<br><small>'+esc(p.description)+'</small>':"")+'</td><td>'+esc(p.category||"—")+'</td><td>'+money(p.price)+'</td><td>'+badge(p,true)+'</td><td>'+
    (s==="out"?'<small>—</small>':'<input type="number" min="0" max="'+(p.track_stock?p.stock_qty:99)+'" value="'+n+'" data-iv-cart="'+esc(p.id)+'" aria-label="Quantity of '+esc(p.name)+'" style="width:84px">')+'</td></tr>'}).join("")+'</table></div>'}
function cartText(){var t=0,l=[];(ST.parts||[]).forEach(function(p){var q=INV.cart[p.id];if(q>0){t+=q*p.price;l.push(q+"x "+p.name)}});return{t:t,txt:l.length?"Order: "+l.join(", ")+". Total "+money(t):""}}
function storeMount(){var el=document.getElementById("inv-store");if(!el)return;
  if(!X.hasSession()){el.innerHTML='<div class="card">'+X.sec("▦","Parts store","Sign in to see live stock")+'<p class="note">Sign in on the Bookings page with your staff account.</p><a class="btn" href="#bookings">Go to sign in</a></div>';return}
  el.innerHTML='<div class="card"><div class="sk" style="height:200px"></div></div>';
  var go=function(){load().then(storeDraw).catch(function(e){X.authErr(e);el.innerHTML='<div class="card"><p class="note">Could not load the parts catalogue.</p></div>'})};
  var n=0,w=setInterval(function(){n++;if(ST.me!==undefined||n>60){clearInterval(w);go()}},200)}
function storeDraw(){var el=document.getElementById("inv-store");if(!el)return;var c=cats(ST.parts.filter(function(p){return p.active}));
  el.innerHTML='<div class="card">'+X.sec("▦","Parts store","Live catalogue and stock levels")+'<div class="tools"><input id="iv-sq" placeholder="Search parts" aria-label="Search parts" value="'+esc(INV.sq)+'"><select id="iv-scat" aria-label="Category"><option value="all">All categories</option>'+c.map(function(x){return'<option'+(x===INV.scat?" selected":"")+'>'+esc(x)+'</option>'}).join("")+'</select></div><div id="iv-slist" class="sp">'+storeList()+'</div></div>'+
   '<div class="card sp"><h3 class="hd" style="font-size:26px">Order</h3><div class="num" id="iv-ct" style="margin:10px 0"></div><textarea id="iv-co" readonly aria-label="Order text"></textarea><div class="sp"><button class="alt" data-inv="cart-clear">Clear order</button></div></div>';
  cartDraw()}
function cartDraw(){var c=cartText(),a=document.getElementById("iv-ct"),b=document.getElementById("iv-co");if(a)a.textContent=money(c.t);if(b)b.value=c.txt}

/* ---------- manager inventory ---------- */
function filtered(){var q=INV.q.toLowerCase();return(ST.parts||[]).filter(function(p){
  if(INV.cat!=="all"&&p.category!==INV.cat)return false;
  if(q&&(p.name+" "+(p.category||"")+" "+(p.sku||"")).toLowerCase().indexOf(q)<0)return false;
  var s=st(p);if(INV.flt==="low")return s==="low"||s==="out";if(INV.flt==="out")return s==="out";if(INV.flt==="untracked")return s==="untracked";if(INV.flt==="hidden")return!p.active;return true})}
X.pgState("parts",function(){var m=document.getElementById("iv-tbl");if(m)m.innerHTML=tbl()});
function tbl(){var L=filtered();if(!L.length)return'<div class="empty">No parts match these filters.</div>';var N=L.length;L=X.pgSlice("parts",L);
  return X.pgBar("parts",N,"parts")+'<div class="tw"><table class="ds-dt"><thead><tr><th>Part</th><th>Category</th><th class="r">Price</th><th>Stock</th><th class="r">Alert at</th><th>Website</th><th><span class="sr">Actions</span></th></tr></thead><tbody>'+L.map(function(p){
    return'<tr class="'+(p.track_stock&&st(p)==="out"?"s-unassigned":p.track_stock&&st(p)==="low"?"s-paused":"")+'"><td data-label="Part"><b>'+esc(p.name)+'</b>'+(p.sku?'<small>SKU '+esc(p.sku)+'</small>':"")+'</td><td data-label="Category">'+esc(p.category||"—")+'</td><td class="r" data-label="Price">'+money(p.price)+'</td><td data-label="Stock">'+(p.track_stock?'<b>'+p.stock_qty+'</b> ':"")+badge(p)+'</td><td class="r" data-label="Alert at">'+(p.track_stock?p.low_stock_level:"—")+'</td><td data-label="Website">'+(p.active?"Visible":'<span class="pill">Hidden</span>')+'</td><td class="ds-act">'+
    '<button class="alt sm" data-inv="edit" data-id="'+esc(p.id)+'">Edit</button> '+(p.track_stock?'<button class="alt sm" data-inv="adj" data-id="'+esc(p.id)+'">Adjust stock</button> ':"")+'<button class="alt sm" data-inv="hist" data-id="'+esc(p.id)+'">History</button></td></tr>'}).join("")+'</tbody></table></div>'+(N>25?X.pgBar("parts",N,"parts").replace(/pgs-parts/g,"pgs-parts-b"):"")}
function summary(){var P=ST.parts||[],t=P.filter(function(p){return p.track_stock}),low=t.filter(function(p){return st(p)==="low"}),out=t.filter(function(p){return st(p)==="out"});
  function chip(n,l,f,cls){return'<button type="button" class="alt iv-chip '+(cls||"")+(INV.flt===f?" on":"")+'" data-inv="flt" data-f="'+f+'"><b>'+n+'</b> '+l+'</button>'}
  return'<div class="iv-chips">'+chip(P.length,"parts","all")+chip(t.length,"tracked","all")+chip(low.length,"low stock","low","iv-low")+chip(out.length,"out of stock","out","iv-out")+chip(P.length-t.length,"not tracked","untracked")+'</div>'}
function editPanel(){var e=INV.edit;if(!e)return"";var p=e.id?(ST.parts||[]).filter(function(x){return x.id===e.id})[0]||{}:{},isNew=!e.id;
  var C=cats(ST.parts);
  function f(k,d){return fv("e_"+k,d)}
  return'<div class="ds-scrim" data-scrim="1"></div><div class="card ds-drawer iv-panel" role="dialog" aria-label="Part details"><h3 class="hd bk-h3" style="margin-top:0">'+(isNew?"Add a part":"Edit "+esc(p.name))+'</h3>'+(INV.err?'<div class="jb-err" role="alert">'+esc(INV.err)+'</div>':"")+
  '<div class="jb-row"><div><label for="iv-e-name">Name</label><input id="iv-e-name" data-ivf="e_name" maxlength="80" value="'+esc(f("name",p.name||""))+'"></div><div><label for="iv-e-cat">Category</label><input id="iv-e-cat" data-ivf="e_category" maxlength="40" list="iv-cats" value="'+esc(f("category",p.category||""))+'"><datalist id="iv-cats">'+C.map(function(c){return'<option value="'+esc(c)+'">'}).join("")+'</datalist></div></div>'+
  '<div class="jb-row"><div><label for="iv-e-sku">SKU (optional, unique)</label><input id="iv-e-sku" data-ivf="e_sku" maxlength="40" value="'+esc(f("sku",p.sku||""))+'"></div><div><label for="iv-e-price">Price ($)</label><input id="iv-e-price" data-ivf="e_price" type="number" min="0" step="0.01" value="'+esc(f("price",p.price==null?"":p.price))+'"></div></div>'+
  '<label><input type="checkbox" id="iv-e-track" data-ivf="e_track" '+(f("track",p.track_stock?"1":"")?"checked":"")+'> Track stock for this part</label>'+
  (f("track",p.track_stock?"1":"")?'<div class="jb-row"><div><label for="iv-e-low">Low-stock alert at</label><input id="iv-e-low" data-ivf="e_low" type="number" min="0" value="'+esc(f("low",p.low_stock_level==null?0:p.low_stock_level))+'"></div>'+(isNew?'<div><label for="iv-e-open">Opening stock</label><input id="iv-e-open" data-ivf="e_open" type="number" min="0" value="'+esc(f("open","0"))+'"></div>':'<div><label>Current stock</label><div class="note" style="margin:10px 0">'+p.stock_qty+' – change it with Adjust stock so the reason is recorded.</div></div>')+'</div>':"")+
  '<label for="iv-e-img">Image link (https://...)</label><input id="iv-e-img" data-ivf="e_img" maxlength="500" value="'+esc(f("img",p.image_url||""))+'">'+
  '<label for="iv-e-desc">Description</label><textarea id="iv-e-desc" data-ivf="e_desc" maxlength="400" rows="2">'+esc(f("desc",p.description||""))+'</textarea>'+
  '<div class="jb-row"><div><label for="iv-e-sort">Sort order (lower shows first)</label><input id="iv-e-sort" data-ivf="e_sort" type="number" value="'+esc(f("sort",p.sort||0))+'"></div></div>'+
  '<label><input type="checkbox" id="iv-e-act" data-ivf="e_act" '+(f("act",p.active===false?"":"1")?"checked":"")+'> Visible on the public Parts page</label>'+
  '<div class="sp bk-btns"><button data-inv="save"'+(INV.busy?" disabled":"")+'>'+(isNew?"Add part":"Save changes")+'</button><button class="alt" data-inv="cancel">Cancel</button>'+(!isNew?' <button class="alt" data-inv="del" data-id="'+esc(p.id)+'">Delete</button>':"")+'</div></div>'}
function adjPanel(){var a=INV.adj;if(!a)return"";var p=(ST.parts||[]).filter(function(x){return x.id===a.id})[0];if(!p)return"";
  return'<div class="ds-scrim" data-scrim="1"></div><div class="card ds-drawer iv-panel" role="dialog" aria-label="Part details"><h3 class="hd bk-h3" style="margin-top:0">Adjust stock – '+esc(p.name)+'</h3><p class="note">On hand now: <b>'+p.stock_qty+'</b>. Stock cannot go below zero, and every change is recorded with your name and reason.</p>'+(INV.err?'<div class="jb-err" role="alert">'+esc(INV.err)+'</div>':"")+
  '<div class="jb-row"><div><label for="iv-a-mode">Action</label><select id="iv-a-mode" data-ivf="a_mode"><option value="receive"'+(fv("a_mode","receive")==="receive"?" selected":"")+'>Receive stock (add)</option><option value="remove"'+(fv("a_mode")==="remove"?" selected":"")+'>Remove stock (damaged, lost, used elsewhere)</option><option value="set"'+(fv("a_mode")==="set"?" selected":"")+'>Set counted total (stocktake)</option></select></div>'+
  '<div><label for="iv-a-q">'+(fv("a_mode","receive")==="set"?"New total":"Quantity")+'</label><input id="iv-a-q" data-ivf="a_q" type="number" min="0" value="'+esc(fv("a_q",""))+'"></div></div>'+
  '<label for="iv-a-r">Reason (required)</label><input id="iv-a-r" data-ivf="a_r" maxlength="200" placeholder="e.g. Supplier delivery, stocktake correction" value="'+esc(fv("a_r",""))+'">'+
  '<div class="sp bk-btns"><button data-inv="adj-save"'+(INV.busy?" disabled":"")+'>Record adjustment</button><button class="alt" data-inv="cancel">Cancel</button></div></div>'}
var KIND={opening:"Opening stock",receive:"Received",adjust:"Removed",stocktake:"Stocktake",job_use:"Used on job",order_use:"Parts order",order_restore:"Order restored"};
function histPanel(){var h=INV.hist;if(!h)return"";var D=INV.hdata;
  var title=h.id==="all"?"All stock movements":"History – "+esc(((ST.parts||[]).filter(function(x){return x.id===h.id})[0]||{}).name||"part");
  var body=!D?'<div class="sk" style="height:120px"></div>':
   (D.ledger.length?'<div class="tw"><table><tr><th>When</th>'+(h.id==="all"?'<th>Part</th>':"")+'<th>Type</th><th>Change</th><th>Stock</th><th>Reason</th><th>By</th></tr>'+D.ledger.map(function(l){return'<tr><td>'+esc(X.ft(l.created_at))+'</td>'+(h.id==="all"?'<td>'+esc(l.part_name)+'</td>':"")+'<td>'+esc(KIND[l.kind]||l.kind)+'</td><td><b style="color:'+(l.delta<0?'var(--bad,#ff6b6b)':'var(--ok)')+'">'+(l.delta>0?"+":"")+l.delta+'</b></td><td>'+l.qty_before+' → '+l.qty_after+'</td><td style="white-space:normal">'+esc(l.reason||"")+'</td><td>'+esc(l.actor_name)+'</td></tr>'}).join("")+'</table></div>':'<p class="note">No stock movements yet.</p>')+
   (D.audit.length?'<h4 style="margin:18px 0 6px">Catalogue changes</h4><div class="tw"><table><tr><th>When</th><th>Part</th><th>Change</th><th>By</th></tr>'+D.audit.map(function(a){var d=a.detail||{},t=a.action==="price_changed"?"Price "+money(d.from)+" → "+money(d.to):a.action.replace(/_/g," ");if(a.action==="updated")t="Updated "+Object.keys(d).join(", ");return'<tr><td>'+esc(X.ft(a.at))+'</td><td>'+esc(a.part_name)+'</td><td style="white-space:normal">'+esc(t)+'</td><td>'+esc(a.actor_name)+'</td></tr>'}).join("")+'</table></div>':"");
  return'<div class="ds-scrim" data-scrim="1"></div><div class="card ds-drawer iv-panel" role="dialog" aria-label="Part details"><div class="bk-btns" style="justify-content:space-between"><h3 class="hd bk-h3" style="margin:0">'+title+'</h3><button class="alt sm" data-inv="cancel">Close</button></div>'+body+'</div>'}
function orderTl(x){var T=INV.po.tl;if(!T||T.id!==x.id)return'<button class="alt sm" data-inv="order-tl" data-id="'+esc(x.id)+'">Timeline and notes</button>';
  var h='<div class="iv-tl" aria-label="Timeline for '+esc(x.reference)+'"><b>Timeline</b> <button class="alt sm" data-inv="order-tl" data-id="">Hide</button>';
  if(T.loading)return h+'<p class="note">Loading…</p></div>';
  if(T.err)h+='<div class="jb-err" role="alert">'+esc(T.err)+'</div>';
  h+='<ol class="bk-tl">'+(T.rows||[]).map(function(e){return'<li class="'+(e.internal?"int":"")+'"><b>'+(e.internal?'Internal note':'Shown to customer')+'</b> <span class="pill'+(e.internal?"":" a")+'">'+(e.internal?"Staff only":"Customer sees this")+'</span><br>'+esc(e.message||e.action)+'<small>'+esc(X.ft(e.at))+'</small></li>'}).join("")+'</ol>'+
   '<label for="iv-on-'+esc(x.id)+'">Add an internal note (never shown to the customer)</label><input id="iv-on-'+esc(x.id)+'" maxlength="500" placeholder="Staff only"><button class="sm" data-inv="order-note" data-id="'+esc(x.id)+'">Add internal note</button>'+
   '<p class="note">Customer-visible updates come from status changes and the Message to customer field above.</p></div>';return h}
function orders(){var o=INV.po,S=X.pgState("porders",function(){loadOrders().then(function(){redrawOrders()})});
  var bar=o.total?X.pgBar("porders",o.total,"orders"):"";
  var tools=(window.AGHELP?window.AGHELP.html("orders"):"")+'<div class="tools sp"><label class="sr" for="iv-oq">Search orders</label><input id="iv-oq" type="search" placeholder="Search reference, customer or contact" value="'+esc(o.q)+'"><label class="sr" for="iv-ost">Order status</label><select id="iv-ost">'+[["all","All statuses"],["new","New"],["ready","Ready"],["collected","Collected"],["cancelled","Cancelled"]].map(function(s){return'<option value="'+s[0]+'"'+(o.status===s[0]?" selected":"")+'>'+s[1]+'</option>'}).join("")+'</select></div>';
  return'<div class="card sp" id="iv-orders"><h3 class="hd bk-h3">Part orders '+(o.newCount?'<span class="pill a">'+o.newCount+' new to prepare</span>':'')+'</h3><p class="note">Stock for tracked parts is taken off when an order is set to Ready (or Collected) and put back if it is moved back to New or Cancelled. Customers follow their order with the reference and access code they were given; what you write under Collection and Message appears on their tracking page.</p>'+tools+
  (o.err?'<div class="jb-err" role="alert">'+esc(o.err)+'</div>':"")+
  (o.rows.length?bar+'<div class="tw"><table class="ds-dt"><thead><tr><th>Ref</th><th>Customer</th><th>Items</th><th class="r">Total</th><th>Status</th><th>Customer tracking</th></tr></thead><tbody>'+o.rows.map(function(x){
   var ed=o.edit===x.id;
   return'<tr class="'+(x.status==="new"?"s-review":"")+'"><td data-label="Ref"><b class="ds-ref">'+esc(x.reference)+'</b><small>'+esc(X.ft(x.created_at))+'</small></td><td data-label="Customer">'+esc(x.character_name)+'<br><small>'+esc(x.contact)+'</small>'+(x.note?'<br><small>'+esc(x.note)+'</small>':"")+(window.AGCRM2&&window.AGCRM2.poCell?window.AGCRM2.poCell(x):"")+'</td><td data-label="Items">'+(x.items||[]).map(function(i){return esc(i.qty)+" × "+esc(i.name)}).join("<br>")+'</td><td class="r" data-label="Total">'+money(x.total)+'</td><td data-label="Status"><div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;min-width:230px"><select id="iv-os-'+esc(x.id)+'" aria-label="Status for '+esc(x.reference)+'" style="width:auto">'+["new","ready","collected","cancelled"].map(function(s){return'<option'+(s===x.status?" selected":"")+'>'+s+'</option>'}).join("")+'</select> <button class="alt sm" data-inv="order-set" data-id="'+esc(x.id)+'">Update</button>'+(x.stock_deducted?' <span class="pill ok">Stock taken</span>':"")+'</div></td>'+
   '<td data-label="Customer tracking">'+(ed?'<label for="iv-oc-'+esc(x.id)+'">Collection information</label><input id="iv-oc-'+esc(x.id)+'" maxlength="300" value="'+esc(x.collection_info||"")+'" placeholder="Where and when to collect"><label for="iv-om-'+esc(x.id)+'">Message to customer</label><textarea id="iv-om-'+esc(x.id)+'" maxlength="500" rows="2">'+esc(x.customer_message||"")+'</textarea><div class="bk-btns"><button class="sm" data-inv="order-info-save" data-id="'+esc(x.id)+'">Save</button><button class="alt sm" data-inv="order-info" data-id="">Cancel</button></div>':
     (x.collection_info?'<small><b>Collect:</b> '+esc(x.collection_info)+'</small><br>':"")+(x.customer_message?'<small><b>Message:</b> '+esc(x.customer_message)+'</small><br>':"")+'<button class="alt sm" data-inv="order-info" data-id="'+esc(x.id)+'">'+(x.collection_info||x.customer_message?"Edit":"Add collection info / message")+'</button>')+' '+orderTl(x)+'</td></tr>'}).join("")+'</tbody></table></div>'+(o.total>25?X.pgBar("porders",o.total,"orders").replace(/pgs-porders/g,"pgs-porders-b"):""):'<p class="note">'+(o.loading?"Loading orders…":(o.q||o.status!=="all")?"No orders match these filters.":"No part orders yet.")+'</p>')+'</div>'}
function managerHtml(){
  var C=cats(ST.parts);
  return'<div class="card sp">'+X.sec("▦","Inventory","Catalogue, stock levels and adjustments")+''+(INV.ok?'<div class="note" role="status" style="color:var(--ok)">'+esc(INV.ok)+'</div>':"")+(INV.err&&!INV.edit&&!INV.adj?'<div class="jb-err" role="alert">'+esc(INV.err)+'</div>':"")+summary()+
  '<div class="tools sp"><input id="iv-q" placeholder="Search name, SKU or category" aria-label="Search parts" value="'+esc(INV.q)+'"><select id="iv-cat" aria-label="Category"><option value="all">All categories</option>'+C.map(function(c){return'<option'+(c===INV.cat?" selected":"")+'>'+esc(c)+'</option>'}).join("")+'</select><select id="iv-flt" aria-label="Filter"><option value="all">All parts</option><option value="low"'+(INV.flt==="low"?" selected":"")+'>Low or out of stock</option><option value="out"'+(INV.flt==="out"?" selected":"")+'>Out of stock</option><option value="untracked"'+(INV.flt==="untracked"?" selected":"")+'>Not tracked</option><option value="hidden"'+(INV.flt==="hidden"?" selected":"")+'>Hidden on website</option></select></div>'+
  '<div class="bk-btns sp"><button data-inv="new">Add a part</button><button class="alt" data-inv="hist" data-id="all">All stock movements</button></div><div id="iv-tbl" class="sp">'+tbl()+'</div></div>'+editPanel()+adjPanel()+histPanel()+orders()}

/* ---------- actions ---------- */
document.addEventListener("click",function(e){var t=e.target;if(t&&t.getAttribute&&t.getAttribute("data-scrim")==="1"){var b=document.querySelector('.ds-drawer [data-inv="cancel"]');if(b)b.click()}});
document.addEventListener("keydown",function(e){if(e.key==="Escape"){var d=document.querySelector(".ds-drawer.iv-panel");if(d){var b=d.querySelector("[data-inv=cancel]");if(b)b.click()}}});
function closePanels(){INV.edit=null;INV.adj=null;INV.hist=null;INV.hdata=null;INV.err="";INV.f={}}
function busy(on){INV.busy=on;redraw()}
function saveRefresh(r,ok){if(r&&r.ok){INV.ok=ok;closePanels();return load()}INV.err=msg(r)+shortTxt(r)}
function loadTl(id){return X.rpc("staff_part_order_events",{p_id:id}).then(function(r){var T=INV.po.tl;if(!T||T.id!==id)return;if(r&&r.ok===false){T.loading=false;T.err=msg(r);T.rows=[]}else{T.loading=false;T.err="";T.rows=r.rows||[]}redrawOrders()}).catch(function(er){X.authErr(er);var T=INV.po.tl;if(T){T.loading=false;T.err=er.message||"Could not load the timeline.";redrawOrders()}})}
function onClick(e){var b=e.target.closest&&e.target.closest("[data-inv]");if(!b)return;var a=b.dataset.inv,id=b.dataset.id;
  if(a==="cart-clear"){INV.cart={};storeDraw();return}
  if(!X.isMgr())return;
  INV.ok="";
  if(a==="flt"){INV.flt=b.dataset.f;X.pgReset("parts");redraw()}
  else if(a==="new"){closePanels();INV.edit={id:null};redraw()}
  else if(a==="edit"){closePanels();INV.edit={id:id};redraw()}
  else if(a==="adj"){closePanels();INV.adj={id:id};INV.f.a_mode="receive";redraw()}
  else if(a==="cancel"){closePanels();redraw()}
  else if(a==="hist"){closePanels();INV.hist={id:id};INV.hdata=null;redraw();X.rpc("staff_part_history",id==="all"?{p_limit:200}:{p_part:id,p_limit:200}).then(function(r){if(r&&r.ok===false)throw new Error(r.message);INV.hdata=r;redraw()}).catch(function(er){X.authErr(er);INV.err=er.message||"Could not load history.";redraw()})}
  else if(a==="save"){var p=(ST.parts||[]).filter(function(x){return x.id===INV.edit.id})[0]||{};
    function g(k,d){return INV.f["e_"+k]!=null?INV.f["e_"+k]:d}
    var tr=INV.f.e_track!=null?!!INV.f.e_track:!!p.track_stock;
    var pay={id:INV.edit.id||"",name:g("name",p.name||""),price:g("price",p.price==null?"":p.price),category:g("category",p.category||""),sku:g("sku",p.sku||""),track_stock:tr,low_stock_level:g("low",p.low_stock_level||0),image_url:g("img",p.image_url||""),description:g("desc",p.description||""),sort:+g("sort",p.sort||0)||0,active:INV.f.e_act!=null?!!INV.f.e_act:p.active!==false};
    if(!INV.edit.id&&tr)pay.stock_qty=g("open","0");
    INV.err="";busy(true);X.rpc("staff_save_part",{p:pay}).then(function(r){return saveRefresh(r,"Part saved")}).catch(function(er){X.authErr(er);INV.err=er.message||"Not saved."}).then(function(){busy(false)})}
  else if(a==="adj-save"){var A={part_id:INV.adj.id,mode:fv("a_mode","receive"),quantity:fv("a_q",""),reason:fv("a_r","")};
    INV.err="";busy(true);X.rpc("staff_adjust_stock",{p:A}).then(function(r){return saveRefresh(r,"Stock updated")}).catch(function(er){X.authErr(er);INV.err=er.message||"Not saved."}).then(function(){busy(false)})}
  else if(a==="del"){if(!confirm("Delete this part? Parts with job, order or stock history cannot be deleted; hide them instead."))return;busy(true);X.rpc("staff_delete_part",{p_id:id}).then(function(r){return saveRefresh(r,"Part deleted")}).catch(function(er){X.authErr(er);INV.err=er.message||"Not deleted."}).then(function(){busy(false)})}
  else if(a==="order-tl"){if(!id){INV.po.tl=null;redrawOrders();return}INV.po.tl={id:id,loading:true};redrawOrders();loadTl(id)}
  else if(a==="order-note"){var ni=document.getElementById("iv-on-"+id);if(!ni||!ni.value.trim())return;X.rpc("staff_part_order_note",{p_id:id,p_note:ni.value}).then(function(r){if(r&&r.ok===false){INV.po.tl.err=msg(r);redrawOrders();return}return loadTl(id)}).catch(function(er){X.authErr(er)})}
  else if(a==="order-info"){INV.po.edit=id||null;redrawOrders()}
  else if(a==="order-info-save"){var ci=document.getElementById("iv-oc-"+id),cm=document.getElementById("iv-om-"+id);if(!ci||!cm)return;INV.err="";busy(true);X.rpc("staff_update_part_order",{p_id:id,p_collection:ci.value,p_message:cm.value}).then(function(r){if(r&&r.ok){INV.ok="Customer tracking details saved";INV.po.edit=null;return load()}INV.err=msg(r)}).catch(function(er){X.authErr(er);INV.err=er.message||"Not saved."}).then(function(){busy(false)})}
  else if(a==="order-set"){var sel=document.getElementById("iv-os-"+id);if(!sel)return;INV.err="";busy(true);X.rpc("staff_set_part_order",{p_id:id,p_status:sel.value}).then(function(r){if(r&&r.ok){INV.ok="Order updated";return load()}INV.err=msg(r)+shortTxt(r)}).catch(function(er){X.authErr(er);INV.err=er.message||"Not updated."}).then(function(){busy(false)})}}
function onInput(e){var t=e.target;
  if(t.dataset&&t.dataset.ivCart!==undefined){var n=Math.max(0,parseInt(t.value,10)||0),p=(ST.parts||[]).filter(function(x){return x.id===t.dataset.ivCart})[0];if(p&&p.track_stock&&n>p.stock_qty)n=p.stock_qty;INV.cart[t.dataset.ivCart]=n;if(String(n)!==t.value)t.value=n;cartDraw();return}
  if(t.id==="iv-sq"){INV.sq=t.value;var l=document.getElementById("iv-slist");if(l)l.innerHTML=storeList();return}
  if(t.id==="iv-oq"){clearTimeout(INV.oqt);INV.oqt=setTimeout(function(){INV.po.q=t.value;X.pgReset("porders");loadOrders().then(function(){redrawOrders();var i=document.getElementById("iv-oq");if(i){i.focus();i.setSelectionRange(i.value.length,i.value.length)}})},300);return}
  if(t.id==="iv-q"){INV.q=t.value;X.pgReset("parts");var m=document.getElementById("iv-tbl");if(m)m.innerHTML=tbl();return}
  if(t.dataset&&t.dataset.ivf){INV.f[t.dataset.ivf]=t.type==="checkbox"?t.checked:t.value;if(t.type==="checkbox"||t.id==="iv-a-mode")redraw()}}
function onChange(e){var t=e.target;
  if(t.id==="iv-scat"){INV.scat=t.value;var l=document.getElementById("iv-slist");if(l)l.innerHTML=storeList()}
  else if(t.id==="iv-ost"){INV.po.status=t.value;X.pgReset("porders");loadOrders().then(redrawOrders)}
  else if(t.id==="iv-cat"){INV.cat=t.value;X.pgReset("parts");var m=document.getElementById("iv-tbl");if(m)m.innerHTML=tbl()}
  else if(t.id==="iv-flt"){INV.flt=t.value;X.pgReset("parts");redraw()}
  else if(t.dataset&&t.dataset.ivCart!==undefined)onInput(e)}
document.addEventListener("click",onClick);document.addEventListener("input",onInput);document.addEventListener("change",onChange);

window.AGINV={managerHtml:managerHtml,storeMount:storeMount,state:INV,load:load,loadOrders:loadOrders};
window.V=window.V||{};
window.V.parts=function(){setTimeout(storeMount,0);return'<div id="inv-store"></div>'};
var css=document.createElement("style");css.textContent=".iv-chips{display:flex;gap:8px;flex-wrap:wrap;margin:8px 0}.iv-chip{padding:8px 12px}.iv-chip.on{background:var(--acc);color:var(--accink)}.iv-chip.iv-low b{color:#ffb020}.iv-chip.iv-out b{color:#ff6b6b}.pill.iv-in{color:var(--ok);border-color:var(--ok)}.pill.iv-low{color:#ffb020;border-color:#ffb020}.pill.iv-out{color:#ff6b6b;border-color:#ff6b6b}.iv-panel{border-color:var(--acc)}.iv-panel .jb-row{display:flex;gap:12px;flex-wrap:wrap}.iv-panel .jb-row>div{flex:1 1 200px}";
document.head.appendChild(css);
})();
