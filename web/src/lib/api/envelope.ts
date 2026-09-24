import type { paths } from "./schema";

export async function unwrap<T>(
  promise: Promise<{ data?: { data?: T }; error?: unknown }>,
): Promise<T> {
  const { data, error } = await promise;

  if (error) {
    throw error;
  }

  if (!data || !("data" in data) || data.data === undefined) {
    throw new Error("Malformed envelope: missing data");
  }

  return data.data;
}

export type PathBody<
  P extends keyof paths,
  M extends keyof paths[P],
> = paths[P][M] extends {
  requestBody: { content: { "application/json": infer B } };
}
  ? B
  : never;

export type MultipartBody<
  P extends keyof paths,
  M extends keyof paths[P],
> = paths[P][M] extends {
  requestBody: { content: { "multipart/form-data": infer B } };
}
  ? B
  : never;

export type PathQuery<P extends keyof paths> = paths[P]["get"] extends {
  parameters: { query?: infer Q };
}
  ? Q
  : never;
