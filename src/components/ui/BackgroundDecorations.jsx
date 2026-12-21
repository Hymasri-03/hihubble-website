export function BackgroundDecorations({ staticMode = false }) {
  return (
    <div
      aria-hidden="true"
      className={
        staticMode
          ? 'pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F8F6FF] dark:bg-cosmic-bg'
          : 'pointer-events-none fixed inset-0 z-0 overflow-hidden bg-hubble-atmosphere-light dark:bg-hubble-atmosphere-dark'
      }
    >
      {!staticMode && (
        <>
          {/* Top-left soft ambient circle (#DDD3F9 @ 45%) */}
          <div className="absolute -left-[60px] -top-[70px] h-[220px] w-[220px] rounded-full bg-hubble-blobSoft opacity-45 dark:bg-hubble-primary/20 dark:opacity-40" />

          {/* Top-right subtle soft light (#E6DCFB @ 30%) */}
          <div className="absolute -right-[70px] -top-[90px] h-[230px] w-[230px] rounded-full bg-hubble-blobLight opacity-30 dark:bg-cosmic-accent/15 dark:opacity-30" />

          {/* Floating 3D glossy bubble on the left */}
          <div
            className="absolute left-[22px] top-[72px] h-[46px] w-[46px] overflow-hidden rounded-full border border-white/75 shadow-[0_4px_10px_rgba(124,58,237,0.2)] dark:border-cosmic-accent/30"
            style={{
              background: 'linear-gradient(135deg, #D8CDFB 0%, #BFAEF8 100%)',
            }}
          >
            <div className="absolute left-[7px] top-[5px] h-[7px] w-[13px] -rotate-[25deg] rounded-full bg-white/65" />
          </div>

          {/* Small satellite accent bubble on the left */}
          <div
            className="absolute left-[14px] top-[126px] h-[20px] w-[20px] rounded-full border border-white/70 shadow-[0_2px_6px_rgba(124,58,237,0.15)] dark:border-cosmic-accent/25"
            style={{
              background: 'linear-gradient(135deg, #E5DCFC 0%, #CBBDF9 100%)',
            }}
          />

          {/* Bottom-left soft organic blob (#DDD3F9 @ 50%) */}
          <div className="absolute -bottom-[90px] -left-[50px] h-[240px] w-[240px] rounded-full bg-hubble-blobSoft opacity-50 dark:bg-hubble-brandDeep/20 dark:opacity-35" />

          {/* Bottom-right soft organic blob (#D4C8FA @ 45%) */}
          <div className="absolute -bottom-[70px] -right-[50px] h-[220px] w-[220px] rounded-full bg-hubble-blobDeep opacity-45 dark:bg-hubble-accentPink/15 dark:opacity-30" />
        </>
      )}
    </div>
  );
}
