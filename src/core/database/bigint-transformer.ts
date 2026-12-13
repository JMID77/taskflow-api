import { ValueTransformer } from 'typeorm';

// To apply on entity with column number (bigint)
// /!\ Pas utiliser, mais remplacer dans les param de connexion PG => bigNumberStrings: false, 
export const BigintTransformer: ValueTransformer = {
  // Ce qui va vers la base de données (on laisse tel quel)
  to: (value: number | null) => value,
  // Ce qui sort de la base de données (on force la conversion en number)
  from: (value: string | null) => (value ? parseInt(value, 10) : null),
};
