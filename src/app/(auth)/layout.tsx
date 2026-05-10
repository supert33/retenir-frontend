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
      background: "#FAFAF8",
      position: "relative",
      overflow: "hidden",
    }}>

      {/* Subtle dot grid */}
      <div aria-hidden style={{
        position: "fixed", inset: 0, zIndex: 0, pointerEvents: "none",
        backgroundImage: "radial-gradient(circle, rgba(0,0,0,0.04) 1px, transparent 1px)",
        backgroundSize: "28px 28px",
      }} />

      {/* Ambient glow */}
      <div aria-hidden style={{
        position: "fixed",
        width: "560px", height: "560px", borderRadius: "50%",
        background: "radial-gradient(circle, rgba(124,92,252,0.06) 0%, transparent 68%)",
        top: "50%", left: "50%",
        transform: "translate(-50%, -50%)",
        pointerEvents: "none", zIndex: 0,
      }} />

      {/* Card */}
      <div style={{
        position: "relative", zIndex: 1,
        width: "100%", maxWidth: "420px",
        margin: "24px",
        background: "#fff",
        border: "1px solid rgba(0,0,0,0.08)",
        borderRadius: "16px",
        padding: "40px 36px",
        boxShadow: "0 1px 3px rgba(0,0,0,0.04), 0 12px 40px rgba(0,0,0,0.06)",
      }}>
        {children}
      </div>

    </div>
  );
}
