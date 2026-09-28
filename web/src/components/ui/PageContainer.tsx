import type { ReactNode } from "react";

type PageWidth = "wide" | "narrow";

const WIDTH_CLASS: Record<PageWidth, string> = {
  wide: "max-w-7xl",
  narrow: "max-w-4xl",
};

export function PageContainer({
  width = "wide",
  children,
}: {
  width?: PageWidth;
  children: ReactNode;
}) {
  return (
    <div
      className={`mx-auto w-full px-4 pt-12 sm:px-6 md:pt-16 ${WIDTH_CLASS[width]}`}
    >
      {children}
    </div>
  );
}
