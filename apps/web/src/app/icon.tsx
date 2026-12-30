import { ImageResponse } from "next/og";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

// Favicon: "RA" monogram in the site's accent colour.
export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#1b1714",
          borderRadius: 14,
          color: "#f0773a",
          fontSize: 30,
          fontWeight: 800,
          letterSpacing: -1,
        }}
      >
        RA
      </div>
    ),
    size
  );
}
