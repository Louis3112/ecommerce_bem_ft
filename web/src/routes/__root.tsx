import { createRootRoute, Link, Outlet } from "@tanstack/react-router";
import { useCart } from "../lib/api/hooks";
import { useMe } from "../lib/api/hooks";
import { useSession } from "../lib/session/store";

function Header() {
  const { refreshToken } = useSession();
  const { data: user } = useMe(!!refreshToken);
  const { data: cart } = useCart(!!refreshToken);
  const count =
    cart && "itemCount" in cart && typeof cart.itemCount === "number"
      ? cart.itemCount
      : 0;

  return (
    <header className="border-b border-zinc-200">
      <div className="mx-auto flex max-w-5xl items-center gap-6 px-4 py-3">
        <Link to="/" className="font-semibold">
          FT UNESA Store
        </Link>
        <nav className="flex flex-1 items-center gap-4 text-sm">
          <Link to="/">Catalog</Link>
          <Link to="/cart">Cart{count > 0 ? ` (${count})` : ""}</Link>
          <Link to="/orders">Orders</Link>
        </nav>
        {user && "name" in user ? (
          <span className="text-sm text-zinc-600">{String(user.name)}</span>
        ) : (
          <Link to="/login" search={{ returnTo: "/" }} className="text-sm">
            Sign in
          </Link>
        )}
      </div>
    </header>
  );
}

export const Route = createRootRoute({
  component: () => (
    <div className="min-h-screen bg-white text-zinc-900">
      <Header />
      <main className="mx-auto max-w-5xl px-4 py-8">
        <Outlet />
      </main>
    </div>
  ),
  notFoundComponent: () => (
    <div className="min-h-screen bg-white text-zinc-900">
      <main className="mx-auto max-w-5xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Page not found</h1>
        <Link to="/" className="mt-4 inline-block text-sm underline">
          Back to catalog
        </Link>
      </main>
    </div>
  ),
});
