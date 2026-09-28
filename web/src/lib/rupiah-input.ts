import { useState } from "react";

/**
 * Indonesian currency input: stores raw digits, displays thousand-separated
 * (10.000). Typing/pasting strips non-digits and reformats on every change,
 * so the caret stays sane and the caller always has both views.
 */
export function useRupiahInput(initial: string) {
  const [display, setDisplay] = useState(() => formatRupiahInput(initial));

  const onChange = (raw: string) => {
    setDisplay(formatRupiahInput(raw));
  };

  const reset = (next: string) => {
    setDisplay(formatRupiahInput(next));
  };

  return { display, raw: display.replace(/\./g, ""), onChange, reset };
}

export function formatRupiahInput(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, "");
  if (digits === "") return "";
  return Number(digits).toLocaleString("id-ID");
}
