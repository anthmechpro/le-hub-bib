/* ==========================================================
   Socle commun B!B : réglages partagés, stockage, code de
   protection, fenêtres de dialogue, sauvegardes.
   Pour renommer le site : modifier APP.name ci-dessous.
   ========================================================== */
(function(){
'use strict';
const APP={name:'Le Hub B!B',version:'1.0'};
const COMMON_KEY='bib-commun';
const PREFIX='bib-';

/* ---------- outils ---------- */
const $=s=>document.querySelector(s);
const pad=n=>String(n).padStart(2,'0');
const iso=d=>`${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const pd=s=>{const[y,m,d]=s.split('-').map(Number);return new Date(y,m-1,d)};
const addD=(s,n)=>{const d=pd(s);d.setDate(d.getDate()+n);return iso(d)};
const today=()=>iso(new Date());
const nowMin=()=>{const d=new Date();return d.getHours()*60+d.getMinutes()};
const hm=m=>`${Math.floor(m/60)}h${pad(m%60)}`;
const dur=m=>m%60?(m>=60?`${Math.floor(m/60)} h ${pad(m%60)}`:`${m} min`):`${m/60} h`;
const t2m=s=>{if(!s)return 0;const[h,m]=s.split(':').map(Number);return h*60+m};
const m2t=m=>`${pad(Math.floor(m/60))}:${pad(m%60)}`;
const JOURS=['dimanche','lundi','mardi','mercredi','jeudi','vendredi','samedi'];
const MOIS=['janvier','février','mars','avril','mai','juin','juillet','août','septembre','octobre','novembre','décembre'];
const longDate=s=>{const d=pd(s);return `${JOURS[d.getDay()]} ${d.getDate()} ${MOIS[d.getMonth()]} ${d.getFullYear()}`};
const shortDate=s=>{const d=pd(s);return `${JOURS[d.getDay()].slice(0,3)}. ${d.getDate()}/${pad(d.getMonth()+1)}`};
const monday=s=>addD(s,-((pd(s).getDay()+6)%7));
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s||'').replace(/\s/g,'').toLowerCase();
const trunc=(s,n)=>s.length>n?s.slice(0,n-1)+'…':s;
const pct=(a,b)=>b?Math.round(a/b*1000)/10:0;
const fmtP=v=>`${String(v).replace('.',',')} %`;
const uid=()=>Math.random().toString(36).slice(2,9);
const clone=o=>JSON.parse(JSON.stringify(o));
const opts=(list,val,ph)=>(ph!==undefined?`<option value="">${ph}</option>`:'')+list.map(x=>`<option value="${esc(x)}" ${x===val?'selected':''}>${esc(x)}</option>`).join('');

/* ---------- stockage ---------- */
function read(key){try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}}
function write(key,val){try{localStorage.setItem(key,JSON.stringify(val));return true}catch(e){toast('Enregistrement impossible : '+e.message,true);return false}}

/* ---------- réglages communs ---------- */
function defaultSpecials(){const Y=+today().slice(0,4);return [
 {date:`${Y}-12-25`,closed:true,o:600,c:1080,label:'Noël'},
 {date:`${Y+1}-01-01`,closed:true,o:600,c:1080,label:"Jour de l'an"}]}
const DEF_COMMON={
 hours:[null,null,{o:600,c:1080},{o:600,c:1080},{o:600,c:1080},{o:600,c:1080},{o:600,c:1080}],
 specials:null,
 agents:['Agent 1','Agent 2','Agent 3','Agent 4'],
 ages:['0-5 ans','6-11 ans','12-17 ans','18-25 ans','26-64 ans','65 ans et +','Tout public'],
 locations:['Bibliothèque 1','Bibliothèque 2','Bibliothèque 3','Hors réseau'],
 retention:{auto:true,months:3},
 ticker:{speed:70,messages:[]},
 pin:null,
 updated:0
};
let C=null;
function common(){
 if(C)return C;
 const j=read(COMMON_KEY);
 C=Object.assign(clone(DEF_COMMON),j||{});
 if(!Array.isArray(C.specials))C.specials=defaultSpecials();
 if(!j)write(COMMON_KEY,C);
 return C;
}
function saveCommon(){C.updated=Date.now();write(COMMON_KEY,C)}
function reloadCommon(){C=null;return common()}
function openRange(date){
 const c=common(),x=c.specials.find(s=>s.date===date);
 if(x)return x.closed?null:{o:x.o,c:x.c};
 const h=c.hours[pd(date).getDay()];return h?{o:h.o,c:h.c}:null;
}
const specialOf=date=>common().specials.find(s=>s.date===date);

/* ---------- message flottant ---------- */
function toast(msg,bad){let t=$('#toast');if(!t){t=document.createElement('div');t.id='toast';t.className='toast';t.setAttribute('role','status');document.body.appendChild(t)}
 t.textContent=msg;t.className='toast show'+(bad?' bad':'');clearTimeout(t._h);t._h=setTimeout(()=>t.className='toast',2800)}

/* ---------- fenêtres de dialogue (remplacent confirm/prompt) ---------- */
function dialog({title,text='',ok='Valider',cancel='Annuler',danger=false,input=null,check=null}){
 return new Promise(res=>{
  const ov=document.createElement('div');ov.className='mdl-ov';
  ov.innerHTML=`<div class="mdl" role="dialog" aria-modal="true" aria-labelledby="mdlT"><h3 id="mdlT">${esc(title)}</h3>${text?`<p>${text}</p>`:''}
  ${input?`<input id="mdlIn" type="${input.type||'text'}" ${input.type==='password'?'inputmode="numeric" autocomplete="off"':''} placeholder="${esc(input.placeholder||'')}" value="${esc(input.value||'')}">`:''}
  <div id="mdlErr"></div>
  <div class="acts">${cancel?`<button class="btn ghost" data-r="0">${esc(cancel)}</button>`:''}<button class="btn ${danger?'redf':'pri'}" data-r="1">${esc(ok)}</button></div></div>`;
  document.body.appendChild(ov);
  const inp=ov.querySelector('#mdlIn');(inp||ov.querySelector('[data-r="1"]')).focus();
  const done=async v=>{
   if(v&&check){const e=await check(inp?inp.value:true);if(e){ov.querySelector('#mdlErr').innerHTML=`<div class="err">${esc(e)}</div>`;if(inp){inp.value='';inp.focus()}return}}
   ov.remove();document.removeEventListener('keydown',key,true);res(v?(inp?inp.value:true):(inp?null:false));
  };
  const key=e=>{if(e.key==='Escape'){e.stopPropagation();done(false)}if(e.key==='Enter'&&(inp||document.activeElement.dataset.r!=='0')){e.preventDefault();done(true)}};
  document.addEventListener('keydown',key,true);
  ov.addEventListener('click',e=>{if(e.target===ov)done(false);const b=e.target.closest('[data-r]');if(b)done(b.dataset.r==='1')});
 });
}
const ask=(title,text,o={})=>dialog(Object.assign({title,text},o));

/* ---------- code de protection des paramètres ---------- */
async function hash(s){
 const data=new TextEncoder().encode('bib|'+s);
 if(window.crypto&&crypto.subtle){const h=await crypto.subtle.digest('SHA-256',data);return [...new Uint8Array(h)].map(b=>b.toString(16).padStart(2,'0')).join('')}
 let h=2166136261;for(const b of data){h^=b;h=Math.imul(h,16777619)}return 'f'+(h>>>0).toString(16);
}
const UNLOCK='bib-deverrouille';
function isUnlocked(){if(!common().pin)return true;const t=+sessionStorage.getItem(UNLOCK)||0;return Date.now()-t<30*60000}
async function unlock(){
 if(isUnlocked()){sessionStorage.setItem(UNLOCK,Date.now());return true}
 const v=await dialog({title:'Paramètres protégés',text:'Saisissez le code pour accéder aux paramètres.',input:{type:'password',placeholder:'Code'},ok:'Déverrouiller',
  check:async v=>(await hash(v))===common().pin?null:'Code incorrect.'});
 if(v===null)return false;
 sessionStorage.setItem(UNLOCK,Date.now());renderLock();return true;
}
function lock(){sessionStorage.removeItem(UNLOCK);renderLock()}
async function setPin(){
 const a=await dialog({title:common().pin?'Changer le code':'Définir un code',text:'4 caractères minimum. Ce code protège les paramètres et les sauvegardes, pas les réservations.',input:{type:'password',placeholder:'Nouveau code'},ok:'Continuer',check:v=>v.trim().length<4?'4 caractères minimum.':null});
 if(a===null)return false;
 const b=await dialog({title:'Confirmer le code',input:{type:'password',placeholder:'Saisir à nouveau'},ok:'Enregistrer',check:v=>v===a?null:'Les deux codes ne sont pas identiques.'});
 if(b===null)return false;
 common().pin=await hash(a);saveCommon();sessionStorage.setItem(UNLOCK,Date.now());renderLock();toast('Code enregistré');return true;
}
async function removePin(){if(await ask('Supprimer le code ?','Les paramètres seront accessibles à tous les agents.',{ok:'Supprimer le code',danger:true})){common().pin=null;saveCommon();renderLock();toast('Code supprimé');return true}return false}
function renderLock(){const b=$('#lockBtn');if(!b)return;b.hidden=!common().pin||!isUnlocked()}

/* ---------- téléchargements et fichiers ---------- */
function download(name,content,type='application/octet-stream'){
 const blob=content instanceof Blob?content:new Blob([content],{type});
 if(window.navigator&&navigator.msSaveOrOpenBlob){navigator.msSaveOrOpenBlob(blob,name);return}
 const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=name;a.rel='noopener';a.style.display='none';
 document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},2000);
}
function csv(name,rows){
 const s='﻿'+rows.map(r=>r.map(v=>{v=String(v??'');return /[";\n\r]/.test(v)?`"${v.replace(/"/g,'""')}"`:v}).join(';')).join('\r\n');
 download(name,s,'text/csv;charset=utf-8');
}
function pickFile(accept='.json'){
 return new Promise(res=>{const i=document.createElement('input');i.type='file';i.accept=accept;i.style.display='none';document.body.appendChild(i);
  i.addEventListener('change',()=>{const f=i.files[0];i.remove();if(!f)return res(null);f.text().then(t=>res({name:f.name,text:t})).catch(()=>res(null))});i.click()});
}
/* sauvegarde complète : tous les modules + réglages communs */
function backupAll(){
 const data={app:'bib',name:APP.name,version:APP.version,date:new Date().toISOString(),keys:{}};
 for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PREFIX))data.keys[k]=read(k)}
 download(`sauvegarde-bib-${today()}.json`,JSON.stringify(data,null,1),'application/json');
 toast('Sauvegarde complète téléchargée');
}
async function restoreAll(){
 const f=await pickFile();if(!f)return false;
 let j;try{j=JSON.parse(f.text)}catch(e){toast('Ce fichier n\'est pas une sauvegarde valide',true);return false}
 if(!j||j.app!=='bib'||!j.keys){toast('Ce fichier n\'est pas une sauvegarde complète B!B',true);return false}
 const n=Object.keys(j.keys).length;
 if(!await ask('Restaurer la sauvegarde ?',`Sauvegarde du ${esc(new Date(j.date).toLocaleString('fr-FR'))} (${n} élément(s)). Toutes les données actuelles de ce poste seront remplacées.`,{ok:'Restaurer',danger:true}))return false;
 Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)).forEach(k=>localStorage.removeItem(k));
 for(const[k,v] of Object.entries(j.keys))write(k,v);
 reloadCommon();toast('Sauvegarde restaurée');return true;
}
async function eraseAll(){
 if(!await ask('Tout effacer sur ce poste ?','Toutes les réservations de tous les modules et tous les réglages seront supprimés. Pensez à faire une sauvegarde avant.',{ok:'Tout effacer',danger:true}))return false;
 const v=await dialog({title:'Confirmation',text:'Tapez <b>EFFACER</b> pour confirmer.',input:{placeholder:'EFFACER'},ok:'Confirmer',danger:true,check:v=>v.trim().toUpperCase()==='EFFACER'?null:'Tapez EFFACER en majuscules.'});
 if(v===null)return false;
 Object.keys(localStorage).filter(k=>k.startsWith(PREFIX)).forEach(k=>localStorage.removeItem(k));
 reloadCommon();toast('Toutes les données ont été effacées');return true;
}
function storageInfo(){let n=0;for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith(PREFIX))n+=(localStorage.getItem(k)||'').length}return Math.round(n/1024)}

