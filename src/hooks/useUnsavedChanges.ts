"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useConfirm } from "@/components/ui/ConfirmDialog";

/**
 * Guards unsaved edits in dashboard forms against both browser tab close/refresh
 * (beforeunload) AND in-app SPA link clicks using the accessible Studio Block ConfirmDialog.
 */
export function useUnsavedChanges(isDirty: boolean) {
  const router = useRouter();
  const confirm = useConfirm();

  useEffect(() => {
    if (!isDirty) return;

    function handleBeforeUnload(event: BeforeUnloadEvent) {
      event.preventDefault();
      event.returnValue = "";
    }

    function handleDocumentClick(event: MouseEvent) {
      if (
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0
      ) {
        return;
      }
      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:")) return;

      let nextUrl: URL;
      try {
        nextUrl = new URL(anchor.href, window.location.href);
        if (
          nextUrl.origin === window.location.origin &&
          nextUrl.pathname === window.location.pathname &&
          nextUrl.search === window.location.search
        ) {
          return;
        }
      } catch {
        return;
      }

      event.preventDefault();
      event.stopPropagation();

      void confirm({
        title: "Leave without saving?",
        description:
          "You have unsaved changes on this page. Leaving now will discard them.",
        confirmLabel: "Discard & leave",
        cancelLabel: "Stay here",
        tone: "danger",
      }).then((accepted) => {
        if (!accepted) return;
        if (nextUrl.origin === window.location.origin) {
          router.push(`${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`);
        } else {
          window.location.assign(nextUrl.toString());
        }
      });
    }

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [isDirty, confirm, router]);
}
