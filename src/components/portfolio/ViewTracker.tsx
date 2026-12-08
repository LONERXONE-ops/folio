"use client";

import { useEffect } from "react";

interface ViewTrackerProps {
  username: string;
  projectId?: string;
}

const MIN_DWELL_MS = 1500;

/**
 * Privacy-friendly, cookie-free real-viewer beacon:
 * - Skips automated/headless browsers (navigator.webdriver)
 * - Waits until tab is genuinely visible (ignores background tabs & prerenders)
 * - Requires 1.5s of visible dwell time before counting (ignores instant bounces)
 * - Deduplicates per browser session via sessionStorage so page refreshes don't inflate counts
 * - Server-side route also excludes signed-in portfolio owners, bots, and 30-minute repeats
 */
export function ViewTracker({ username, projectId }: ViewTrackerProps) {
  useEffect(() => {
    if (typeof window === "undefined") return;
    if (navigator.webdriver) return;

    const sessionKey = `folio_viewed_v1:${username.toLowerCase()}:${projectId ?? "home"}`;
    try {
      if (window.sessionStorage.getItem(sessionKey) === "1") {
        return;
      }
    } catch {
      // Ignore storage access errors in restricted privacy modes
    }

    let timer: ReturnType<typeof setTimeout> | null = null;
    let sent = false;
    let visibleSince = 0;

    function sendBeacon() {
      if (sent || document.visibilityState !== "visible") return;
      sent = true;

      try {
        window.sessionStorage.setItem(sessionKey, "1");
      } catch {
        // Ignore storage errors
      }

      const engagedMs = Math.max(
        MIN_DWELL_MS,
        Math.round(Date.now() - (visibleSince || Date.now() - MIN_DWELL_MS))
      );

      const payload = JSON.stringify({
        username,
        project_id: projectId ?? null,
        referrer: document.referrer || "direct",
        engaged_ms: engagedMs,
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
    }

    function scheduleIfVisible() {
      if (sent) return;
      if (document.visibilityState === "visible") {
        if (!timer) {
          visibleSince = Date.now();
          timer = setTimeout(sendBeacon, MIN_DWELL_MS);
        }
      } else if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }

    scheduleIfVisible();
    document.addEventListener("visibilitychange", scheduleIfVisible);

    return () => {
      document.removeEventListener("visibilitychange", scheduleIfVisible);
      if (timer) clearTimeout(timer);
    };
  }, [username, projectId]);

  return null;
}
