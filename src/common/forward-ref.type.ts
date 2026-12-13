/**
 * Enveloppe un type pour une dépendance circulaire injectée avec forwardRef().
 *
 * En ESM, les métadonnées de décorateurs (`design:paramtypes`) lisent la classe
 * au moment où le fichier est chargé. Avec un cycle d'imports, elle n'existe pas
 * encore : « Cannot access 'X' before initialization ». Passer par ce type
 * générique fait émettre `Object` à la place. C'est un contournement : la vraie
 * solution est de supprimer le cycle (cours d'architecture, chapitre 04).
 */
export type ForwardRef<T> = T;
