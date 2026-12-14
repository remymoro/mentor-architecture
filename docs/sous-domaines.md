# Les sous-domaines de Mentor (chapitre 08)

Classement validé tel que proposé par la leçon 8.3. C'est un choix stratégique : il se revoit quand le projet d'entreprise change.

| Sous-domaine | Catégorie | Pourquoi | Stratégie | Contexte dans le code |
|---|---|---|---|---|
| Réservation des séances (réserver, accepter, annuler, délais) | **cœur** | C'est l'expérience qui fait choisir Mentor plutôt qu'une petite annonce | Construire avec soin : architecture propre complète, DDD tactique au chapitre 09 | `src/reservation/` |
| Mise en relation (trouver le bon professeur) | cœur, à terme | Un bon moteur de recherche serait un vrai avantage | Pas encore construit | — |
| Catalogue des offres (matières, niveaux, offres) | support | Nécessaire et spécifique, mais simple | NestJS classique, sans couches | `src/catalogue/` |
| Facturation (règlement, compta, plus tard remboursement et commission) | support | Règles propres à Mentor, mais pas ce qui le distingue | Cas d'usage et ports | `src/facturation/` |
| Paiement par carte | générique | Tout le monde fait pareil | Acheté : Stripe, derrière `PaymentGateway` | `src/facturation/adapters/paiement/` |
| Comptes et authentification | générique | Tout le monde fait pareil | `@nestjs/authentication`, en conformiste | `src/comptes/` |
| Envoi d'emails et notifications | générique | Tout le monde fait pareil | Acheté : SendGrid, derrière `Mailer` | `src/notifications/` |

Conséquence : seul le cœur reçoit tout le soin (domaine pur, cas d'usage, tests en mémoire, DDD tactique au chapitre 09). Le catalogue et les comptes restent volontairement simples.

Ce qui pourrait faire passer la facturation au cœur : si Mentor se distinguait par ses conditions financières (paiement en plusieurs fois, commission dégressive, versements immédiats aux professeurs).
