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

- Les études et réponses sont enregistrées dans le projet Supabase existant, dans payg_hypotheses, à raison d’une ligne machroui:studies:v1:UUID par compte. Les requêtes utilisent la session du superviseur et les politiques RLS en place. Chaque écriture vérifie les révisions et la génération de la ligne, puis relit le contenu retourné. Les anciens fichiers SQLite sont repris à la première synchronisation du compte et conservés en lecture seule. La ligne PAYG reste indépendante.
- Les superviseurs ayant accès à cette table partagée, le serveur chiffre chaque espace en AES-256-GCM. Conserver et sauvegarder ensemble la base et les clés par compte dans le stockage privé Vercel Blob (machroui/keys/v1). La perte d’une clé rend l’espace correspondant illisible. Le chiffrement ne protège pas contre la suppression par un administrateur.
- Sur une connexion valide, les anciens dossiers locaux sont repris au prochain accès depuis leur navigateur et leur adresse d’origine. Vérifier l’indication de synchronisation avant un changement de domaine. Les modèles absents sont ajoutés après lecture des dossiers existants. Les études modifiées hors connexion restent dans le navigateur jusqu’à la reprise. Le bouton Synchroniser recherche les changements effectués sur un autre appareil. Si deux appareils ont modifié la même version, les deux copies sont conservées.
- Cette version est dimensionnée pour un prototype (jusqu’à 500 dossiers et 3,8 Mo de données JSON par compte). En cas de dépassement, conserver la sauvegarde JSON. La copie locale et les exports JSON contiennent les commentaires. Ne pas entrer de données identifiantes et ne pas utiliser un profil de navigateur partagé.
- L’assistant en ligne ne transmet au modèle que le sujet, le public, l’offre, la problématique et la langue. Il nécessite une session active et la disponibilité du service. La consommation dépend de la tarification Vercel du projet. Les réponses de l’enquête restent hors des requêtes IA. Le mode local facultatif utilise Qwen 2.5 avec WebGPU et un premier téléchargement d’environ 1 Go. La trame sans IA reste disponible.
- L’assistant utilise le jeton OIDC de la requête Vercel et un second modèle si la première réponse est incomplète. Ne jamais exposer de clé de stockage ou de passerelle dans les fichiers du navigateur.
- Une proportion est calculée sur les réponses valides de la question, avec intervalle indicatif de Wilson à 95 %. Le seuil descriptif ne constitue pas un test causal. Les commentaires sont à coder manuellement. Les observations de l’atelier ne modifient ni le modèle financier ni l’enquête solaire connectée.
- Les dossiers non solaires partagent un modèle sur 60 mois et trois scénarios. Les hypothèses complémentaires (BFR, dette, fiscalité, impayés, postes de coûts) valent zéro par défaut afin de conserver les calculs historiques. Le TRI concerne les flux annuels conventionnels du projet. Le remboursement simple utilise des flux mensuels lissés. Les résultats Takaful décrivent un fonds simplifié avec un déclenchement au maximum par an. Valider les séries historiques, la dépendance, les réserves, le cadre applicable et la gouvernance avant tout usage opérationnel.
- Dans PESTEL et SWOT, adapter le modèle économique, les facteurs externes, leur impact de −3 à +3 et les responsabilités. Dans Hypothèses, enregistrer une variante pour comparer des choix sans remplacer le dossier actif. Les variantes conservent une copie de l'enquête et ne représentent pas de nouvelles observations. L’onglet Sensibilité classe les facteurs selon l’écart maximal de VAN, croise effectif et prix puis simule un choc conjoint. Word, PDF et PowerPoint reprennent les mêmes sections et tableaux. La version de soutenance est une sélection en plus du diaporama complet.
- Lancer npm test pour les contrôles locaux. Les tests du stockage simulent les échanges HTTP sans utiliser de données réelles.

## دليل مختصر

اختر المشروع النشط أو أنشئ فكرة جديدة. حدّد الموضوع والفئة والخدمة والإشكالية، ثم راجع المسودة والأسئلة والعتبات والقيم المالية قبل بدء جمع الإجابات. تُحفظ الدراسات والإجابات في سجل مشفّر لكل مشرف بقاعدة Supabase الحالية، مع نسخة محلية عند انقطاع الاتصال. افتح الدراسات القديمة من المتصفح والرابط الأصلي وانتظر ظهور تأكيد المزامنة قبل تغيير الرابط. يمكن نقل نسخة بالإجابات بصيغة JSON. يستخدم المساعد وصف الفكرة فقط. لا تُدخل بيانات تعريفية عن المشاركين. إنشاء عرض PowerPoint متاح للمشرف الرئيسي. قيم المحاكاة لا تمثل نتائج ميدانية أو توصية مالية.
