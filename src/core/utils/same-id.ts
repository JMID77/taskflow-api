// core/utils/same-id.ts
export const sameId = (a: unknown, b: unknown): boolean =>
  a != null && b != null && String(a) === String(b);