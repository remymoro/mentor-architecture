/** Port : l'heure, pour la Facturation (chaque contexte définit les ports dont il a besoin). */
export abstract class Horloge {
  abstract maintenant(): Date;
}
