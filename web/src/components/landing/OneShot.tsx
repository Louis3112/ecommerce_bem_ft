import { useProducts } from "../../lib/api/hooks";
import { useShowGuestLinks } from "../../lib/auth/guest";
import { useIsMobile, useReducedMotion } from "./useMedia";
import { OneShotDesktop } from "./one-shot-desktop";
import { OneShotStatic } from "./one-shot-static";

/**
 * ONE SHOT — the landing page as a single camera move.
 * ARRIVAL → CONVICTION → PROOF → CALL on one 700vh timeline.
 */
export function OneShot() {
  const reduced = useReducedMotion();
  const mobile = useIsMobile();
  const showGuestLinks = useShowGuestLinks();
  const { data, isLoading } = useProducts({ sort: "position" });
  const products = (data ?? []).slice(0, 4);

  // Static layout hides its goods section, so use it whenever there's nothing real to show.
  if (reduced || mobile || isLoading || products.length === 0) {
    return (
      <OneShotStatic products={products} showGuestLinks={showGuestLinks} />
    );
  }
  return <OneShotDesktop products={products} showGuestLinks={showGuestLinks} />;
}
