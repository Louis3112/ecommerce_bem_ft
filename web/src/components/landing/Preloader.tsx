import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];
const DURATION = 1400;
const SEEN_KEY = "ft-unesa.introSeen";

// Intro plays once per browser tab session, on the first load of any route.
// Marked at start so navigating away mid-animation still counts as seen.
let seenThisLoad = false;

function hasSeenIntro(): boolean {
  if (seenThisLoad) return true;
  try {
    return sessionStorage.getItem(SEEN_KEY) === "1";
  } catch {
    return false;
  }
}

function markIntroSeen() {
  seenThisLoad = true;
  try {
    sessionStorage.setItem(SEEN_KEY, "1");
  } catch {
    // Private mode: in-memory flag still covers this page load.
  }
}

export function Preloader() {
  const [done, setDone] = useState(hasSeenIntro);
  const [count, setCount] = useState(hasSeenIntro() ? 100 : 0);
  const startRef = useRef(0);

  useEffect(() => {
    if (hasSeenIntro()) return;
    markIntroSeen();
    startRef.current = performance.now();
    document.body.style.overflow = "hidden";
    let raf = 0;
    const tick = (now: number) => {
      const t = Math.min((now - startRef.current) / DURATION, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setCount(Math.round(eased * 100));
      if (t < 1) {
        raf = requestAnimationFrame(tick);
      } else {
        setDone(true);
      }
    };
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      document.body.style.overflow = "";
    };
  }, []);

  useEffect(() => {
    if (done) document.body.style.overflow = "";
  }, [done]);

  return (
    <AnimatePresence>
      {!done && (
        <motion.div
          initial={{ y: 0 }}
          className="texture-dots fixed inset-0 z-[100] flex flex-col items-center justify-center bg-background"
          exit={{ y: "-100%" }}
          transition={{ duration: 0.7, ease: EASE }}
        >
          <p className="text-outline-volt font-display text-[clamp(4rem,12vw,9rem)] leading-none select-none">
            FT UNESA
          </p>
          <p className="mt-4 text-[10px] font-bold tracking-[0.4em] text-volt uppercase">
            Merch Resmi
          </p>
          <p className="absolute right-6 bottom-6 font-display text-5xl text-volt tabular-nums sm:right-10 sm:bottom-10 sm:text-7xl">
            {count}
          </p>
          <div className="absolute bottom-0 left-0 h-1 w-full bg-border">
            <div
              className="h-full bg-volt transition-[width] duration-100 ease-linear"
              style={{ width: `${count}%` }}
            />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
