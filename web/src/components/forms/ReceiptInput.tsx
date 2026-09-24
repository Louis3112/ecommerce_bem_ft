import { useState } from "react";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

export interface ReceiptSelection {
  file: File;
  previewUrl: string;
}

export function validateReceiptFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Use a JPEG, PNG, WebP, or AVIF image.";
  }

  if (file.size > MAX_BYTES) {
    return "Keep the file under 5 MB.";
  }

  return null;
}

export function useReceiptFile() {
  const [selection, setSelection] = useState<ReceiptSelection | null>(null);
  const [error, setError] = useState<string | null>(null);

  const select = (file: File | undefined) => {
    if (selection) {
      URL.revokeObjectURL(selection.previewUrl);
    }

    if (!file) {
      setSelection(null);
      setError(null);
      return;
    }

    const message = validateReceiptFile(file);

    if (message) {
      setSelection(null);
      setError(message);
      return;
    }

    setError(null);
    setSelection({ file, previewUrl: URL.createObjectURL(file) });
  };

  const reset = () => {
    if (selection) {
      URL.revokeObjectURL(selection.previewUrl);
    }

    setSelection(null);
    setError(null);
  };

  return { selection, error, select, reset };
}
