/**
 * What the API accepts as a product image. Browsers and phones produce these
 * four; anything else is refused rather than stored and never rendered.
 */
export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/avif': '.avif',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export function isAllowedImageType(mimeType: string): boolean {
  return mimeType in ALLOWED_IMAGE_TYPES;
}

export function extensionFor(mimeType: string): string {
  const extension = ALLOWED_IMAGE_TYPES[mimeType];

  if (extension === undefined) {
    throw new Error(`Unsupported image type ${mimeType}`);
  }

  return extension;
}

/** Keys are generated, never derived from the uploaded name. */
export function productImageKey(mimeType: string, uuid: string): string {
  return `products/${uuid}${extensionFor(mimeType)}`;
}

/**
 * Stored raw, never optimized: a receipt is evidence, and recompressing
 * evidence invites disputes about readability. Same generated-key rule.
 */
export function receiptKey(mimeType: string, uuid: string): string {
  return `receipts/${uuid}${extensionFor(mimeType)}`;
}

/**
 * Stored raw, never lossy-recompressed: QRIS finder modules need crisp edges
 * to scan reliably across phone cameras.
 */
export function qrisKey(mimeType: string, uuid: string): string {
  return `settings/qris-${uuid}${extensionFor(mimeType)}`;
}
