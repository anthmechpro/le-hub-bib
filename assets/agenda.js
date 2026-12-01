/* ==========================================================
   Frise des rendez-vous : affichage + éditeur.
   Version partagée : data/agenda.json (sur le site).
   Les modifications faites dans l'outil restent sur ce poste
   tant que le fichier exporté n'a pas été déposé sur GitHub.
   ========================================================== */
(function(){
'use strict';
const {esc,read,write,today,pd,iso,addD,MOIS,toast,ask,download,pickFile,uid,clone,longDate}=BIB;
const LOCAL='bib-agenda',SITE='bib-agenda-site',URL='data/agenda.json';
const FALLBACK={"version": 1, "updated": "2026-12-01", "categories": [{"id": "lecture", "name": "Lecture publique", "color": "#2F6FDE"}, {"id": "profession", "name": "Profession", "color": "#7A5AF8"}, {"id": "culture", "name": "Culture et territoire", "color": "#12A594"}, {"id": "bib", "name": "Temps forts B!B", "color": "#FFD000"}], "events": [{"id": "e1", "title": "Nuits de la lecture", "start": "2027-01-20", "end": "2027-01-24", "cat": "lecture", "desc": "11e édition, thème « L'enfance ». Organisées par le Centre national du livre.", "link": "https://www.nuitsdelalecture.fr", "tbc": false}, {"id": "e2", "title": "Printemps des Poètes", "start": "2027-03-08", "end": "2027-03-31", "cat": "lecture", "desc": "29e édition, thème « La poésie : zones d'action ».", "link": "https://www.printempsdespoetes.com", "tbc": false}, {"id": "e3", "title": "Quart d'heure de lecture national", "start": "2027-03-09", "end": "", "cat": "lecture", "desc": "Deuxième mardi de mars, organisé par le Centre national du livre.", "link": "", "tbc": false}, {"id": "e4", "title": "Semaine de la langue française et de la francophonie", "start": "2027-03-20", "end": "", "cat": "lecture", "desc": "Avec « Dis-moi dix mots ». Autour du 20 mars : dates 2027 pas encore fixées.", "link": "", "tbc": true}, {"id": "e5", "title": "Festival du livre de Paris", "start": "2027-04-16", "end": "2027-04-18", "cat": "profession", "desc": "Grand Palais, Paris.", "link": "", "tbc": false}, {"id": "e6", "title": "Journée mondiale du livre et du droit d'auteur", "start": "2027-04-23", "end": "", "cat": "lecture", "desc": "Journée internationale de l'UNESCO, chaque 23 avril.", "link": "", "tbc": false}, {"id": "e7", "title": "Nuit européenne des musées", "start": "2027-05-22", "end": "", "cat": "culture", "desc": "23e édition.", "link": "", "tbc": false}, {"id": "e8", "title": "Période de révisions (bac et brevet)", "start": "2027-05-31", "end": "2027-06-14", "cat": "bib", "desc": "Places d'étude réservables : module Places de révision.", "link": "", "tbc": false}, {"id": "e9", "title": "Congrès de l'ABF", "start": "2027-06-16", "end": "2027-06-18", "cat": "profession", "desc": "Habituellement mi-juin. Dates 2027 à vérifier sur abf.asso.fr (2026 : 17-19 juin, Rennes).", "link": "https://www.abf.asso.fr", "tbc": true}, {"id": "e10", "title": "Partir en Livre", "start": "2027-06-16", "end": "2027-07-18", "cat": "lecture", "desc": "Festival du livre jeunesse du Centre national du livre, de mi-juin à mi-juillet. Dates 2027 pas encore publiées (2026 : 17 juin – 19 juillet).", "link": "https://www.partir-en-livre.fr", "tbc": true}, {"id": "e11", "title": "Fête de la musique", "start": "2027-06-21", "end": "", "cat": "culture", "desc": "Chaque 21 juin.", "link": "", "tbc": false}, {"id": "e12", "title": "Journées européennes du patrimoine", "start": "2027-09-18", "end": "2027-09-19", "cat": "culture", "desc": "Troisième week-end de septembre : dates 2027 à confirmer.", "link": "", "tbc": true}, {"id": "e13", "title": "Mois du film documentaire", "start": "2027-11-01", "end": "2027-11-30", "cat": "culture", "desc": "Tout le mois de novembre.", "link": "", "tbc": false}]};

function current(){const l=read(LOCAL);if(l&&l.data)return l.data;const s=read(SITE);if(s&&s.data)return s.data;return FALLBACK||{version:1,categories:[],events:[]}}
const isLocal=()=>{const l=read(LOCAL);return !!(l&&l.data)};
async function refresh(){try{const r=await fetch(URL,{cache:'no-store'});if(!r.ok)return false;const j=await r.json();if(j&&Array.isArray(j.events)&&Array.isArray(j.categories)){write(SITE,{data:j,at:Date.now()});return true}}catch(e){}return false}
function saveLocal(d){d.updated=today();write(LOCAL,{data:d,at:Date.now()});BIB.resetTicker()}
function valid(j){return j&&Array.isArray(j.events)&&Array.isArray(j.categories)}
const endOf=e=>e.end&&e.end>=e.start?e.end:e.start;
function textOn(hex){const h=(hex||'#888').replace('#','');const n=parseInt(h.length===3?h.split('').map(c=>c+c).join(''):h,16);const r=n>>16&255,g=n>>8&255,b=n&255;return (0.299*r+0.587*g+0.114*b)/255>0.62?'#1d2025':'#fff'}
function fmtRange(e){const s=e.start,f=endOf(e);if(s===f)return longDate(s);const a=pd(s),b=pd(f);
 if(a.getFullYear()===b.getFullYear()&&a.getMonth()===b.getMonth())return `du ${a.getDate()} au ${b.getDate()} ${MOIS[b.getMonth()]} ${b.getFullYear()}`;
 return `du ${a.getDate()} ${MOIS[a.getMonth()]}${a.getFullYear()!==b.getFullYear()?' '+a.getFullYear():''} au ${b.getDate()} ${MOIS[b.getMonth()]} ${b.getFullYear()}`}
function daysUntil(d){return Math.round((pd(d)-pd(today()))/86400000)}

/* ---------- affichage ---------- */
const CSS=`
.fz{position:relative}
.fz-head{display:flex;align-items:center;gap:10px;flex-wrap:wrap;margin-bottom:12px}
.fz-head h2{font-size:18px}
.fz-next{font-size:13px;color:var(--soft)}
.fz-next b{color:var(--ink)}
.fz-scroll{overflow-x:auto}
.fz-in{min-width:880px;position:relative}
.fz-months{display:grid;grid-template-columns:repeat(12,1fr);border-bottom:1px solid var(--line)}
.fz-months span{font-size:12px;color:var(--soft);padding:0 0 6px 6px;border-left:1px solid var(--line);text-transform:capitalize}
.fz-months span.y{font-weight:600;color:var(--ink)}
.fz-body{position:relative;margin-top:6px}
.fz-grid{position:absolute;inset:-6px 0 0 0;display:grid;grid-template-columns:repeat(12,1fr);pointer-events:none}
.fz-grid i{border-left:1px solid var(--line2)}
.fz-today{position:absolute;top:-30px;bottom:0;width:2px;background:var(--hon);z-index:3;pointer-events:none}
.fz-today::before{content:"Aujourd'hui";position:absolute;top:-2px;left:4px;font-size:10px;font-weight:700;color:var(--hon);white-space:nowrap}
.fz-ev{position:absolute;height:24px;display:flex;align-items:center;cursor:pointer;z-index:2;background:none;border:0;padding:0;font:inherit;text-align:left}
.fz-bar{height:24px;border-radius:5px;flex-shrink:0;display:flex;align-items:center;overflow:hidden;white-space:nowrap;font-size:12px;font-weight:600;padding:0 7px}
.fz-bar.pt{width:12px!important;height:12px;border-radius:50%;padding:0;margin:0 0 0 -6px}
.fz-bar.tbc{background-image:repeating-linear-gradient(45deg,rgba(255,255,255,.35) 0 4px,transparent 4px 8px)}
.fz-lab{font-size:12px;font-weight:600;padding-left:6px;white-space:nowrap}
.fz-ev:hover .fz-bar,.fz-ev.on .fz-bar{box-shadow:0 0 0 2px var(--ink)}
.fz-ev:focus-visible{outline:2px solid var(--ink);outline-offset:2px;border-radius:5px}
.fz-legend{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
.fz-legend button{display:inline-flex;align-items:center;gap:6px;border:1px solid var(--line);background:#fff;border-radius:20px;padding:3px 10px;font-size:12.5px;cursor:pointer;color:var(--soft)}
.fz-legend button i{width:10px;height:10px;border-radius:3px}
.fz-legend button.off{opacity:.45;text-decoration:line-through}
.fz-detail{margin-top:12px;border-left:4px solid var(--ink);background:var(--line2);border-radius:0 8px 8px 0;padding:12px 14px}
.fz-detail h3{margin:0 0 2px;font-size:15px}
.fz-detail p{margin:4px 0 0;color:var(--soft)}
.fz-empty{color:var(--mute);padding:18px 0 8px}
.ag-ed table{width:100%;border-collapse:collapse}
.ag-ed th{font-size:12px;color:var(--mute);font-weight:500;text-align:left;padding:6px 4px;border-bottom:1px solid var(--line)}
.ag-ed td{padding:4px;border-bottom:1px solid var(--line2);vertical-align:top}
.ag-ed input:not([type=checkbox]):not([type=color]),.ag-ed select:not(.min),.ag-ed textarea{width:100%;padding:6px 8px;border:1px solid var(--line);border-radius:6px;background:#fff}
.ag-ed textarea{min-height:34px;resize:vertical}
.ag-ed input[type=color]{width:42px;height:32px;border:1px solid var(--line);border-radius:6px;padding:2px;background:#fff}
.ag-status{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:10px 12px;border-radius:8px;background:var(--line2);font-size:13px;margin-bottom:12px}
.ag-status.loc{background:var(--brand-soft)}
`;
function injectCSS(){if(document.getElementById('agcss'))return;const s=document.createElement('style');s.id='agcss';s.textContent=CSS;document.head.appendChild(s)}

function frise(root,opts={}){
 injectCSS();
 const st={start:today().slice(0,8)+'01',sel:null,hide:new Set()};
 function months(){const d=pd(st.start),a=[];for(let i=0;i<12;i++)a.push(new Date(d.getFullYear(),d.getMonth()+i,1));return a}
 function render(){
  const A=current(),ms=months(),t0=ms[0].getTime(),endD=new Date(ms[11].getFullYear(),ms[11].getMonth()+1,1),t1=endD.getTime(),span=t1-t0,first=iso(ms[0]),last=iso(new Date(t1-86400000));
  const P=d=>(pd(d).getTime()-t0)/span*100;
  const cats={};A.categories.forEach(c=>cats[c.id]=c);
  const evs=A.events.filter(e=>e.start&&!st.hide.has(e.cat)&&endOf(e)>=first&&e.start<=last).sort((a,b)=>a.start<b.start?-1:a.start>b.start?1:(endOf(b)>endOf(a)?1:-1));
  const lanes=[];
  const items=evs.map(e=>{
   const s=Math.max(0,P(e.start)),f=Math.min(100,P(addD(endOf(e),1))),w=Math.max(f-s,0),pt=e.start===endOf(e),lw=Math.min(34,e.title.length*0.5+1.2);
   const inside=!pt&&w>=lw;let room=pt?0.6+lw:inside?w:w+lw;let left=s;
   if(left+room>100&&!inside){left=s}
   let li=lanes.findIndex(x=>x<=s-0.2);if(li<0){li=lanes.length;lanes.push(0)}lanes[li]=s+room;
   return {e,s,w,pt,inside,li,flip:!inside&&s+room>100};
  });
  const T=today(),tp=T>=first&&T<=last?P(T)+(1/365*100)/2:null;
  const up=A.events.filter(e=>e.start&&endOf(e)>=T&&!st.hide.has(e.cat)).sort((a,b)=>a.start<b.start?-1:1)[0];
  let next='';
  if(up){const n=daysUntil(up.start);next=n<=0?`En ce moment : <b>${esc(up.title)}</b>`:`Prochain rendez-vous : <b>${esc(up.title)}</b>, ${n===1?'demain':'dans '+n+' jours'}`}
  const H=Math.max(1,lanes.length)*30+6;
  const sel=st.sel&&A.events.find(e=>e.id===st.sel);
  const y0=ms[0].getFullYear();
  root.innerHTML=`<div class="fz">
   <div class="fz-head"><h2>Rendez-vous de l'année</h2><span class="fz-next">${next}</span><span class="sp1"></span>
    <button class="btn ic" data-fz="prev" aria-label="Mois précédent">‹</button><button class="btn sm ghost" data-fz="now">${MOIS[ms[0].getMonth()]} ${y0} – ${MOIS[ms[11].getMonth()]} ${ms[11].getFullYear()}</button><button class="btn ic" data-fz="next" aria-label="Mois suivant">›</button>
    ${opts.onEdit?'<button class="btn sm" data-fz="edit">Modifier</button>':''}</div>
   <div class="fz-scroll"><div class="fz-in">
    <div class="fz-months">${ms.map((m,i)=>`<span class="${i===0||m.getMonth()===0?'y':''}">${MOIS[m.getMonth()].slice(0,4)}${MOIS[m.getMonth()].length>4?'.':''}${i===0||m.getMonth()===0?' '+m.getFullYear():''}</span>`).join('')}</div>
    <div class="fz-body" style="height:${H}px"><div class="fz-grid">${'<i></i>'.repeat(12)}</div>
     ${tp!==null?`<div class="fz-today" style="left:${tp}%"></div>`:''}
     ${items.length?items.map(it=>{const c=cats[it.e.cat]||{color:'#9aa1ab',name:'Sans catégorie'},bg=c.color,fg=textOn(bg);
      const tw=it.pt?0:it.inside?it.w:Math.min(100,it.w+Math.min(34,it.e.title.length*0.5+1.2)),bw=it.pt?12:it.inside?100:Math.max(it.w/tw*100,0.5);
      const pos=(it.flip?`right:${Math.max(0,100-it.s-it.w)}%;flex-direction:row-reverse`:`left:${it.s}%`)+(it.pt?'':`;width:${tw}%`);
      const labColor=bg.toLowerCase()==='#ffd000'?'#7a6400':bg;
      return `<button class="fz-ev${st.sel===it.e.id?' on':''}" data-ev="${esc(it.e.id)}" style="${pos};top:${it.li*30}px" title="${esc(it.e.title+' – '+fmtRange(it.e)+(it.e.tbc?' (à confirmer)':''))}">
       <span class="fz-bar${it.pt?' pt':''}${it.e.tbc?' tbc':''}" style="background-color:${bg};color:${fg};width:${it.pt?'12px':bw+'%'}${it.pt?'':';min-width:6px'}">${it.inside?esc(it.e.title):''}</span>${it.inside?'':`<span class="fz-lab" style="color:${labColor}${it.flip?';padding:0 6px 0 0':''}">${esc(it.e.title)}</span>`}</button>`}).join(''):'<p class="fz-empty">Aucun rendez-vous sur ces 12 mois.</p>'}
    </div></div></div>
   <div class="fz-legend">${A.categories.map(c=>`<button data-cat="${esc(c.id)}" class="${st.hide.has(c.id)?'off':''}" title="Afficher ou masquer"><i style="background:${esc(c.color)}"></i>${esc(c.name)}</button>`).join('')}<span class="hint" style="margin:3px 0 0 6px">Hachures : dates à confirmer</span></div>
   ${sel?`<div class="fz-detail" style="border-left-color:${esc((cats[sel.cat]||{}).color||'#1d2025')}"><div class="row" style="justify-content:space-between"><h3>${esc(sel.title)}</h3><button class="btn sm ghost" data-fz="close">Fermer</button></div>
    <p><b style="color:var(--ink);text-transform:none">${esc(fmtRange(sel).replace(/^./,c=>c.toUpperCase()))}</b>${sel.tbc?' <span class="pill">à confirmer</span>':''} <span class="pill">${esc((cats[sel.cat]||{}).name||'Sans catégorie')}</span></p>
    ${sel.desc?`<p>${esc(sel.desc)}</p>`:''}${sel.link?`<p><a href="${esc(sel.link)}" target="_blank" rel="noopener">Site officiel ↗</a></p>`:''}</div>`:''}
  </div>`;
 }
 root.addEventListener('click',e=>{
  const ev=e.target.closest('[data-ev]');if(ev){st.sel=st.sel===ev.dataset.ev?null:ev.dataset.ev;render();return}
  const c=e.target.closest('[data-cat]');if(c){const k=c.dataset.cat;st.hide.has(k)?st.hide.delete(k):st.hide.add(k);render();return}
  const b=e.target.closest('[data-fz]');if(!b)return;const a=b.dataset.fz,d=pd(st.start);
  if(a==='prev'){d.setMonth(d.getMonth()-1);st.start=iso(d);render()}
  if(a==='next'){d.setMonth(d.getMonth()+1);st.start=iso(d);render()}
  if(a==='now'){st.start=today().slice(0,8)+'01';render()}
  if(a==='close'){st.sel=null;render()}
  if(a==='edit'&&opts.onEdit)opts.onEdit();
 });
 render();
 return {render};
}

/* ---------- éditeur ---------- */
function editor(root,{onChange,onClose}){
 injectCSS();
 let D=clone(current()),year=String(new Date().getFullYear()+(new Date().getMonth()>=9?1:0));
 const years=()=>{const s=new Set(D.events.map(e=>(e.start||'').slice(0,4)).filter(Boolean));s.add(String(new Date().getFullYear()));s.add(String(new Date().getFullYear()+1));return [...s].sort()};
 const commit=()=>{saveLocal(D);onChange&&onChange()};
 function render(){
  const loc=isLocal(),catOpts=v=>D.categories.map(c=>`<option value="${esc(c.id)}"${c.id===v?' selected':''}>${esc(c.name)}</option>`).join('');
  const list=D.events.map((e,i)=>({e,i})).filter(x=>(x.e.start||'').startsWith(year)||!x.e.start).sort((a,b)=>(a.e.start||'9')<(b.e.start||'9')?-1:1);
  root.innerHTML=`<div class="ag-ed">
  <div class="ag-status ${loc?'loc':''}">${loc?`<b>Version modifiée sur ce poste.</b> Pour la partager à tous les postes, exportez le fichier et déposez-le sur GitHub dans le dossier <code>data</code>.`:'<b>Version du site</b>, la même pour tous les postes. Vos modifications resteront sur ce poste jusqu\'à ce que vous déposiez le fichier exporté sur GitHub.'}
   <span class="sp1"></span><button class="btn sm pri" data-ag="export">Exporter agenda.json</button><button class="btn sm" data-ag="import">Importer</button>${loc?'<button class="btn sm ghost red" data-ag="revert">Revenir à la version du site</button>':''}<button class="btn sm ghost" data-ag="close">Fermer l'éditeur</button></div>
  <div class="grid2" style="grid-template-columns:330px 1fr">
   <div class="card"><h3>Catégories</h3>
    <table><thead><tr><th>Couleur</th><th>Nom</th><th></th></tr></thead><tbody>${D.categories.map((c,i)=>`<tr><td><input type="color" data-c="${i}" data-k="color" value="${esc(c.color)}" aria-label="Couleur de ${esc(c.name)}"></td><td><input data-c="${i}" data-k="name" value="${esc(c.name)}" aria-label="Nom de la catégorie"></td><td><button class="btn sm ghost red" data-ag="delCat" data-i="${i}" aria-label="Supprimer">×</button></td></tr>`).join('')}</tbody></table>
    <button class="btn sm" data-ag="addCat" style="margin-top:8px">+ Ajouter une catégorie</button></div>
   <div class="card"><div class="row" style="margin-bottom:8px"><h3 style="margin:0">Rendez-vous</h3><select class="min" data-ag="year" aria-label="Année">${years().map(y=>`<option${y===year?' selected':''}>${y}</option>`).join('')}</select><span class="muted" style="font-size:13px">${list.length} rendez-vous</span><span class="sp1"></span>
     <button class="btn sm" data-ag="copyYear" title="Recopie les rendez-vous de cette année sur l'année suivante, marqués « à confirmer »">Recopier sur ${+year+1}</button><button class="btn sm pri" data-ag="addEv">+ Ajouter</button></div>
    <div class="tw"><table><thead><tr><th style="min-width:180px">Nom</th><th>Début</th><th>Fin (facultatif)</th><th>Catégorie</th><th title="Dates à confirmer">À conf.</th><th></th></tr></thead><tbody>
    ${list.map(({e,i})=>`<tr><td><input data-e="${i}" data-k="title" value="${esc(e.title)}" aria-label="Nom"><details style="margin-top:4px"><summary class="hint" style="margin:0;cursor:pointer">Description et lien</summary><textarea data-e="${i}" data-k="desc" placeholder="Description" style="margin-top:4px">${esc(e.desc||'')}</textarea><input data-e="${i}" data-k="link" value="${esc(e.link||'')}" placeholder="https://…" style="margin-top:4px" aria-label="Lien"></details></td>
     <td><input type="date" data-e="${i}" data-k="start" value="${esc(e.start||'')}" aria-label="Début"></td><td><input type="date" data-e="${i}" data-k="end" value="${esc(e.end||'')}" aria-label="Fin"></td>
     <td><select data-e="${i}" data-k="cat" aria-label="Catégorie">${catOpts(e.cat)}</select></td><td style="text-align:center"><input type="checkbox" data-e="${i}" data-k="tbc" ${e.tbc?'checked':''} aria-label="À confirmer"></td>
     <td><button class="btn sm ghost red" data-ag="delEv" data-i="${i}" aria-label="Supprimer">×</button></td></tr>`).join('')||'<tr><td colspan="6" class="muted">Aucun rendez-vous cette année.</td></tr>'}
    </tbody></table></div></div></div></div>`;
 }
 root.addEventListener('change',e=>{
  const el=e.target;
  if(el.dataset.ag==='year'){year=el.value;render();return}
  if(el.dataset.c!==undefined){D.categories[+el.dataset.c][el.dataset.k]=el.value;commit();return}
  if(el.dataset.e!==undefined){const ev=D.events[+el.dataset.e],k=el.dataset.k;ev[k]=el.type==='checkbox'?el.checked:el.value.trim();
   if(k==='end'&&ev.end&&ev.start&&ev.end<ev.start){toast('La fin est avant le début',true);ev.end=''}
   commit();if(k==='start'&&ev.start&&!ev.start.startsWith(year)){year=ev.start.slice(0,4);render()}}
 });
 root.addEventListener('input',e=>{const el=e.target;if(el.type==='color'&&el.dataset.c!==undefined){D.categories[+el.dataset.c].color=el.value;commit()}});
 root.addEventListener('click',async e=>{
  const b=e.target.closest('[data-ag]');if(!b||b.tagName==='SELECT')return;const a=b.dataset.ag,i=+b.dataset.i;
  if(a==='addCat'){D.categories.push({id:'c'+uid(),name:'Nouvelle catégorie',color:'#E5484D'});commit();render()}
  if(a==='delCat'){const c=D.categories[i],n=D.events.filter(x=>x.cat===c.id).length;if(n){toast(`${n} rendez-vous utilisent cette catégorie : changez-les d'abord`,true);return}D.categories.splice(i,1);commit();render()}
  if(a==='addEv'){const s=year===String(new Date().getFullYear())?today():`${year}-01-01`;D.events.push({id:'e'+uid(),title:'Nouveau rendez-vous',start:s,end:'',cat:(D.categories[0]||{}).id||'',desc:'',link:'',tbc:false});commit();render();const ins=root.querySelectorAll('input[data-k=title]');const last=[...ins].find(x=>x.value==='Nouveau rendez-vous');if(last){last.focus();last.select()}}
  if(a==='delEv'){if(await ask('Supprimer ce rendez-vous ?',esc(D.events[i].title),{ok:'Supprimer',danger:true})){D.events.splice(i,1);commit();render()}}
  if(a==='copyYear'){const y=+year,src=D.events.filter(x=>(x.start||'').startsWith(String(y)));let n=0;
   const sh=d=>{if(!d)return '';const[Y,M,J]=d.split('-');const nd=`${+Y+1}-${M}-${J}`;return M==='02'&&J==='29'?`${+Y+1}-02-28`:nd};
   src.forEach(x=>{const s=sh(x.start);if(D.events.some(o=>o.title===x.title&&(o.start||'').startsWith(String(y+1))))return;D.events.push(Object.assign(clone(x),{id:'e'+uid(),start:s,end:sh(x.end),tbc:true}));n++});
   commit();year=String(y+1);render();toast(n?`${n} rendez-vous recopiés sur ${y+1}, marqués « à confirmer »`:'Rien à recopier : ils existent déjà')}
  if(a==='export'){download('agenda.json',JSON.stringify(D,null,2),'application/json');toast('agenda.json téléchargé')}
  if(a==='import'){const f=await pickFile('.json');if(!f)return;let j;try{j=JSON.parse(f.text)}catch(_){toast('Fichier invalide',true);return}if(!valid(j)){toast("Ce fichier n'est pas un agenda",true);return}
   if(await ask('Importer cet agenda ?',`${j.events.length} rendez-vous, ${j.categories.length} catégorie(s). Il remplace la frise sur ce poste.`,{ok:'Importer'})){D=j;commit();render()}}
  if(a==='revert'){if(await ask('Revenir à la version du site ?','Les modifications faites sur ce poste seront perdues.',{ok:'Revenir à la version du site',danger:true})){localStorage.removeItem(LOCAL);await refresh();D=clone(current());BIB.resetTicker();onChange&&onChange();render()}}
  if(a==='close')onClose&&onClose();
 });
 render();
}

BIB.Agenda={current,refresh,frise,editor,isLocal};
})();
