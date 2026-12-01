/* ==========================================================
   Plan modulable : affichage + éditeur (formes déplaçables).
   Forme : {id, kind:'space'|'decor'|'label', name, x, y, w, h, ...}
   Le plan mesure 1000 unités de large ; sa hauteur est réglable.
   ========================================================== */
(function(){
'use strict';
const {esc,trunc,uid,clone,toast,ask}=BIB;
const W=1000;

/* ---------- affichage ---------- */
function view({plan,state,label}){
 const H=plan.height;
 let g=`<svg viewBox="0 0 ${W} ${H}" class="plan" role="img" aria-label="${esc(label||'Plan des espaces')}">`;
 for(const s of plan.shapes){
  if(s.kind==='label'){g+=`<text x="${s.x}" y="${s.y+14}" class="fl">${esc(s.name.toUpperCase())}</text>`;continue}
  if(s.kind==='decor'){g+=`<g class="decor"><rect x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="6"/><text x="${s.x+s.w/2}" y="${s.y+s.h/2+4}" text-anchor="middle">${esc(s.name)}</text></g>`;continue}
  const st=state(s)||{cls:'free',l1:'Libre'};
  const small=s.h<64,maxc=Math.max(8,Math.floor(s.w/7.4));
  g+=`<g class="sp ${st.cls}" data-act="plan" data-s="${s.id}"${st.id?` data-id="${st.id}"`:''}><title>${esc(s.name)}${s.cap?` · ${s.cap} places`:''}</title>
  <rect class="b" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="8"/>
  <text x="${s.x+12}" y="${s.y+(small?20:25)}" class="n">${esc(trunc(s.name,Math.floor(s.w/9)))}</text>
  ${small?'':`<text x="${s.x+12}" y="${s.y+41}" class="j">${esc(trunc(st.sub||'',maxc))}</text>`}
  <text x="${s.x+12}" y="${s.y+s.h-10}" class="l1">${esc(trunc(st.l1||'',maxc))}</text>
  ${st.badge&&s.w>110?`<rect x="${s.x+s.w-44}" y="${s.y+10}" width="34" height="16" rx="4" fill="#FFD000"/><text x="${s.x+s.w-27}" y="${s.y+22}" text-anchor="middle" style="font-size:10px;font-weight:700;fill:#1d2025">${esc(st.badge)}</text>`:''}</g>`;
 }
 return g+'</svg>';
}

/* ---------- éditeur ---------- */
/* opts : {plan, title, fields(shape)->html, newSpace()->objet, canDelete(shape)->Promise<bool>, defaults()->plan, onSave(plan), onClose()} */
function editor(root,opts){
 const getPlan=typeof opts.plan==='function'?opts.plan:(p=>()=>p)(opts.plan);
 let P=clone(getPlan()),sel=P.shapes[0]?P.shapes[0].id:null,dirty=false,snap=true,drag=null;
 const S=()=>P.shapes.find(x=>x.id===sel);
 const SN=v=>snap?Math.round(v/10)*10:Math.round(v);
 function shapeSVG(s){
  const on=s.id===sel,cls=`shape ${s.kind}${on?' sel':''}`;
  let inner;
  if(s.kind==='label')inner=`<rect class="b" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}"/><text x="${s.x+4}" y="${s.y+15}" style="font-size:12px;font-weight:600;fill:#9a9fa7;letter-spacing:1px">${esc(s.name.toUpperCase())}</text>`;
  else if(s.kind==='decor')inner=`<rect class="b" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="6"/><text x="${s.x+s.w/2}" y="${s.y+s.h/2+4}" text-anchor="middle" style="fill:#9a9fa7;font-size:12px">${esc(s.name)}</text>`;
  else inner=`<rect class="b" x="${s.x}" y="${s.y}" width="${s.w}" height="${s.h}" rx="8"/><text x="${s.x+12}" y="${s.y+24}" style="font-weight:600">${esc(s.w<110&&s.prefix?s.prefix:trunc(s.name,Math.floor(s.w/9)))}</text><text x="${s.x+12}" y="${s.y+41}" class="j">${s.cap||0} places</text>`;
  return `<g class="${cls}" data-sid="${s.id}">${inner}${on?`<rect class="hdl" data-h="1" x="${s.x+s.w-9}" y="${s.y+s.h-9}" width="14" height="14" rx="3"/>`:''}</g>`;
 }
 function canvas(){
  return `<svg id="edSvg" viewBox="0 0 ${W} ${P.height}" aria-label="Éditeur de plan"><defs><pattern id="edgrid" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 0H0V20" fill="none" stroke="#f0efe9" stroke-width="1"/></pattern></defs><rect class="gridbg" x="0" y="0" width="${W}" height="${P.height}"/>${P.shapes.map(shapeSVG).join('')}</svg>`;
 }
 function panel(){
  const s=S();
  const list=P.shapes.map(x=>`<button data-pick="${x.id}" class="${x.id===sel?'on':''}">${esc(x.name||'(sans nom)')}<span class="k">${x.kind==='space'?(x.cap||0)+' pl.':x.kind==='decor'?'zone':'texte'}</span></button>`).join('');
  let props='<p class="muted">Sélectionnez une forme sur le plan ou dans la liste.</p>';
  if(s){
   props=`<h3 style="margin-top:4px">${s.kind==='space'?'Espace réservable':s.kind==='decor'?'Zone (non réservable)':'Texte'}</h3>
   <div class="fg"><label for="ed_name">${s.kind==='label'?'Texte':'Nom'}</label><input id="ed_name" data-f="name" value="${esc(s.name)}"></div>
   ${s.kind==='space'?opts.fields(s):''}
   <div class="fg2"><div class="fg"><label>Largeur</label><input type="number" data-f="w" data-n value="${s.w}" min="30" step="10"></div><div class="fg"><label>Hauteur</label><input type="number" data-f="h" data-n value="${s.h}" min="20" step="10"></div></div>
   <div class="row" style="margin-top:12px"><button class="btn sm" data-ed="up" title="Monter dans la liste (ordre d'affichage)">↑</button><button class="btn sm" data-ed="down" title="Descendre dans la liste">↓</button><button class="btn sm" data-ed="dup">Dupliquer</button><button class="btn sm ghost red" data-ed="del">Supprimer</button></div>
   <p class="hint">Déplacez la forme à la souris ou au doigt, agrandissez-la avec la poignée jaune. Flèches du clavier : déplacement fin.</p>`;
  }
  return `<div class="card"><h3>Formes du plan</h3><div class="ed-list">${list}</div><p class="hint">L'ordre de la liste est celui de la frise et des tableaux.</p></div><div class="card" id="edProps">${props}</div>`;
 }
 function render(){
  root.innerHTML=`<div class="ed-tools">
   <button class="btn sm" data-ed="addSpace">+ Espace réservable</button><button class="btn sm" data-ed="addDecor">+ Zone</button><button class="btn sm" data-ed="addLabel">+ Texte</button>
   <span class="sp1"></span>
   <label class="chk" style="margin:0"><input type="checkbox" id="edSnap" ${snap?'checked':''}> Aimanter</label>
   <label class="muted" for="edH" style="font-size:13px">Hauteur du plan</label><input type="number" id="edH" class="min" value="${P.height}" min="120" max="3000" step="10" style="width:80px">
  </div>
  <div class="ed"><div><div class="ed-canvas">${canvas()}</div>
   <div class="row" style="margin-top:12px"><button class="btn pri" data-ed="save" ${dirty?'':'disabled'}>Enregistrer le plan</button><button class="btn" data-ed="revert" ${dirty?'':'disabled'}>Annuler les modifications</button><span class="sp1"></span><button class="btn sm ghost" data-ed="defaults">Revenir au plan d'origine</button></div>
   ${dirty?'<p class="hint" style="color:#b45309">Modifications non enregistrées.</p>':''}</div>
   <div id="edSide">${panel()}</div></div>`;
 }
 function redrawCanvas(){const c=root.querySelector('.ed-canvas');if(c)c.innerHTML=canvas()}
 function touch(){if(!dirty){dirty=true;render()}else{redrawCanvas();refreshSide()}}
 function refreshSide(){const side=root.querySelector('#edSide');if(side)side.innerHTML=panel()}
 function pt(e){const svg=root.querySelector('#edSvg');const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse())}
 function clampS(s){s.w=Math.max(30,Math.min(W,s.w));s.h=Math.max(20,Math.min(P.height,s.h));s.x=Math.max(0,Math.min(W-s.w,s.x));s.y=Math.max(0,Math.min(P.height-s.h,s.y))}
 function freeSpot(w,h){for(let y=10;y<=P.height-h;y+=20)for(let x=10;x<=W-w;x+=20){if(!P.shapes.some(o=>x<o.x+o.w&&o.x<x+w&&y<o.y+o.h&&o.y<y+h))return {x,y}}return {x:20,y:20}}
 function add(kind){
  const base=kind==='space'?Object.assign({name:'Nouvel espace',w:180,h:80},opts.newSpace()):kind==='decor'?{name:'Zone',w:160,h:70}:{name:'Texte',w:160,h:22};
  const pos=freeSpot(base.w,base.h);
  const s=Object.assign({id:(kind==='space'?'E':kind==='decor'?'Z':'T')+uid(),kind},base,pos);
  P.shapes.push(s);sel=s.id;dirty=true;render();
  const n=root.querySelector('#ed_name');if(n){n.focus();n.select()}
 }
 root.addEventListener('pointerdown',e=>{
  const svg=e.target.closest('#edSvg');if(!svg)return;
  const g=e.target.closest('[data-sid]');
  if(!g){if(sel){sel=null;redrawCanvas();refreshSide()}return}
  const id=g.dataset.sid;if(id!==sel){sel=id;redrawCanvas();refreshSide()}
  const s=S(),p=pt(e);
  drag={mode:e.target.dataset.h?'size':'move',dx:p.x-s.x,dy:p.y-s.y,ox:s.x,oy:s.y,ow:s.w,oh:s.h,px:p.x,py:p.y,moved:false};
  svg.setPointerCapture(e.pointerId);e.preventDefault();
 });
 root.addEventListener('pointermove',e=>{
  if(!drag)return;const s=S();if(!s)return;const p=pt(e);
  if(Math.abs(p.x-drag.px)+Math.abs(p.y-drag.py)>2)drag.moved=true;if(!drag.moved)return;
  if(drag.mode==='move'){s.x=SN(p.x-drag.dx);s.y=SN(p.y-drag.dy)}else{s.w=SN(drag.ow+(p.x-drag.px));s.h=SN(drag.oh+(p.y-drag.py))}
  clampS(s);redrawCanvas();
 });
 const end=()=>{if(!drag)return;const m=drag.moved;drag=null;if(m)touch()};
 root.addEventListener('pointerup',end);root.addEventListener('pointercancel',end);
 root.addEventListener('keydown',e=>{
  if(!sel||!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)||/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))return;
  const s=S(),d=e.shiftKey?1:10;if(e.key==='ArrowLeft')s.x-=d;if(e.key==='ArrowRight')s.x+=d;if(e.key==='ArrowUp')s.y-=d;if(e.key==='ArrowDown')s.y+=d;clampS(s);e.preventDefault();touch();
 });
 root.tabIndex=0;
 root.addEventListener('input',e=>{
  const el=e.target;if(!el.dataset.f||!S())return;const s=S();
  if(el.type==='checkbox')s[el.dataset.f]=el.checked;else if(el.dataset.n!==undefined){if(el.value==='')return;s[el.dataset.f]=Math.max(0,+el.value)}else s[el.dataset.f]=el.value;
  if(el.dataset.f==='w'||el.dataset.f==='h')clampS(s);
  if(!dirty){dirty=true;const id=el.id||null;render();if(id){const n=root.querySelector('#'+id);if(n){n.focus();try{n.setSelectionRange(n.value.length,n.value.length)}catch(_){}}}}
  else{redrawCanvas();root.querySelectorAll('.ed-list button').forEach(b=>{if(b.dataset.pick===sel)b.firstChild.textContent=s.name||'(sans nom)'})}
 });
 root.addEventListener('change',e=>{
  const el=e.target;
  if(el.id==='edSnap'){snap=el.checked;return}
  if(el.id==='edH'){P.height=Math.max(120,Math.min(3000,Math.round(+el.value/10)*10||P.height));P.shapes.forEach(clampS);dirty=true;render();return}
  if(el.dataset.f&&el.tagName==='SELECT'||el.dataset.re!==undefined){refreshSide()}
 });
 root.addEventListener('click',async e=>{
  const pk=e.target.closest('[data-pick]');if(pk){sel=pk.dataset.pick;redrawCanvas();refreshSide();return}
  const b=e.target.closest('[data-ed]');if(!b)return;const a=b.dataset.ed,s=S(),i=P.shapes.indexOf(s);
  if(a==='addSpace')add('space');
  if(a==='addDecor')add('decor');
  if(a==='addLabel')add('label');
  if(a==='dup'&&s){const c=Object.assign(clone(s),{id:s.id[0]+uid(),name:s.name+' (copie)'});const pos=freeSpot(c.w,c.h);Object.assign(c,pos);P.shapes.splice(i+1,0,c);sel=c.id;dirty=true;render()}
  if(a==='up'&&s&&i>0){P.shapes.splice(i,1);P.shapes.splice(i-1,0,s);dirty=true;render()}
  if(a==='down'&&s&&i<P.shapes.length-1){P.shapes.splice(i,1);P.shapes.splice(i+1,0,s);dirty=true;render()}
  if(a==='del'&&s){if(await opts.canDelete(s)){P.shapes.splice(i,1);sel=null;dirty=true;render()}}
  if(a==='save'){const errs=opts.validate?opts.validate(P):[];if(errs.length){toast(errs[0],true);return}opts.onSave(clone(P));dirty=false;render();toast('Plan enregistré')}
  if(a==='revert'){if(await ask('Annuler les modifications ?','Le plan revient à sa dernière version enregistrée.',{ok:'Annuler les modifications',cancel:'Continuer à modifier'})){P=clone(getPlan());dirty=false;sel=null;render()}}
  if(a==='defaults'){if(await ask("Revenir au plan d'origine ?","Les formes seront remplacées par le plan fourni avec l'outil. Les réservations existantes sur des espaces supprimés resteront dans l'historique.",{ok:'Revenir au plan d\'origine',danger:true})){P=clone(opts.defaults());dirty=true;sel=null;render()}}
 });
 render();
 return {isDirty:()=>dirty};
}

BIB.Plan={view,editor,W};
})();
