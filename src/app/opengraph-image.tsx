import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "RepoViz — repository flow visualization";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
          padding: 80,
          background: "linear-gradient(135deg, #0b0c09 0%, #14160f 45%, #1a2210 100%)",
          color: "#f2f3ee",
          fontFamily: "system-ui, sans-serif",
        }}
      >
        <div
          style={{
            fontSize: 28,
            color: "#c0f046",
            marginBottom: 24,
            letterSpacing: "-0.02em",
          }}
        >
          RepoViz
        </div>
        <div style={{ fontSize: 64, fontWeight: 700, lineHeight: 1.1, maxWidth: 900 }}>
          See how your repo flows
        </div>
        <div style={{ fontSize: 28, marginTop: 28, color: "#b8bdb3", maxWidth: 800 }}>
          Plain-English file summaries · glowing import wires · GitHub in one click
        </div>
      </div>
    ),
    { ...size },
  );
}