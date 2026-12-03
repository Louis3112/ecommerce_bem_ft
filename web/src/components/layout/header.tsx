import { Link } from "@tanstack/react-router";
import { useCart, useMe } from "../../lib/api/hooks";
import { useSession } from "../../lib/session/store";
import { UserMenu } from "./user-menu";

export function Header() {
  const { accessToken, refreshToken, restored } = useSession();
  const hasActiveSession = Boolean(accessToken && refreshToken);
  const { data: user, isPending } = useMe(!!refreshToken);
  const isAccountLoading = !restored || (hasActiveSession && isPending);
  const { data: cart } = useCart(!!refreshToken);
  const count =
    cart && "itemCount" in cart && typeof cart.itemCount === "number"
      ? cart.itemCount
      : 0;

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/90 backdrop-blur-md">
      {" "}
      <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:flex-nowrap sm:gap-8 sm:px-6 sm:py-3.5">
        <Link to="/" className="group flex shrink-0 items-baseline gap-2">
          <span className="font-display text-lg tracking-wide text-foreground transition-colors group-hover:text-volt sm:text-xl">
            FT UNESA
          </span>
          <span className="text-[10px] font-bold tracking-[0.3em] text-volt uppercase">
            Store
          </span>
        </Link>
        <nav className="flex flex-1 items-center gap-6 text-sm font-medium">
          <Link
            to="/katalog"
            search={{}}
            className="text-muted-foreground transition-colors hover:text-foreground [&.active]:text-volt"
          >
            Katalog
          </Link>
          <Link
            to="/cart"
            className="group/cart ml-auto flex items-center gap-2 text-foreground"
          >
            <span className="text-muted-foreground transition-colors group-hover/cart:text-foreground [&.active]:text-volt">
              Keranjang
            </span>
            {count > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center bg-volt px-1 font-display text-xs text-volt-foreground">
                {count}
              </span>
            )}
          </Link>
        </nav>
        {isAccountLoading ? (
          <div className="h-8 w-20 shrink-0 bg-muted" role="status">
            <span className="sr-only">Memuat akun</span>
          </div>
        ) : hasActiveSession && user && "name" in user ? (
          <UserMenu />
        ) : (
          <Link
            to="/login"
            search={{ returnTo: "/" }}
            className="border border-volt px-3 py-1.5 text-xs font-bold tracking-widest text-volt uppercase transition-colors hover:bg-volt hover:text-volt-foreground"
          >
            Masuk
          </Link>
        )}
      </div>
    </header>
  );
}
