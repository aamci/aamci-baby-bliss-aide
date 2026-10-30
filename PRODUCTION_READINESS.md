# État de finalisation

## Livré

- Mesure d’audience connectée au choix cookies et arrêt immédiat après retrait ; chemins privés/paramètres exclus des vues de page.
- Page `/reminders` : enfants, prochaines étapes, étapes réalisées et 100 dernières notifications personnelles, avec chargement et erreurs explicites.
- Accueil : rendez-vous du jour inclus, annulés/faits exclus, contenu défilable plutôt que coupé.
- Création enfant : suppression du second ajout parent, déjà effectué atomiquement par le serveur.
- Suppression enfant : aucune suppression préalable de la relation parent ; confirmation du résultat obligatoire.
- Invitation : destinataire confirmé vérifié par le service, consommation et attribution atomiques, opération privilégiée inaccessible aux comptes publics/connectés directement.
- Notification : erreurs de lecture et d’écriture remontées plutôt qu’ignorées.

## Vérifié

- 37 tests exécutés réussis ; 6 tests d’intégration explicitement ignorés faute de clé de service disponible.
- Navigateur : aucun envoi analytics avant consentement ; un envoi après acceptation ; aucun nouvel envoi après refus ; identifiant de session effacé.
- Connexion/inscription : aucun débordement horizontal ou vertical aux formats 950×639, 375×667, 320×568.
- Route rappels protégée : redirection vers connexion sans session ; aucune erreur runtime durant ces vérifications.
- Droits serveur consultés pour analytics et historique ; parent/enfant et cascades de suppression examinés.
- Les événements analytics arbitraires sont refusés en base (401) ; la fonction invitation refuse les appels sans connexion (401).
- Les droits d’exécution de l’acceptation privilégiée sont refusés à anon/authenticated et réservés à service_role.

## Blocages et limites avant production

1. **Push** : `verify_jwt=false` et aucun secret privé de planificateur vérifié. Le mécanisme de cron existant utilise une clé publique ; elle ne permet pas d’autoriser exclusivement le planificateur. Configurer une authentification privée coordonnée entre cron et fonction avant production. La livraison et l’écriture de l’historique ne garantissent pas une livraison exactement une fois en cas de concurrence ou de panne.
2. **Validation connectée** : ce Supabase externe ne fournit pas de session de navigateur gérée. Inscription réelle → profil → connexion, actions rappels, invitation et suppression avec documents ne sont pas vérifiées de bout en bout. Les tests anonymes sur des identifiants inexistants ne prouvent pas l’isolation entre deux comptes réels.
3. **Sécurité Auth** : protection des mots de passe compromis désactivée, signalée par le contrôle Supabase. À activer dans le tableau de bord.
4. **Alertes préexistantes** : fonctions privilégiées exposées et objets visibles via GraphQL restent à examiner selon les droits réellement accordés ; visibilité du schéma ne signifie pas à elle seule fuite de données.
   Le dernier contrôle relève aussi la lecture globale des capsules/vidéos : cohérente pour un catalogue éditorial partagé, mais ces espaces ne doivent contenir aucune vidéo médicale privée d’un enfant.
5. **Conformité et services réels** : certification HDS/ISO, validation médicale des contenus, messagerie professionnelle, téléconsultation, envoi SMS/e-mail, quotas freemium et traitement effectif des demandes RGPD ne sont pas certifiés par cette passe.
6. **Suppression documentaire** : corrigé côté application — suppression d’un document : journal puis fichier puis ligne, chaque échec affiché ; suppression d’un enfant : tous ses fichiers médicaux retirés du stockage et journalisés avant suppression. Le journal (`document_audit_logs`) n’a aucune cascade : il est conservé après suppression. Non vérifié en session connectée réelle.

Cette passe ne constitue pas une certification de production ni une garantie « zéro bug ».
## Réglages encore à effectuer (propriétaire)

1. Lovable → Connecteurs → Lovable Cloud → permissions : passer « migrations » de « Never allow » à « Always allow ». La sécurisation du déclencheur push (secret privé chiffré + vérification serveur) est prête mais bloquée par ce réglage.
2. Supabase → Auth → Policies : activer « Leaked password protection ».
3. Supabase → Auth → URL Configuration : Site URL `https://parent-bliss-aide.lovable.app` + Redirect URLs.
4. Fournir la clé service_role pour exécuter les 6 tests d’intégration connectés actuellement ignorés.
