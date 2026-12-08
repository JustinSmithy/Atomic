/* ===== Atomic Garage report documents: inspection report and quotation as real PDFs (no libraries). Colour, JPEG photos, multi-page. ===== */
(function(){
"use strict";
var W1=[278,278,355,556,556,889,667,191,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,278,278,584,584,584,556,1015,667,667,722,722,667,611,778,722,278,500,667,556,833,722,778,667,778,722,667,611,722,667,944,667,667,611,278,278,278,469,556,333,556,556,500,556,556,278,556,556,222,222,500,222,833,556,556,556,556,333,500,278,556,500,722,500,500,500,334,260,334,584];
var W2=[278,333,474,556,556,889,722,238,333,333,389,584,278,333,278,278,556,556,556,556,556,556,556,556,556,556,333,333,584,584,584,611,975,722,722,722,722,667,611,778,722,278,556,722,611,833,722,778,667,778,722,667,611,722,667,944,667,667,611,333,278,333,584,556,333,556,611,556,611,556,333,611,611,278,278,556,278,889,611,611,611,611,389,556,333,611,556,778,556,556,500,389,280,389,584];
var CATN={engine:"Engine",transmission:"Transmission",braking:"Braking system",suspension:"Suspension",steering:"Steering",wheels_tyres:"Wheels and tyres",electrical:"Electrical systems",exhaust:"Exhaust system",cooling:"Cooling system",bodywork:"Bodywork",interior:"Interior",lights:"Lights",fluids:"Fluid levels",other:"Other"};
var CATO=["engine","transmission","braking","suspension","steering","wheels_tyres","electrical","exhaust","cooling","bodywork","interior","lights","fluids","other"];
var TYPEN={general:"General vehicle inspection",pre_repair:"Pre-repair inspection",post_repair:"Post-repair inspection",condition:"Vehicle condition assessment",performance:"Performance inspection",damage:"Damage assessment",custom:"Custom inspection"};
var RES={pass:["PASS",[.13,.55,.27]],advisory:["ADVISORY",[.85,.52,.02]],fail:["FAIL",[.78,.14,.14]],na:["N/A",[.45,.45,.45]]};
var OVR={green:{t:"GREEN",d:"Good condition. No faults or advisories recorded.",c:[.13,.55,.27]},amber:{t:"AMBER",d:"Serviceable. Advisory items or faults need attention.",c:[.85,.52,.02]},red:{t:"RED",d:"Serious fault found. Repair is strongly recommended before the vehicle is used.",c:[.78,.14,.14]}};
var SEV={low:"Low",medium:"Medium",high:"High",critical:"Critical"};
var YEL=[1,.82,0],BLK=[.07,.07,.07];
function clean(s){return String(s==null?"":s).replace(/[\r\n\t]+/g," ").replace(/[^\x20-\x7e\xa0-\xff]/g,"?")}
function money(n){n=Number(n||0);var neg=n<0;n=Math.abs(n);return(neg?"-":"")+"$"+n.toFixed(2).replace(/\B(?=(\d{3})+(?!\d))/g,",")}
function dt(x){if(!x)return"";var d=new Date(x);return isNaN(d)?"":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})}
function dtt(x){if(!x)return"";var d=new Date(x);return isNaN(d)?"":d.toLocaleDateString("en-GB",{day:"numeric",month:"short",year:"numeric"})+" "+d.toLocaleTimeString("en-GB",{hour:"2-digit",minute:"2-digit"})}
function sw(s,bold,size){var t=bold?W2:W1,n=0;for(var i=0;i<s.length;i++){var c=s.charCodeAt(i);n+=(c>=32&&c<127)?t[c-32]:556}return n*size/1000}
function wrap(s,bold,size,max){s=clean(s);var out=[],cur="";s.split(" ").forEach(function(w){
  while(sw(w,bold,size)>max&&w.length>1){var k=w.length-1;while(k>1&&sw(w.slice(0,k),bold,size)>max)k--;if(cur){out.push(cur);cur=""}out.push(w.slice(0,k));w=w.slice(k)}
  var t=cur?cur+" "+w:w;if(sw(t,bold,size)<=max)cur=t;else{if(cur)out.push(cur);cur=w}});if(cur)out.push(cur);return out.length?out:[""]}
