export function PublicSiteBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden bg-[#F5F7FA]">
      {/* 
        Multi-layer gradient on one element.
        Much lighter than several huge blurred elements.
      */}
      <div
        className="absolute inset-0"
        style={{
          background: `
            radial-gradient(
              circle at 7% 8%,
              rgba(245, 166, 35, 0.24) 0%,
              rgba(245, 166, 35, 0.11) 20%,
              transparent 38%
            ),
            radial-gradient(
              circle at 94% 12%,
              rgba(45, 79, 127, 0.22) 0%,
              rgba(45, 79, 127, 0.09) 23%,
              transparent 42%
            ),
            radial-gradient(
              ellipse at 54% 38%,
              rgba(255, 255, 255, 0.96) 0%,
              rgba(255, 255, 255, 0.58) 36%,
              transparent 68%
            ),
            radial-gradient(
              circle at 8% 67%,
              rgba(18, 43, 78, 0.08) 0%,
              transparent 36%
            ),
            radial-gradient(
              circle at 92% 76%,
              rgba(245, 166, 35, 0.1) 0%,
              transparent 38%
            ),
            linear-gradient(
              145deg,
              #fff4df 0%,
              #fffaf1 18%,
              #f8f8f7 43%,
              #f1f5fa 72%,
              #eaf0f7 100%
            )
          `,
        }}
      />

      {/* Soft diagonal light connection */}
      <div
        className="absolute left-[8%] top-28 h-72 w-[84%] -rotate-[5deg] opacity-60"
        style={{
          background:
            "linear-gradient(90deg, transparent, rgba(245,166,35,0.12), rgba(255,255,255,0.55), rgba(45,79,127,0.08), transparent)",
          filter: "blur(55px)",
        }}
      />

      {/* Very light texture */}
      <div
        className="absolute inset-0 opacity-[0.028]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(18,43,78,0.75) 0.65px, transparent 0.65px)",
          backgroundSize: "21px 21px",
        }}
      />

      {/* Bottom transition */}
      <div className="absolute inset-x-0 bottom-0 h-80 bg-gradient-to-b from-transparent to-[#EAF0F6]/70" />
    </div>
  );
}
