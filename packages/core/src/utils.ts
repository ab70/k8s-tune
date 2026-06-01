/**
 * Creates a stable, deterministic node ID from resource identity fields.
 * Uses djb2 hash — fast, collision-free for typical K8s manifest sets.
 */
export function createUid(
  apiVersion: string,
  kind: string,
  name: string,
  namespace: string
): string {
  const raw = `${apiVersion}/${kind}/${namespace}/${name}`;
  let hash = 5381;
  for (let i = 0; i < raw.length; i++) {
    hash = ((hash << 5) + hash) + raw.charCodeAt(i);
    hash = hash & hash;
  }
  return `${kind.toLowerCase()}-${Math.abs(hash).toString(36)}`;
}

/**
 * Returns true if every key-value in `selector` exists and matches in `labels`.
 * Empty selectors never match (would accidentally match everything).
 */
export function labelSetsOverlap(
  selector: Record<string, string>,
  labels: Record<string, string>
): boolean {
  if (Object.keys(selector).length === 0) return false;
  return Object.entries(selector).every(([k, v]) => labels[k] === v);
}
