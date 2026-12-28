# Atelier des études de faisabilité • ISCAE 2027

Le site conserve le point d’entrée index.html et ne demande aucune migration SQL. Servir les fichiers sur HTTPS ou localhost. L’authentification, le modèle PAYG, la collecte solaire connectée et les profils de simulation existants sont conservés.

## Utilisation

1. Après connexion, sélectionner Solar PAYG, Takaful indiciel ou Paiement marchand. Changer la langue puis ouvrir le modèle correspondant pour obtenir une version indépendante. Un dossier déjà rédigé garde sa langue.
2. Utiliser « Nouvelle idée » pour définir sujet, public, offre et problématique. « Reprendre le sujet actif » réutilise le cadrage. Les propositions créent un autre dossier.
3. Dans Étude, compléter le protocole, les sources et les recommandations. Dans Questionnaire, fixer le minimum de réponses positives de chaque hypothèse avant la collecte. Ajuster les valeurs financières. Les montants proposés sont des exemples.
4. Saisir une ligne par personne consentante, sans identifiant. Laisser vide ce qui manque. Après la première réponse, créer une version vierge pour remanier le questionnaire. La version précédente reste disponible.
5. Relire les résultats et les limites. Exporter le rapport et l’annexe ou imprimer en PDF. Comme pour le projet initial, le PowerPoint est réservé au superviseur principal. Les exports PAYG complets conservent les chapitres, les tableaux et les modules historiques.

## Données et limites

- Les dossiers complémentaires sont stockés dans localStorage par superviseur, origine et navigateur, sans synchronisation. Ce stockage local ne garantit pas la confidentialité sur un poste partagé. Ne pas collecter de données identifiantes. La copie JSON inclut les réponses, y compris les commentaires libres. Conserver les sauvegardes en lieu sûr. Une importation crée une copie. Le JSON n’inclut pas les données de la base solaire.
- La trame IA utilise WebLLM 0.2.89 et Qwen2.5 1.5B Instruct (WebGPU). Le premier lancement télécharge les bibliothèques et poids depuis les hébergeurs du projet. Prévoir environ 1 Go de transfert et au moins 1,6 Go de mémoire graphique pour la variante f16. L’inférence utilise uniquement le cadrage, dans le navigateur. Les résultats sont des brouillons à contrôler. Si le matériel ou le réseau ne convient pas, choisir « Créer sans IA ».
- Une proportion est calculée sur les réponses valides de la question, avec intervalle indicatif de Wilson à 95 %. Le seuil descriptif ne constitue pas un test causal. Les commentaires sont à coder manuellement. Les observations de l’atelier ne modifient ni le modèle financier ni l’enquête solaire connectée.
- Le modèle générique sur cinq ans est avant impôts, hors financement et valeur résiduelle. Le modèle Takaful représente un solde simplifié du fonds avec au plus un déclenchement annuel. Il nécessite des séries historiques, une analyse de dépendance, de solvabilité, de gouvernance et une validation réglementaire et actuarielle avant tout usage opérationnel.
- Contrôles locaux depuis la racine du dépôt avec Node.js — `node tests/engine.test.js` puis `node tests/atelier.test.js`.

## دليل مختصر

اختر المشروع النشط أو أنشئ فكرة جديدة. حدّد الموضوع والفئة والخدمة والإشكالية، ثم راجع المسودة والأسئلة والعتبات والقيم المالية قبل بدء جمع الإجابات. تحفظ كل دراسة في متصفح المشرف، ويمكن نقلها بنسخة JSON تتضمن الإجابات. لا تتزامن الدراسات الجديدة تلقائيًا مع قاعدة بيانات الطاقة الشمسية. لا تُدخل بيانات تعريفية عن المشاركين. إنشاء عرض PowerPoint متاح للمشرف الرئيسي. قيم المحاكاة لا تمثل نتائج ميدانية أو توصية مالية.
