import { ImageResponse } from "next/og";
import { PROFILE } from "@/data/profile";

export const alt = `${PROFILE.name} — ${PROFILE.role}`;
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

// Social preview for links to the site (LinkedIn, X, WhatsApp...).
export default function OpengraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "linear-gradient(135deg, #f8f6f2 0%, #f8f6f2 55%, #f6dccb 100%)",
          color: "#1b1714",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: 30, fontWeight: 700 }}>
          {PROFILE.name}
          <span style={{ background: "#1b1714", color: "#f8f6f2", borderRadius: 10, padding: "4px 12px", fontSize: 24 }}>
            .dev
          </span>
        </div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 30, color: "#d4561a", fontWeight: 600 }}>{PROFILE.role}</div>
          <div style={{ fontSize: 66, fontWeight: 800, lineHeight: 1.08, letterSpacing: -2, marginTop: 16, maxWidth: 1000 }}>
            {PROFILE.headline}
          </div>
        </div>
        <div style={{ fontSize: 26, color: "#6b625a" }}>rahulab.vercel.app</div>
      </div>
    ),
    size
  );
}
