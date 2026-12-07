import {
  createRootRoute,
  Link,
  Outlet,
  useRouterState,
} from "@tanstack/react-router";
import { AnimatePresence, motion } from "framer-motion";
import { useEffect } from "react";
import { restoreSession } from "../lib/auth/refresh";
import { useSession } from "../lib/session/store";
import { ConfirmDialog } from "../components/ui/ConfirmDialog";
import { Toasts } from "../components/ui/Toasts";
import { Preloader } from "../components/landing/Preloader";
import { Header } from "../components/layout/header";
import { Footer } from "../components/layout/footer";

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

export const Route = createRootRoute({
  component: function RootComponent() {
    const pathname = useRouterState({
      select: (state) => state.location.pathname,
    });

    useEffect(() => {
      if (!useSession.getState().restored) {
        void restoreSession();
      }
    }, []);
    return (
      <div className="flex min-h-screen flex-col bg-background text-foreground">
        <Preloader />
        <Header />
        <main className="flex min-h-[calc(100svh-3.75rem)] flex-1 flex-col pb-16 md:pb-24">
          {pathname === "/" ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={pathname}
                className="flex flex-1 flex-col"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -12 }}
                transition={{ duration: 0.28, ease: EASE }}
              >
                <Outlet />
              </motion.div>
            </AnimatePresence>
          ) : (
            <div className="flex flex-1 flex-col">
              <Outlet />
            </div>
          )}
        </main>
        <Footer />
        <ConfirmDialog />
        <Toasts />
      </div>
    );
  },
  notFoundComponent: () => (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <main className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
        <p className="font-display text-8xl text-outline-volt">404</p>
        <h1 className="mt-4 font-display text-2xl tracking-wide uppercase">
          Halaman tidak ditemukan
        </h1>
        <Link
          to="/katalog"
          search={{}}
          className="mt-8 bg-volt px-6 py-3 text-sm font-bold tracking-widest text-volt-foreground uppercase transition-transform hover:-translate-y-0.5"
        >
          Kembali ke katalog
        </Link>
      </main>
    </div>
  ),
});
