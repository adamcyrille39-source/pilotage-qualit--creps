
/* ================= calculs consolidés ================= */
let R=null;
const active=()=>S.audits.filter(x=>x.on).map(x=>x.data).sort((a,b)=>(a.date||'').localeCompare(b.date||''));
function splitIdeas(t){return String(t||'').split(/\n|•|;|\s-\s/).map(x=>x.replace(/^[\s\-–*\d.)]+/,'').trim()).filter(x=>x.length>8)}
const STOP=new Set('dans pour avec des les une sur par aux est sont plus leur leurs cette ces qui que mettre place faire chaque tous toutes afin etre être avoir entre sans sous vers lors'.split(' '));
function toks(t){return new Set(t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^a-z0-9 ]/g,' ').split(/\s+/).filter(w=>w.length>3&&!STOP.has(w)).map(w=>w.slice(0,6)))}
function jac(a,b){let i=0;a.forEach(x=>{if(b.has(x))i++});return i/((a.size+b.size-i)||1)}
const normT=t=>String(t||'').trim().toLowerCase().replace(/\s+/g,' ');
function compute(auds){
  auds=auds||active();const N=auds.length;
  const G=auds.map(gridInfo);const per=G.map(g=>g.per);
  const ind={};
  for(let n=1;n<=33;n++){
    const L=per.map((m,k)=>({k,s:m[n]})).filter(x=>x.s&&!x.s.na&&(x.s.tot||x.s.dec));
    const dec={conforme:0,ncmin:0,ncmaj:0};const c={oui:0,partiel:0,non:0};
    L.forEach(x=>{if(x.s.dec in dec)dec[x.s.dec]++;c.oui+=x.s.c.oui;c.partiel+=x.s.c.partiel;c.non+=x.s.c.non});
    const sc=L.map(x=>x.s.score).filter(v=>v!=null);
    ind[n]={n,c:IC[n],L,dec,cnt:c,mean:mean(sc),nEval:L.length,nc:dec.ncmin+dec.ncmaj,perfect:L.length>0&&L.every(x=>x.s.score===1)&&dec.ncmin+dec.ncmaj===0};
  }
  // pistes regroupées
  const raw=[];auds.forEach((a,k)=>{for(const [n,s] of Object.entries(a.ind))splitIdeas(s.idees).forEach(t=>raw.push({t,n:+n,k}))});
  const groups=[];raw.forEach(r=>{const tk=toks(r.t);let g=groups.find(g=>{const j=jac(tk,g.tk);return j>=.34||(g.ns.has(r.n)&&j>=.2)});if(!g){g={tk,texts:[],ns:new Set(),ks:new Set()};groups.push(g)}g.texts.push(r.t);g.ns.add(r.n);g.ks.add(r.k);tk.forEach(x=>g.tk.add(x))});
  groups.forEach(g=>{const f={};g.texts.forEach(t=>f[t]=(f[t]||0)+1);g.label=Object.entries(f).sort((a,b)=>b[1]-a[1]||a[0].length-b[0].length)[0][0];g.n=g.ks.size});groups.sort((a,b)=>b.n-a.n||b.texts.length-a.texts.length);
  const seuil=Math.min(S.settings.seuil??(N>=4?Math.ceil(N/2):Math.min(2,N)),Math.max(N,1));
  const issues=[];
  for(let n=1;n<=33;n++){const I=ind[n];const ids=new Set();I.L.forEach(x=>Object.keys(x.s.pts).forEach(p=>ids.add(p)));
    ids.forEach(pid=>{let fails=0,sev=0,seen=0,worst='partiel',units=[];I.L.forEach(x=>{const p=x.s.pts[pid];if(!p)return;if(p.oui+p.partiel+p.non)seen++;if(p.non||p.partiel){fails++;sev+=p.non?2:1;if(p.non)worst='non';units.push('G'+(x.k+1))}});if(fails)issues.push({n,pid,fails,seen,freq:fails/(I.nEval||1),sev:sev/fails,worst,units})});
    if(I.nc&&!issues.some(i=>i.n===n))issues.push({n,pid:null,fails:I.nc,seen:I.nEval,freq:I.nc/(I.nEval||1),sev:I.dec.ncmaj?2:1.5,worst:I.dec.ncmaj?'non':'partiel',units:I.L.filter(x=>x.s.dec==='ncmin'||x.s.dec==='ncmaj').map(x=>'G'+(x.k+1))})}
  const boost=n=>groups.filter(g=>g.n>=2&&g.ns.has(n)).length;
  issues.forEach(i=>{const I=ind[i.n];const sv=i.sev*(MAJ.has(i.n)?1.5:1)+(I.dec.ncmaj?1:0)+(I.dec.ncmin?.5:0);i.score=Math.min(100,Math.round(100*i.freq*Math.min(1,sv/3)+8*boost(i.n)));i.prio=i.score>=55?'Haute':i.score>=30?'Moyenne':'Basse';i.coll=i.fails>=seuil});
  issues.sort((a,b)=>b.score-a.score||b.fails-a.fails||a.n-b.n);
  // preuves
  const fmt={};let nPr=0;const noProof=[];
  for(let n=1;n<=33;n++){const I=ind[n];I.L.forEach(x=>(x.s.pr||[]).forEach(p=>{nPr++;const f=(p.format||'non précisé').trim().toLowerCase()||'non précisé';fmt[f]=(fmt[f]||0)+1}));const miss=I.L.filter(x=>!(x.s.pr||[]).length).map(x=>'G'+(x.k+1));if(I.nEval&&miss.length)noProof.push({n,miss,all:miss.length===I.nEval})}
  const T={oui:0,partiel:0,non:0};Object.values(ind).forEach(I=>{T.oui+=I.cnt.oui;T.partiel+=I.cnt.partiel;T.non+=I.cnt.non});const tt=T.oui+T.partiel+T.non;
  const D={conforme:0,ncmin:0,ncmaj:0,na:0,vide:0};per.forEach(m=>Object.values(m).forEach(s=>{if(s.na)D.na++;else if(s.dec&&s.dec in D)D[s.dec]++;else D.vide++}));
  const crit={};for(let c=1;c<=7;c++){const k={oui:0,partiel:0,non:0,nc:0};Object.values(ind).filter(I=>I.c===c).forEach(I=>{k.oui+=I.cnt.oui;k.partiel+=I.cnt.partiel;k.non+=I.cnt.non;k.nc+=I.nc});const t=k.oui+k.partiel+k.non;crit[c]={...k,t,rate:t?(k.oui+.5*k.partiel)/t:null}}
  // répartitions par échantillon / formation, catégorie, financeur, auditeur, type
  const dims={form:{},cat:{},fin:{},aud:{},type:{}};
  const add=(d,key,lab,o,p,n,k)=>{if(!key)return;const x=d[key]||(d[key]={lab,o:0,p:0,n:0,g:new Set(),nc:0});x.o+=o;x.p+=p;x.n+=n;x.g.add(k)};
  auds.forEach((a,k)=>{const g=G[k];
    Object.entries(g.per).forEach(([n,s])=>{if(s.na)return;s.us.forEach(u=>{let o=0,p=0,no=0;IND[n-1].p.forEach(pp=>{const v=(a.ind[n]||{ans:{}}).ans[u.key+'|'+pp[0]];if(v==='oui')o++;else if(v==='partiel')p++;else if(v==='non')no++});
      const e=u.ech;add(dims.cat,u.cat,CATL[u.cat]||u.cat,o,p,no,k);if(e){add(dims.form,normT(e.titre)||'(sans intitulé)',e.titre||'(sans intitulé)',o,p,no,k);add(dims.fin,normT(e.financeur)||'(non renseigné)',e.financeur||'(non renseigné)',o,p,no,k)}})});
    add(dims.aud,normT(a.auditeur)||'(non renseigné)',a.auditeur||'(non renseigné)',g.T.oui,g.T.partiel,g.T.non,k);add(dims.type,a.type||'(non renseigné)',a.type||'(non renseigné)',g.T.oui,g.T.partiel,g.T.non,k);
    Object.values(g.per).forEach(s=>{if(s.dec==='ncmin'||s.dec==='ncmaj'){const x=dims.aud[normT(a.auditeur)||'(non renseigné)'];if(x)x.nc++;const y=dims.type[a.type||'(non renseigné)'];if(y)y.nc++}})});
  return{auds,N,G,per,ind,issues,groups,seuil,fmt,nPr,noProof,T,tt,rate:tt?(T.oui+.5*T.partiel)/tt:null,D,crit,dims,boost,comp:mean(G.map(g=>g.comp)),score:mean(G.map(g=>g.score))};
}

