import sharp from 'sharp';

export const MAX_IMAGE_SIDE = 1600;
export const WEBP_QUALITY = 80;

export interface OptimizedImage {
  body: Buffer;
  contentType: string;
}

export function optimizeImage(
  input: Buffer,
  contentType: string,
): Promise<OptimizedImage> {
  return optimize(input, contentType).catch((error: unknown) => {
    const message =
      error instanceof Error ? error.message : 'Image could not be processed';

    throw new Error(`Image could not be optimized: ${message}`);
  });
}

async function optimize(
  input: Buffer,
  contentType: string,
): Promise<OptimizedImage> {
  const output = await sharp(input, { failOn: 'none' })
    .autoOrient()
    .resize(MAX_IMAGE_SIDE, MAX_IMAGE_SIDE, {
      fit: 'inside',
      withoutEnlargement: true,
    })
    .webp({ quality: WEBP_QUALITY })
    .toBuffer();

  if (output.length >= input.length) {
    return { body: input, contentType };
  }

  return { body: output, contentType: 'image/webp' };
}
