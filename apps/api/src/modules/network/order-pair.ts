/** Stable undirected pair key for connections / conversations (UUID string compare). */
export function orderUserPair(a: string, b: string): [string, string] {
  return a < b ? [a, b] : [b, a];
}
