/* Atomic Garage staff portal: downloadable Employee ID cards (PNG, PDF, print-friendly).
   The card is drawn on a canvas from the employee's own record (name, employee ID, rank, department, start date, photograph),
   so nothing is hard-coded and no external file is needed. Used by Employee ID, My Profile and personnel records. */
(function(){"use strict";
var X=window.AGX;if(!X)return;
var REG={};                                  /* uid -> card data, filled when the buttons are drawn */
var W=1011,H=638;                            /* credit-card size (85.6 x 54 mm) at 300 dpi */
function s(v){return v==null?"":String(v)}
function fdate(k){if(!k)return"Not recorded";var d=new Date(String(k).length<=10?k+"T12:00:00Z":k);return isNaN(d)?"Not recorded":d.toLocaleDateString("en-GB",{day:"numeric",month:"long",year:"numeric",timeZone:"UTC"})}
function slug(t){return s(t).toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"employee"}
function fontsReady(){try{if(document.fonts&&document.fonts.load){return Promise.race([Promise.all([document.fonts.load('800 40px "Big Shoulders Display"'),document.fonts.load('600 24px Archivo')]),new Promise(function(r){setTimeout(r,800)})]).catch(function(){})}}catch(e){}return Promise.resolve()}
function loadPhoto(url){if(!url)return Promise.resolve(null);
  return fetch(url,{mode:"cors"}).then(function(r){if(!r.ok)throw 0;return r.blob()}).then(function(b){return new Promise(function(res){var u=URL.createObjectURL(b),i=new Image();i.onload=function(){res({img:i,u:u})};i.onerror=function(){URL.revokeObjectURL(u);res(null)};i.src=u})}).catch(function(){return null})}
function rr(c,x,y,w,h,r){c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
function fit(c,t,max,font,size,min){var z=size;do{c.font=font.replace("{s}",z);if(c.measureText(t).width<=max||z<=min)break;z-=2}while(z>min);return z}
function logo(c,cx,cy,r,col){c.save();c.strokeStyle=col;c.fillStyle=col;c.lineWidth=r*.11;for(var i=0;i<3;i++){c.save();c.translate(cx,cy);c.rotate(i*Math.PI/3);c.beginPath();c.ellipse(0,0,r,r*.4,0,0,Math.PI*2);c.stroke();c.restore()}c.beginPath();c.arc(cx,cy,r*.17,0,Math.PI*2);c.fill();c.restore()}
function draw(d){return Promise.all([fontsReady(),loadPhoto(d.photoUrl)]).then(function(a){var ph=a[1],cv=document.createElement("canvas");cv.width=W;cv.height=H;var c=cv.getContext("2d"),Y="#ffc400",K="#0d0d0c",ink="#f4f1e8",DISP='"Big Shoulders Display","Archivo","Arial Narrow",Arial,sans-serif',BODY='Archivo,Arial,Helvetica,sans-serif';
  /* card body */
  rr(c,0,0,W,H,34);c.fillStyle=K;c.fill();c.save();rr(c,0,0,W,H,34);c.clip();
  c.fillStyle=Y;c.fillRect(0,0,W,132);                                   /* yellow header band */
  c.fillStyle="rgba(255,196,0,.07)";for(var i=-2;i<12;i++){c.beginPath();c.moveTo(i*110,H);c.lineTo(i*110+60,H);c.lineTo(i*110+420,132);c.lineTo(i*110+360,132);c.closePath();c.fill()}
  c.fillStyle=Y;c.fillRect(0,H-26,W,26);                                  /* footer band */
  c.restore();
  logo(c,86,66,44,K);c.fillStyle=K;c.textBaseline="alphabetic";c.font='800 50px '+DISP;c.fillText("ATOMIC GARAGE",150,82);
  c.font='700 24px '+BODY;c.textAlign="right";c.fillText("EMPLOYEE ID",W-48,80);c.textAlign="left";
  /* photograph */
  var px=52,py=176,pw=262,ph_=330;rr(c,px,py,pw,ph_,22);c.fillStyle="#1d1d1b";c.fill();
  c.save();rr(c,px,py,pw,ph_,22);c.clip();
  if(ph){var iw=ph.img.naturalWidth,ih=ph.img.naturalHeight,sc=Math.max(pw/iw,ph_/ih),dw=iw*sc,dh=ih*sc;c.drawImage(ph.img,px+(pw-dw)/2,py+(ph_-dh)/2,dw,dh);URL.revokeObjectURL(ph.u)}
  else{c.fillStyle="#2b2b28";c.fillRect(px,py,pw,ph_);c.fillStyle=Y;c.font='800 120px '+DISP;c.textAlign="center";c.fillText(s(d.name).split(/\s+/).map(function(w){return w.charAt(0)}).slice(0,2).join("").toUpperCase()||"?",px+pw/2,py+ph_/2+42);c.textAlign="left"}
  c.restore();rr(c,px,py,pw,ph_,22);c.lineWidth=5;c.strokeStyle=Y;c.stroke();
  /* identity */
  var x0=352,mw=W-x0-48;c.fillStyle=ink;var z=fit(c,s(d.name).toUpperCase(),mw,'800 {s}px '+DISP,84,40);c.font='800 '+z+'px '+DISP;c.fillText(s(d.name).toUpperCase(),x0,226);
  c.fillStyle=Y;var z2=fit(c,s(d.rank).toUpperCase(),mw,'700 {s}px '+BODY,34,20);c.font='700 '+z2+'px '+BODY;c.fillText(s(d.rank).toUpperCase()||"RANK NOT SET",x0,276);
  c.fillStyle=Y;c.fillRect(x0,300,120,6);
  var rows=[["EMPLOYEE ID",s(d.number)||"Not issued"],["DEPARTMENT",s(d.dept)||"Not set"],["EMPLOYMENT START DATE",fdate(d.start)]],y=352;
  rows.forEach(function(r){c.fillStyle="#b5b2a6";c.font='600 20px '+BODY;c.fillText(r[0],x0,y);c.fillStyle=ink;var zz=fit(c,r[1],mw,'700 {s}px '+BODY,36,22);c.font='700 '+zz+'px '+BODY;c.fillText(r[1],x0,y+40);y+=88});
  c.fillStyle=K;c.font='700 17px '+BODY;c.fillText("PROPERTY OF ATOMIC GARAGE",52,H-8);c.textAlign="right";c.fillText(s(d.number),W-48,H-8);c.textAlign="left";
  return cv})}
function blobOf(cv,type,q){return new Promise(function(res){cv.toBlob(function(b){res(b)},type,q)})}
function save(blob,name){var a=document.createElement("a"),u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();setTimeout(function(){a.remove();URL.revokeObjectURL(u)},1500)}
function enc(t){var b=new Uint8Array(t.length);for(var i=0;i<t.length;i++)b[i]=t.charCodeAt(i)&255;return b}
function cat(parts){var n=0,i;parts.forEach(function(p){n+=p.length});var o=new Uint8Array(n),k=0;parts.forEach(function(p){o.set(p,k);k+=p.length});return o}
/* one-page A4 PDF: the card at its real size (85.6 x 54 mm) with a cut guide; the card is embedded as a JPEG */
function pdfOf(cv,title){return blobOf(cv,"image/jpeg",.95).then(function(jb){return jb.arrayBuffer()}).then(function(ab){var jpg=new Uint8Array(ab),mm=72/25.4,pw=595.28,ph=841.89,cw=85.6*mm,chh=54*mm,x=(pw-cw)/2,y=ph-30*mm-chh;
  var content="q 0.6 w [3 3] 0 d 0.5 G "+(x-6).toFixed(2)+" "+(y-6).toFixed(2)+" "+(cw+12).toFixed(2)+" "+(chh+12).toFixed(2)+" re S Q\nq "+cw.toFixed(2)+" 0 0 "+chh.toFixed(2)+" "+x.toFixed(2)+" "+y.toFixed(2)+" cm /Im0 Do Q\nBT /F1 9 Tf 0.35 g "+(x-6).toFixed(2)+" "+(y-24).toFixed(2)+" Td (Print at 100% scale (no fit to page). Cut along the dotted guide.) Tj ET\n";
  var parts=[],offs=[],len=0;function put(u){parts.push(u);len+=u.length}function obj(n,body){offs[n]=len;put(enc(n+" 0 obj\n"));body.forEach(put);put(enc("\nendobj\n"))}
  put(enc("%PDF-1.4\n%\xE2\xE3\xCF\xD3\n"));
  obj(1,[enc("<< /Type /Catalog /Pages 2 0 R >>")]);obj(2,[enc("<< /Type /Pages /Kids [3 0 R] /Count 1 >>")]);
  obj(3,[enc("<< /Type /Page /Parent 2 0 R /MediaBox [0 0 "+pw+" "+ph+"] /Resources << /XObject << /Im0 5 0 R >> /Font << /F1 6 0 R >> >> /Contents 4 0 R >>")]);
  obj(4,[enc("<< /Length "+content.length+" >>\nstream\n"+content+"endstream")]);
  obj(5,[enc("<< /Type /XObject /Subtype /Image /Width "+W+" /Height "+H+" /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length "+jpg.length+" >>\nstream\n"),jpg,enc("\nendstream")]);
  obj(6,[enc("<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>")]);
  var xr=len;put(enc("xref\n0 7\n0000000000 65535 f \n"));for(var n=1;n<=6;n++)put(enc(("0000000000"+offs[n]).slice(-10)+" 00000 n \n"));
  put(enc("trailer\n<< /Size 7 /Root 1 0 R /Info << /Title ("+s(title).replace(/[()\\]/g,"")+") /Producer (Atomic Garage staff portal) >> >>\nstartxref\n"+xr+"\n%%EOF"));
  return new Blob([cat(parts)],{type:"application/pdf"})})}
function printCard(cv,title){var u=cv.toDataURL("image/png"),f=document.createElement("iframe");f.setAttribute("aria-hidden","true");f.style.cssText="position:fixed;right:0;bottom:0;width:0;height:0;border:0";document.body.appendChild(f);
  var d=f.contentDocument;d.open();d.write('<!doctype html><title>'+title.replace(/[<&]/g,"")+'</title><style>@page{size:A4;margin:12mm}html,body{margin:0}body{display:flex;flex-direction:column;align-items:center;padding-top:18mm;font:11px Arial,sans-serif;color:#555}img{width:85.6mm;height:54mm;outline:1px dotted #888;outline-offset:2mm;-webkit-print-color-adjust:exact;print-color-adjust:exact}p{margin-top:8mm}</style><img src="'+u+'" alt="Employee ID card"><p>Print at 100% scale. Cut along the dotted guide.</p>');d.close();
  var img=d.querySelector("img"),go=function(){setTimeout(function(){try{f.contentWindow.focus();f.contentWindow.print()}catch(e){}setTimeout(function(){f.remove()},60000)},150)};if(img.complete)go();else img.onload=go}
function run(uid,kind,btn){var d=REG[uid];if(!d)return;var msgEl=document.querySelector('[data-idc-msg="'+uid+'"]');function say(t,bad){if(msgEl){msgEl.textContent=t;msgEl.className="note"+(bad?" bad":"")}else if(X.say)X.say(t)}
  if(btn)btn.disabled=true;say("Preparing the card…");
  draw(d).then(function(cv){var base="Atomic-Garage-Employee-ID-"+slug(d.number||d.name);
    if(kind==="png")return blobOf(cv,"image/png").then(function(b){save(b,base+".png");say("PNG downloaded.")});
    if(kind==="pdf")return pdfOf(cv,"Atomic Garage Employee ID - "+s(d.name)).then(function(b){save(b,base+".pdf");say("PDF downloaded. Print it at 100% scale.")});
    printCard(cv,"Atomic Garage Employee ID");say("Print dialog opened.")}).catch(function(){say("The card could not be prepared. Try again.",true)}).then(function(){if(btn)btn.disabled=false})}
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-idc]");if(!b)return;e.preventDefault();run(b.getAttribute("data-uid"),b.getAttribute("data-idc"),b)});
/* d: {uid, name, number, rank, dept, start, photoUrl|photoPath}. Returns the button group; photo is resolved when a button is pressed. */
function buttons(d){var uid=s(d.uid||"me");REG[uid]=d;
  return'<div class="idc-btns" role="group" aria-label="Download Employee ID card"><button type="button" class="alt sm" data-idc="png" data-uid="'+uid+'">Download PNG</button><button type="button" class="alt sm" data-idc="pdf" data-uid="'+uid+'">Download PDF</button><button type="button" class="alt sm" data-idc="print" data-uid="'+uid+'">Print card</button></div><p class="note idc-msg" data-idc-msg="'+uid+'" role="status" aria-live="polite"></p>'}
function ensurePhoto(d){if(d.photoUrl||!d.photoPath||!X.signedAvatar)return Promise.resolve(d);return X.signedAvatar(d.photoPath).then(function(u){d.photoUrl=u;return d}).catch(function(){return d})}
var _draw=draw;draw=function(d){return ensurePhoto(d).then(function(){return _draw(d)})};
window.AGIDC={buttons:buttons,draw:function(d){return draw(d)},pdf:pdfOf};
})();
