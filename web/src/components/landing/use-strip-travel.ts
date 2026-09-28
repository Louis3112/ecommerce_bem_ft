import { useEffect, useState, type RefObject } from "react";

export function useStripTravel(ref: RefObject<HTMLDivElement | null>) {
  const [travel, setTravel] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const measure = () =>
      setTravel(Math.max(0, element.scrollWidth - window.innerWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [ref]);
  return travel;
}
