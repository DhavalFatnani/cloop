import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import Script from "next/script";
import { AppProviders } from "@/components/providers/app-providers";
import { fontBody, fontDisplay, fontMono } from "@/lib/fonts";
import { auth } from "@/lib/auth/server";
import { getProfileSettings } from "@/lib/tasks/profiles";
import {
  getServerHtmlTheme,
  parseThemePreferencesSnapshot,
  snapshotThemePreferences,
  THEME_INIT_SCRIPT,
  THEME_PREFERENCES_COOKIE,
} from "@/lib/theme/theme-preferences";
import { cn } from "@/lib/utils";
import "./globals.css";

export const metadata: Metadata = {
  title: "Cloop",
  description: "Personal AI-native task manager",
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Cloop",
  },
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbfaf8" },
    { media: "(prefers-color-scheme: dark)", color: "#1b1a17" },
  ],
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const cookieStore = await cookies();

  let initialProfileSettings = null;
  try {
    const { data: session } = await auth.getSession();
    if (session?.user) {
      initialProfileSettings = await getProfileSettings(session.user.id);
    }
  } catch {
    // Auth unavailable — client cache/bootstrap handles appearance.
  }

  const snapshot =
    parseThemePreferencesSnapshot(
      cookieStore.get(THEME_PREFERENCES_COOKIE)?.value,
    ) ??
    (initialProfileSettings
      ? snapshotThemePreferences(initialProfileSettings)
      : null);
  const themeHtml = getServerHtmlTheme(snapshot);

  return (
    <html
      lang="en"
      data-accent={themeHtml.accent}
      data-texture={themeHtml.texture ?? undefined}
      data-theme-ready={snapshot ? "true" : undefined}
      suppressHydrationWarning
      className={cn(
        fontBody.variable,
        fontDisplay.variable,
        fontMono.variable,
        "h-full",
        themeHtml.darkClass,
      )}
      style={
        Object.keys(themeHtml.style).length > 0 ? themeHtml.style : undefined
      }
    >
      <body className="min-h-full flex flex-col">
        <Script id="cloop-theme-init" strategy="beforeInteractive">
          {THEME_INIT_SCRIPT}
        </Script>
        {process.env.NODE_ENV === "development" ? (
          <Script id="cloop-dev-sw-cleanup" strategy="beforeInteractive">
            {`if("serviceWorker"in navigator){navigator.serviceWorker.getRegistrations().then(function(r){r.forEach(function(x){x.unregister();});});}`}
          </Script>
        ) : null}
        <AppProviders initialProfileSettings={initialProfileSettings}>
          {children}
        </AppProviders>
      </body>
    </html>
  );
}