/* ---------- en-tête commun ---------- */
const LOGO='<span class="logo" aria-hidden="true">B!B</span>';
function header({module,tabs=[],active,home=true}){
 const h=document.createElement('header');h.className='hdr';h.id='hdr';
 h.innerHTML=`<a class="brand" href="index.html" title="Retour à l'accueil">${LOGO}<b>${esc(APP.name)}</b>${module?`<span class="modn">${esc(module)}</span>`:''}</a>
 ${tabs.length?`<nav aria-label="Navigation du module">${tabs.map(t=>`<button data-tab="${t.id}" class="${t.id===active?'on':''}">${esc(t.label)}</button>`).join('')}</nav>`:''}
 <div class="right"><button class="lockb" id="lockBtn" hidden title="Reverrouiller les paramètres">Verrouiller</button>${home&&module?'<a class="home" href="index.html">Accueil</a>':''}</div>`;
 document.body.prepend(h);
 h.querySelector('#lockBtn').addEventListener('click',()=>{lock();toast('Paramètres verrouillés');document.dispatchEvent(new CustomEvent('bib:lock'))});
 renderLock();
 return h;
}
function setActiveTab(id){document.querySelectorAll('.hdr nav button').forEach(b=>b.classList.toggle('on',b.dataset.tab===id))}

