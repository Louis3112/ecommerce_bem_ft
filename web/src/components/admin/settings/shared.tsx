import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { Badge } from "../../ui/badge";
import { cn } from "../../../lib/utils";
import type { components } from "../../../lib/api/schema";

export type Category = components["schemas"]["CategoryDto"];
export type DeliveryZone = components["schemas"]["DeliveryZoneDto"];
export type Voucher = components["schemas"]["VoucherDto"];

export const LABEL =
  "mb-1.5 block text-[11px] font-bold tracking-[0.2em] text-muted-foreground uppercase";
export const BTN_VOLT =
  "rounded-none bg-volt font-bold tracking-widest text-volt-foreground uppercase hover:bg-volt/90";
export const BTN_OUTLINE = "rounded-none font-bold tracking-widest uppercase";

export function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

export function parseIntText(raw: string): number | null {
  const clean = raw.replace(/[^0-9]/g, "");
  if (clean === "") {
    return null;
  }
  const n = Number(clean);
  return Number.isSafeInteger(n) ? n : null;
}

export function Section({
  id,
  title,
  desc,
  open,
  onToggle,
  children,
}: {
  id: string;
  title: string;
  desc: string;
  open: boolean;
  onToggle: () => void;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-6 border border-border bg-card">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={`${id}-body`}
        className="flex w-full items-center justify-between gap-4 p-5 text-left transition-colors hover:bg-muted/30"
      >
        <span>
          <span className="block font-display text-xl tracking-wide uppercase">
            {title}
          </span>
          <span className="mt-1 block text-sm text-muted-foreground">
            {desc}
          </span>
        </span>
        <ChevronDown
          className={cn(
            "size-5 shrink-0 text-volt transition-transform duration-300",
            open && "rotate-180",
          )}
          strokeWidth={2.5}
        />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            id={`${id}-body`}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden"
          >
            <div className="border-t border-border p-5">{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}

export function ActiveBadge({ active }: { active: boolean }) {
  return (
    <Badge
      variant={active ? "default" : "outline"}
      className={cn(
        "rounded-none text-[10px] font-bold tracking-[0.15em] uppercase",
        active
          ? "bg-volt text-volt-foreground"
          : "border-border text-muted-foreground",
      )}
    >
      {active ? "Aktif" : "Nonaktif"}
    </Badge>
  );
}

export function TogglePair({
  value,
  onChange,
  trueLabel,
  falseLabel,
  label,
  disabled,
}: {
  value: boolean;
  onChange: (next: boolean) => void;
  trueLabel: string;
  falseLabel: string;
  label: string;
  disabled?: boolean;
}) {
  return (
    <div>
      <span className={LABEL}>{label}</span>
      <div className="flex items-center gap-3">
        <button
          type="button"
          role="switch"
          aria-checked={value}
          aria-label={label}
          disabled={disabled}
          onClick={() => onChange(!value)}
          className={cn(
            "relative h-7 w-14 shrink-0 cursor-pointer rounded-none border transition-colors disabled:cursor-not-allowed disabled:opacity-50",
            value ? "border-volt bg-volt" : "border-border bg-muted",
          )}
        >
          <span
            className={cn(
              "absolute top-1/2 size-5 -translate-y-1/2 transition-all duration-200",
              value
                ? "left-[calc(100%-1.375rem)] bg-volt-foreground"
                : "left-0.5 bg-muted-foreground",
            )}
          />
        </button>
        <span
          className={cn(
            "text-xs font-bold tracking-widest uppercase",
            value ? "text-foreground" : "text-muted-foreground",
          )}
        >
          {value ? trueLabel : falseLabel}
        </span>
      </div>
    </div>
  );
}
