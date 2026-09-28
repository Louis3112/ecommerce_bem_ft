import type { FieldValues, Path, UseFormReturn } from "react-hook-form";
import { ApiError } from "./api/client";
import { friendlyError } from "./errors";

export function applyFormError<T extends FieldValues>(
  form: UseFormReturn<T>,
  error: unknown,
  fields?: ReadonlySet<string>,
  overrides?: Partial<Record<number, string>>,
): void {
  if (!(error instanceof ApiError)) {
    form.setError("root" as Path<T>, { message: friendlyError(error) });
    return;
  }

  let mapped = false;

  for (const detail of error.details) {
    if (!fields || fields.has(detail.field)) {
      form.setError(detail.field as Path<T>, { message: detail.message });
      mapped = true;
    }
  }

  if (!mapped) {
    form.setError("root" as Path<T>, {
      message: friendlyError(error, overrides),
    });
  }
}
