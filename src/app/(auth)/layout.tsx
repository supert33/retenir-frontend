import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Retenir — Sign in",
};

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{
      minHeight: "100vh",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      background: "#080808",
      position: "relative",
      overflow: "hidden",
    }}>

      {/* Grain */}
      <div aria-hidden style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 256 256' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='1'/%3E%3C/svg%3E")`,
        opacity: 0.03,
      }} />

      {/* Dot grid */}
      <div aria-hidden style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        backgroundImage: "radial-gradient(circle, rgba(255,255,255,0.045) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }} />

      {/* Ambient glow */}
      <div aria-hidden style={{
        position: "fixed",
        width: "560px", height: "560px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(124,92,252,0.13) 0%, transparent 68%)",
        top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        pointerEvents: "none", zIndex: 0,
      }} />

      {/* Card */}
      <div style={{
        position: "relative", zIndex: 1,
        width: "100%", maxWidth: "400px",
        margin: "24px",
        background: "#111111",
        border: "1px solid #242424",
        borderRadius: "16px",
        padding: "40px 36px",
        boxShadow: "0 0 0 1px rgba(255,255,255,0.025), 0 32px 64px rgba(0,0,0,0.7), 0 0 80px rgba(124,92,252,0.07)",
      }}>
        {children}
      </div>

    </div>
  );
}
