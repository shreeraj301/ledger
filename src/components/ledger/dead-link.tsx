import { Link } from "@tanstack/react-router";
import { secondaryClass, usePageTitle } from "./primitives";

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

/** Any address the app does not know: a heading, a plain reason and a way back. */
export function NotFound() {
  usePageTitle("Page not found");
  return (
    <main id="content" className="mx-auto min-h-screen max-w-lg bg-canvas px-5 pt-8 text-ink">
      <p className="font-display text-lg leading-none tracking-tight">Ledger</p>
      <h1 className="mt-10 font-display text-title font-medium">There is nothing at this address</h1>
      <p className="mt-3 text-base text-body">The page may have moved, or the link was typed with a mistake.</p>
      <Link to="/" className={`${secondaryClass} mt-6`}>
        Go to the studio
      </Link>
    </main>
  );
}
