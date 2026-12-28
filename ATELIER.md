# مَشروعي • MACHROUI

PFE • BUSINESS PLAN • FINANCE

من فكرة التخرج إلى مشروع قابل للتحقيق

Le site conserve le point d’entrée index.html et ne demande aucune migration SQL. Utiliser Vercel pour les fonctions du serveur. Pour les tests locaux, utiliser Node 24, npm ci puis npm test. La commande npm run build prépare les fichiers statiques dans dist. Le service de données nécessite un stockage Blob privé lié au projet. L’assistant en ligne utilise Vercel AI Gateway avec OIDC. L’authentification, le modèle PAYG, la collecte solaire connectée et les profils de simulation existants sont conservés.

## Utilisation

1. Après connexion, sélectionner Solar PAYG, Takaful indiciel ou Paiement marchand. Changer la langue puis ouvrir le modèle correspondant pour obtenir une version indépendante. Un dossier déjà rédigé garde sa langue.
2. Utiliser « Nouvelle idée » pour définir sujet, public, offre et problématique. « Reprendre le sujet actif » réutilise le cadrage. Les propositions créent un autre dossier.
3. Dans Étude, compléter le protocole, les sources et les recommandations. Dans Questionnaire, fixer le minimum de réponses positives de chaque hypothèse avant la collecte. Ajuster les valeurs financières. Les montants proposés sont des exemples.
4. Saisir une ligne par personne consentante, sans identifiant. Laisser vide ce qui manque. Après la première réponse, créer une version vierge pour remanier le questionnaire. La version précédente reste disponible.
5. Relire les résultats et les limites. Exporter le rapport et l’annexe ou imprimer en PDF. Comme pour le projet initial, le PowerPoint est réservé au superviseur principal. Les exports PAYG complets conservent les chapitres, les tableaux et les modules historiques.

## Données et limites

- Les études et réponses sont enregistrées dans une base SQLite privée par superviseur sur Vercel. La vérification d’identité reste assurée par le projet Supabase existant. Les données PAYG connectées et les profils solaires ne font pas partie des nouvelles bases.
- Sur une connexion valide, les anciens dossiers locaux sont repris au prochain accès depuis leur navigateur et leur adresse d’origine. Vérifier l’indication de synchronisation avant un changement de domaine. Les modèles vierges intégrés sont disponibles sans écriture. Les études modifiées hors connexion restent dans le navigateur jusqu’à la reprise. Le bouton Synchroniser recherche les changements effectués sur un autre appareil. Si deux appareils ont modifié la même version, les deux copies sont conservées.
- Cette version est dimensionnée pour un prototype (jusqu’à 500 dossiers et 3,8 Mo de données JSON par compte). En cas de dépassement, conserver la sauvegarde JSON. La copie locale et les exports JSON contiennent les commentaires. Ne pas entrer de données identifiantes et ne pas utiliser un profil de navigateur partagé.
- L’assistant en ligne ne transmet au modèle que le sujet, le public, l’offre, la problématique et la langue. Il nécessite une session active et la disponibilité du service. La consommation dépend de la tarification Vercel du projet. Les réponses de l’enquête restent hors des requêtes IA. Le mode local facultatif utilise Qwen 2.5 avec WebGPU et un premier téléchargement d’environ 1 Go. La trame sans IA reste disponible.
- Les contrôles de prévisualisation utilisent un sujet synthétique et une base éphémère dédiée. Pour les relancer, activer MACHROUI_SMOKE=1 sur une prévisualisation autorisée. Ne jamais exposer de clé de stockage ou de passerelle dans les fichiers du navigateur.
- Une proportion est calculée sur les réponses valides de la question, avec intervalle indicatif de Wilson à 95 %. Le seuil descriptif ne constitue pas un test causal. Les commentaires sont à coder manuellement. Les observations de l’atelier ne modifient ni le modèle financier ni l’enquête solaire connectée.
- Le modèle générique sur cinq ans est avant impôts, hors financement et valeur résiduelle. Le modèle Takaful représente un solde simplifié du fonds avec au plus un déclenchement annuel. Il nécessite des séries historiques, une analyse de dépendance, de solvabilité, de gouvernance et une validation réglementaire et actuarielle avant tout usage opérationnel.
- Contrôles locaux depuis la racine du dépôt avec Node.js — `node tests/engine.test.js` puis `node tests/atelier.test.js`.

## دليل مختصر

اختر المشروع النشط أو أنشئ فكرة جديدة. حدّد الموضوع والفئة والخدمة والإشكالية، ثم راجع المسودة والأسئلة والعتبات والقيم المالية قبل بدء جمع الإجابات. تُحفظ الدراسات والإجابات في قاعدة خاصة بكل مشرف، مع نسخة محلية عند انقطاع الاتصال. افتح الدراسات القديمة من المتصفح والرابط الأصلي وانتظر ظهور تأكيد المزامنة قبل تغيير الرابط. يمكن نقل نسخة بالإجابات بصيغة JSON. يستخدم المساعد وصف الفكرة فقط. لا تُدخل بيانات تعريفية عن المشاركين. إنشاء عرض PowerPoint متاح للمشرف الرئيسي. قيم المحاكاة لا تمثل نتائج ميدانية أو توصية مالية.
