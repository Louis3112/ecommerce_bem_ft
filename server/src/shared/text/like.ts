/**
 * Escapes the three characters with meaning inside a LIKE pattern, so user
 * input wrapped in `%…%` matches literally. Without this a search for `100%`
 * matches `1000`, and the query silently answers a question nobody asked.
 */
export function escapeLikePattern(value: string): string {
  return value.replace(/[\\%_]/g, (char) => `\\${char}`);
}
