"use client";

import { useEffect } from "react";

export function PwaProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;

    // Dev bundles change every rebuild; a registered SW can serve stale JS,
    // intercept navigations, and surface ERR_INTERNET_DISCONNECTED offline.
    if (process.env.NODE_ENV === "development") {
      void navigator.serviceWorker.getRegistrations().then((registrations) => {
        for (const registration of registrations) {
          void registration.unregister();
        }
      });
      return;
    }

    void navigator.serviceWorker.register("/sw.js").catch(() => {
      // Registration can fail in unsupported contexts — ignore silently.
    });
  }, []);

  return children;
}
