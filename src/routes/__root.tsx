import { NotFound } from "@/components/ledger/dead-link";
import { useLedgerReady } from "@/components/ledger/ready";
import { THEME_BOOT } from "@/components/ledger/theme";
import { AuthProvider } from "@/lib/auth/provider";
import { createRootRoute, HeadContent, Outlet, Scripts } from "@tanstack/react-router";
import appCss from "../styles.css?url";

const SITE = "https://ledger.shreerajnarwade.com";
const TITLE = "Ledger: what changed, what it costs, who agreed";
const LINE = "A shared record for architects and homeowners. Open the house, see the change, and say yes with the fee in view.";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: TITLE },
      { name: "description", content: LINE },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: LINE },
      { property: "og:type", content: "website" },
      { property: "og:url", content: SITE },
      { property: "og:image", content: SITE + "/og.jpg" },
      { property: "og:image:width", content: "1200" },
      { property: "og:image:height", content: "630" },
      { property: "og:image:alt", content: "A courtyard house in 3D with its roof off, and a marker on each decision." },
      { name: "twitter:card", content: "summary_large_image" },
      { name: "theme-color", content: "#f6f8f1" },
    ],
    links: [
      { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
      { rel: "stylesheet", href: appCss },
      { rel: "apple-touch-icon", href: "/icon-180.png" },
    ],
  }),
  component: RootComponent,
  notFoundComponent: NotFound,
});

function RootComponent() {
  const ready=useLedgerReady();
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: THEME_BOOT }} />
      </head>
      <body>
        <AuthProvider>
          {ready?<Outlet />:<div className="studioBoot" role="status">Ledger</div>}
        </AuthProvider>
        <Scripts />
      </body>
    </html>
  );
}
