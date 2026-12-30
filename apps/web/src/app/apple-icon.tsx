import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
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
          color: "#f0773a",
          fontSize: 84,
          fontWeight: 800,
          letterSpacing: -3,
        }}
      >
        RA
      </div>
    ),
    size
  );
}
