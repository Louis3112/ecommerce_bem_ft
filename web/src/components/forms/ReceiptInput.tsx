import { useState } from "react";

const ACCEPTED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/avif"];
const MAX_BYTES = 5 * 1024 * 1024;

export interface ReceiptSelection {
  file: File;
  previewUrl: string;
}

export function validateReceiptFile(file: File): string | null {
  if (!ACCEPTED_TYPES.includes(file.type)) {
    return "Pakai foto format JPG, PNG, WebP, atau AVIF ya";
  }

  if (file.size > MAX_BYTES) {
    return "Ukuran foto maksimal 5 MB ya";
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
