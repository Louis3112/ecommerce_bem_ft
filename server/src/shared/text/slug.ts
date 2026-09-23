const MAX_SLUG_LENGTH = 120;

export function slugify(value: string): string {
  const slug = value
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  return slug.slice(0, MAX_SLUG_LENGTH);
}

export async function ensureUniqueSlug(
  base: string,
  isTaken: (candidate: string) => Promise<boolean>,
): Promise<string> {
  const slug = slugify(base);
  const root = slug === '' ? 'item' : slug;

  if (!(await isTaken(root))) {
    return root;
  }

  for (let suffix = 2; suffix < 100; suffix += 1) {
    const candidate = `${root}-${suffix}`;

    if (!(await isTaken(candidate))) {
      return candidate;
    }
  }

  throw new Error(`Could not find a free slug for "${base}"`);
}
