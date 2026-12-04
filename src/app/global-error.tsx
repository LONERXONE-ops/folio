"use client";

import { SmileMotif } from "@/components/brand/SmileMotif";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body
        style={{
          margin: 0,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#DADADA",
          color: "#0A0A0A",
          fontFamily: "ui-sans-serif, system-ui, sans-serif",
          padding: "24px",
        }}
      >
        <div
          style={{
            width: "100%",
            maxWidth: "420px",
            backgroundColor: "#F5F5F2",
            border: "2px solid #0A0A0A",
            borderRadius: "22px",
            boxShadow: "6px 6px 0 #0A0A0A",
            padding: "32px 24px",
            textAlign: "center",
          }}
        >
          <div style={{ display: "flex", justifyContent: "center", marginBottom: "16px" }}>
            <SmileMotif size={76} mood="curious" />
          </div>
          <h1 style={{ fontSize: "24px", fontWeight: 800, margin: "0 0 8px" }}>
            Folio hit a quick snag
          </h1>
          <p style={{ fontSize: "14px", color: "#474742", margin: "0 0 24px", lineHeight: 1.5 }}>
            Hit reload below to jump right back in.
          </p>
          <button
            type="button"
            onClick={reset}
            style={{
              backgroundColor: "#FF5A36",
              color: "#0A0A0A",
              border: "2px solid #0A0A0A",
              borderRadius: "14px",
              boxShadow: "3px 3px 0 #0A0A0A",
              padding: "10px 20px",
              fontSize: "14px",
              fontWeight: 800,
              cursor: "pointer",
            }}
          >
            Reload Folio
          </button>
        </div>
      </body>
    </html>
  );
}
