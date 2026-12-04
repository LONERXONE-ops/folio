import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";
export const alt = "Folio — The best place to show your freelance work";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          backgroundColor: "#DADADA",
          padding: "56px",
          fontFamily: "sans-serif",
          color: "#0A0A0A",
        }}
      >
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            flex: 1,
            backgroundColor: "#F5F5F2",
            border: "4px solid #0A0A0A",
            borderRadius: "32px",
            boxShadow: "12px 12px 0 #0A0A0A",
            padding: "48px 54px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
              <svg width="64" height="64" viewBox="0 0 128 128" fill="none">
                <path
                  d="M36 22C39 19 43 18 48 18H96C104 18 110 24 111 32L118 82C119 88 117 94 113 98L102 108C98 112 93 114 87 114H42C33 114 26 108 25 99L18 48C17 42 19 37 23 33L36 22Z"
                  fill="#0A0A0A"
                />
                <path
                  d="M46 26H94C99 26 103 30 104 35L109 79C110 84 106 89 100 89H53C48 89 44 85 43 80L38 36C37 30 41 26 46 26Z"
                  fill="#F5F5F2"
                />
                <path
                  d="M57 62C56.5 60.5 58 59.5 59.6 60.4C67.5 65 78 65.5 87.5 62C89.2 61.3 90.8 62.6 90.3 64.5C87.4 74.5 78.6 80 69.2 79.4C61.2 78.9 56.5 71.5 57 62Z"
                  fill="#0A0A0A"
                />
              </svg>
              <span style={{ fontSize: "40px", fontWeight: 800, letterSpacing: "-0.04em" }}>
                folio
              </span>
            </div>
            <div
              style={{
                backgroundColor: "#FF5A36",
                color: "#0A0A0A",
                border: "3px solid #0A0A0A",
                borderRadius: "999px",
                padding: "10px 22px",
                fontSize: "20px",
                fontWeight: 800,
              }}
            >
              Studio Block · Built-in MCP
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            <div style={{ fontSize: "64px", fontWeight: 800, lineHeight: 1.04, letterSpacing: "-0.03em" }}>
              The best place to show your freelance work.
            </div>
            <div style={{ fontSize: "26px", color: "#474742", fontWeight: 600 }}>
              One confident portfolio link, email-first buyer contact, and an MCP server your AI can actually edit.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "2px solid #0A0A0A",
              paddingTop: "20px",
              fontSize: "22px",
              fontWeight: 700,
              color: "#474742",
            }}
          >
            <span>folio.site/your-name</span>
            <span style={{ color: "#0A0A0A", fontWeight: 800 }}>Live in under 5 minutes</span>
          </div>
        </div>
      </div>
    ),
    size
  );
}
