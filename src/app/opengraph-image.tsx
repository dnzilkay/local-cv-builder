import { ImageResponse } from "next/og";

export const alt = "Local CV Builder — CV’n öne çıksın, verilerin sende kalsın";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    <div
      style={{
        alignItems: "center",
        background: "#f5f2eb",
        color: "#17231f",
        display: "flex",
        height: "100%",
        justifyContent: "space-between",
        overflow: "hidden",
        padding: "78px 86px",
        position: "relative",
        width: "100%",
      }}
    >
      <div style={{ border: "1px solid rgba(21,63,52,.08)", borderRadius: 999, height: 520, left: -240, position: "absolute", top: -260, width: 520 }} />
      <div style={{ display: "flex", flexDirection: "column", maxWidth: 650 }}>
        <div style={{ alignItems: "center", color: "#2a6554", display: "flex", fontSize: 21, fontWeight: 700, letterSpacing: 2.5, textTransform: "uppercase" }}>
          <span style={{ background: "#dc6538", borderRadius: 999, height: 12, marginRight: 16, width: 12 }} />
          Açık kaynak · cihazında
        </div>
        <div style={{ display: "flex", flexDirection: "column", fontFamily: "serif", fontSize: 76, letterSpacing: -3.5, lineHeight: 1.02, marginTop: 28 }}>
          <span>CV’n öne çıksın.</span>
          <span style={{ color: "#dc6538" }}>Verilerin sende kalsın.</span>
        </div>
        <div style={{ color: "#66716c", fontSize: 25, lineHeight: 1.5, marginTop: 28 }}>
          Hesapsız, ATS uyumlu ve yerel öncelikli CV oluşturucu.
        </div>
      </div>
      <div style={{ alignItems: "center", background: "#153f34", borderRadius: 36, boxShadow: "0 28px 70px rgba(17,45,36,.22)", color: "#153f34", display: "flex", height: 260, justifyContent: "center", position: "relative", transform: "rotate(3deg)", width: 260 }}>
        <div style={{ background: "#fffdf8", display: "flex", flexDirection: "column", height: 176, padding: "32px 26px", position: "relative", width: 132 }}>
          <div style={{ background: "#153f34", height: 8, marginBottom: 22, width: 80 }} />
          <div style={{ background: "#b8c5bf", height: 5, marginBottom: 10, width: 80 }} />
          <div style={{ background: "#d3dad6", height: 5, marginBottom: 10, width: 62 }} />
          <div style={{ borderBottom: "7px solid #dc6538", borderRight: "7px solid #dc6538", height: 38, left: 52, position: "absolute", top: 86, transform: "rotate(45deg)", width: 20 }} />
        </div>
      </div>
      <div style={{ bottom: 38, color: "#153f34", display: "flex", fontSize: 24, fontWeight: 700, left: 86, position: "absolute" }}>Local CV Builder</div>
    </div>,
    size,
  );
}
