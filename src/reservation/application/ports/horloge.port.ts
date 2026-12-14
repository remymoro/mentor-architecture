/** Port : l'heure. Derrière un port, les tests la fixent au lieu de dépendre de l'heure réelle. */
export abstract class Horloge {
  abstract maintenant(): Date;
}
