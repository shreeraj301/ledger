import { Link } from "@tanstack/react-router";
import { usePageTitle } from "./primitives";
import { Logo } from "./shell";

export function DeadLink() {
  return (
    <div className="min-h-screen bg-canvas px-6 pt-8 text-ink">
      <p className="font-display text-2xl leading-none tracking-tight">Ledger</p>
      <p className="mt-6 max-w-md text-base text-body">
        This link is no longer valid. Ask your architect for the current client link.
      </p>
    </div>
  );
}

/** Any address the app does not know: a plain reason, a picture of home and the way back. */
export function NotFound() {
  usePageTitle("Page not found");
  return (
    <main id="content" className="lost">
      <Link to="/" aria-label="Ledger, the house">
        <Logo />
      </Link>
      <div>
        <h1>There is no sheet at this address</h1>
        <p>The page may have moved, or the link has a typing mistake.</p>
        <Link to="/" className="btn primary">
          Back to the house
        </Link>
      </div>
      <img src="/plates/mehta-house.webp" alt="" />
    </main>
  );
}
