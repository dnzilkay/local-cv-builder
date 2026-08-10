import { ImageResponse } from "next/og";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    <div style={{ alignItems: "center", background: "#153f34", display: "flex", height: "100%", justifyContent: "center", width: "100%" }}>
      <div style={{ background: "#fffdf8", display: "flex", flexDirection: "column", height: 112, padding: "23px 19px", position: "relative", width: 82 }}>
        <div style={{ background: "#153f34", height: 6, marginBottom: 15, width: 48 }} />
        <div style={{ background: "#bac6c0", height: 4, marginBottom: 7, width: 48 }} />
        <div style={{ background: "#d6dcd8", height: 4, width: 35 }} />
        <div style={{ borderBottom: "5px solid #dc6538", borderRight: "5px solid #dc6538", height: 25, left: 33, position: "absolute", top: 58, transform: "rotate(45deg)", width: 14 }} />
      </div>
    </div>,
    size,
  );
}