/* ---------- bandeau défilant ---------- */
let lastTick='';
function tickerBase(){
 const T=today(),c=common(),out=[],rng=openRange(T),x=specialOf(T);
 out.push(rng?`Ouverture aujourd'hui : ${hm(rng.o)} – ${hm(rng.c)}${x&&x.label?' ('+x.label+')':''}`:`Bibliothèque fermée aujourd'hui${x&&x.label?' ('+x.label+')':''}`);
 c.ticker.messages.filter(m=>m.text&&(!m.from||m.from<=T)&&(!m.to||m.to>=T)).forEach(m=>out.push(m.text));
 return out;
}
function agendaEvents(){const l=read('bib-agenda');if(l&&l.data)return l.data.events||[];const s=read('bib-agenda-site');return s&&s.data&&s.data.events||[]}
function tickerUpcoming(){const out=[],T=today();for(let i=1;i<=7;i++){const d=addD(T,i),s=specialOf(d);if(s)out.push(s.closed?`Fermeture ${longDate(d)}${s.label?' ('+s.label+')':''}`:`Horaires spéciaux ${longDate(d)} : ${hm(s.o)} – ${hm(s.c)}`)}
 const lim=addD(T,14);agendaEvents().filter(e=>e.start&&e.start<=lim&&(e.end&&e.end>=e.start?e.end:e.start)>=T).sort((a,b)=>a.start<b.start?-1:1).forEach(e=>{const n=Math.round((pd(e.start)-pd(T))/86400000);out.push(n<=0?`En ce moment : ${e.title}`:`${n===1?'Demain':'Dans '+n+' jours'} : ${e.title}${e.tbc?' (dates à confirmer)':''}`)});
 return out}
