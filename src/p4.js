
/* ================= connexion ================= */
let idleT=null,pollT=null,STATE={};
const FORMS=['fSetup','fLogin','fInvite','fRecover','recov'];
function showForm(id){FORMS.forEach(f=>$('#'+f).classList.toggle('hide',f!==id));$('#lgWait').classList.add('hide');const x=$('#'+id).querySelector('input:not([type=checkbox])');if(x)setTimeout(()=>x.focus(),50)}
async function showLogin(){
  $('#app').classList.add('hide');$('#login').classList.remove('hide');$('#lgWait').classList.remove('hide');FORMS.forEach(f=>$('#'+f).classList.add('hide'));
  try{STATE=await api('/state')}catch(e){$('#lgWait').textContent='Serveur injoignable : '+e.message+'. Vérifiez la connexion et rechargez la page.';return}
  $('#lgOrg').textContent=STATE.org||'';
  const m=(location.hash||'').match(/^#invite=([^~]+)~(.*)$/);
  if(m&&STATE.initialized)return showInvite(m[1],m[2]);
  if(!STATE.initialized){$('#lgTitle').textContent="Créer l'espace qualité";if(STATE.setupCodeRequired==='missing'){$('#lgWait').classList.remove('hide');$('#lgWait').innerHTML='<b>Espace non configuré.</b> Ajoutez la variable <code>SETUP_CODE</code> dans Netlify (Site configuration → Environment variables), redéployez, puis rechargez cette page.';return}showForm('fSetup');return}
  $('#lgTitle').textContent='Pilotage qualité';showForm('fLogin');
}
$('#fSetup').addEventListener('submit',async e=>{e.preventDefault();const p=$('#suP').value,er=$('#suErr');
  if(p.length<10)return er.textContent='Le mot de passe doit compter au moins 10 caractères.';if(p!==$('#suPb').value)return er.textContent='La confirmation ne correspond pas.';
  const id=$('#suId').value.trim().toLowerCase();if(!/^[a-z0-9._@-]{2,60}$/.test(id))return er.textContent='Identifiant : lettres minuscules, chiffres, point, tiret (2 caractères minimum).';
  er.textContent='Chiffrement en cours…';
  try{const org=$('#suOrg').value.trim()||'Établissement';RAW=crypto.getRandomValues(new Uint8Array(32));DKEY=await dataKey(RAW);
    const acc=await wrapRaw(p,RAW);const rk=code(25);const rec=await wrapRaw(rk,RAW);
    S=blankState(org);ME={id,nom:$('#suNom').value.trim()};logEv("Création de l'espace");
    await api('/setup',{setupCode:$('#suCode').value,org,account:{id,nom:$('#suNom').value.trim(),email:$('#suMail').value.trim(),role:$('#suRole').value,...acc},recovery:rec,data:await sealState(DKEY,S)});
    er.textContent='';$('#recovKey').textContent=rk.match(/.{1,5}/g).join('-');showForm('recov');
    $('#recovGo').onclick=async()=>{$('#lgId').value=id;$('#lgPass').value=p;await doLogin(id,p)};
  }catch(err){er.textContent=err.message}});
$('#recovOk').onchange=e=>{$('#recovGo').disabled=!e.target.checked};
$('#recovCopy').onclick=async()=>{try{await navigator.clipboard.writeText($('#recovKey').textContent);toast('Clé copiée')}catch(e){toast('Copie refusée : recopiez la clé à la main')}};
async function doLogin(id,pass){const er=$('#lgErr');er.textContent='Vérification…';$('#lgGo').disabled=true;
  try{id=id.trim().toLowerCase();const {salt}=await api('/salt',{id});const d=await derive(pass,salt);const r=await api('/login',{id,auth:d.auth});
    TOKEN=r.token;ME=r.me;ROLE=ME.role;RAW=await aesDec(d.kek,r.wrap);DKEY=await dataKey(RAW);
    const v=await api('/vault');Object.assign(SRV,v);S=Object.assign(blankState(v.org),await openState(DKEY,v.data));S.org=v.org;
    er.textContent='';$('#lgPass').value='';pending=false;logEv('Connexion');dirty();enterApp()}
  catch(err){TOKEN=null;er.textContent=err.message||'Connexion impossible';showForm('fLogin')}finally{$('#lgGo').disabled=false}}
$('#fLogin').addEventListener('submit',e=>{e.preventDefault();doLogin($('#lgId').value,$('#lgPass').value)});
$('#lgForgot').onclick=async()=>{const id=$('#lgId').value.trim();if(!id){$('#lgErr').textContent="Saisissez d'abord votre identifiant.";return}
  try{const r=await api('/forgot',{id});$('#lgErr').textContent='';toast(r.mailed?'Demande transmise par e-mail au gestionnaire des accès':'Demande enregistrée : prévenez votre gestionnaire des accès, qui vous enverra un lien de réinitialisation')}catch(e){toast(e.message)}};
$('#lgRecov').onclick=()=>{$('#rcId').value=$('#lgId').value;showForm('fRecover')};
document.querySelectorAll('[data-back]').forEach(b=>b.onclick=()=>showForm('fLogin'));
$('#fRecover').addEventListener('submit',async e=>{e.preventDefault();const er=$('#rcErr'),p=$('#rcP').value;if(p.length<10||p!==$('#rcPb').value)return er.textContent='Mot de passe trop court ou confirmation différente.';
  er.textContent='Vérification…';try{const rc=await api('/recovery',{});const d=await derive(normCode($('#rcKey').value),rc.salt);let raw;try{raw=await aesDec(d.kek,rc.wrap)}catch(x){throw new Error('Clé de secours incorrecte.')}
    const acc=await wrapRaw(p,raw);await api('/recover',{id:$('#rcId').value.trim().toLowerCase(),rauth:d.auth,...acc});er.textContent='';$('#lgId').value=$('#rcId').value.trim();showForm('fLogin');$('#lgErr').textContent='';$('#lgErr').insertAdjacentHTML('afterbegin','');toast('Nouveau mot de passe enregistré : connectez-vous');$('#lgPass').focus()}catch(x){er.textContent=x.message;er.scrollIntoView({block:'center'})}});
let INV=null;
async function showInvite(iid,part){$('#lgTitle').textContent='Activer mon accès';
  try{INV={...(await api('/invite/get',{iid})),iid,part}}catch(e){$('#lgWait').classList.remove('hide');$('#lgWait').textContent=e.message;return}
  $('#lgOrg').textContent=INV.org;const reset=INV.type==='reset';
  $('#ivInfo').innerHTML=reset?`Réinitialisation du mot de passe du compte <b>${esc(INV.id)}</b>, demandée par ${esc(INV.by)}.`:`${esc(INV.by)} vous invite comme <b>${esc(ROLEL[INV.role])}</b>${INV.email?' ('+esc(INV.email)+')':''}.`;
  $('#ivIdL').classList.toggle('hide',reset);$('#ivNomL').classList.toggle('hide',reset);if(!reset){$('#ivId').value=(INV.email||'').split('@')[0].toLowerCase().replace(/[^a-z0-9._-]/g,'');$('#ivNom').value=INV.nom||''}showForm('fInvite')}
$('#fInvite').addEventListener('submit',async e=>{e.preventDefault();const er=$('#ivErr'),p=$('#ivP').value;if(p.length<10||p!==$('#ivPb').value)return er.textContent='Mot de passe trop court (10 caractères) ou confirmation différente.';
  const id=INV.type==='reset'?INV.id:$('#ivId').value.trim().toLowerCase();if(!/^[a-z0-9._@-]{2,60}$/.test(id))return er.textContent='Identifiant : lettres minuscules, chiffres, point, tiret.';
  er.textContent='Activation…';try{const d=await derive(INV.part+'.'+normCode($('#ivCode').value),INV.salt);let raw;try{raw=await aesDec(d.kek,INV.wrap)}catch(x){throw new Error("Code d'activation incorrect.")}
    const acc=await wrapRaw(p,raw);await api('/invite/accept',{iid:INV.iid,iauth:d.auth,id,nom:$('#ivNom').value.trim(),...acc});history.replaceState(null,'',location.pathname);INV=null;er.textContent='';toast('Accès activé : bienvenue');await doLogin(id,p)}catch(x){er.textContent=x.message}});
function logout(msg){if(pending&&DKEY)saveNow();TOKEN=null;RAW=null;DKEY=null;S=null;R=null;ME=null;clearTimeout(idleT);clearInterval(pollT);if(location.hash)history.replaceState(null,'',location.pathname);showLogin();if(msg)toast(msg)}
function bumpIdle(){clearTimeout(idleT);idleT=setTimeout(()=>logout("Déconnexion automatique après 30 minutes d'inactivité"),30*60*1000)}
['click','keydown'].forEach(t=>document.addEventListener(t,()=>{if(DKEY)bumpIdle()},true));
async function poll(){if(!TOKEN||saving||pending||document.hidden)return;try{const v=await api('/version');if(v.version!==SRV.version){const fresh=await api('/vault');Object.assign(SRV,fresh);S=Object.assign(blankState(fresh.org),await openState(DKEY,fresh.data));const a=fresh.accounts.find(x=>x.id===fresh.updatedBy);if(!$('#dlg').classList.contains('hide'))return;rerender();toast('Mis à jour par '+(a?(a.nom||a.id):'un autre utilisateur'))}}catch(e){}}
function enterApp(){$('#login').classList.add('hide');$('#app').classList.remove('hide');$('#hOrg').textContent='Pilotage qualité · '+S.org;$('#hWho').textContent=(ME.nom||ME.id)+' · '+ROLEL[ROLE]+(ME.admin?' · gestionnaire des accès':'');bumpIdle();clearInterval(pollT);pollT=setInterval(poll,60000);route()}
function banner(){const b=$('#banner');if(!b)return;b.innerHTML=SRV.accounts.length<2?`<p class="ro-note" style="margin-top:14px">Un seul accès existe pour l'instant : ${ME.admin?'invitez au moins une seconde personne (menu <b>Accès</b>).':'demandez au gestionnaire d\'inviter une seconde personne.'} L'outil prévoit 2 à 5 accès.</p>`:''}

/* ================= navigation ================= */
const VIEWS=['accueil','grilles','manques','analyses','progression','plan','x4','jour'];
function route(){if(!S)return;if(/^#invite=/.test(location.hash))return;let v=(location.hash||'').slice(1);if(!VIEWS.includes(v))v='accueil';
  VIEWS.forEach(x=>$('#v-'+x).classList.toggle('hide',x!==v));document.querySelectorAll('#tabs a').forEach(a=>a.getAttribute('href')==='#'+v?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current'));
  banner();R=compute();if(R.N)PLAN=buildPlan();({accueil:vAccueil,grilles:vGrilles,manques:vManques,analyses:vAnalyses,progression:vProgression,plan:vPlan,x4:vX4,jour:vJour})[v]();}
window.addEventListener('hashchange',()=>{route();scrollTo(0,0)});
function rerender(){const y=scrollY;route();scrollTo(0,y)}
const emptyMsg=t=>`<div class="card" style="text-align:center;padding:30px"><h3>${t}</h3><p class="small">Importez les fichiers .json des grilles d'audit dans l'onglet <a href="#grilles">Grilles d'audit</a>${canForm()?', ou chargez les données d\'exemple pour découvrir l\'outil.':'.'}</p></div>`;
const kpi=(v,l,c)=>`<div class="kpi" style="--c:${c}"><b>${esc(v)}</b><span>${esc(l)}</span></div>`;
const bars=(o,p,n)=>{const t=o+p+n||1;return`<div class="bar" title="Oui ${o} · Partiel ${p} · Non ${n}"><span style="width:${o/t*100}%;background:var(--ok)"></span><span style="width:${p/t*100}%;background:var(--part)"></span><span style="width:${n/t*100}%;background:var(--ko)"></span></div>`};
const LEG3=`<div class="legend"><span><i style="background:var(--ok)"></i>Oui</span><span><i style="background:var(--part)"></i>Partiel</span><span><i style="background:var(--ko)"></i>Non</span></div>`;

/* ================= tableau de bord ================= */
function vAccueil(){
  const r=R,el=$('#v-accueil');
  if(!r.N){el.innerHTML=`<h2>Tableau de bord</h2><p class="lead">Bienvenue. Commencez par importer les grilles d'audit (responsable formation) et par évaluer X4 face au benchmark (responsable administratif).</p>${emptyMsg('Aucune grille importée')}${xBlockSummary()}`;return}
  const coll=r.issues.filter(i=>i.coll),pr=progressionData();
  const ts=toolStats();const rows=benchTable();const x=rows.find(x=>x.x4);const p=PROFILS.findIndex(q=>q[0]===S.profil);
  el.innerHTML=`<h2>${esc(S.org)} : où en est la qualité ?</h2>
  <p class="lead">${r.N} grille${r.N>1?'s':''} d'audit consolidée${r.N>1?'s':''} du ${fdate(r.auds[0].date)} au ${fdate(r.auds[r.N-1].date)}. Conformité globale de ${pc(r.rate)}, complétude moyenne des grilles de ${pc(r.comp)}${pr.ok?`, ${pr.delta>=0?'en progression':'en recul'} de ${Math.abs(Math.round(pr.delta*100))} points entre la première et la seconde période`:''}.</p>
  <div class="kpis">${kpi(pc(r.rate),'conformité globale',scol(r.rate))}${kpi(pc(r.comp),'complétude moyenne des grilles',scol(r.comp))}${kpi(r.D.ncmaj,'NC majeures prononcées','var(--ko)')}${kpi(r.D.ncmin,'NC mineures prononcées','var(--part)')}${kpi(coll.length,'problèmes collectifs','#7A6650')}${kpi(pr.ok?sgn(pr.delta):'—','progression de la conformité',pr.ok?(pr.delta>=0?'var(--ok)':'var(--ko)'):'var(--taupe)')}${kpi(x?fr(x.prof[p])+' / 20':'—',`note ${tnom()} (profil ${PROFILS[p][1].toLowerCase()})`,'var(--bleu)')}</div>
  <div class="g2">
    <div class="card"><h3>Profil par critère</h3><div class="fig">${radarSvg([1,2,3,4,5,6,7].map(c=>r.crit[c].rate),pr.ok?[1,2,3,4,5,6,7].map(c=>pr.A.crit[c].rate):null)}</div>${pr.ok?'<div class="legend"><span><i style="background:#175E3D"></i>Seconde période</span><span><i style="background:#AF9A83"></i>Première période</span></div>':''}</div>
    <div class="card"><h3>À traiter en priorité</h3><ul class="list">${coll.slice(0,7).map(i=>`<li><span class="pill" style="background:${i.prio==='Haute'?'var(--ko)':i.prio==='Moyenne'?'var(--part)':'var(--lierre)'}">${i.n}</span><span>${i.pid===null?'Non-conformité prononcée':esc(ptLabel(i.n,i.pid))}<br><span class="small">${esc(TIT[i.n])} · ${i.fails}/${i.seen||i.fails} grilles</span></span><b>${i.score}</b></li>`).join('')||'<li><span></span><span class="small">Aucun problème collectif.</span><span></span></li>'}</ul><p class="small" style="margin-top:8px"><a href="#plan">Voir le plan d'action</a> · <a href="#manques">Voir ce qui manque dans les grilles</a></p></div>
  </div>
  <div class="g2">
    <div class="card"><h3>Grilles à compléter</h3>${r.auds.map((a,k)=>{const g=r.G[k];return`<div class="crow"><div class="lb"><b>G${k+1}</b> · ${esc(a.nom||a.file)}<small>${esc(fdate(a.date))} · ${esc(a.auditeur||'auditeur ?')}</small></div><div class="bar"><span style="width:${g.score}%;background:${scol(g.score/100)}"></span></div><div class="pc" style="color:${scol(g.score/100)}">${g.score}/100</div></div>`}).join('')}<p class="small">Indice de complétude : points renseignés, preuves, décisions et données préalables.</p></div>
    ${xBlockSummary(true)}
  </div>`;
}
function xBlockSummary(inGrid){const ts=toolStats();const rows=benchTable();const x=rows.find(x=>x.x4);const p=PROFILS.findIndex(q=>q[0]===S.profil);
  const body=x?`<p>${esc(tnom())} obtient <b>${fr(x.prof[p])} / 20</b> pour le profil « ${PROFILS[p][1]} », soit le rang <b>${rankOf(rows,x.prof[p],r=>r.prof[p])}</b> sur 23 logiciels comparés. Fonctions de pilotage : ${x.fp} / 22 points. Chronologies : ${fr(x.bb)} / 16 en BtoB et ${fr(x.bc)} / 16 en BtoC.</p><p class="small">Fonctionnalités Qualiopi évaluées : ${ts.ev}/${FEAT.length}, couverture ${pc(ts.cover)}.</p>`:`<p class="small">${esc(tnom())} n'est pas encore évalué face au benchmark.${canAdm()?' Rendez-vous dans l\'onglet X4 et benchmark.':' Le responsable administratif renseigne cette partie.'}</p>`;
  return`<div class="card${inGrid?'':' mt'}"><h3>${esc(tnom())} face au marché</h3>${body}<p class="small"><a href="#x4">Ouvrir la comparaison</a></p></div>`}
function radarSvg(vals,prev){const W=420,H=380,cx=W/2,cy=H/2+6,Rr=128,ang=i=>-Math.PI/2+i*2*Math.PI/7,P=(i,v)=>[cx+Math.cos(ang(i))*Rr*v,cy+Math.sin(ang(i))*Rr*v];let g='';
  [.25,.5,.75,1].forEach(v=>{g+=`<polygon points="${[0,1,2,3,4,5,6].map(i=>P(i,v).join(',')).join(' ')}" fill="none" stroke="var(--line)"/>`});g+=`<text x="${cx+4}" y="${cy-Rr*.5-3}" font-size="10" fill="var(--muted)">50 %</text><text x="${cx+4}" y="${cy-Rr-3}" font-size="10" fill="var(--muted)">100 %</text>`;
  for(let i=0;i<7;i++){const [x,y]=P(i,1);g+=`<line x1="${cx}" y1="${cy}" x2="${x}" y2="${y}" stroke="var(--line)"/>`}
  if(prev)g+=`<polygon points="${prev.map((v,i)=>P(i,v??0).join(',')).join(' ')}" fill="rgba(175,154,131,.18)" stroke="#AF9A83" stroke-width="2" stroke-dasharray="5 4"/>`;
  const pts=vals.map((v,i)=>P(i,v??0));g+=`<polygon points="${pts.map(p=>p.join(',')).join(' ')}" fill="rgba(23,94,61,.22)" stroke="#175E3D" stroke-width="2.5"/>`;
  pts.forEach((p,i)=>{g+=`<circle cx="${p[0]}" cy="${p[1]}" r="6" fill="${vals[i]==null?'var(--na)':scol(vals[i])}" stroke="var(--card)" stroke-width="2"><title>Critère ${i+1} : ${pc(vals[i])}</title></circle>`;const [lx,ly]=P(i,1.22);g+=`<text x="${lx}" y="${ly}" text-anchor="${Math.abs(lx-cx)<10?'middle':lx>cx?'start':'end'}" font-size="12" font-weight="700" fill="${CCOL[i+1]}">C${i+1} · ${pc(vals[i])}</text>`});
  return`<svg viewBox="-24 0 ${W+48} ${H}" role="img" aria-label="Radar des 7 critères">${g}</svg>`}

/* ================= grilles ================= */
function vGrilles(){
  const el=$('#v-grilles');const L=[...S.audits].sort((a,b)=>(a.data.date||'').localeCompare(b.data.date||''));const act=active();
  el.innerHTML=`<h2>Grilles d'audit</h2><p class="lead">Toutes les grilles d'audit récupérées (fichiers .json exportés depuis la grille V10). Décochez une grille pour l'exclure des calculs sans la supprimer. Un même audit réimporté remplace l'ancien.</p>
  ${canForm()?`<div class="drop" id="drop"><b style="color:var(--hv)">Déposez ici les fichiers .json des grilles</b><br><span class="small">ou</span> <label class="btn sm" for="fIn" style="margin-top:6px">Choisir des fichiers</label><input type="file" id="fIn" accept=".json,application/json" multiple class="hide"></div>
  <p class="small" style="margin-top:8px">${S.audits.some(x=>x.data.id.startsWith('demo-'))?'<button class="sm" type="button" id="bDemoOff">Retirer les données d\'exemple</button>':'<button class="sm" type="button" id="bDemo">Charger des données d\'exemple (fictives)</button>'}</p>`:roNote('form')}
  <div class="card scroll mt">${L.length?`<table class="stack"><thead><tr><th>Incluse</th><th>Réf.</th><th>Audit</th><th>Date</th><th>Type</th><th>Auditeur</th><th>Formations échantillonnées</th><th class="num">Conformité</th><th class="num">Complétude</th><th></th></tr></thead><tbody>${L.map(x=>{const d=x.data,k=act.indexOf(d),g=gridInfo(d);return`<tr><td><input type="checkbox" data-on="${esc(x.key)}" ${x.on?'checked':''} ${canForm()?'':'disabled'} aria-label="Inclure" style="width:22px;height:22px;min-height:0"></td><td><b>${k>=0?'G'+(k+1):'—'}</b></td><td>${esc(d.nom||x.file)}<br><span class="small">${esc(d.org)}</span></td><td>${esc(fdate(d.date))}</td><td>${esc(d.type)}</td><td>${esc(d.auditeur)}</td><td class="small">${d.ech.map(e=>esc(e.titre||'(sans intitulé)')+' <span class="tag t-n">'+e.cat+'</span>').join('<br>')||'—'}</td><td class="num"><b style="color:${scol(g.rate)}">${pc(g.rate)}</b></td><td class="num"><b style="color:${scol(g.score/100)}">${g.score}/100</b></td><td>${canForm()?`<button class="sm" type="button" data-del="${esc(x.key)}">Retirer</button>`:''}</td></tr>`}).join('')}</tbody></table>`:'<p class="small" style="margin:0">Aucune grille importée.</p>'}</div>
  <div class="card mt"><h3>Journal</h3><p class="small">Dernières opérations enregistrées dans l'espace.</p><ul class="small" style="margin:6px 0 0;padding-left:18px">${(S.journal||[]).slice(0,12).map(j=>`<li>${esc(new Date(j.d).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'}))} · ${esc(j.u||ROLEL[j.r]||'')} · ${esc(j.t)}</li>`).join('')}</ul></div>`;
  if(canForm()){const dz=$('#drop');$('#fIn').onchange=e=>{addFiles([...e.target.files]);e.target.value=''};
    ['dragenter','dragover'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.add('over')}));['dragleave','drop'].forEach(t=>dz.addEventListener(t,e=>{e.preventDefault();dz.classList.remove('over')}));
    dz.addEventListener('drop',e=>{const f=[...(e.dataTransfer.files||[])].filter(f=>/\.json$/i.test(f.name));f.length?addFiles(f):toast('Déposez des fichiers .json')});
    if($('#bDemo'))$('#bDemo').onclick=()=>{demoAudits().forEach(d=>{S.audits=S.audits.filter(x=>x.key!==d.id+'|'+d.date);S.audits.push({key:d.id+'|'+d.date,file:'exemple',on:true,data:d,t:Date.now()});delete S.deleted[d.id+'|'+d.date]});logEv('Chargement des données d\'exemple');dirty();rerender();toast('Six grilles fictives chargées')};
    if($('#bDemoOff'))$('#bDemoOff').onclick=()=>{S.audits.filter(x=>x.data.id.startsWith('demo-')).forEach(x=>S.deleted[x.key]=Date.now());S.audits=S.audits.filter(x=>!x.data.id.startsWith('demo-'));logEv('Retrait des données d\'exemple');dirty();rerender()}}
}
async function addFiles(files){let ok=0,bad=0;for(const f of files){try{const j=JSON.parse(await f.text());const list=Array.isArray(j)?j:[j];for(const a of list){if(!looksLikeAudit(a)){bad++;continue}const d=normalize(a,f.name);const key=d.id+'|'+d.date;S.audits=S.audits.filter(x=>x.key!==key);S.audits.push({key,file:f.name,on:true,data:d,added:new Date().toISOString(),t:Date.now()});delete S.deleted[key];ok++}}catch(e){bad++}}
  if(ok)logEv(`Import de ${ok} grille${ok>1?'s':''}`);dirty();rerender();toast(ok?`${ok} grille${ok>1?'s':''} importée${ok>1?'s':''}${bad?` · ${bad} fichier(s) ignoré(s)`:''}`:'Aucune grille reconnue')}

/* ================= débrief des manques ================= */
function vManques(){
  const r=R,el=$('#v-manques');if(!r.N){el.innerHTML=`<h2>Débrief des manques</h2>${emptyMsg('Aucune grille à analyser')}`;return}
  const tot=(f)=>r.G.reduce((a,g)=>a+f(g),0);
  const agg={};r.G.forEach(g=>{g.noDec.forEach(n=>(agg[n]=agg[n]||{d:0,p:0,s:0}).d++);g.noProof.forEach(n=>(agg[n]=agg[n]||{d:0,p:0,s:0}).p++);g.notStarted.forEach(n=>(agg[n]=agg[n]||{d:0,p:0,s:0}).s++)});
  const topAgg=Object.entries(agg).map(([n,v])=>({n:+n,...v,t:v.d+v.p+v.s})).sort((a,b)=>b.t-a.t).slice(0,10);
  const li=(arr,f)=>arr.length?`<ul>${arr.map(f).join('')}</ul>`:'';
  el.innerHTML=`<h2>Débrief des manques</h2><p class="lead">Ce qu'il manque dans chaque grille pour qu'elle soit exploitable le jour de l'audit : points non renseignés, décisions non prises, indicateurs sans preuve, échantillons incomplets, données préalables non vérifiées. Les indicateurs attendus sont calculés avec les règles d'applicabilité de la grille V10 (catégories, FOAD, RNCP, alternance, sous-traitance…).</p>
  <div class="kpis">${kpi(pc(r.comp),'points renseignés (moyenne)',scol(r.comp))}${kpi(tot(g=>g.exp-g.ans),'points restant à renseigner','var(--part)')}${kpi(tot(g=>g.noDec.length),'indicateurs sans décision','#7A6650')}${kpi(tot(g=>g.noProof.length),'indicateurs sans preuve','var(--ko)')}${kpi(tot(g=>g.ech.length),'manques sur les échantillons','var(--bleu)')}${kpi(tot(g=>g.preMiss.length),'données préalables non vérifiées','var(--taupe)')}</div>
  <div class="card scroll mt"><h3>Complétude par grille</h3><table class="stack"><thead><tr><th>Grille</th><th class="num">Points renseignés</th><th class="num">Décisions</th><th class="num">Indicateurs avec preuve</th><th class="num">Données préalables</th><th class="num">Indice</th></tr></thead><tbody>${r.auds.map((a,k)=>{const g=r.G[k];return`<tr><td><b>G${k+1}</b> · ${esc(a.nom||a.file)}<br><span class="small">${esc(fdate(a.date))} · ${esc(a.auditeur)}</span></td><td class="num">${g.ans}/${g.exp} · <b style="color:${scol(g.comp)}">${pc(g.comp)}</b></td><td class="num">${g.decided}/${g.applic}</td><td class="num">${g.withProof}/${g.applic}</td><td class="num">${g.preTot-g.preMiss.length}/${g.preTot}</td><td class="num"><b style="color:${scol(g.score/100)}">${g.score}/100</b></td></tr>`}).join('')}</tbody></table></div>
  <div class="card mt"><h3>Indicateurs le plus souvent incomplets</h3><p class="small">Nombre de grilles où l'indicateur n'a pas de décision, pas de preuve ou n'a pas été commencé.</p>${topAgg.length?`<table class="stack"><thead><tr><th>Indicateur</th><th class="num">Sans décision</th><th class="num">Sans preuve</th><th class="num">Non commencé</th></tr></thead><tbody>${topAgg.map(x=>`<tr><td><b>${x.n}</b> · ${esc(TIT[x.n])}</td><td class="num">${x.d||''}</td><td class="num">${x.p||''}</td><td class="num">${x.s||''}</td></tr>`).join('')}</tbody></table>`:'<p class="small">Aucun manque récurrent.</p>'}</div>
  <h3 class="mt" style="margin-top:24px">Détail par grille</h3>
  ${r.auds.map((a,k)=>{const g=r.G[k];const n=g.id.length+g.ech.length+g.preMiss.length+g.notStarted.length+g.partial.length+g.noDec.length+g.noProof.length+g.noPrUnit.length+g.ncNoCom.length+g.trans.length;
    return`<details class="miss" style="--c:${scol(g.score/100)}" ${k===r.N-1?'open':''}><summary style="cursor:pointer"><h3 style="display:inline-flex">G${k+1} · ${esc(a.nom||a.file)} <span class="tag ${g.score>=85?'t-b':g.score>=65?'t-m':'t-h'}">${g.score}/100</span> <span class="small" style="font-weight:500">${n} élément${n>1?'s':''} à compléter</span></h3></summary>
    ${g.id.length?`<p><b>Identification</b> : ${esc(g.id.join(', '))}</p>`:''}
    ${g.ech.length?`<p><b>Échantillonnage</b></p>${li(g.ech,x=>`<li>${esc(x)}</li>`)}`:''}
    ${g.preMiss.length?`<p><b>Données préalables non cochées</b> (${g.preMiss.length}/${g.preTot})</p>${li(g.preMiss,x=>`<li>${esc(x)}</li>`)}`:''}
    ${g.notStarted.length?`<p><b>Indicateurs applicables non commencés</b> : ${g.notStarted.map(n=>`${n} <span class="small">(${esc(TIT[n])})</span>`).join(', ')}</p>`:''}
    ${g.partial.length?`<p><b>Indicateurs incomplets</b> (points restant à renseigner)</p>${li(g.partial,([n,m])=>`<li>Ind. ${n} · ${esc(TIT[n])} : ${m} point${m>1?'s':''} — <span class="small">${esc(g.per[n].unans.slice(0,3).join(' ; '))}${g.per[n].unans.length>3?' ; …':''}</span></li>`)}`:''}
    ${g.noDec.length?`<p><b>Sans décision</b> : ind. ${g.noDec.join(', ')}</p>`:''}
    ${g.noProof.length?`<p><b>Sans aucune preuve rattachée</b> : ind. ${g.noProof.join(', ')}</p>`:''}
    ${g.noPrUnit.length?`<p><b>Échantillons sans preuve</b></p>${li(g.noPrUnit,([n,u])=>`<li>Ind. ${n} : ${esc(u.join(', '))}</li>`)}`:''}
    ${g.ncNoCom.length?`<p><b>Non-conformités sans commentaire</b> : ind. ${g.ncNoCom.join(', ')}</p>`:''}
    ${g.defNoIdea.length?`<p class="small"><b>Défauts sans piste d'amélioration notée</b> : ind. ${g.defNoIdea.join(', ')}</p>`:''}
    ${g.trans.length?`<p><b>Obligations transverses</b> : ${esc(g.trans.join(' ; '))}</p>`:''}
    ${n?'':'<p class="small">Grille complète.</p>'}</details>`}).join('')}`;
}
