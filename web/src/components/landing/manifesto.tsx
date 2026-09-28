import { useEffect, useRef } from "react";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { cn } from "@/lib/utils";

export const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const MANIFESTO: { word: string; volt?: boolean }[] = [
  { word: "Merch" },
  { word: "resmi", volt: true },
  { word: "Fakultas" },
  { word: "Teknik" },
  { word: "UNESA." },
  { word: "Bukan" },
  { word: "kaos" },
  { word: "pasaran" },
  { word: "dengan" },
  { word: "logo" },
  { word: "tempelan." },
  { word: "Diproduksi" },
  { word: "terbatas," },
  { word: "dijual" },
  { word: "terjangkau," },
  { word: "dipakai" },
  { word: "dengan" },
  { word: "bangga.", volt: true },
];

export const HEADLINE = ["Pakai", "Identitas", "Kampusmu."];

export function SplitChars({
  text,
  delay,
  mx,
  my,
}: {
  text: string;
  delay: number;
  mx: MotionValue<number>;
  my: MotionValue<number>;
}) {
  const chars = text.split("");
  return (
    <span className="inline-block">
      {chars.map((char, i) => (
        <MagneticChar
          key={i}
          char={char === " " ? "\u00A0" : char}
          delay={delay + i * 0.03}
          mx={mx}
          my={my}
        />
      ))}
    </span>
  );
}

export function MagneticChar({
  char,
  delay,
  mx,
  my,
}: {
  char: string;
  delay: number;
  mx: MotionValue<number>;
  my: MotionValue<number>;
}) {
  const ref = useRef<HTMLSpanElement>(null);
  const rotate = useMotionValue(0);
  const lift = useMotionValue(0);

  useEffect(() => {
    const update = () => {
      const element = ref.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const dx = mx.get() - cx;
      const dy = my.get() - cy;
      const distance = Math.hypot(dx, dy);
      const range = 260;
      const strength = Math.max(0, 1 - distance / range);
      rotate.set((dx / range) * strength * 8);
      lift.set(-strength * 10);
    };
    const unsubX = mx.on("change", update);
    const unsubY = my.on("change", update);
    return () => {
      unsubX();
      unsubY();
    };
  }, [mx, my, rotate, lift]);

  const smoothRotate = useSpring(rotate, { stiffness: 180, damping: 16 });
  const smoothLift = useSpring(lift, { stiffness: 180, damping: 16 });

  return (
    <span className="inline-block overflow-hidden">
      <motion.span
        ref={ref}
        initial={{ y: "110%", opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        transition={{ duration: 0.7, delay, ease: EASE }}
        style={{ rotate: smoothRotate, y: smoothLift }}
        className="inline-block will-change-transform"
      >
        {char}
      </motion.span>
    </span>
  );
}

export function ManifestoWord({
  progress,
  range,
  volt,
  children,
}: {
  progress: MotionValue<number>;
  range: [number, number];
  volt?: boolean;
  children: string;
}) {
  const opacity = useTransform(progress, range, [0.12, 1]);
  const y = useTransform(progress, range, [14, 0]);
  const blur = useTransform(progress, range, [4, 0]);
  const filter = useTransform(blur, (b) => `blur(${b}px)`);
  return (
    <motion.span
      style={{ opacity, y, filter }}
      className={cn("inline-block will-change-transform", volt && "text-volt")}
    >
      {children}
    </motion.span>
  );
}
