/* Atomic Garage staff portal: shared scheduling UI (Calendar page + Operations > Bookings).
   Uses the portal's theme variables so the black-and-yellow look is inherited. */
:root{--sc-blue:#4da3ff;--sc-iv:#1565c0;--sc-slot:30px}

/* ---------- calendar page layout ---------- */
.sc-wrap{display:grid;gap:16px;grid-template-columns:minmax(0,1fr)}
@media(min-width:1500px){.sc-wrap{grid-template-columns:minmax(0,1fr) 340px;align-items:start}.sc-side{position:sticky;top:84px;max-height:calc(100vh - 100px);overflow:auto}}
.sc-main{padding:18px}
.sc-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:10px 0}
.sc-bar .sc-title{flex:1 1 180px;text-align:center;font:700 18px Archivo,sans-serif;min-width:150px}
.sc-bar select{width:auto;min-width:150px;max-width:100%}
.sc-seg{display:inline-flex;gap:0;max-width:100%}.sc-seg button{flex:1 1 auto;padding-left:12px;padding-right:12px}.sc-seg button{border-radius:0}.sc-seg button+button{margin-left:-1px}
.sc-tz{font-size:12px;color:var(--mute)}
.sc-check{display:inline-flex;gap:6px;align-items:center;font-size:13px;color:var(--mute)}.sc-check input{width:auto}
.sc-legend{display:flex;gap:6px 14px;flex-wrap:wrap;font-size:12px;color:var(--mute);margin:6px 0 10px}
.sc-legend i{display:inline-block;width:12px;height:12px;border-radius:3px;margin-right:5px;vertical-align:-2px;border:2px solid var(--line)}
.sc-legend .l-pending{border-color:var(--acc);background:rgba(255,196,0,.25)}
.sc-legend .l-proposed{border:2px dashed var(--sc-blue);background:rgba(77,163,255,.2)}
.sc-legend .l-approved{border-color:var(--ok);background:rgba(91,224,122,.25)}
.sc-legend .l-progress{border-color:var(--ok);background:var(--ok)}
.sc-legend .l-done{border-color:var(--mute);background:var(--panel2);opacity:.7}
.sc-legend .l-cancel{border-color:var(--bad);background:transparent}
.sc-legend .l-iv{border-color:var(--sc-iv);background:rgba(21,101,192,.5)}
.sc-banner{margin:8px 0;padding:10px 12px;border:1px solid var(--warn,#ffb020);border-left-width:4px;border-radius:6px;background:var(--glow);font-size:14px}
.sc-banner.bad{border-color:var(--bad)}
.sc-empty{padding:26px 16px;text-align:center;color:var(--mute);border:1px dashed var(--line);border-radius:8px;margin:10px 0}
.sc-empty b{display:block;color:var(--ink);margin-bottom:4px}

/* ---------- time grid (day + week) ---------- */
.sc-grid{border:1px solid var(--line);border-radius:8px;background:var(--panel)}
.sc-scroll{max-height:min(72vh,780px);overflow:auto;overscroll-behavior:contain;position:relative}
.sc-head,.sc-body{display:grid;grid-template-columns:52px repeat(var(--cols),minmax(0,1fr))}
.sc-head{position:sticky;top:0;z-index:5;background:var(--panel2);border-bottom:1px solid var(--line)}
.sc-corner{border-right:1px solid var(--line)}
.sc-dh{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;padding:8px 4px;border-right:1px solid var(--line);font-size:13px;line-height:1.25}
.sc-dh:last-child{border-right:0}.sc-dh b{display:block;font-size:16px}.sc-dh:hover{background:var(--glow)}
.sc-dh.today b{color:var(--acc)}.sc-dh small{display:block;color:var(--mute);font-size:11px}
.sc-dh:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}
.sc-gut{position:relative;border-right:1px solid var(--line);font-size:11px;color:var(--mute)}
.sc-gut span{position:absolute;right:6px;transform:translateY(-50%)}
.sc-col{position:relative;border-right:1px solid var(--line);
  background-image:repeating-linear-gradient(to bottom,var(--line) 0 1px,transparent 1px var(--hour-px));}
.sc-col:last-child{border-right:0}
.sc-col.drop{background-color:var(--glow)}
.sc-off{position:absolute;left:0;right:0;background:repeating-linear-gradient(135deg,rgba(128,128,128,.14) 0 6px,transparent 6px 12px);pointer-events:none;z-index:0}
.sc-offlbl{position:absolute;left:0;right:0;top:8px;text-align:center;font-size:11px;color:var(--mute);z-index:1;pointer-events:none}
.sc-now{position:absolute;left:0;right:0;height:0;border-top:2px solid var(--bad);z-index:3;pointer-events:none}
.sc-drop{position:absolute;left:2px;right:2px;height:2px;background:var(--acc);z-index:4;pointer-events:none}
.sc-drop b{position:absolute;right:0;top:-18px;background:var(--acc);color:var(--accink,#111);font:700 11px Archivo,sans-serif;padding:1px 6px;border-radius:3px}

/* ---------- events ---------- */
.sc-ev,.sc-card{box-sizing:border-box;border:1px solid var(--line);border-left-width:4px;background:var(--panel2);color:var(--ink);text-align:left;font:inherit;text-transform:none;letter-spacing:0}
.sc-ev{position:absolute;z-index:2;overflow:hidden;border-radius:6px;padding:2px 6px;font-size:12px;line-height:1.25;cursor:pointer}
.sc-ev:hover,.sc-card:hover{filter:none;transform:none;box-shadow:0 0 0 2px var(--acc)}
.sc-ev:focus-visible,.sc-card:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.sc-ev[draggable=true]{cursor:grab}.sc-ev.dragging{opacity:.4}
.sc-ev b{font-weight:700}.sc-ev small{display:block;color:var(--mute);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-ev .t{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.sc-ev .bd,.sc-card .bd{display:inline-block;margin-left:4px;padding:0 5px;border-radius:3px;font:700 9px Archivo,sans-serif;letter-spacing:.06em;text-transform:uppercase;background:var(--acc);color:var(--accink,#111);vertical-align:1px}
.s-pending{border-color:var(--acc);background:rgba(255,196,0,.14)}
.s-alternative_proposed{border-style:dashed;border-color:var(--sc-blue);background:rgba(77,163,255,.14)}
.s-alternative_accepted{border-color:var(--sc-blue);border-left-color:var(--acc);background:rgba(77,163,255,.24)}
.s-approved{border-color:var(--ok);background:rgba(91,224,122,.14)}
.s-in_progress{background:var(--ok);color:#06120a;border-color:var(--ok)}.s-in_progress small{color:#143a1e}
.s-completed{opacity:.62;border-color:var(--mute);background:var(--panel)}
.s-cancelled,.s-declined{opacity:.55;border-color:var(--bad);text-decoration:line-through;background:var(--panel)}
.s-reschedule{border-style:dashed;border-color:var(--acc);background:repeating-linear-gradient(135deg,rgba(255,196,0,.2) 0 6px,transparent 6px 12px)}
.s-iv{border-color:var(--sc-iv);background:rgba(21,101,192,.3)}
.s-iv.i-confirmed{border-color:#2e7d32}.s-iv.i-reschedule_requested{border-color:var(--warn,#ffb020)}.s-iv.i-completed,.s-iv.i-no_show,.s-iv.i-cancelled{opacity:.6}

/* ---------- month ---------- */
.sc-mg{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.sc-mw{text-align:center;font-size:12px;color:var(--mute);padding:2px}
.sc-md{all:unset;box-sizing:border-box;cursor:pointer;min-height:96px;padding:5px;border:1px solid var(--line);border-radius:8px;display:flex;flex-direction:column;gap:3px;overflow:hidden;background:var(--panel)}
.sc-md b{font-size:13px}.sc-md.out{opacity:.45}.sc-md.today b{color:var(--acc)}.sc-md.sel{border-color:var(--acc);box-shadow:0 0 0 1px var(--acc) inset}
.sc-md.off{background:repeating-linear-gradient(135deg,rgba(128,128,128,.14) 0 6px,transparent 6px 12px)}
.sc-md:focus-visible{outline:2px solid var(--acc)}.sc-md i{font-style:normal;font-size:11px;color:var(--mute)}
.sc-chip{font-size:11px;line-height:1.2;padding:2px 4px;border-radius:4px;border:1px solid var(--line);border-left-width:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sc-cnt{display:none}

/* ---------- cards / agenda / sidebar ---------- */
.sc-card{display:block;width:100%;padding:9px 11px;border-radius:8px;margin:6px 0;cursor:pointer}
.sc-card .ct{font-weight:700;font-variant-numeric:tabular-nums}.sc-card small{display:block;color:var(--mute);overflow-wrap:anywhere}
.sc-card.s-in_progress small{color:#143a1e}
.sc-agenda{display:none}.sc-ah{font:700 14px Archivo,sans-serif;margin:14px 0 2px;color:var(--acc)}
.sc-side .card{padding:16px}.sc-side h3{margin:0 0 6px}
.sc-need{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:6px}
.sc-need .n{padding:3px 9px;border:1px solid var(--bad);color:var(--bad);border-radius:99px;font-size:12px;font-weight:700}
.sc-need .n.w{border-color:var(--warn,#ffb020);color:var(--warn,#ffb020)}
.sc-dayh{display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap;margin-top:14px}

/* ---------- details drawer ---------- */
.sc-back{position:fixed;inset:0;z-index:58;background:rgba(0,0,0,.5)}
.sc-drawer{position:fixed;top:0;right:0;bottom:0;width:min(560px,100vw);z-index:59;background:var(--bg,#0b0b0b);border-left:4px solid var(--acc);overflow:auto;overscroll-behavior:contain;padding:0 18px calc(24px + env(safe-area-inset-bottom,0px))}
.sc-dh2{display:flex;justify-content:space-between;align-items:center;gap:10px;position:sticky;top:0;z-index:2;background:var(--bg,#0b0b0b);padding:14px 0;border-bottom:1px solid var(--line)}
.sc-dl{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px 16px;margin:12px 0}
.sc-dl dt{color:var(--acc);font:700 11px Archivo,sans-serif;letter-spacing:.12em;text-transform:uppercase}.sc-dl dd{margin:3px 0 0;overflow-wrap:anywhere}
.sc-sec{padding:12px 0;border-bottom:1px solid var(--line)}.sc-sec:last-child{border-bottom:0}
.sc-sec h3{margin:0 0 8px}
.sc-acts{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.sc-inline{display:flex;gap:8px;flex-wrap:wrap}.sc-inline select{flex:1 1 200px;width:auto}

/* ---------- confirmation modal ---------- */
.sc-mback{position:fixed;inset:0;z-index:80;background:rgba(0,0,0,.65);display:flex;align-items:center;justify-content:center;padding:14px}
.sc-modal{width:min(520px,100%);max-height:calc(100vh - 28px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-top:4px solid var(--acc);border-radius:10px;padding:18px}
.sc-modal h2{margin:0 0 10px;font-size:22px}
.sc-rows{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:8px 0;font-size:14px}.sc-rows dt{color:var(--mute)}.sc-rows dd{margin:0;overflow-wrap:anywhere}
.sc-rows .from{text-decoration:line-through;color:var(--mute)}
.sc-cf{margin:8px 0;padding:8px 10px;border-radius:6px;border:1px solid var(--warn,#ffb020);background:var(--glow);font-size:14px}
.sc-cf.hard{border-color:var(--bad)}.sc-cf b{display:block}
.sc-modal textarea{min-height:60px}.sc-modal .sc-acts{margin-top:12px;justify-content:flex-end}

/* ---------- compact week scheduler (booking details + calendar drawer) ---------- */
.sc-sch{margin-top:8px}
.sc-sch-info{display:grid;gap:4px;font-size:14px;margin-bottom:8px}.sc-sch-info b{color:var(--ink)}
.sc-sch-bar{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin:8px 0}
.sc-sch-bar .t{flex:1 1 120px;text-align:center;font-weight:700;font-size:14px}
.sc-sch-bar input[type=date],.sc-sch-bar select{width:auto;min-width:0;flex:0 1 auto}
.sc-sch-opts{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px;margin:6px 0}
.sc-sch-opts label{margin:0 0 3px}
.sc-sl{border:1px solid var(--line);border-radius:6px;overflow:auto;max-height:290px;background:var(--panel);overscroll-behavior:contain}
.sc-slg{display:grid;grid-template-columns:42px repeat(7,minmax(40px,1fr));min-width:340px}
.sc-slh{position:sticky;top:0;z-index:2;background:var(--panel2);font-size:11px;text-align:center;padding:4px 0;border-bottom:1px solid var(--line);line-height:1.2}
.sc-slh.today{color:var(--acc)}.sc-slh b{display:block;font-size:13px}
.sc-slt{font-size:10px;color:var(--mute);text-align:right;padding:0 4px 0 0;display:flex;align-items:center;justify-content:flex-end;height:20px}
.sc-c{all:unset;box-sizing:border-box;height:20px;border:1px solid var(--panel);border-radius:3px;cursor:pointer;font-size:10px;text-align:center;line-height:18px;color:var(--ink);background:rgba(91,224,122,.16)}
.sc-c:hover:not(:disabled){box-shadow:0 0 0 2px var(--acc) inset}.sc-c:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}
.sc-c.used{background:rgba(91,224,122,.34)}
.sc-c.full{background:rgba(255,176,32,.38)}
.sc-c.mech{background:repeating-linear-gradient(135deg,rgba(255,80,80,.45) 0 4px,rgba(255,80,80,.15) 4px 8px);cursor:not-allowed}
.sc-c.na{background:repeating-linear-gradient(135deg,rgba(128,128,128,.22) 0 4px,transparent 4px 8px);cursor:not-allowed;color:var(--mute)}
.sc-c.past{background:rgba(128,128,128,.12);cursor:not-allowed}
.sc-c.req{box-shadow:0 0 0 2px var(--acc) inset}.sc-c.cur{box-shadow:0 0 0 2px var(--ok) inset}.sc-c.prop{box-shadow:0 0 0 2px var(--sc-blue) inset}
.sc-c.pick{background:var(--acc);color:var(--accink,#111);font-weight:800}
.sc-sk{display:flex;gap:6px 12px;flex-wrap:wrap;font-size:11px;color:var(--mute);margin:6px 0}
.sc-sk i{display:inline-block;width:11px;height:11px;border-radius:2px;margin-right:4px;vertical-align:-2px;border:1px solid var(--line)}
.sc-pick{margin-top:8px;padding:10px 12px;border:1px solid var(--line);border-left:4px solid var(--acc);border-radius:6px;background:var(--panel2);font-size:14px}
.sc-pick ul{margin:6px 0;padding-left:18px}.sc-pick li.hard{color:var(--bad)}.sc-pick li.soft{color:var(--warn,#ffb020)}

/* Operations > Bookings: give the details panel more room */
.bk2{grid-template-columns:minmax(280px,380px) minmax(0,1fr)!important}

/* ---------- mobile ---------- */
@media(max-width:760px){
  .sc-seg{width:100%}.sc-seg button{min-width:0;padding-left:6px;padding-right:6px;font-size:12px;letter-spacing:.02em}.sc-bar>.alt.sm{flex:1 1 auto}.sc-main{padding:12px}.sc-bar .sc-title{order:-1;flex:1 1 100%}
  .sc-bar select{flex:1 1 100%}
  .sc-wkgrid{display:none}.sc-agenda{display:block}
  .sc-md{min-height:56px;padding:3px}.sc-md .sc-chip{display:none}.sc-md .sc-cnt{display:inline-block;align-self:flex-start;background:var(--acc);color:var(--accink,#111);font:700 11px Archivo,sans-serif;padding:0 6px;border-radius:99px}
  .sc-head,.sc-body{grid-template-columns:44px repeat(var(--cols),minmax(0,1fr))}
  .sc-drawer{width:100vw;border-left:0;border-top:4px solid var(--acc)}
  .sc-modal{padding:14px}.sc-modal .sc-acts button{flex:1 1 100%}
  .sc-acts button{flex:1 1 auto}
}
@media(prefers-reduced-motion:reduce){.sc-ev,.sc-card{transition:none}}

/* ================= v2: three-column Calendar, booking panel, top bar ================= */
.sc-page{display:block}
.sc-left{display:none}
.sc-center{min-width:0;display:block}
.sc-center>.card{margin-bottom:16px}
.sc-legend.v{display:grid;gap:6px;margin:0}
.sc-lc{padding:14px}
.sc-lt{margin:16px 0 6px;font:700 11px Archivo,sans-serif;letter-spacing:.12em;text-transform:uppercase;color:var(--acc)}
.sc-lc select{width:100%}
.sc-rad{display:grid;gap:6px}.sc-rad label{display:flex;gap:8px;align-items:center;margin:0;font-size:14px;cursor:pointer}.sc-rad input{width:auto;accent-color:var(--acc)}
.sc-cc{margin-top:8px}
.sc-hrs{display:grid;gap:4px;font-size:13px}.sc-hrs div{display:flex;justify-content:space-between;gap:8px}.sc-hrs span{color:var(--mute)}
.sc-mini .sc-mh{display:flex;justify-content:space-between;align-items:center;gap:6px;margin-bottom:6px;font-size:14px}
.sc-mg2{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}
.sc-mg2 span{font-size:10px;color:var(--mute);padding:2px 0}
.sc-mg2 button{all:unset;box-sizing:border-box;cursor:pointer;font-size:12px;line-height:26px;height:26px;border-radius:6px;text-align:center;color:var(--ink)}
.sc-mg2 button.out{color:var(--mute);opacity:.5}.sc-mg2 button.wk{background:var(--glow)}
.sc-mg2 button.today{box-shadow:0 0 0 1px var(--acc) inset}.sc-mg2 button.sel{background:var(--acc);color:var(--accink,#111);font-weight:800;opacity:1}
.sc-mg2 button:hover{background:var(--glow)}.sc-mg2 button:focus-visible{outline:2px solid var(--acc)}

/* upcoming table */
.sc-uh{display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px}.sc-uh h3{margin:0}
.sc-ut table{width:100%;border-collapse:collapse;font-size:14px}
.sc-ut th{text-align:left;font:700 11px Archivo,sans-serif;letter-spacing:.1em;text-transform:uppercase;color:var(--mute);padding:6px 10px}
.sc-ut td{padding:9px 10px;border-top:1px solid var(--line)}
.sc-ut tbody tr{cursor:pointer}.sc-ut tbody tr:hover{background:var(--glow)}.sc-ut tbody tr:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}
.sc-ucards{display:none}

/* booking panel + drawer */
.sc-tabs{display:flex;gap:0;margin:12px 0;border:1px solid var(--line);border-radius:8px;overflow:hidden}
.sc-tabs button{all:unset;box-sizing:border-box;flex:1;text-align:center;padding:9px 6px;cursor:pointer;font:700 13px Archivo,sans-serif;color:var(--mute)}
.sc-tabs button.on{background:var(--acc);color:var(--accink,#111)}.sc-tabs button:focus-visible{outline:2px solid var(--acc);outline-offset:-2px}
.sc-sum{margin:6px 0}
.sc-tl{list-style:none;margin:0;padding:0;display:grid;gap:10px}.sc-tl li{border-left:3px solid var(--acc);padding-left:10px}.sc-tl li.int{border-left-color:var(--mute)}
.sc-tl small{display:block;color:var(--mute)}.sc-tl span{display:block;overflow-wrap:anywhere}

/* scheduler: day chips + time buttons */
.sc-days{display:grid;grid-template-columns:repeat(7,1fr);gap:4px;margin:8px 0}
.sc-dc{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;padding:6px 0;border:1px solid var(--line);border-radius:8px;font-size:11px;color:var(--mute);position:relative;background:var(--panel)}
.sc-dc b{display:block;font-size:16px;color:var(--ink)}.sc-dc.off{opacity:.45}.sc-dc.today{border-color:var(--acc)}
.sc-dc.on{background:var(--acc);border-color:var(--acc);color:var(--accink,#111);opacity:1}.sc-dc.on b{color:var(--accink,#111)}
.sc-dc i{position:absolute;right:4px;top:4px;width:6px;height:6px;border-radius:50%;background:var(--acc)}.sc-dc.on i{background:var(--accink,#111)}
.sc-dc:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.sc-th{margin:12px 0 6px;font:700 13px Archivo,sans-serif}
.sc-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(66px,1fr));gap:6px;max-height:300px;overflow:auto;overscroll-behavior:contain;padding:2px}
.sc-tb{all:unset;box-sizing:border-box;cursor:pointer;text-align:center;padding:8px 2px;border:1px solid var(--line);border-radius:8px;font-size:13px;color:var(--ink);background:rgba(91,224,122,.1);position:relative}
.sc-tb sup{position:absolute;right:3px;top:1px;font-size:9px}
.sc-tb.used{background:rgba(91,224,122,.28)}.sc-tb.full{background:rgba(255,176,32,.3);border-color:var(--warn,#ffb020)}
.sc-tb.mech{background:repeating-linear-gradient(135deg,rgba(255,80,80,.4) 0 4px,rgba(255,80,80,.12) 4px 8px);cursor:not-allowed}
.sc-tb.na,.sc-tb.past{background:rgba(128,128,128,.1);color:var(--mute);cursor:not-allowed}.sc-tb.na{background:repeating-linear-gradient(135deg,rgba(128,128,128,.2) 0 4px,transparent 4px 8px)}
.sc-tb.req{box-shadow:0 0 0 2px var(--acc) inset}.sc-tb.cur{box-shadow:0 0 0 2px var(--ok) inset}.sc-tb.prop{box-shadow:0 0 0 2px var(--sc-blue) inset}
.sc-tb:hover:not(:disabled){box-shadow:0 0 0 2px var(--acc) inset}.sc-tb.pick{background:var(--acc);color:var(--accink,#111);font-weight:800;border-color:var(--acc)}
.sc-tb:focus-visible{outline:2px solid var(--acc);outline-offset:1px}
.sc-final{margin-top:12px}
.sc-final button{background:transparent;font-weight:700}
.sc-final .sc-ok{color:var(--ok);border:1px solid var(--ok)}.sc-final .sc-alt{color:var(--acc);border:1px solid var(--acc)}.sc-final .sc-no{color:var(--bad);border:1px solid var(--bad)}
.sc-final button:disabled{opacity:.4;cursor:not-allowed}
.sc-pick .alt.sm{float:right}

/* docked panel + three columns on wide screens */
@media(min-width:1300px){
  .sc-page{display:grid;grid-template-columns:230px minmax(0,1fr) 380px;gap:16px;align-items:start}
  .sc-left{display:block;position:sticky;top:84px;max-height:calc(100vh - 100px);overflow:auto}
  .sc-filters,.sc-legend-wrap{display:none}
  .sc-docked{position:sticky;top:84px;right:auto;bottom:auto;width:auto;max-height:calc(100vh - 100px);z-index:auto;border:1px solid var(--line);border-top:4px solid var(--acc);border-radius:10px;background:var(--panel);padding:0 16px 16px}
  .sc-docked .sc-dh2{background:var(--panel)}
  .sc-docked .sc-empty{border:0;margin-top:40px}
  .sc-scroll{max-height:min(68vh,720px)}
}
@media(max-width:760px){
  .sc-ut{display:none}.sc-ucards{display:block}
  .sc-times{grid-template-columns:repeat(auto-fill,minmax(60px,1fr))}
}

.sc-docked .bk-ref{font-size:20px}
.sc-dh2 .pill{vertical-align:middle}
@media(min-width:1560px){.sc-page{grid-template-columns:240px minmax(0,1fr) 430px}}
.sc-drawer .sc-times,.sc-docked .sc-times{display:grid;grid-template-columns:repeat(auto-fill,minmax(78px,1fr));gap:6px}

/* ===== Phase 0 refinements ===== */
.sc-center>p.note{background:var(--pa,var(--panel));border:1px solid var(--line);border-radius:10px;padding:12px 16px;margin:0 0 16px}
.sc-ut{overflow-x:auto}.sc-ut td:last-child,.sc-ut th:last-child{white-space:nowrap}
.sc-ut .pill{font-size:11px;padding:4px 9px;white-space:nowrap}
@media(min-width:1420px){.sc-page{grid-template-columns:230px minmax(0,1fr) 420px}}
@media(min-width:1700px){.sc-page{grid-template-columns:240px minmax(0,1fr) 480px}}
@media(min-width:1920px){.sc-page{grid-template-columns:250px minmax(0,1fr) 520px}}
.sc-drawer{width:min(620px,100vw)}
.sc-docked .sc-nav-row,.sc-docked .sc-wk{flex-wrap:wrap;gap:8px}
.sc-docked input[type=date]{min-width:0;width:100%}
.sc-sch-bar input[type=date]{flex:1 1 100%;width:100%}
.sc-sch-bar .t{flex:1 1 100px}
@media(min-width:1300px){.sc-drawer.sc-docked{width:auto}}
@media(min-width:761px) and (max-width:1699px){.sc-ut table{font-size:13px}.sc-ut td,.sc-ut th{padding:8px 6px}.sc-ut .pill{font-size:10px;padding:3px 7px;letter-spacing:.04em}}

/* Approved leave of absence layer */
.sc-leave{position:absolute;left:0;right:0;background:repeating-linear-gradient(135deg,rgba(138,143,152,.22) 0 8px,rgba(138,143,152,.08) 8px 16px);pointer-events:none;z-index:1}
.sc-leavelbl{position:absolute;left:4px;right:4px;top:4px;z-index:2;font-size:11px;font-weight:700;padding:3px 6px;border-radius:6px;background:rgba(40,44,52,.92);color:#fff;pointer-events:none;overflow:hidden;white-space:normal;line-height:1.25;max-height:52px}
.sc-lvh{display:block;font-size:10px;color:#a8b0bd}
.sc-lv{margin:2px 0 6px;font-size:13px;opacity:.9}
.sc-chip.sc-lvc{background:rgba(138,143,152,.25);color:inherit;border:1px dashed rgba(138,143,152,.8)}
