"use client";

import { useEffect } from "react";

interface ViewTrackerProps {
  username: string;
  projectId?: string;
}

/**
 * Privacy-friendly, cookie-free view beacon.
 * Fires once on mount; stores no cookies or third-party scripts.
 */
export function ViewTracker({ username, projectId }: ViewTrackerProps) {
  useEffect(() => {
    const payload = JSON.stringify({
      username,
      project_id: projectId ?? null,
      referrer: document.referrer || "direct",
    });

    if (navigator.sendBeacon) {
      const blob = new Blob([payload], { type: "application/json" });
      navigator.sendBeacon("/api/analytics/view", blob);
    } else {
      fetch("/api/analytics/view", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: payload,
        keepalive: true,
      }).catch(() => {});
    }
  }, [username, projectId]);

  return null;
}
