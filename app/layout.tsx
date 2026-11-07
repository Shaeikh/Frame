import type { Metadata } from "next";
import { Dela_Gothic_One, Schibsted_Grotesk } from "next/font/google";
import { SiteHeader } from "./components/SiteHeader";
import { SiteFooter } from "./components/SiteFooter";
import { ScrollEffects } from "./components/ScrollEffects";
import { SearchPalette } from "./components/SearchPalette";
import { SmoothScroll } from "./components/SmoothScroll";
import "./globals.css";

const delaGothic = Dela_Gothic_One({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-dela-gothic",
  display: "swap",
});

const schibsted = Schibsted_Grotesk({
  weight: ["400", "500", "600", "700"],
  subsets: ["latin"],
  variable: "--font-schibsted",
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "Frame · find the film for tonight",
    template: "%s · Frame",
  },
  description:
    "A small film library with ratings, a watchlist and recommendations built from what you actually like.",
};

// The header reads the session cookie and every page reads MySQL, so the whole
// app renders per request. It also keeps `next build` independent of the database.
export const dynamic = "force-dynamic";

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${delaGothic.variable} ${schibsted.variable}`}
    >
      <head>
        {/* Marks scripting as on before first paint, so scroll-reveal can hide
            content only when it is certain to be shown again. */}
        <script dangerouslySetInnerHTML={{ __html: "document.documentElement.classList.add('js')" }} />
      </head>
      <body>
        <div className="site-shell" id="top">
          <a className="skip-link" href="#main">
            Skip to content
          </a>
          <SiteHeader />
          <main id="main">{children}</main>
          <SiteFooter />
          <SmoothScroll />
          <ScrollEffects />
          <SearchPalette />
        </div>
      </body>
    </html>
  );
}
