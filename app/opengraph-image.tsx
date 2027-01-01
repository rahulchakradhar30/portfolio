import { ImageResponse } from "next/og";

export const runtime = "nodejs";
export const alt = "Rahul Chakradhar — AI/ML Engineer & Full Stack Developer";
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
          justifyContent: "space-between",
          backgroundColor: "#FFFFFF",
          backgroundImage:
            "linear-gradient(to right, rgba(16,16,16,0.06) 1px, transparent 1px), linear-gradient(to bottom, rgba(16,16,16,0.06) 1px, transparent 1px)",
          backgroundSize: "64px 64px",
          padding: "56px 64px",
          border: "10px solid #101010",
          position: "relative",
        }}
      >
        {/* Top bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#FFD83D",
              border: "3px solid #101010",
              padding: "10px 20px",
              fontSize: 20,
              fontWeight: 900,
              letterSpacing: "0.18em",
              color: "#101010",
              boxShadow: "5px 5px 0 #101010",
            }}
          >
            RAHULCHAKRADHAR.DEV
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              backgroundColor: "#FF3535",
              border: "3px solid #101010",
              padding: "10px 18px",
              fontSize: 18,
              fontWeight: 900,
              letterSpacing: "0.16em",
              color: "#FFFFFF",
            }}
          >
            BENGALURU, IN
          </div>
        </div>

        {/* Center Title */}
        <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
          <div
            style={{
              fontSize: 78,
              fontWeight: 900,
              lineHeight: 0.94,
              letterSpacing: "-0.04em",
              color: "#101010",
              textTransform: "uppercase",
            }}
          >
            Rahul Chakradhar
          </div>
          <div
            style={{
              display: "flex",
              alignSelf: "flex-start",
              backgroundColor: "#2457FF",
              border: "4px solid #101010",
              padding: "10px 24px",
              fontSize: 54,
              fontWeight: 900,
              letterSpacing: "-0.03em",
              color: "#FFFFFF",
              boxShadow: "8px 8px 0 #101010",
            }}
          >
            PEREPOGU
          </div>
          <div
            style={{
              fontSize: 28,
              fontWeight: 700,
              color: "#101010",
              opacity: 0.78,
              marginTop: 6,
            }}
          >
            AI / ML Engineer • Full Stack Developer • Creative Technologist
          </div>
        </div>

        {/* Bottom strip */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "4px solid #101010",
            paddingTop: 22,
            width: "100%",
          }}
        >
          <div
            style={{
              fontSize: 20,
              fontWeight: 800,
              letterSpacing: "0.16em",
              color: "#101010",
              textTransform: "uppercase",
            }}
          >
            Projects • Skills Graph • Proof Mode
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 12,
            }}
          >
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 9999,
                backgroundColor: "#FFD83D",
                border: "3px solid #101010",
              }}
            />
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 9999,
                backgroundColor: "#2457FF",
                border: "3px solid #101010",
              }}
            />
            <div
              style={{
                width: 22,
                height: 22,
                borderRadius: 9999,
                backgroundColor: "#FF3535",
                border: "3px solid #101010",
              }}
            />
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
