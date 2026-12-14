
/* ================= constantes ================= */
const CRIT={1:"Information du public",2:"Objectifs et adaptation des prestations",3:"Adaptation aux publics",4:"Adéquation des moyens",5:"Qualification des personnels",6:"Environnement professionnel",7:"Appréciations et réclamations"};
const CCOL={1:"#175E3D",2:"#3F8F6B",3:"#5C8E2A",4:"#2F6F8C",5:"#AF9A83",6:"#7A6650",7:"#C08A2E"};
const TIT={1:"Information du public",2:"Indicateurs de résultats",3:"Résultats des certifications",4:"Analyse du besoin",5:"Objectifs opérationnels",6:"Contenus et modalités",7:"Adéquation à la certification",8:"Positionnement à l'entrée",9:"Conditions de déroulement",10:"Adaptation de la prestation",11:"Évaluation de l'atteinte des objectifs",12:"Engagement et prévention des ruptures",13:"Articulation en alternance",14:"Accompagnement socio-pro et citoyenneté",15:"Droits et devoirs des apprentis",16:"Présentation à la certification",17:"Moyens humains et techniques",18:"Coordination des intervenants",19:"Ressources pédagogiques",20:"Référents et conseil de perfectionnement",21:"Compétences des intervenants",22:"Développement des compétences",23:"Veille légale et réglementaire",24:"Veille emplois et métiers",25:"Veille pédagogique et technologique",26:"Réseau handicap",27:"Sous-traitance et portage",28:"Partenaires socio-économiques",29:"Insertion professionnelle",30:"Recueil des appréciations",31:"Traitement des réclamations",32:"Amélioration continue",33:"Évaluation des enseignements"};
const BYN={};IND.forEach(i=>BYN[i.n]=i);
const IC={};IND.forEach(i=>IC[i.n]=i.c);
const MAJ=new Set(IND.filter(i=>!i.grad).map(i=>i.n));
const PTL={};IND.forEach(i=>{PTL[i.n]={};i.p.forEach(p=>PTL[i.n][p[0]]=p[1])});
const ptLabel=(n,id)=>(PTL[n]&&PTL[n][id]||('Point '+id)).replace(/^L'information est exhaustive : /,'').replace(/\.$/,'');
const DECL={conforme:"Conforme",ncmin:"NC mineure",ncmaj:"NC majeure",na:"Non applicable"};
const CATL={AFC:"Actions de formation",BC:"Bilans de compétences",VAE:"VAE",CFA:"Apprentissage"};
const PROOF={1:"Programmes, site et catalogue à jour, datés et versionnés",2:"Procédure et outils d'analyse du besoin et de définition des objectifs",3:"Procédures, livrets et outils de positionnement, d'évaluation et de suivi",4:"Inventaire des moyens, organigramme fonctionnel, ressources accessibles",5:"Grille de compétences, CV à jour, plan de développement des compétences",6:"Tableau de veille, comptes rendus d'exploitation, annuaire de partenaires",7:"Questionnaires avec relances, registre des réclamations, plan d'amélioration"};
/* fonctionnalités d'un outil de gestion utiles à Qualiopi : id, libellé, indicateurs, paramétrage conseillé, solution de contournement */
const FEAT=[
 ['cat','Catalogue et fiches programmes publiés',[1],"publier des fiches programmes complètes (prérequis, objectifs, durée, modalités, délais, tarifs, contacts, accessibilité) datées à chaque mise à jour",'modèle de programme versionné publié sur le site'],
 ['res','Calcul et diffusion des indicateurs de résultats',[2,3],"paramétrer le calcul automatique des taux (satisfaction, réussite, abandon, insertion) par formation et leur diffusion",'tableau annuel des résultats avec méthode de calcul, publié'],
 ['bes','Analyse du besoin et entretien préalable',[4,5],"rendre obligatoire le questionnaire d'analyse du besoin (bénéficiaire, entreprise, handicap) avant la convention",'formulaire en ligne archivé au dossier du stagiaire'],
 ['pos',"Positionnement et évaluation à l'entrée",[8],"associer un test de positionnement envoyé automatiquement à l'inscription",'test papier ou en ligne classé au dossier'],
 ['acc',"Convocation et livret d'accueil automatiques",[9],"automatiser convocation, livret d'accueil, règlement intérieur et conditions de déroulement",'kit d\'accueil envoyé par mail avec accusé de lecture'],
 ['ada','Parcours personnalisé et adaptation (dont handicap)',[6,10],"tracer les adaptations décidées (rythme, contenus, compensation du handicap) dans la fiche stagiaire",'fiche d\'adaptation signée et classée'],
 ['ema',"Émargement numérique et suivi d'assiduité",[11,12,19],"activer l'émargement numérique par demi-journée et le tableau d'assiduité",'feuilles d\'émargement scannées'],
 ['eva','Évaluations des acquis et attestations',[11],"rattacher les évaluations de fin de formation aux sessions et générer les attestations",'grilles d\'évaluation et attestations Word'],
 ['dec','Alertes de décrochage et relances',[12],"paramétrer des alertes (absences, inactivité FOAD) et tracer les relances",'tableau de suivi des absences et relances'],
 ['frm','Fiches intervenants (CV, compétences, habilitations)',[17,18,21],"tenir une fiche par formateur : CV à jour, compétences, habilitations, évaluations",'dossier partagé par formateur avec CV daté'],
 ['dev',"Plan de développement des compétences de l'équipe",[22],"saisir le plan de formation de l'équipe (dont pédagogie et VSS) et l'historique",'tableau du plan de formation interne'],
 ['vei','Veille et diffusion interne tracée',[23,24,25],"créer un fil de veille (réglementaire, métiers, pédagogique) avec diffusion et décisions tracées",'tableau de veille partagé et comptes rendus'],
 ['par','Annuaire des partenaires (handicap, socio-économiques)',[26,28],"créer l'annuaire des partenaires avec modalités de recours et historique",'annuaire et fiche procédure handicap'],
 ['sst','Suivi des sous-traitants',[27],"rattacher aux sous-traitants contrats, preuves Qualiopi et contrôles",'dossier sous-traitance et grille de contrôle'],
 ['sat','Questionnaires de satisfaction avec relances',[30],"programmer questionnaires à chaud et à froid (stagiaires, entreprises, financeurs, formateurs) avec relance automatique",'questionnaires en ligne et relances tracées'],
 ['rec','Registre des réclamations et aléas',[31],"ouvrir le registre des réclamations et aléas avec réponse, délai et action",'registre des réclamations'],
 ['ame',"Plan d'amélioration continue",[32,33],"alimenter un tableau d'amélioration continue depuis questionnaires et réclamations",'tableau d\'amélioration continue partagé'],
 ['lms',"Accès FOAD / LMS et traçabilité de l'activité",[9,17,19],"connecter le LMS et exporter les traces d'activité (connexions, progression, assistance)",'exports manuels du LMS par session'],
 ['alt',"Suivi de l'alternance (livret, visites, maîtres d'apprentissage)",[13,14,15,20],"suivre livret, visites en entreprise, missions et retours des maîtres d'apprentissage",'livret papier et comptes rendus de visite'],
 ['cer','Certifications : blocs, épreuves, jurys, inscriptions',[3,7,16],"rattacher les formations aux fiches RNCP/RS, épreuves, jurys et résultats",'tableau des sessions de certification'],
 ['ged','Classement des preuves par indicateur',[],"classer chaque document produit dans le dossier de preuves de l'indicateur",'arborescence de dossiers par indicateur'],
 ['bpf','Pilotage, BPF et exports',[],"utiliser tableaux de bord et export BPF pour piloter l'activité",'tableaux de pilotage']];
const TST=[['nv','Non vérifié','#B2A8A1'],['ok','Utilisée et paramétrée','#2E7D4F'],['part','Utilisée partiellement','#D08A1E'],['dispo','Disponible, non utilisée','#2F6F8C'],['abs',"Absente de l'outil",'#B23A33']];
const TSTL=Object.fromEntries(TST.map(x=>[x[0],x[1]])),TSTC=Object.fromEntries(TST.map(x=>[x[0],x[2]]));
const COV=[['c','Couvert',2,'#2E7D4F'],['p','Partiel',1,'#D08A1E'],['a','Absent',0,'#B23A33'],['nv','Non vu',0,'#B2A8A1']];
const COVV=Object.fromEntries(COV.map(x=>[x[0],x[2]])),COVC=Object.fromEntries(COV.map(x=>[x[0],x[3]])),COVL=Object.fromEntries(COV.map(x=>[x[0],x[1]]));

/* ================= utilitaires ================= */
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pc=x=>x==null||isNaN(x)?'—':Math.round(x*100)+' %';
const sgn=x=>x==null||isNaN(x)?'—':(x>0?'+':'')+Math.round(x*100)+' pts';
const fdate=d=>{if(!d)return'—';const t=new Date(d);return isNaN(t)?d:t.toLocaleDateString('fr-FR')};
const half=x=>Math.round(x*2)/2;
const fr=x=>String(x).replace('.',',');
const stars=n=>'★'.repeat(Math.max(0,Math.min(5,n)))+'☆'.repeat(5-Math.max(0,Math.min(5,n)));
const mean=a=>a.length?a.reduce((x,y)=>x+y,0)/a.length:null;
const median=a=>{if(!a.length)return null;const s=[...a].sort((x,y)=>x-y),m=s.length>>1;return s.length%2?s[m]:(s[m-1]+s[m])/2};
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
let tT;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tT);tT=setTimeout(()=>t.classList.remove('show'),3200)}
function scol(s){if(s==null)return'var(--alt)';const st=[[0,[178,58,51]],[.6,[178,58,51]],[.8,[208,138,30]],[.93,[92,142,42]],[1,[23,94,61]]];let a=st[0],b=st[st.length-1];for(let i=0;i<st.length-1;i++)if(s>=st[i][0]&&s<=st[i+1][0]){a=st[i];b=st[i+1];break}const t=b[0]===a[0]?0:(s-a[0])/(b[0]-a[0]);return'rgb('+a[1].map((v,i)=>Math.round(v+(b[1][i]-v)*t)).join(',')+')'}
function ask(title,html,ok='Valider'){return new Promise(res=>{$('#dlgNo').classList.remove('hide');$('#dlgT').textContent=title;$('#dlgB').innerHTML=html;$('#dlgOk').textContent=ok;$('#dlg').classList.remove('hide');const f=$('#dlgB').querySelector('input,select,textarea');(f||$('#dlgOk')).focus();
  const done=v=>{$('#dlg').classList.add('hide');$('#dlgOk').onclick=$('#dlgNo').onclick=null;document.removeEventListener('keydown',kd);res(v)};
  const kd=e=>{if(e.key==='Escape')done(false);if(e.key==='Enter'&&e.target.tagName==='INPUT'){e.preventDefault();done(true)}};document.addEventListener('keydown',kd);
  $('#dlgOk').onclick=()=>done(true);$('#dlgNo').onclick=()=>done(false)})}