/* ================= outil X4 : fonctionnalités Qualiopi ================= */
const tnom=()=>S.x4.nom||'X4';
const fst=id=>(S.outil.f[id]||{}).st||'nv';
function toolRecos(n){const nom=tnom();return FEAT.filter(f=>f[2].includes(n)).map(f=>{const st=fst(f[0]);
  const txt=st==='ok'?`${nom} est paramétré (${f[1].toLowerCase()}) : le défaut vient de l'usage ; fiabiliser la saisie, contrôler chaque mois, exporter les preuves`:st==='part'?`Compléter le paramétrage dans ${nom} : ${f[3]}`:st==='dispo'?`Activer dans ${nom} : ${f[3]}`:st==='abs'?`Fonction absente de ${nom} : prévoir ${f[4]}`:`Vérifier dans ${nom} la fonction « ${f[1]} »`;
  return{f,st,txt,quick:st==='dispo'||st==='part'}})}
function toolStats(){const c={ok:0,part:0,dispo:0,abs:0,nv:0};FEAT.forEach(f=>c[fst(f[0])]++);const ev=FEAT.length-c.nv;return{c,ev,cover:ev?(c.ok+.5*c.part)/ev:null}}

/* ================= X4 : benchmark ================= */
function x4Stars(){return BCRIT.map(c=>S.x4.crit[c[0]]??null)}
function x4FonctPts(){let p=0,ev=0;FONCT.forEach((f,i)=>{const v=S.x4.fonct[i];if(v){ev++;p+=COVV[v]}});return{p,ev}}
const ptsStars=p=>p<=3?0:p<=6?1:p<=10?2:p<=13?3:p<=18?4:5;
function x4Steps(){let b=0,c=0,eb=0,ec=0;for(let i=0;i<16;i++){const x=S.x4.steps['b'+i],y=S.x4.steps['c'+i];if(x){eb++;b+=COVV[x]/2}if(y){ec++;c+=COVV[y]/2}}return{b,c,eb,ec,sur20:half((b+c)/32*20)}}
function noteProfil(st,ov,p){let s=0;BCRIT.forEach((c,i)=>{let v=st[i]??0;if(ov&&(p===0||p===1)&&ov[c[0]]!=null)v=ov[c[0]];s+=c[2][p]*v});return half(s/5)}
const noteSimple=st=>half(st.reduce((a,x)=>a+(x??0),0)/50*20);
const horsSeuil=(st,p)=>p===3?(st[3]??0)<3:(st[0]??0)<3;
function benchTable(){
  const rows=BENCH.map(b=>({nom:b[0],st:b[1],f:b[2],fp:b[2].reduce((a,x)=>a+x,0),bb:b[3],bc:b[4],ov:b[5]||null,x4:false}));
  const xs=x4Stars();const filled=xs.filter(v=>v!=null).length;
  if(filled){const fp=x4FonctPts(),sp=x4Steps();rows.push({nom:tnom(),st:xs.map(v=>v??0),f:FONCT.map((f,i)=>COVV[S.x4.fonct[i]]??0),fp:fp.p,bb:sp.b,bc:sp.c,ov:null,x4:true,partial:filled<BCRIT.length})}
  rows.forEach(r=>{r.simple=noteSimple(r.st);r.prof=[0,1,2,3].map(p=>noteProfil(r.st,r.ov,p));r.hs=[0,1,2,3].map(p=>horsSeuil(r.st,p));r.chrono=half((r.bb+r.bc)/32*20)});
  return rows;
}
function rankOf(rows,val,key){const L=rows.filter(r=>!r.x4).map(key).sort((a,b)=>b-a);return 1+L.filter(v=>v>val).length}

