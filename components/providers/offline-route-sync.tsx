"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { OFFLINE_ID_REMAP_EVENT } from "@/lib/offline/mutation-queue";

/** Rewrites the URL when an offline optimistic id is replaced by a server id after sync. */
export function OfflineRouteSync() {
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    function handleRemap(event: Event) {
      const remappedIds = (event as CustomEvent<Record<string, string>>).detail;
      for (const [clientId, serverId] of Object.entries(remappedIds)) {
        if (pathname === `/projects/${clientId}`) {
          router.replace(`/projects/${serverId}`);
          return;
        }
        if (pathname === `/labels/${clientId}`) {
          router.replace(`/labels/${serverId}`);
          return;
        }
      }
    }

    window.addEventListener(OFFLINE_ID_REMAP_EVENT, handleRemap);
    return () => window.removeEventListener(OFFLINE_ID_REMAP_EVENT, handleRemap);
  }, [pathname, router]);

  return null;
}