async function download(name,blob){
  if(window.claude&&typeof window.claude.use==='function'){let dl=null;try{dl=await window.claude.use('downloads')}catch(e){}
    if(dl){try{await dl.save({filename:name,data:blob});toast('Fichier enregistré : '+name);return}catch(e){try{await dl.save({filename:name,data:new Uint8Array(await blob.arrayBuffer())});toast('Fichier enregistré : '+name);return}catch(e2){toast('Enregistrement annulé ou refusé');return}}}}
  try{const u=URL.createObjectURL(blob);const a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),4000);toast('Fichier généré : '+name)}catch(e){toast('Téléchargement impossible dans cette vue')}}
const stamp=()=>new Date().toISOString().slice(0,10);
const slug=s=>String(s||'').replace(/[\\/:*?"<>|]/g,'').trim();

/* ================= chiffrement et serveur ================= */
const enc=new TextEncoder(),dec=new TextDecoder();
const b64=u=>{let s='';const b=new Uint8Array(u);for(let i=0;i<b.length;i+=0x8000)s+=String.fromCharCode.apply(null,b.subarray(i,i+0x8000));return btoa(s)};
const ub64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const rnd64=n=>b64(crypto.getRandomValues(new Uint8Array(n)));
const b64u=u=>b64(u).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
/* une seule dérivation PBKDF2 donne la clé de chiffrement (KEK) et la clé d'authentification envoyée au serveur */
async function derive(secret,salt){const base=await crypto.subtle.importKey('raw',enc.encode(secret),'PBKDF2',false,['deriveBits']);const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',salt:ub64(salt),iterations:310000,hash:'SHA-256'},base,512));
  return{kek:await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']),auth:b64(bits.slice(32))}}
async function aesEnc(key,bytes){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,bytes);return{iv:b64(iv),ct:b64(ct)}}
async function aesDec(key,o){return new Uint8Array(await crypto.subtle.decrypt({name:'AES-GCM',iv:ub64(o.iv)},key,ub64(o.ct)))}
const dataKey=raw=>crypto.subtle.importKey('raw',raw,'AES-GCM',false,['encrypt','decrypt']);
async function gz(bytes,inv){if(typeof CompressionStream==='undefined')return null;const s=new Blob([bytes]).stream().pipeThrough(inv?new DecompressionStream('gzip'):new CompressionStream('gzip'));return new Uint8Array(await new Response(s).arrayBuffer())}
async function sealState(key,state){const raw=enc.encode(JSON.stringify(state));const z=await gz(raw);const o=await aesEnc(key,z||raw);if(z)o.z=1;return o}
async function openState(key,o){let b=await aesDec(key,o);if(o.z)b=await gz(b,true);return JSON.parse(dec.decode(b))}
/* emballe la clé de données pour un secret (mot de passe, clé de secours, code d'invitation) */
async function wrapRaw(secret,raw){const salt=rnd64(16);const d=await derive(secret,salt);return{salt,wrap:await aesEnc(d.kek,raw),auth:d.auth}}
const ALPH='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const code=n=>Array.from(crypto.getRandomValues(new Uint8Array(n)),x=>ALPH[x%32]).join('');
const normCode=s=>String(s||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
let TOKEN=null,ME=null,RAW=null,DKEY=null,ROLE='form',S=null,SRV={version:0,accounts:[],invites:[],org:'',mail:false};
async function api(path,body,method){const r=await fetch('/api'+path,{method:method||(body?'POST':'GET'),headers:{'content-type':'application/json',...(TOKEN?{authorization:'Bearer '+TOKEN}:{})},body:body?JSON.stringify(body):undefined});let j={};try{j=await r.json()}catch(e){}
  if(r.status===401&&TOKEN&&!/\/(login|me\/password)$/.test(path)){logout('Session expirée : reconnectez-vous');throw new Error(j.error||'Session expirée')}
  if(!r.ok&&!(r.status===409&&j.conflict)){const e=new Error(j.error||('Erreur '+r.status));e.status=r.status;throw e}return j}
/* enregistrement : envoi au serveur avec contrôle de version, fusion en cas de modification concurrente */
let saveT=null,saving=false,pending=false,lastSync=0;
function setSync(t){const e=$('#sync');if(e)e.textContent=t}
function dirty(){pending=true;setSync('Modifications en attente…');clearTimeout(saveT);saveT=setTimeout(saveNow,900)}
async function saveNow(){if(!DKEY||!S||saving)return;if(!pending)return;saving=true;setSync('Enregistrement…');
  try{for(let k=0;k<4;k++){S.updated=Date.now();pending=false;const r=await api('/vault',{base:SRV.version,data:await sealState(DKEY,S),org:S.org},'PUT');
      if(r.conflict){const fresh=await api('/vault');const theirs=await openState(DKEY,fresh.data);Object.assign(SRV,fresh);S=mergeStates(S,theirs);pending=true;toast('Modifications d\'un autre utilisateur intégrées');continue}
      SRV.version=r.version;SRV.updated=r.updated;SRV.updatedBy=ME.id;lastSync=Date.now();setSync('Enregistré '+new Date().toLocaleTimeString('fr-FR',{hour:'2-digit',minute:'2-digit'}));break}
  }catch(e){pending=true;setSync('Non enregistré : '+e.message);clearTimeout(saveT);saveT=setTimeout(saveNow,15000)}finally{saving=false}
  if(pending&&!saving){clearTimeout(saveT);saveT=setTimeout(saveNow,900)}}
/* fusion de deux états : grilles réunies (sauf suppressions), le plus récent l'emporte pour X4, le plan et les réglages */
function mergeStates(mine,theirs){const o=Object.assign(blankState(mine.org),mine);const del=Object.assign({},theirs.deleted||{},mine.deleted||{});o.deleted=del;
  const by=new Map();[...(theirs.audits||[]),...(mine.audits||[])].forEach(x=>{const p=by.get(x.key);if(!p||(x.t||0)>=(p.t||0))by.set(x.key,x)});
  o.audits=[...by.values()].filter(x=>!del[x.key]||(x.t||0)>del[x.key]);
  if((theirs.x4?.t||0)>(mine.x4?.t||0))o.x4=theirs.x4;if((theirs.outil?.t||0)>(mine.outil?.t||0))o.outil=theirs.outil;
  o.plan=Object.assign({},mine.plan);Object.entries(theirs.plan||{}).forEach(([k,v])=>{if(!o.plan[k]||(v.t||0)>(o.plan[k].t||0))o.plan[k]=v});
  const sn=new Map();[...(theirs.snaps||[]),...(mine.snaps||[])].forEach(x=>sn.set(x.id,x));o.snaps=[...sn.values()].filter(x=>!del['snap:'+x.id]).sort((a,b)=>a.date.localeCompare(b.date));
  if((theirs.settingsT||0)>(mine.settingsT||0)){o.settings=theirs.settings;o.profil=theirs.profil;o.settingsT=theirs.settingsT}
  const jr=new Map();[...(theirs.journal||[]),...(mine.journal||[])].forEach(j=>jr.set(j.d+j.t,j));o.journal=[...jr.values()].sort((a,b)=>b.d.localeCompare(a.d)).slice(0,200);
  return o}
function blankState(org){return{org,audits:[],plan:{},outil:{nom:'X4',note:'',f:{},t:0},x4:{nom:'X4',crit:{},fonct:{},steps:{},note:'',t:0},snaps:[],profil:'GO',settings:{seuil:null,start:''},settingsT:0,deleted:{},journal:[]}}
function logEv(t){(S.journal||(S.journal=[])).unshift({d:new Date().toISOString(),r:ROLE,u:ME?(ME.nom||ME.id):'',t});S.journal=S.journal.slice(0,200)}
const touchSettings=()=>{S.settingsT=Date.now()};

/* ================= rôles ================= */
const ROLEL={form:'Responsable formation',adm:'Responsable administratif',all:'Accès complet'};
const canForm=()=>ROLE==='form'||ROLE==='all',canAdm=()=>ROLE==='adm'||ROLE==='all';
const roNote=(who)=>`<p class="ro-note">Lecture seule : cette partie est tenue par le ${who==='adm'?'responsable administratif':'responsable formation'}.</p>`;

/* ================= grilles : normalisation et applicabilité ================= */
function normalize(a,file){
  a=a&&typeof a==='object'?a:{};
  const b={id:a.id||('a-'+rid()),nom:a.nom||'',org:(a.org||'').trim(),date:a.date||'',auditeur:a.auditeur||'',type:a.type||'',siren:a.siren||'',nda:a.nda||'',ca:a.ca||'',ne:!!a.ne,cats:Array.isArray(a.cats)&&a.cats.length?a.cats:['AFC'],flags:a.flags||{},pre:a.pre||{},
    ech:Array.isArray(a.ech)?a.ech.map(e=>({id:e.id||('e-'+rid()),titre:e.titre||'',stagiaire:e.stagiaire||'',financeur:e.financeur||'',cat:e.cat||'AFC',role:e.role||'porte',foad:!!e.foad,rncp:!!(e.rncp||e.cert),rs:!!e.rs,alt:!!e.alt,courte:!!e.courte,just:Array.isArray(e.just)?e.just:[],duree:e.duree||'',debut:e.debut||''})):[],
    ind:{},logo:a.logo||{},affich:a.affich||{},plan:a.plan?{rows:a.plan.rows||{},extra:a.plan.extra||[]}:null,file:file||''};
  for(const [n,s] of Object.entries(a.ind||{})){if(!s)continue;b.ind[n]={ans:s.ans||{},dec:s.dec||'',com:s.com||'',idees:s.idees||'',pr:(s.pr||[]).map(p=>({format:p.format||'',desc:p.desc||'',ech:Array.isArray(p.ech)?p.ech:[]}))}}
  return b;
}
const looksLikeAudit=a=>a&&typeof a==='object'&&a.ind&&typeof a.ind==='object';
const OFST_HIDE=[1,2,3],RNCP_IND=[3,7,16],ALT_IND=[13,28],RNCP_CATS={3:['AFC','VAE','CFA'],7:['AFC','CFA'],16:['AFC','VAE','CFA']};
const ctxOf=(a,e)=>({cat:e.cat,f:{foad:!!e.foad,rncp:!!e.rncp,rs:!!e.rs,certif:!!(e.rncp||e.rs),alt:!!e.alt,courte:!!e.courte,ofst:e.role==='st'||(!!a.flags.ufa&&e.cat==='CFA'),ufa:!!a.flags.ufa&&e.cat==='CFA',recours_st:!!a.flags.recours_st,hlm:!!a.flags.hlm}});
const indOk=(i,x)=>i.n===12?!(x.cat==='AFC'&&x.f.courte):!(x.f.ofst&&OFST_HIDE.includes(i.n))&&((x.f.rncp&&RNCP_IND.includes(i.n)&&RNCP_CATS[i.n].includes(x.cat))||(x.f.alt&&ALT_IND.includes(i.n)&&!['BC','VAE'].includes(x.cat))||i.rules.some(r=>r.cats.includes(x.cat)&&(!r.flag||x.f[r.flag])));
const ptOk=(p,u)=>(!p[2]||p[2].some(r=>r.cats.includes(u.ctx.cat)&&(!r.flag||u.ctx.f[r.flag])));
function unitsOf(a,i){
  const unc=a.cats.filter(c=>!a.ech.some(e=>e.cat===c));
  if(a.ech.length)return[...a.ech.map((e,k)=>({key:e.id,cat:e.cat,ech:e,ctx:ctxOf(a,e),label:`Éch. ${k+1}${e.titre?' · '+e.titre:''}`})),...unc.map(c=>({key:c,cat:c,ctx:{cat:c,f:{recours_st:!!a.flags.recours_st,hlm:!!a.flags.hlm,ofst:!!a.flags.ufa&&c==='CFA',ufa:!!a.flags.ufa&&c==='CFA'}},label:CATL[c]}))].filter(u=>indOk(i,u.ctx));
  return a.cats.map(c=>({key:c,cat:c,ctx:{cat:c,f:{...a.flags,certif:!!(a.flags.rncp||a.flags.rs),ofst:!!a.flags.ofst||(!!a.flags.ufa&&c==='CFA'),ufa:!!a.flags.ufa&&c==='CFA'}},label:CATL[c]})).filter(u=>indOk(i,u.ctx));
}
function unitLabel(a,u){const k=a.ech.findIndex(e=>e.id===u);if(k>=0)return'Éch. '+(k+1)+(a.ech[k].titre?' · '+a.ech[k].titre:'');return CATL[u]||u}
/* analyse d'une grille : complétude, manques, statistiques */
function gridInfo(a){
  if(a._gi)return a._gi;
  const per={};let exp=0,ans=0,applic=0,withProof=0,decided=0;const miss=[];
  for(const i of IND){
    const us=unitsOf(a,i);if(!us.length)continue;
    const s=a.ind[i.n]||{ans:{},pr:[],dec:'',com:'',idees:''};
    if(s.dec==='na'){per[i.n]={na:true};continue}
    applic++;
    let e=0,r=0;const c={oui:0,partiel:0,non:0,na:0},pts={},unans=[];
    us.forEach(u=>i.p.forEach(p=>{if(!ptOk(p,u))return;e++;const v=s.ans[u.key+'|'+p[0]];if(v){r++;c[v]=(c[v]||0)+1;const q=pts[p[0]]||(pts[p[0]]={oui:0,partiel:0,non:0,na:0,units:[]});q[v]++;if(v==='non'||v==='partiel')q.units.push({u:u.label,key:u.key,v})}else unans.push(u.label+' · '+ptLabel(i.n,p[0]))}));
    exp+=e;ans+=r;
    const pr=s.pr||[];if(pr.length)withProof++;if(s.dec)decided++;
    const gen=pr.some(p=>!p.ech.length);
    const noPrUnits=a.ech.length&&!gen?us.filter(u=>u.ech&&!pr.some(p=>p.ech.includes(u.key))).map(u=>u.label):[];
    const tot=c.oui+c.partiel+c.non;
    const score=tot?(c.oui+.5*c.partiel)/tot:({conforme:1,ncmin:.5,ncmaj:0})[s.dec]??null;
    per[i.n]={c,pts,score,tot,exp:e,rep:r,dec:s.dec,com:s.com,idees:s.idees,pr,unans,noPrUnits,us};
  }
  // manques
  const id=[];if(!a.org)id.push('Organisme audité');if(!a.date)id.push("Date de l'audit");if(!a.auditeur)id.push('Auditeur');if(!a.type)id.push("Type d'audit");if(!a.siren)id.push('N° SIREN');if(!a.nda)id.push("N° de déclaration d'activité");if(!a.ca)id.push("Tranche de chiffre d'affaires");
  const ech=[];if(!a.ech.length)ech.push('Aucun échantillon : les indicateurs sont évalués par catégorie');
  a.cats.filter(c=>!a.ech.some(e=>e.cat===c)).forEach(c=>ech.push(`Aucun échantillon pour la catégorie ${CATL[c]}`));
  a.ech.forEach((e,k)=>{const m=[];if(!e.titre)m.push('intitulé');if(!e.stagiaire)m.push('prénom du stagiaire');if(!e.financeur)m.push('financeur');if(!e.just.length)m.push("justification de l'échantillonnage");if(!e.duree)m.push('durée');if(!e.debut)m.push('date de début');if(m.length)ech.push(`Éch. ${k+1}${e.titre?' · '+e.titre:''} : ${m.join(', ')}`)});
  const preL=(PRE[a.type==='Surveillance'?'surv':'init']||[]);const preMiss=preL.filter(([k])=>!a.pre[k]).map(x=>x[1]);
  const notStarted=[],partial=[],noDec=[],noProof=[],ncNoCom=[],noPrUnit=[],defNoIdea=[];
  Object.entries(per).forEach(([n,p])=>{n=+n;if(p.na)return;if(!p.rep)notStarted.push(n);else if(p.rep<p.exp)partial.push([n,p.exp-p.rep]);if(!p.dec)noDec.push(n);if(!p.pr.length)noProof.push(n);if(p.noPrUnits.length&&p.pr.length)noPrUnit.push([n,p.noPrUnits]);if((p.dec==='ncmin'||p.dec==='ncmaj')&&!p.com)ncNoCom.push(n);if((p.c.non||p.c.partiel)&&!p.idees)defNoIdea.push(n)});
  const trans=[];if(!a.logo.dec)trans.push("Usage du logo Qualiopi® non statué");if(!a.affich.dec)trans.push("Affichage du certificat non statué");
  const gi={per,exp,ans,applic,decided,withProof,comp:exp?ans/exp:0,docComp:applic?withProof/applic:0,decComp:applic?decided/applic:0,id,ech,preMiss,preTot:preL.length,notStarted,partial,noDec,noProof,noPrUnit,ncNoCom,defNoIdea,trans};
  gi.score=Math.round((gi.comp*.5+gi.docComp*.25+gi.decComp*.15+(preL.length?(1-preMiss.length/preL.length):1)*.1)*100);
  const T={oui:0,partiel:0,non:0};Object.values(per).forEach(p=>{if(p.na)return;T.oui+=p.c.oui;T.partiel+=p.c.partiel;T.non+=p.c.non});const tt=T.oui+T.partiel+T.non;gi.T=T;gi.rate=tt?(T.oui+.5*T.partiel)/tt:null;
  Object.defineProperty(a,'_gi',{value:gi,enumerable:false,configurable:true,writable:true});
  return gi;
}