/* ================= plan d'action ================= */
function months(){const v=S.settings.start;let d=v?new Date(v+'-01T12:00'):null;if(!d||isNaN(d)){const n=new Date();d=new Date(n.getFullYear(),n.getMonth()+1,1)}return Array.from({length:6},(_,i)=>new Date(d.getFullYear(),d.getMonth()+i,1))}
const mLab=d=>d.toLocaleDateString('fr-FR',{month:'short',year:'2-digit'}).replace('.','');
const mLong=d=>d.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
const PCOL={Haute:'var(--ko)',Moyenne:'var(--part)',Basse:'var(--lierre)',Pilotage:'var(--laiton)'};
let PLAN=[];
function buildPlan(){
  const r=R;const byInd={};r.issues.filter(i=>i.coll).forEach(i=>{(byInd[i.n]||(byInd[i.n]=[])).push(i)});
  const items=[];
  Object.entries(byInd).forEach(([n,L])=>{n=+n;const top=L.reduce((a,b)=>b.score>a.score?b:a);
    const lines=L.filter(i=>i.pid!==null).map(i=>`${i.worst==='non'?'Mettre en place et formaliser':'Compléter et fiabiliser'} : ${ptLabel(n,i.pid)} (${i.fails}/${i.seen||i.fails} grilles)`);
    if(!lines.length)lines.push(`Traiter la non-conformité récurrente de l'indicateur ${n} : reprendre les constats et définir la preuve attendue`);
    const ideas=r.groups.filter(g=>g.ns.has(n)).slice(0,4).map(g=>g.label+(g.n>1?` (citée dans ${g.n} grilles)`:''));
    items.push({id:'i'+n,n,kind:'ind',title:`Indicateur ${n} · ${TIT[n]}`,prio:top.prio,score:Math.max(...L.map(i=>i.score)),maj:MAJ.has(n)||r.ind[n].dec.ncmaj>0,lines,ideas,tool:toolRecos(n).map(x=>x.txt),proof:PROOF[IC[n]],constat:`${L.length} point${L.length>1?'s':''} en défaut de façon répétée · taux moyen ${pc(r.ind[n].mean)} · ${r.ind[n].nc} NC sur ${r.ind[n].nEval} grille${r.ind[n].nEval>1?'s':''}`})});
  r.groups.filter(g=>g.n>=2&&![...g.ns].some(n=>byInd[n])).slice(0,6).forEach(g=>items.push({id:'g'+hash(g.label),n:[...g.ns][0]||null,kind:'idea',title:'Piste récurrente · '+g.label.slice(0,70)+(g.label.length>70?'…':''),prio:'Moyenne',score:30+5*g.n,maj:false,lines:['Mettre en œuvre : '+g.label],ideas:[],tool:[],proof:PROOF[IC[[...g.ns][0]]]||'Trace datée de la mise en œuvre',constat:`Idée formulée dans ${g.n} grilles`}));
  const PO={Haute:0,Moyenne:1,Basse:2};items.sort((a,b)=>PO[a.prio]-PO[b.prio]||(b.maj-a.maj)||b.score-a.score);
  const load=[0,0,0,0,0,0,0];items.forEach(it=>{let s=it.prio==='Haute'?(it.maj?1:2):it.prio==='Moyenne'?3:4;while(s<5&&load[s]>=4)s++;load[s]++;it.start=s;it.dur=it.prio==='Basse'?1:2});
  const qw=[],seen=new Set();items.filter(i=>i.kind==='ind').forEach(i=>toolRecos(i.n).filter(x=>x.quick).forEach(x=>{if(!seen.has(x.f[0])){seen.add(x.f[0]);qw.push(x)}}));
  const P=(id,title,start,dur,lines,proof,constat)=>({id,kind:'pilot',title,prio:'Pilotage',start,dur,lines,ideas:[],tool:[],proof,constat});
  const all=[P('p-lanc','Lancement : comité qualité, pilotes et calendrier',1,1,['Présenter la synthèse des grilles à la direction et aux équipes','Nommer un pilote par action et valider le calendrier'],'Compte rendu du comité de lancement','Pilotage du plan'),
    ...(qw.length?[P('p-outil',`Paramétrage de ${tnom()} : fonctionnalités sous-exploitées`,1,2,qw.map(x=>`${x.st==='dispo'?'Activer':'Compléter'} : ${x.f[3]} (ind. ${x.f[2].join(', ')})`),`Captures du paramétrage de ${tnom()} et premiers documents générés`,`${qw.length} fonctionnalité(s) disponible(s) mais non ou mal utilisée(s)`)]:[]),
    ...items,
    P('p-blanc','Audit blanc de contrôle sur les indicateurs du plan',6,1,['Réaliser un audit blanc avec la grille V10','Importer le .json ici pour mesurer la progression'],"Grille d'audit blanc et comparaison",'Mesure de l\'efficacité'),
    P('p-suivi','Points de suivi mensuels',1,6,["Revue mensuelle de l'avancement et des preuves produites"],'Comptes rendus mensuels datés','Pilotage du plan')];
  all.forEach(it=>{const e=S.plan[it.id]||{};it.resp=e.resp||'';it.statut=e.statut||'À faire';it.note=e.note||'';if(e.start)it.start=+e.start;if(e.dur)it.dur=+e.dur;it.dur=Math.max(1,Math.min(it.dur,7-it.start))});
  return all;
}
function hash(t){let h=0;for(const ch of t)h=(h*31+ch.charCodeAt(0))|0;return Math.abs(h).toString(36)}