function pesc(s){return s.replace(/\\/g,"\\\\").replace(/\(/g,"\\(").replace(/\)/g,"\\)")}
function f2(n){return(Math.round(n*100)/100).toString()}
function col(c){return c.map(f2).join(" ")}
/* JPEG data URL -> {bytes,w,h,comps} (only baseline/progressive JPEG made by the site's own resizer) */
function jpeg(url){try{var m=/^data:image\/jpeg;base64,([A-Za-z0-9+\/=]+)$/.exec(url||"");if(!m)return null;var bin=atob(m[1]),b=new Uint8Array(bin.length);for(var i=0;i<bin.length;i++)b[i]=bin.charCodeAt(i);
  if(b[0]!==255||b[1]!==216)return null;var p=2;while(p<b.length-9){if(b[p]!==255){p++;continue}var mk=b[p+1];if(mk===255){p++;continue}if(mk>=192&&mk<=207&&mk!==196&&mk!==200&&mk!==204){return{bytes:b,h:b[p+5]*256+b[p+6],w:b[p+7]*256+b[p+8],comps:b[p+9]}}var L=b[p+2]*256+b[p+3];p+=2+L}}catch(e){}return null}

function Doc(footLeft){
  var H=842,W=595,M=44,R=W-M,pages=[],ops=null,y=0,imgs=[];
  var d={H:H,W:W,M:M,R:R,get y(){return y},set y(v){y=v}};
  d.runTitle="";d.newPage=function(){ops=[];pages.push({ops:ops,im:{}});y=pages.length>1?58:44};
  d.text=function(x,yy,s,size,bold,align,c){s=clean(s);if(align==="r")x-=sw(s,bold,size);else if(align==="c")x-=sw(s,bold,size)/2;
    ops.push("BT /"+(bold?"F2":"F1")+" "+size+" Tf "+col(c||[0,0,0])+" rg "+f2(x)+" "+f2(H-yy)+" Td ("+pesc(s)+") Tj ET")};
  d.rect=function(x,yy,w,h,c){ops.push(col(c)+" rg "+f2(x)+" "+f2(H-yy-h)+" "+f2(w)+" "+f2(h)+" re f")};
  d.frame=function(x,yy,w,h,c){ops.push(col(c)+" RG 0.8 w "+f2(x)+" "+f2(H-yy-h)+" "+f2(w)+" "+f2(h)+" re S")};
  d.rule=function(yy,c){ops.push(col(c||[.8,.8,.8])+" RG 0.6 w "+M+" "+f2(H-yy)+" m "+R+" "+f2(H-yy)+" l S")};
  d.chip=function(x,yy,label,c,align){var w=sw(label,true,8)+12;if(align==="r")x-=w;d.rect(x,yy-9,w,13,c);d.text(x+6,yy,label,8,true,null,[1,1,1]);return w};
  d.need=function(h){if(y+h>H-60)d.newPage()};
  d.image=function(im,x,yy,w,h){var k=imgs.indexOf(im);if(k<0){imgs.push(im);k=imgs.length-1}var nm="Im"+k;pages[pages.length-1].im[nm]=k;ops.push("q "+f2(w)+" 0 0 "+f2(h)+" "+f2(x)+" "+f2(H-yy-h)+" cm /"+nm+" Do Q")};
  d.wrapText=function(x,s,size,bold,max,c,lh){wrap(s,bold,size,max).forEach(function(l){d.need(lh||size+4);d.text(x,y,l,size,bold,null,c);y+=lh||size+4})};
  d.build=function(){var n=pages.length,parts=[],off=[],len=0;
    function push(s){var u=new Uint8Array(s.length);for(var i=0;i<s.length;i++)u[i]=s.charCodeAt(i)&255;parts.push(u);len+=u.length}
    function pushb(u){parts.push(u);len+=u.length}
    var nI=imgs.length,first=5+n*2+0; /* object numbers: 1 catalog 2 pages 3 F1 4 F2, pages from 5 (page,content pairs), images after */
    var imgBase=5+n*2;
    push("%PDF-1.4\n%\xe2\xe3\xcf\xd3\n");
    function obj(k,body){off[k]=len;push(k+" 0 obj\n"+body+"\nendobj\n")}
    obj(1,"<< /Type /Catalog /Pages 2 0 R >>");
    var kids=[];for(var i=0;i<n;i++)kids.push((5+i*2)+" 0 R");
    obj(2,"<< /Type /Pages /Kids ["+kids.join(" ")+"] /Count "+n+" >>");
    obj(3,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>");
    obj(4,"<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>");
    pages.forEach(function(p,i){
      var foot=col([.45,.45,.45])+" rg BT /F1 8 Tf "+f2(M)+" 28 Td ("+pesc(clean(footLeft))+") Tj ET BT /F1 8 Tf "+f2(R-sw("Page "+(i+1)+" of "+n,false,8))+" 28 Td (Page "+(i+1)+" of "+n+") Tj ET";
      var run="";if(i>0){run=col(BLK)+" rg 0 "+f2(H-26)+" "+W+" 26 re f "+col(YEL)+" rg 0 "+f2(H-30)+" "+W+" 4 re f BT /F2 9 Tf "+col(YEL)+" rg "+f2(M)+" "+f2(H-17)+" Td (ATOMIC GARAGE) Tj ET BT /F1 8 Tf 1 1 1 rg "+f2(R-sw(clean(d.runTitle||""),false,8))+" "+f2(H-17)+" Td ("+pesc(clean(d.runTitle||""))+") Tj ET\n"}
      var body=run+p.ops.join("\n")+"\n"+foot;
      var xo=Object.keys(p.im).map(function(nm){return"/"+nm+" "+(imgBase+p.im[nm])+" 0 R"}).join(" ");
      obj(5+i*2,"<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >>"+(xo?" /XObject << "+xo+" >>":"")+" >> /Contents "+(6+i*2)+" 0 R >>");
      obj(6+i*2,"<< /Length "+body.length+" >>\nstream\n"+body+"\nendstream")});
    imgs.forEach(function(im,k){var no=imgBase+k;off[no]=len;push(no+" 0 obj\n<< /Type /XObject /Subtype /Image /Width "+im.w+" /Height "+im.h+" /ColorSpace /"+(im.comps===1?"DeviceGray":"DeviceRGB")+" /BitsPerComponent 8 /Filter /DCTDecode /Length "+im.bytes.length+" >>\nstream\n");pushb(im.bytes);push("\nendstream\nendobj\n")});
    var total=imgBase+nI,xr=len;push("xref\n0 "+total+"\n0000000000 65535 f \n");
    for(var k=1;k<total;k++)push(("0000000000"+off[k]).slice(-10)+" 00000 n \n");
    push("trailer\n<< /Size "+total+" /Root 1 0 R >>\nstartxref\n"+xr+"\n%%EOF");
    return new Blob(parts,{type:"application/pdf"})};
  d.newPage();return d}

function header(d,title,ref,sub){d.runTitle=title+"  "+ref;d.rect(0,0,d.W,78,BLK);d.rect(0,78,d.W,4,YEL);
  d.text(d.M,38,"ATOMIC GARAGE",22,true,null,YEL);d.text(d.M,56,"Workshop, tuning and custom builds - Los Santos",9,false,null,[.8,.8,.8]);
  d.text(d.R,34,title,13,true,"r",[1,1,1]);d.text(d.R,52,ref,11,true,"r",YEL);if(sub)d.text(d.R,66,sub,8,false,"r",[.8,.8,.8]);d.y=108}
function kv(d,x,yy,k,v,w){d.text(x,yy,k.toUpperCase(),7,true,null,[.45,.45,.45]);wrap(v||"-",true,10,w||200).slice(0,2).forEach(function(l,i){d.text(x,yy+12+i*12,l,10,true)})}
function secHead(d,t){d.need(40);d.y+=6;d.rect(d.M,d.y-11,d.R-d.M,18,[.93,.93,.93]);d.rect(d.M,d.y-11,4,18,YEL);d.text(d.M+10,d.y+2,t.toUpperCase(),9,true);d.y+=24}

/* ---------- inspection report ---------- */
function inspection(r){var v=r.vehicle||{},o=OVR[r.overall]||null,items=r.items||[],d=Doc("Atomic Garage - Inspection report "+(r.ref||""));
  header(d,"VEHICLE INSPECTION REPORT",r.ref||"",TYPEN[r.type]||"");
  var y0=d.y;kv(d,d.M,y0,"Vehicle",[v.manufacturer,v.model].filter(Boolean).join(" ")||"Vehicle",230);kv(d,d.M+250,y0,"Registration",v.plate||"-",110);kv(d,d.M+380,y0,"Colour",v.colour||"-",110);
  kv(d,d.M,y0+38,"Inspection date",dt(r.date)||"-",230);kv(d,d.M+250,y0+38,"Inspected by",r.mechanic||"-",110);kv(d,d.M+380,y0+38,"Mileage",r.mileage!=null?Number(r.mileage).toLocaleString("en-US")+" mi":"-",110);
  if(r.booking_reference)kv(d,d.M,y0+76,"Booking reference",r.booking_reference,230);kv(d,d.M+250,y0+76,"Inspection type",TYPEN[r.type]||"-",240);d.y=y0+112;
  if(o){d.rect(d.M,d.y,d.R-d.M,52,o.c);d.rect(d.M,d.y,6,52,BLK);d.text(d.M+20,d.y+24,"OVERALL CONDITION: "+o.t,16,true,null,[1,1,1]);d.text(d.M+20,d.y+41,o.d,9,false,null,[1,1,1]);d.y+=70}
  var cnt={pass:0,advisory:0,fail:0,na:0};items.forEach(function(i){if(cnt[i.result]!=null)cnt[i.result]++});
  [["pass","Passed"],["advisory","Advisory"],["fail","Failed"],["na","Not applicable"]].forEach(function(x,i){var bx=d.M+i*((d.R-d.M)/4);d.rect(bx,d.y,(d.R-d.M)/4-6,34,[.96,.96,.96]);d.rect(bx,d.y,4,34,RES[x[0]][1]);d.text(bx+12,d.y+22,String(cnt[x[0]]),16,true);d.text(bx+40,d.y+21,x[1],9,false,null,[.3,.3,.3])});d.y+=54;
  if(r.summary){secHead(d,"Mechanic summary");d.wrapText(d.M,r.summary,10,false,d.R-d.M)}
  var faults=items.filter(function(i){return i.result==="fail"||i.result==="advisory"});
  secHead(d,"Identified faults and recommended repairs");
  if(!faults.length){d.text(d.M,d.y,"No faults or advisory items were recorded.",10,false,null,[.3,.3,.3]);d.y+=16}
  faults.sort(function(a,b){var o2={fail:0,advisory:1};return(o2[a.result]-o2[b.result])||(["critical","high","medium","low"].indexOf(a.severity)-["critical","high","medium","low"].indexOf(b.severity))}).forEach(function(i){
    var ls=[];if(i.customer_note)ls=ls.concat(wrap(i.customer_note,false,9.5,d.R-d.M-24));var rl=i.recommended_repair?wrap("Recommended: "+i.recommended_repair,true,9.5,d.R-d.M-24):[];
    d.need(30+(ls.length+rl.length)*12);var rc=RES[i.result][1];d.rect(d.M,d.y-10,4,22+(ls.length+rl.length)*12,rc);
    d.text(d.M+12,d.y,i.label,10.5,true);d.chip(d.R,d.y,RES[i.result][0]+(i.severity?" - "+(SEV[i.severity]||"").toUpperCase():""),rc,"r");
    d.text(d.M+12,d.y+12,CATN[i.category]||"",8,false,null,[.45,.45,.45]);d.y+=26;
    ls.forEach(function(l){d.text(d.M+12,d.y,l,9.5,false);d.y+=12});rl.forEach(function(l){d.text(d.M+12,d.y,l,9.5,true,null,[.1,.1,.1]);d.y+=12});d.y+=8});
  secHead(d,"Inspection results by system");
  CATO.forEach(function(c){var rows=items.filter(function(i){return i.category===c});if(!rows.length)return;d.need(30);d.text(d.M,d.y,(CATN[c]||c).toUpperCase(),8,true,null,[.35,.35,.35]);d.y+=4;d.rule(d.y,[.7,.7,.7]);d.y+=13;
    rows.forEach(function(i){d.need(16);d.text(d.M+6,d.y,i.label,9.5,false);var rs=RES[i.result]||RES.na;d.chip(d.R,d.y,rs[0],rs[1],"r");d.y+=16});d.y+=4});
  var ph=(r.photos||[]).map(function(p){return{p:p,im:jpeg(p.img)}}).filter(function(x){return x.im});
  if(ph.length){secHead(d,"Photographic evidence");var cw=(d.R-d.M-14)/2,ch=150,col2=0,rowY=d.y;
    ph.forEach(function(x){if(col2===0){d.need(ch+34);rowY=d.y}var s=Math.min(cw/x.im.w,ch/x.im.h),w=x.im.w*s,h=x.im.h*s,bx=d.M+col2*(cw+14);
      d.rect(bx,rowY,cw,ch,[.94,.94,.94]);d.image(x.im,bx+(cw-w)/2,rowY+(ch-h)/2,w,h);
      var it=x.p.item_id?items.filter(function(i){return i.id===x.p.item_id})[0]:null,cap=[it&&it.label,x.p.caption].filter(Boolean).join(" - ");if(cap)d.text(bx,rowY+ch+11,wrap(cap,false,8,cw)[0],8,false,null,[.3,.3,.3]);
      col2++;if(col2===2){col2=0;d.y=rowY+ch+22}});if(col2===1)d.y=rowY+ch+22}
  d.need(50);d.y+=10;d.rule(d.y);d.y+=14;
  wrap("This report records the condition of the vehicle on the date shown. Items marked Advisory should be monitored or repaired soon. Items marked Fail need repair. Work is only carried out after you authorise it.",false,8.5,d.R-d.M).forEach(function(l){d.text(d.M,d.y,l,8.5,false,null,[.4,.4,.4]);d.y+=11});
  return d.build()}

/* ---------- quotation ---------- */
var QST={draft:"DRAFT",awaiting_approval:"AWAITING APPROVAL",awaiting_customer:"AWAITING YOUR RESPONSE",accepted:"ACCEPTED",partially_accepted:"PARTIALLY ACCEPTED",declined:"DECLINED",expired:"EXPIRED",cancelled:"CANCELLED",superseded:"SUPERSEDED",converted:"ACCEPTED"};
function hrs(m){m=Math.round(m||0);var h=Math.floor(m/60),r=m%60;return h?h+" h"+(r?" "+r+" min":""):r+" min"}
function quotation(q,biz){var d=Doc("Atomic Garage - Quotation "+q.ref+(q.version>1?" v"+q.version:""));
  header(d,q.kind==="supplementary"?"ADDITIONAL REPAIR QUOTATION":"QUOTATION",q.ref+(q.version>1?"  version "+q.version:""),QST[q.status]||"");
  var y0=d.y;kv(d,d.M,y0,"Prepared for",q.customer||"-",230);kv(d,d.M+250,y0,"Vehicle",[q.vehicle,q.plate].filter(Boolean).join(" - ")||"-",240);
  kv(d,d.M,y0+38,"Issued",dt(q.issued_at)||"-",230);kv(d,d.M+250,y0+38,"Valid until",dt(q.valid_until)||"-",110);kv(d,d.M+380,y0+38,"Estimated completion",q.est_completion||"-",110);
  kv(d,d.M,y0+76,"Booking reference",q.booking_reference||"-",230);kv(d,d.M+250,y0+76,"Prepared by",q.prepared_by||"-",240);d.y=y0+110;
  if(q.title){d.text(d.M,d.y,q.title,12,true);d.y+=18}
  var cx={q:380,u:460,a:d.R};function head(){d.rect(d.M,d.y-11,d.R-d.M,19,BLK);d.text(d.M+6,d.y+2,"Description",9,true,null,YEL);d.text(cx.q,d.y+2,"Qty",9,true,"r",YEL);d.text(cx.u,d.y+2,"Unit price",9,true,"r",YEL);d.text(cx.a-6,d.y+2,"Amount",9,true,"r",YEL);d.y+=24}
  head();var KN={part:"Part",service:"Service",labour:"Labour",charge:"Charge"};
  (q.lines||[]).forEach(function(l){var desc=l.description+(l.optional?"  (optional)":"");var ls=wrap(desc,false,10,cx.q-d.M-112);var h=ls.length*13+(l.kind?10:0);d.need(h+8);if(d.y<60)head();
    d.text(d.M+6,d.y,KN[l.kind]||"",7,true,null,[.45,.45,.45]);ls.forEach(function(s,i){d.text(d.M+44,d.y+i*13,s,10,false)});
    var lab=l.kind==="labour",qty=lab?hrs(l.minutes):String(l.quantity),unit=lab?(q.hourly_rate!=null?money(q.hourly_rate)+"/h":"-"):(l.unit_price!=null?money(l.unit_price):""),amt=lab&&q.hourly_rate==null?"At invoice":money(l.line_total);
    d.text(cx.q,d.y,qty,10,false,"r");d.text(cx.u,d.y,unit,10,false,"r");
    var dec=l.accepted===true?"ACCEPTED":l.accepted===false?"NOT ACCEPTED":"";var c3=l.accepted===false?[.55,.55,.55]:[0,0,0];d.text(cx.a-6,d.y,amt,10,false,"r",c3);
    d.y+=ls.length*13;if(dec&&q.customer_decision){d.text(d.M+44,d.y,dec,7,true,null,l.accepted?RES.pass[1]:RES.na[1]);d.y+=10}d.y+=8;d.rule(d.y-11,[.88,.88,.88])});
  d.y+=8;function tot(label,val,bold,big){d.need(22);d.text(d.R-190,d.y,label,big?12:10,bold,null,bold?null:[.3,.3,.3]);d.text(d.R-6,d.y,val,big?12:10,bold,"r");d.y+=big?20:15}
  tot("Parts and services",money((Number(q.parts_total)||0)));
  tot(q.labour_unpriced?"Labour (rate not configured - not included)":"Labour (estimated)",q.labour_unpriced?"-":money(q.labour_total));
  if(Number(q.charges_total)>0)tot("Additional charges",money(q.charges_total));
  if(Number(q.discount_amount)>0)tot("Discount","-"+money(q.discount_amount));
  d.rule(d.y-9,[.2,.2,.2]);d.y+=4;tot("Quoted total",money(q.total),true,true);
  if(q.customer_decision&&q.accepted_total!=null){tot("Accepted total",money(q.accepted_total),true,true)}
  if(q.labour_unpriced){d.y+=2;d.wrapText(d.M,"Labour hours are shown above. The garage has not set an hourly rate yet, so labour is priced when the invoice is prepared from the time actually recorded.",8.5,false,d.R-d.M,[.4,.4,.4],11)}
  if(q.customer_notes){secHead(d,"Notes from the garage");d.wrapText(d.M,q.customer_notes,10,false,d.R-d.M)}
  if(q.customer_decision){secHead(d,"Your decision");d.text(d.M,d.y,(q.customer_decision==="accepted"?"Accepted":q.customer_decision==="partial"?"Partially accepted":"Declined")+" on "+dtt(q.responded_at),10,true);d.y+=14;if(q.customer_message)d.wrapText(d.M,q.customer_message,9.5,false,d.R-d.M)}
  d.need(60);d.y+=10;d.rule(d.y);d.y+=14;
  ["This is a quotation, not an invoice. Accepting it does not create a payment. The final invoice reflects the authorised work actually completed, the parts used and the labour recorded.","Payments are made in character on GTA World. No real money is involved."].forEach(function(t){wrap(t,false,8.5,d.R-d.M).forEach(function(l){d.text(d.M,d.y,l,8.5,false,null,[.4,.4,.4]);d.y+=11})});
  return d.build()}

/* ---------- invoice (same layout language as the other documents) ---------- */
var IMETHOD={cash:"Cash",bank_transfer:"Bank transfer",card:"Card",other:"Other"};
function iqty(l){var q=parseFloat(Number(l.quantity).toFixed(2));return l.kind==="labour"?q+" h":String(q)}
function iunit(l){return l.percent!=null?parseFloat(Number(l.percent))+"%":(l.unit_price==null?"":money(l.unit_price))}
function invoice(r){var biz=r.business||{},d=Doc((biz.name||"Atomic Garage")+" - Invoice "+(r.number||"DRAFT")),st=r.status==="voided"?"VOID":r.status==="paid"?"PAID IN FULL":"";
  header(d,"INVOICE","No. "+(r.number||"DRAFT"),st||(r.issued_at?"Issued "+dt(r.issued_at):""));
  var y0=d.y;kv(d,d.M,y0,"Billed to",r.customer_name||"-",230);kv(d,d.M+250,y0,"Vehicle",[r.vehicle,r.vehicle_reg].filter(Boolean).join(" - ")||"-",240);
  kv(d,d.M,y0+38,"Issued",dt(r.issued_at)||"Not issued yet",230);kv(d,d.M+250,y0+38,"Booking reference",r.booking_reference||"-",110);kv(d,d.M+380,y0+38,"Service",r.service_type||"-",110);d.y=y0+80;
  var cx={q:395,u:470,a:d.R};function head(){d.rect(d.M,d.y-11,d.R-d.M,19,BLK);d.text(d.M+6,d.y+2,"Description",9,true,null,YEL);d.text(cx.q,d.y+2,"Qty",9,true,"r",YEL);d.text(cx.u,d.y+2,"Unit price",9,true,"r",YEL);d.text(cx.a-6,d.y+2,"Amount",9,true,"r",YEL);d.y+=24}
  d.need(60);head();
  (r.lines||[]).forEach(function(l){var ls=wrap(l.description,false,10,cx.q-d.M-70),h=ls.length*13+6;var before=d.y;d.need(h+8);if(d.y<before)head();
    ls.forEach(function(t,i){d.text(d.M+6,d.y+i*13,t,10,false)});d.text(cx.q,d.y,iqty(l),10,false,"r");d.text(cx.u,d.y,iunit(l),10,false,"r");d.text(cx.a-6,d.y,money(l.line_total),10,false,"r");
    d.y+=ls.length*13+8;d.rule(d.y-11,[.88,.88,.88])});
  d.y+=8;function tot(label,val,bold,big){d.need(22);d.text(d.R-190,d.y,label,big?12:10,bold,null,bold?null:[.3,.3,.3]);d.text(d.R-6,d.y,val,big?12:10,bold,"r");d.y+=big?20:15}
  tot("Parts",money(r.parts_total));if(Number(r.services_total)>0)tot("Services",money(r.services_total));tot("Labour",money(r.labour_total));
  if(Number(r.charges_total)>0)tot("Additional charges",money(r.charges_total));if(Number(r.discount_total)>0)tot("Discounts","-"+money(r.discount_total));
  d.rule(d.y-9,[.2,.2,.2]);d.y+=4;tot("Total",money(r.total),true,true);if(Number(r.paid_total)>0)tot("Paid",money(r.paid_total));
  d.need(34);d.rect(d.R-200,d.y-14,200,26,r.status==="voided"?[.85,.85,.85]:YEL);d.text(d.R-192,d.y+3,r.status==="voided"?"Balance (void)":"Balance due",11,true);d.text(d.R-8,d.y+3,money(r.status==="voided"?0:r.balance),12,true,"r");d.y+=30;
  var pays=r.payments||[];if(pays.length&&r.status!=="voided"){secHead(d,"Payments received");pays.forEach(function(p){d.need(16);d.text(d.M,d.y,dt(p.at)+"  -  "+(IMETHOD[p.method]||p.method)+(p.reference?"  ("+p.reference+")":""),10,false);d.text(d.R-6,d.y,money(p.amount),10,false,"r");d.y+=15})}
  if(r.notes){secHead(d,"Notes");d.wrapText(d.M,r.notes,10,false,d.R-d.M)}
  if(biz.payment_terms){secHead(d,"Payment terms");d.wrapText(d.M,biz.payment_terms,10,false,d.R-d.M)}
  d.need(60);d.y+=10;d.rule(d.y);d.y+=14;
  ["Payments for this invoice are made in character on GTA World. No real money is involved."].concat(biz.footer_note?[biz.footer_note]:[]).forEach(function(t){wrap(t,false,8.5,d.R-d.M).forEach(function(l){d.need(12);d.text(d.M,d.y,l,8.5,false,null,[.4,.4,.4]);d.y+=11})});
  return d.build()}

/* ---------- vehicle service history ---------- */
function history(r,svcName){var v=r.vehicle||{},ref=v.plate||(r.booking&&r.booking.reference)||"",d=Doc("Atomic Garage - Vehicle service history "+ref),sv=r.services||[];
  header(d,"VEHICLE SERVICE HISTORY",ref,"Completed work only");
  var y0=d.y;kv(d,d.M,y0,"Vehicle",[v.manufacturer,v.model].filter(Boolean).join(" ")||"Vehicle",230);kv(d,d.M+250,y0,"Registration",v.plate||"-",110);kv(d,d.M+380,y0,"Colour",v.colour||"-",110);
  kv(d,d.M,y0+38,"Services recorded",String(sv.length),230);kv(d,d.M+250,y0+38,"Report date",dt(new Date()),240);d.y=y0+80;
  if(!sv.length){d.text(d.M,d.y,"No completed work is recorded for this vehicle yet.",10,false,null,[.3,.3,.3]);d.y+=16}
  sv.forEach(function(s){var lines=[];if(s.work_summary)lines=wrap(s.work_summary,false,9.5,d.R-d.M-20);
    var parts=s.parts&&s.parts.length?wrap("Parts fitted: "+s.parts.map(function(p){return p.name+(p.quantity>1?" x "+p.quantity:"")}).join(", "),false,9.5,d.R-d.M-20):[];
    d.need(50+(lines.length+parts.length)*12);d.rect(d.M,d.y-11,d.R-d.M,18,[.93,.93,.93]);d.rect(d.M,d.y-11,4,18,YEL);
    d.text(d.M+10,d.y+2,((svcName?svcName(s.service_type):s.service_type)||"Service").toUpperCase(),9,true);d.text(d.R-6,d.y+2,dt(s.date),9,true,"r");d.y+=22;
    d.text(d.M+10,d.y,"Booking "+(s.reference||"-")+(s.mechanic?"   |   Mechanic: "+s.mechanic:"")+(s.invoice?"   |   Invoice "+s.invoice.number+(s.invoice.status==="paid"?" (paid)":""):""),8.5,false,null,[.4,.4,.4]);d.y+=14;
    lines.forEach(function(l){d.need(13);d.text(d.M+10,d.y,l,9.5,false);d.y+=12});parts.forEach(function(l){d.need(13);d.text(d.M+10,d.y,l,9.5,true);d.y+=12});d.y+=10});
  d.need(50);d.y+=6;d.rule(d.y);d.y+=14;
  wrap("Only work carried out for your character is listed. Prices appear on your invoices. This report was generated from the garage's records on the date shown.",false,8.5,d.R-d.M).forEach(function(l){d.text(d.M,d.y,l,8.5,false,null,[.4,.4,.4]);d.y+=11});
  return d.build()}

/* ---------- finance report (Phase 11): any fin_report result as a branded multi-page table ---------- */
function fmtc(c,v){if(v==null||v==="")return"-";if(c.t==="money")return money(v);if(c.t==="date")return dt(v);if(c.t==="pct")return Number(v).toFixed(1)+"%";if(c.t==="datetime")return dtt(v);return String(v)}
function finreport(r){var cols=r.columns||[],rows=r.rows||[],d=Doc("Atomic Garage - "+(r.title||"Financial report")),BS={cash:"Cash basis (money recorded in and out)",accrual:"Accrual basis (when work is invoiced and parts are used)"};
  header(d,"FINANCIAL REPORT",r.title||"",dt(r.from)+" to "+dt(r.to));
  var y0=d.y;kv(d,d.M,y0,"Report",r.title||"-",230);kv(d,d.M+250,y0,"Period",dt(r.from)+" to "+dt(r.to),240);
  kv(d,d.M,y0+38,"Basis",BS[r.basis]||"Not applicable to this report",230);kv(d,d.M+250,y0+38,"Generated",dtt(r.generated_at)+(r.generated_by?" by "+r.generated_by:""),240);d.y=y0+82;
  var tw=d.R-d.M,dense=cols.length>8,fixed=dense?{money:50,date:48,num:36,int:34,pct:34,datetime:70}:{money:62,date:56,num:44,int:44,pct:40,datetime:84},fx=0,nt=0;cols.forEach(function(c){if(fixed[c.t])fx+=fixed[c.t];else nt++});
  var tx=nt?Math.max(dense?40:60,(tw-fx)/nt):0,sum=fx+tx*nt,k=sum>tw?tw/sum:1,ws=cols.map(function(c){return(fixed[c.t]||tx)*k}),xs=[],x=d.M;ws.forEach(function(w){xs.push(x);x+=w});
  var FS=dense?6.5:7.5;
  function head(){var hl=cols.map(function(c,i){return wrap(c.l,true,FS,ws[i]-4)}),hn=Math.max.apply(null,hl.map(function(l){return l.length}).concat([1]));d.rect(d.M,d.y-10,tw,7+hn*9,BLK);cols.forEach(function(c,i){var rt=!!fixed[c.t]&&c.t!=="date"&&c.t!=="datetime";hl[i].forEach(function(l,j){if(rt)d.text(xs[i]+ws[i]-3,d.y+2+j*9,l,FS,true,"r",YEL);else d.text(xs[i]+3,d.y+2+j*9,l,FS,true,null,YEL)})});d.y+=9+hn*9}
  function row(o,bold,shade){var cells=cols.map(function(c,i){var rt=!!fixed[c.t]&&c.t!=="date"&&c.t!=="datetime";return{rt:rt,lines:wrap(fmtc(c,o[c.k]),bold,FS,ws[i]-6)}}),n=Math.max.apply(null,cells.map(function(c){return c.lines.length}).concat([1])),h=n*10+4;
    var b4=d.y;d.need(h+4);if(d.y<b4)head();if(shade)d.rect(d.M,d.y-9,tw,h,[.94,.94,.94]);
    cells.forEach(function(c,i){c.lines.forEach(function(l,j){if(c.rt)d.text(xs[i]+ws[i]-3,d.y+j*10,l,FS,bold,"r");else d.text(xs[i]+3,d.y+j*10,l,FS,bold)})});d.y+=h;d.rule(d.y-8,[.88,.88,.88])}
  if(!cols.length||!rows.length){d.text(d.M,d.y,"No records were found for this report and period.",10,false,null,[.3,.3,.3]);d.y+=18}
  else{head();rows.forEach(function(o){row(o,false,false)});var tt=r.totals||{};if(Object.keys(tt).length){d.y+=2;row(Object.assign({},tt,cols.length&&tt[cols[0].k]==null?(function(){var z={};z[cols[0].k]="Total";return z})():{}),true,true)}}
  var nts=(r.notes||[]).slice();nts.push("All amounts are in-game money recorded by the garage. Nothing here comes from a bank or from GTA World.");
  d.need(40);d.y+=10;d.rule(d.y);d.y+=14;nts.forEach(function(t){wrap(t,false,8.5,d.R-d.M).forEach(function(l){d.need(12);d.text(d.M,d.y,l,8.5,false,null,[.4,.4,.4]);d.y+=11});d.y+=2});
  return d.build()}

function download(blob,name){var a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1500)}
window.AGRPT={finreport:finreport,inspection:inspection,quotation:quotation,invoice:invoice,history:history,download:download,CATN:CATN,CATO:CATO,TYPEN:TYPEN,OVR:OVR,SEV:SEV,money:money,dt:dt,dtt:dtt,hrs:hrs,jpeg:jpeg};

})();