function ticker(items){
 let t=$('#ticker');
 if(!t){t=document.createElement('div');t.className='ticker';t.id='ticker';t.innerHTML='<div class="win"><div class="track" id="track"></div></div>';$('#hdr').after(t)}
 const html=items.map(x=>`<span class="it">${esc(x)}</span>`).join('');
 if(html===lastTick)return;lastTick=html;
 const tr=$('#track');tr.innerHTML=html;
 const len=items.join('').length;tr.style.animationDuration=Math.max(15,Math.round((len*8+1200)/common().ticker.speed*1.5))+'s';
}
function resetTicker(){lastTick=''}

/* ---------- impression ---------- */
function printHTML(title,body){let p=$('#print');if(!p){p=document.createElement('div');p.id='print';document.body.appendChild(p)}p.innerHTML=`<h2>${esc(title)}</h2>${body}`;window.print()}

/* ---------- formulaire des réglages communs (accueil) ---------- */
function commonSettingsHTML(){
 const st=common();
 const hrs=[1,2,3,4,5,6,0].map(i=>{const h=st.hours[i];return `<div class="hrow"><b style="text-transform:capitalize">${JOURS[i]}</b><label class="chk"><input type="checkbox" data-c="hours.${i}.on" ${h?'checked':''}> ouvert</label><input type="time" data-c="hours.${i}.o" value="${h?m2t(h.o):''}" ${h?'':'disabled'} aria-label="Ouverture ${JOURS[i]}"><input type="time" data-c="hours.${i}.c" value="${h?m2t(h.c):''}" ${h?'':'disabled'} aria-label="Fermeture ${JOURS[i]}"></div>`}).join('');
 const sps=st.specials.map((x,i)=>({x,i})).sort((a,b)=>a.x.date<b.x.date?-1:1).map(({x,i})=>`<div class="srow"><input type="date" data-c="specials.${i}.date" value="${x.date}"><select data-c="specials.${i}.closed"><option value="1" ${x.closed?'selected':''}>Fermeture</option><option value="0" ${x.closed?'':'selected'}>Horaires spéciaux</option></select><input type="time" data-c="specials.${i}.o" value="${m2t(x.o)}" ${x.closed?'disabled':''}><input type="time" data-c="specials.${i}.c" value="${m2t(x.c)}" ${x.closed?'disabled':''}><input data-c="specials.${i}.label" value="${esc(x.label||'')}" placeholder="Libellé"><button class="btn sm ghost red" data-ca="delSpecial" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('');
 const msgs=st.ticker.messages.map((m,i)=>`<div class="mrow"><input data-c="ticker.messages.${i}.text" value="${esc(m.text)}" placeholder="Texte du message"><input type="date" data-c="ticker.messages.${i}.from" value="${m.from||''}" aria-label="Du"><input type="date" data-c="ticker.messages.${i}.to" value="${m.to||''}" aria-label="Au"><button class="btn sm ghost red" data-ca="delMsg" data-i="${i}" aria-label="Supprimer">×</button></div>`).join('');
 return `<div class="set">
 <div>
  <div class="card"><h3>Horaires d'ouverture habituels</h3>${hrs}</div>
  <div class="card"><h3>Fermetures et horaires spéciaux</h3><p class="hint" style="margin-top:0">Jours fériés, fermetures exceptionnelles, horaires d'été…</p>
   ${sps||'<p class="muted">Aucune date.</p>'}
   <button class="btn sm" data-ca="addSpecial">+ Ajouter une date</button>
   <details class="more"><summary>Fermer toute une période</summary>
   <div class="fg2"><div class="fg"><label for="pFrom">Du</label><input type="date" id="pFrom"></div><div class="fg"><label for="pTo">Au</label><input type="date" id="pTo"></div></div>
   <div class="fg"><label for="pLabel">Libellé</label><input id="pLabel" placeholder="ex. fermeture estivale"></div><button class="btn sm" data-ca="addPeriod">Ajouter la période</button></details></div>
  <div class="card"><h3>Bandeau défilant</h3>
   <div class="fg"><label>Vitesse</label><select data-c="ticker.speed">${[[40,'Lente'],[70,'Normale'],[110,'Rapide']].map(([v,l])=>`<option value="${v}" ${st.ticker.speed==v?'selected':''}>${l}</option>`).join('')}</select></div>
   <span class="lab">Messages personnalisés, affichés entre les dates choisies</span>${msgs}<button class="btn sm" data-ca="addMsg">+ Ajouter un message</button></div>
 </div>
 <div>
  <div class="card"><h3>Listes</h3><p class="hint" style="margin-top:0">Une valeur par ligne. Communes à tous les modules.</p>
   <div class="grid2"><div class="fg"><label>Agents</label><textarea data-c="agents" data-lines>${esc(st.agents.join('\n'))}</textarea></div>
   <div class="fg"><label>Tranches d'âge</label><textarea data-c="ages" data-lines>${esc(st.ages.join('\n'))}</textarea></div>
   <div class="fg"><label>Lieux d'inscription</label><textarea data-c="locations" data-lines>${esc(st.locations.join('\n'))}</textarea></div></div></div>
  <div class="card"><h3>Code de protection</h3>
   <p class="muted" style="margin-top:0">${st.pin?'Un code protège les paramètres et les sauvegardes. Il reste déverrouillé 30 minutes.':'Aucun code : tous les agents peuvent modifier les paramètres.'}</p>
   <div class="row"><button class="btn sm" data-ca="setPin">${st.pin?'Changer le code':'Définir un code'}</button>${st.pin?'<button class="btn sm ghost red" data-ca="removePin">Supprimer le code</button>':''}</div></div>
  <div class="card"><h3>Données personnelles</h3>
   <label class="chk"><input type="checkbox" data-c="retention.auto" ${st.retention.auto?'checked':''}> Anonymiser automatiquement les réservations de plus de</label>
   <div class="row"><input type="number" min="1" max="36" data-c="retention.months" value="${st.retention.months}" style="width:80px"> mois</div>
   <p class="hint">L'anonymisation efface noms, prénoms, n° de carte et remarques, mais garde les statistiques. Elle s'applique à tous les modules, à leur ouverture.</p></div>
  <div class="card"><h3>Sauvegardes de ce poste</h3>
   <p class="muted" style="margin-top:0">Les données sont enregistrées dans ce navigateur, sur ce poste (${storageInfo()} Ko). Faites une sauvegarde complète régulièrement.</p>
   <div class="row"><button class="btn sm pri" data-ca="backupAll">Sauvegarde complète</button><button class="btn sm" data-ca="restoreAll">Restaurer une sauvegarde</button><button class="btn sm ghost red" data-ca="eraseAll">Tout effacer</button></div></div>
 </div></div>`;
}
function setCommonPath(k,el){
 const st=common(),p=k.split('.');
 if(p[0]==='hours'){const i=+p[1];if(p[2]==='on')st.hours[i]=el.checked?{o:600,c:1080}:null;else if(st.hours[i])st.hours[i][p[2]]=t2m(el.value);return}
 if(p[0]==='specials'){const x=st.specials[+p[1]];if(p[2]==='closed')x.closed=el.value==='1';else if(p[2]==='o'||p[2]==='c')x[p[2]]=t2m(el.value);else x[p[2]]=el.value;return}
 if(p[0]==='ticker'&&p[1]==='messages'){st.ticker.messages[+p[2]][p[3]]=el.value;return}
 let o=st;for(let i=0;i<p.length-1;i++)o=o[p[i]];const last=p[p.length-1];
 if(el.type==='checkbox')o[last]=el.checked;
 else if(el.dataset.lines!==undefined)o[last]=el.value.split('\n').map(s=>s.trim()).filter(Boolean);
 else if(el.type==='number'||k==='ticker.speed')o[last]=Math.max(1,+el.value||1);
 else o[last]=el.value;
}
/* branche les réglages communs dans un conteneur ; rerender() est rappelé après chaque modification */
function bindCommonSettings(root,rerender){
 root.addEventListener('change',e=>{const el=e.target;if(!el.dataset.c)return;setCommonPath(el.dataset.c,el);saveCommon();resetTicker();rerender();toast('Enregistré')});
 root.addEventListener('click',async e=>{
  const t=e.target.closest('[data-ca]');if(!t)return;const a=t.dataset.ca,st=common();
  if(a==='addSpecial'){st.specials.push({date:today(),closed:true,o:600,c:1080,label:''});saveCommon();rerender()}
  if(a==='delSpecial'){st.specials.splice(+t.dataset.i,1);saveCommon();rerender()}
  if(a==='addPeriod'){const f=$('#pFrom').value,to=$('#pTo').value,l=$('#pLabel').value.trim();if(!f||!to||to<f){toast('Choisissez une période valide',true);return}
   let n=0;for(let d=f;d<=to&&n<400;d=addD(d,1)){st.specials=st.specials.filter(x=>x.date!==d);st.specials.push({date:d,closed:true,o:600,c:1080,label:l});n++}saveCommon();rerender();toast(`${n} jour(s) de fermeture ajoutés`)}
  if(a==='addMsg'){st.ticker.messages.push({text:'',from:today(),to:''});saveCommon();rerender()}
  if(a==='delMsg'){st.ticker.messages.splice(+t.dataset.i,1);saveCommon();resetTicker();rerender()}
  if(a==='setPin'){if(await setPin())rerender()}
  if(a==='removePin'){if(await removePin())rerender()}
  if(a==='backupAll')backupAll();
  if(a==='restoreAll'){if(await restoreAll())location.reload()}
  if(a==='eraseAll'){if(await eraseAll())location.reload()}
 });
}

/* synchronisation entre onglets ouverts sur le même poste */
function onExternalChange(fn){window.addEventListener('storage',e=>{if(e.key&&e.key.startsWith(PREFIX)){if(e.key===COMMON_KEY)reloadCommon();resetTicker();fn(e.key)}})}

window.BIB={APP,$,pad,iso,pd,addD,today,nowMin,hm,dur,t2m,m2t,JOURS,MOIS,longDate,shortDate,monday,esc,norm,trunc,pct,fmtP,uid,clone,opts,
 read,write,common,saveCommon,reloadCommon,openRange,specialOf,toast,dialog,ask,unlock,lock,isUnlocked,setPin,
 download,csv,pickFile,backupAll,restoreAll,eraseAll,header,setActiveTab,ticker,tickerBase,tickerUpcoming,resetTicker,printHTML,
 commonSettingsHTML,bindCommonSettings,onExternalChange,LOGO};
})();
