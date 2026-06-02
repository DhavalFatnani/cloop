"use client";

import { CelebrationProvider } from "@/components/celebrate/celebration-provider";
import { AccentThemeProvider } from "@/components/providers/accent-theme-provider";
import { OfflineProvider } from "@/components/providers/offline-provider";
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

export function AppProviders({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
      <QueryProvider>
        <OfflineProvider>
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
