"use client";

import { CelebrationProvider } from "@/components/celebrate/celebration-provider";
import { AccentThemeProvider } from "@/components/providers/accent-theme-provider";
import { OfflineProvider } from "@/components/providers/offline-provider";
import { OfflineRouteSync } from "@/components/providers/offline-route-sync";
import { ProfileSettingsHydrator } from "@/components/providers/profile-settings-hydrator";
import { PwaProvider } from "@/components/providers/pwa-provider";
import { QueryProvider } from "@/components/providers/query-provider";
import { UndoProvider } from "@/components/providers/undo-provider";
import { MotionProvider } from "@/components/providers/motion-provider";
import { ThemeProvider } from "@/components/providers/theme-provider";
import { MinuteTickProvider } from "@/hooks/use-relative-time-tick";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { NeonAuthUIProvider } from "@neondatabase/auth-ui";
import { authClient } from "@/lib/auth/client";
import type { ProfileSettings } from "@/lib/validations/profile-settings";

export function AppProviders({
  children,
  initialProfileSettings = null,
}: {
  children: React.ReactNode;
  initialProfileSettings?: ProfileSettings | null;
}) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <ProfileSettingsHydrator settings={initialProfileSettings} />
        <OfflineProvider>
          <OfflineRouteSync />
          <AccentThemeProvider>
            <UndoProvider>
              <CelebrationProvider>
                <MotionProvider>
                  <MinuteTickProvider>
                    <TooltipProvider>
                      <NeonAuthUIProvider
                        authClient={authClient}
                        emailOTP
                        social={{ providers: ["google"] }}
                      >
                        <PwaProvider>{children}</PwaProvider>
                        <Toaster position="bottom-right" />
                      </NeonAuthUIProvider>
                    </TooltipProvider>
                  </MinuteTickProvider>
                </MotionProvider>
              </CelebrationProvider>
            </UndoProvider>
          </AccentThemeProvider>
        </OfflineProvider>
      </QueryProvider>
    </ThemeProvider>
  );
}
