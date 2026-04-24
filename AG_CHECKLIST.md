# Assemblée Générale - Liste de vérification

> Référence: FSD §10 - "Items to submit to the GA vote - September 19, 2026"

Cette page liste les valeurs que l'Assemblée Générale doit valider, leur clé technique
et l'endroit où elles sont mises à jour dans l'application **sans redéploiement**.

## Variables `AppSetting`

| Clé | Description | Endroit pour modifier | Comportement avant vote |
| --- | --- | --- | --- |
| `network_name` | Nom officiel du réseau | Admin → Paramètres | Valeur par défaut "Réseau des Alumni 2iE & EIER-ESTHER (Chapitre Côte d'Ivoire)" affichée sur Splash, Dashboard, e-mails. |
| `membership_fee_fcfa` | Cotisation annuelle | Admin → Paramètres | `null` → écran Paiements affiche "À voter en AG". L'API rejette `POST /payments/init` pour MEMBERSHIP avec code `FEE_NOT_SET`. |
| `gala_ticket_fcfa` | Ticket Gala | Admin → Paramètres | `null` → carte Gala désactivée. |
| `privacy_policy_url` | URL politique de confidentialité | Admin → Paramètres | Pointe vers `/legal/privacy`. |
| `terms_url` | URL conditions d'utilisation | Admin → Paramètres | Pointe vers `/legal/terms`. |
| `ag_validated_at` | Date ISO de validation AG | Admin → Paramètres | `null` → bannière "AG en attente" possible côté admin. |

## Garde-fous techniques

- `apps/api/src/modules/payments/payments.service.ts` rejette toute initialisation de paiement MEMBERSHIP/GALA si la valeur `AppSetting` est `null`.
- `apps/web/src/app/(member)/payments/page.tsx` et `apps/mobile/app/payments.tsx` rendent une bannière "À voter en AG" tant que la valeur n'est pas définie.
- `apps/api/src/modules/settings/settings.service.ts#onModuleInit` initialise toutes les clés en `null` ou avec leurs valeurs par défaut sans risque d'écrasement.
- L'`AuditLog` enregistre chaque changement de paramètre avec l'`actorId` et la date.

## Workflow recommandé après l'AG

1. Se connecter avec un compte ADMIN.
2. Aller sur **Admin → Paramètres**.
3. Mettre à jour:
   - `network_name` (si renommé conformément à FSD Note Critique 1).
   - `membership_fee_fcfa` (montant voté).
   - `gala_ticket_fcfa` (si décidé).
   - `privacy_policy_url` / `terms_url` (URLs publiées).
   - `ag_validated_at` (ISO 8601, par exemple `2026-09-19T17:00:00+00:00`).
4. Vérifier que la page Paiements affiche désormais le montant.
5. Annoncer aux membres la nouvelle disponibilité.