/* ================= données d'exemple ================= */
function demoAudits(){
  let s=20261214;const rnd=()=>{s|=0;s=s+0x6D2B79F5|0;let t=Math.imul(s^s>>>15,1|s);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  const WEAK={'1|12':.6,'1|7':.5,'2|1':.6,'2|2':.7,'2|4':.8,'2|v2':.7,'3|1':.6,'3|5':.7,'4|4':.4,'8|v10':.6,'9|v12':.5,'12|v14':.85,'12|v15':.9,'13|v16':.6,'16|1':.5,'19|v26':.6,'21|2':.55,'22|v30':.9,'23|1':.75,'23|2':.8,'24|1':.7,'25|1':.75,'26|3':.7,'27|0':.6,'30|8':.7,'30|11':.8,'30|12':.6,'32|2':.8,'32|v35':.85};
  const IDEAS={2:['Publier les taux de réussite et de satisfaction sur chaque fiche formation avec la méthode de calcul'],12:['Rédiger la procédure violences et harcèlement et désigner un référent signalements'],22:["Former l'équipe aux violences sexistes et sexuelles"],23:['Tableau de veille réglementaire avec diffusion mensuelle aux équipes'],30:['Questionnaire employeurs à froid avec relance automatique'],32:["Tableau d'amélioration continue alimenté par les réclamations"],3:["Publier le taux d'insertion à 6 mois des titulaires du BPJEPS"]};
  const F=['BPJEPS Activités aquatiques','FormaIA – IA générative','DEJEPS Perfectionnement sportif','BPJEPS Activités de la forme','Formation continue Éducateurs (2 jours)'];
  const meta=[['Audit interne – BPJEPS','2026-01-20','Responsable qualité','Initial',1,[0,1]],['Audit interne – FormaIA','2026-03-10','Consultant externe','Initial',.9,[1,4]],['Audit blanc n°1','2026-05-05','Cyrille Adam','Initial',.85,[0,2]],['Audit interne – DEJEPS','2026-07-02','Responsable qualité','Surveillance',.75,[2,3]],['Audit blanc n°2','2026-09-22','Cyrille Adam','Surveillance',.6,[3,1]],['Audit blanc n°3','2026-11-17','Consultant externe','Surveillance',.5,[0,4]]];
  const fmts=['pdf','web','word','excel','google','papier','LMS'];const fins=['OPCO AFDAS','CPF','Région BFC','France Travail','Employeur'];
  return meta.map(([nom,date,aud,type,f,fs],k)=>{
    const ech=fs.map((fi,j)=>{const t=F[fi];return{id:'e'+k+j,titre:t,stagiaire:['Léa','Hugo','Inès','Nathan','Chloé','Malik'][(k+j)%6],financeur:k===1&&j===1?'':fins[(fi+k)%5],cat:/BPJEPS|DEJEPS/.test(t)&&j===0&&k%2===0?'CFA':'AFC',role:'porte',foad:/FormaIA/.test(t),rncp:/PJEPS/.test(t),rs:/FormaIA/.test(t),alt:/PJEPS/.test(t),courte:/2 jours/.test(t),just:k===3&&j===1?[]:[['Formation la plus représentative de l\'activité de l\'organisme sur le nombre de bénéficiaires formés','Formation récemment créée'][j]],duree:/2 jours/.test(t)?'14':'600',debut:date}});
    const cats=[...new Set(ech.map(e=>e.cat))];
    const a={id:'demo-'+k,nom,org:'CREPS Bourgogne-Franche-Comté (exemple fictif)',date,auditeur:aud,type,siren:k===4?'':'130002538',nda:'27250000025',ca:'mid',cats,flags:{recours_st:true},pre:{},ech,ind:{},logo:{dec:k<2?'nc':'conforme'},affich:{dec:k===5?'':'conforme'}};
    (PRE[type==='Surveillance'?'surv':'init']||[]).forEach(([p])=>{if(rnd()<.8)a.pre[p]=true});
    const tmp=normalize(a,'exemple');
    for(const i of IND){const us=unitsOf(tmp,i);if(!us.length)continue;const ans={};let non=0,par=0;
      us.forEach(u=>i.p.forEach(p=>{if(!ptOk(p,u))return;if(rnd()<.04*(k===5?2.5:1))return;const pr=(WEAK[i.n+'|'+p[0]]||.05)*f;const x=rnd();const v=x<pr*.55?'non':x<pr?'partiel':'oui';ans[u.key+'|'+p[0]]=v;if(v==='non')non++;if(v==='partiel')par++}));
      const dec=rnd()<.06?'':non?(MAJ.has(i.n)?'ncmaj':'ncmin'):par>=3&&!MAJ.has(i.n)?'ncmin':'conforme';
      const pr=rnd()<.12?[]:Array.from({length:1+Math.floor(rnd()*3)},(_,q)=>({format:fmts[Math.floor(rnd()*fmts.length)],desc:`${['Procédure','Tableau de suivi','Compte rendu','Fiche programme','Questionnaire','Registre','Capture X4'][Math.floor(rnd()*7)]} – ind. ${i.n}${q?' (v'+(q+1)+')':''}`,ech:rnd()<.7?ech.map(e=>e.id):[ech[0].id]}));
      a.ind[i.n]={ans,dec,com:non?'Preuve incomplète sur un échantillon.':'',idees:(non+par&&IDEAS[i.n]&&rnd()<.8)?IDEAS[i.n][0]:'',pr}}
    return normalize(a,'exemple');
  });
}
function demoX4(){return{nom:'X4',note:'Évaluation fictive, à remplacer',crit:{act:4,bil:1,vae:1,app:3,rncp:3,ges:3,qua:2,lms:2,apl:1,ia:1},fonct:{0:'a',1:'c',2:'a',3:'p',4:'p',5:'p',6:'c',7:'p',8:'a',9:'c',10:'p'},steps:Object.fromEntries([...Array(16)].flatMap((_,i)=>[['b'+i,[6,14].includes(i)?'a':[2,12,15].includes(i)?'p':'c'],['c'+i,[6].includes(i)?'a':[5,14,15].includes(i)?'p':'c']])),t:Date.now()}}
function demoOutil(){return{nom:'X4',note:'',f:{cat:{st:'ok'},res:{st:'abs'},bes:{st:'part'},pos:{st:'ok'},acc:{st:'ok'},ema:{st:'ok'},eva:{st:'ok'},dec:{st:'dispo'},frm:{st:'part'},dev:{st:'abs'},vei:{st:'abs'},par:{st:'dispo'},sat:{st:'part'},rec:{st:'dispo'},ame:{st:'abs'},alt:{st:'ok'},cer:{st:'part'},ged:{st:'part'},bpf:{st:'ok'}},t:Date.now()}}
