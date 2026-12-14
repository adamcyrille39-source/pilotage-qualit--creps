# Pilotage qualité · CREPS Bourgogne-Franche-Comté

Application en ligne qui consolide les grilles d'audit Qualiopi® (fichiers .json de la grille V10), produit le débrief des manques, les analyses, la progression, le plan d'action sur six mois, la comparaison de X4 avec le benchmark LUVIAD et le dossier « jour d'audit ».

- **2 à 5 accès**, chacun avec son identifiant et son mot de passe (rôles : responsable formation, responsable administratif, accès complet).
- **Données partagées en temps réel** entre les comptes, **chiffrées dans le navigateur** (AES-256). Le serveur ne stocke que des données chiffrées : sans compte invité, elles sont illisibles, y compris pour l'hébergeur.
- **Invitations et réinitialisations** par lien + code d'activation, envoyées par e-mail via Brevo si vous le configurez (sinon le lien s'affiche pour être transmis).
- **Clé de secours** de l'établissement, affichée une seule fois à la création.

Coût : 0 € (offres gratuites GitHub, Netlify et Brevo).

---

## 1. Mettre le projet sur GitHub

1. Connectez-vous sur <https://github.com> et cliquez sur **New repository**.
2. Nom : `pilotage-qualite-creps`, visibilité **Private**, puis **Create repository**.
3. Sur la page du dépôt vide, cliquez sur **uploading an existing file**.
4. Glissez **tout le contenu** du dossier décompressé (dossiers `public`, `netlify`, `src` et fichiers `netlify.toml`, `package.json`, `package-lock.json`, `build.sh`, `devserver.mjs`, `README.md`, `.gitignore`), **sans** le dossier `node_modules`.
5. Cliquez sur **Commit changes**.

## 2. Publier avec Netlify

1. Sur <https://app.netlify.com> : **Add new site → Import an existing project → GitHub**, autorisez l'accès, choisissez `pilotage-qualite-creps`.
2. Laissez les réglages proposés (ils viennent de `netlify.toml`) et cliquez sur **Deploy**.
3. Dans **Site configuration → Environment variables**, ajoutez :

| Variable | Obligatoire | Valeur |
|---|---|---|
| `SETUP_CODE` | oui | un code secret de votre choix, demandé une seule fois pour créer l'espace |
| `BREVO_API_KEY` | non | clé API Brevo (voir § 3) |
| `MAIL_FROM` | non | adresse d'expédition **validée dans Brevo** |
| `MAIL_NAME` | non | nom d'expéditeur, par ex. `Pilotage qualité CREPS BFC` |

4. **Deploys → Trigger deploy → Deploy site** pour prendre en compte les variables.
5. Facultatif : **Domain management** pour renommer l'adresse (par ex. `qualite-creps-bfc.netlify.app`).

Le stockage (Netlify Blobs, hébergé en Europe à Francfort) s’active tout seul : rien à configurer.

## 3. Activer les e-mails Brevo (quand vous le souhaitez)

1. Brevo → **Expéditeurs, domaines et IP dédiées → Expéditeurs** : ajoutez et validez l'adresse qui enverra les e-mails.
2. Brevo → **SMTP et API → Clés API → Générer une nouvelle clé**.
3. Reportez la clé dans `BREVO_API_KEY` et l'adresse dans `MAIL_FROM` sur Netlify, puis redéployez.

Sans ces variables, tout fonctionne : l'outil affiche les liens d'invitation à transmettre vous-même. L'offre gratuite de Brevo permet 300 e-mails par jour.

## 4. Première utilisation

1. Ouvrez l'adresse du site : l'écran **Créer l'espace qualité** s'affiche.
2. Saisissez le `SETUP_CODE`, le nom de l'établissement, votre identifiant, votre e-mail et votre mot de passe.
3. **Notez la clé de secours** affichée (elle ne sera plus jamais montrée) et rangez-la en lieu sûr.
4. Menu **Accès → Inviter une personne** : invitez au moins une seconde personne (2 accès minimum, 5 maximum). Pour chaque invitation :
   - le **lien** part par e-mail (ou s'affiche pour être transmis) ;
   - le **code d'activation** (8 caractères) s'affiche : communiquez-le **séparément**, par téléphone ou SMS. Ni le lien seul ni le code seul ne suffisent.

## 5. Au quotidien

- **Rôles** : le responsable formation importe les grilles, tient le plan d'action et prépare le jour d'audit ; le responsable administratif évalue X4 face au benchmark ; « accès complet » fait les deux. Tout le monde voit tout.
- **Synchronisation** : chaque modification est enregistrée en ligne en quelques secondes ; les autres sessions se mettent à jour à la minute. Si deux personnes modifient en même temps, les modifications sont fusionnées.
- **Mot de passe oublié** : le bouton prévient les gestionnaires des accès, qui envoient un lien de réinitialisation depuis **Accès → Réinitialiser**. Si tous les gestionnaires sont bloqués, utilisez **la clé de secours** sur l'écran de connexion.
- **Sauvegarde** : le bouton **Sauvegarde** télécharge un fichier chiffré. Il se réimporte dans l'espace par n'importe quel compte ; avec un mot de passe de sauvegarde, il peut aussi être ouvert dans un autre espace.
- **Déconnexion automatique** après 30 minutes d'inactivité.

## 6. Mettre à jour l'application

Remplacez `public/index.html` (et, si besoin, `netlify/functions/api.mjs`) dans GitHub : Netlify redéploie automatiquement. Les données ne sont pas touchées.

Pour les développeurs : les sources de la page sont dans `src/` ; `sh build.sh` reconstruit `public/index.html`. `npm install` puis `node devserver.mjs` lance un serveur local de test sur <http://localhost:8888> (stockage en mémoire, code de création `creps2026`).

## 7. Sécurité, en bref

- Chaque mot de passe dérive (PBKDF2, 310 000 itérations) une clé qui déchiffre la clé des données, et une clé d'authentification distincte ; le serveur n'en garde qu'une empreinte.
- Les données sont compressées puis chiffrées (AES-256-GCM) avant d'être envoyées.
- Sessions signées de 8 heures ; 5 essais erronés bloquent un compte 10 minutes.
- Un mot de passe perdu sans gestionnaire ni clé de secours rend les données définitivement illisibles : conservez la clé de secours.
