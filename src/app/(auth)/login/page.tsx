"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";

const ACCENT = "#7C5CFC";
const BORDER = "#242424";
const T1 = "#FFFFFF";
const T2 = "rgba(255,255,255,0.5)";
const T3 = "rgba(255,255,255,0.25)";
const INPUT_BG = "#0D0D0D";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [forgotMode, setForgotMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);
  const [resetLoading, setResetLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.signInWithPassword({ email, password });
      if (err) { setError(err.message); return; }
      router.push("/");
    } catch {
      setError("Something went wrong");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: `${window.location.origin}/auth/callback` },
      });
    } catch {
      setError("Google sign-in failed. Please try again.");
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) { setError("Enter your email first"); return; }
    setError("");
    setResetLoading(true);
    try {
      const supabase = createClient();
      const { error: err } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth/callback?next=/reset-password`,
      });
      if (err) { setError(err.message); return; }
      setResetSent(true);
    } catch {
      setError("Something went wrong");
    } finally {
      setResetLoading(false);
    }
  };

  // ── Forgot / reset sent view ────────────────────────────────────────────────
  if (forgotMode) {
    return (
      <div style={{ width: "100%" }}>
        <button
          onClick={() => { setForgotMode(false); setResetSent(false); setError(""); }}
          style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: T3, background: "transparent", border: "none", cursor: "pointer", marginBottom: "32px", padding: 0 }}
        >
          <ArrowLeft size={13} strokeWidth={1.5} /> Back to sign in
        </button>

        {resetSent ? (
          <div style={{ textAlign: "center" }}>
            <div style={{ fontSize: "36px", marginBottom: "16px" }}>📧</div>
            <h1 style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: T1, marginBottom: "10px" }}>
              Check your email
            </h1>
            <p style={{ fontSize: "13px", color: T2, lineHeight: 1.6 }}>
              We sent a password reset link to{" "}
              <strong style={{ color: T1 }}>{email}</strong>.
            </p>
          </div>
        ) : (
          <>
            <div style={{ marginBottom: "28px" }}>
              <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT, display: "block", marginBottom: "8px" }}>
                Retenir
              </span>
              <h1 style={{ fontSize: "20px", fontWeight: 700, letterSpacing: "-0.02em", color: T1, marginBottom: "6px" }}>
                Reset your password
              </h1>
              <p style={{ fontSize: "13px", color: T2 }}>
                Enter your email and we&apos;ll send a reset link.
              </p>
            </div>

            <form onSubmit={handleForgotPassword} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              <div>
                <label style={{ fontSize: "11px", fontWeight: 500, display: "block", marginBottom: "6px", color: T2 }}>Email</label>
                <input
                  type="email" value={email} onChange={e => setEmail(e.target.value)} required
                  style={{ width: "100%", padding: "10px 12px", fontSize: "13px", borderRadius: "8px", outline: "none", background: INPUT_BG, border: `1px solid ${error ? "#ef4444" : BORDER}`, color: T1, boxSizing: "border-box" }}
                  placeholder="you@university.edu"
                />
              </div>
              {error && <p style={{ fontSize: "11px", color: "#ef4444" }}>{error}</p>}
              <button
                type="submit" disabled={resetLoading}
                style={{ width: "100%", padding: "11px", fontSize: "13px", fontWeight: 600, borderRadius: "8px", background: ACCENT, color: "#fff", border: "none", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", opacity: resetLoading ? 0.65 : 1 }}
              >
                {resetLoading && <Loader2 size={14} strokeWidth={2} style={{ animation: "spin 0.8s linear infinite" }} />}
                {resetLoading ? "Sending…" : "Send reset link"}
              </button>
            </form>
          </>
        )}
        <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
      </div>
    );
  }

  // ── Main login view ─────────────────────────────────────────────────────────
  return (
    <div style={{ width: "100%" }}>
      <button
        onClick={() => router.push("/landing")}
        style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "12px", color: T3, background: "transparent", border: "none", cursor: "pointer", marginBottom: "32px", padding: 0 }}
      >
        <ArrowLeft size={13} strokeWidth={1.5} /> Back
      </button>

      <div style={{ marginBottom: "28px" }}>
        <span style={{ fontSize: "10px", fontWeight: 700, letterSpacing: "0.18em", textTransform: "uppercase", color: ACCENT, display: "block", marginBottom: "8px" }}>
          Retenir
        </span>
        <h1 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.025em", color: T1, marginBottom: "4px" }}>
          Welcome back
        </h1>
        <p style={{ fontSize: "13px", color: T2 }}>Sign in to your account</p>
      </div>

      {/* Google */}
      <button
        onClick={handleGoogle}
        style={{ width: "100%", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", padding: "10px", fontSize: "13px", fontWeight: 500, borderRadius: "8px", background: INPUT_BG, border: `1px solid ${BORDER}`, color: T1, cursor: "pointer", marginBottom: "16px" }}
      >
        <svg width="16" height="16" viewBox="0 0 24 24">
          <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4"/>
          <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/>
          <path d="M5.84 14.09a7.18 7.18 0 0 1 0-4.17V7.07H2.18A11.96 11.96 0 0 0 0 12c0 1.94.46 3.77 1.28 5.4l3.56-2.84.01-.47z" fill="#FBBC05"/>
          <path d="M12 4.75c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.09 14.97 0 12 0 7.7 0 3.99 2.47 2.18 6.07l3.66 2.84c.87-2.6 3.3-4.16 6.16-4.16z" fill="#EA4335"/>
        </svg>
        Continue with Google
      </button>

      <div style={{ display: "flex", alignItems: "center", gap: "12px", marginBottom: "16px" }}>
        <div style={{ flex: 1, height: "1px", background: BORDER }} />
        <span style={{ fontSize: "11px", color: T3 }}>or</span>
        <div style={{ flex: 1, height: "1px", background: BORDER }} />
      </div>

      <form onSubmit={handleLogin} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div>
          <label style={{ fontSize: "11px", fontWeight: 500, display: "block", marginBottom: "6px", color: T2 }}>Email</label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)} required
            style={{ width: "100%", padding: "10px 12px", fontSize: "13px", borderRadius: "8px", outline: "none", background: INPUT_BG, border: `1px solid ${BORDER}`, color: T1, boxSizing: "border-box" }}
            placeholder="you@university.edu"
          />
        </div>

        <div>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
            <label style={{ fontSize: "11px", fontWeight: 500, color: T2 }}>Password</label>
            <button
              type="button"
              onClick={() => { setForgotMode(true); setError(""); }}
              style={{ fontSize: "11px", color: T3, background: "transparent", border: "none", cursor: "pointer", padding: 0 }}
            >
              Forgot password?
            </button>
          </div>
          <div style={{ position: "relative" }}>
            <input
              type={showPw ? "text" : "password"}
              value={password} onChange={e => setPassword(e.target.value)} required
              style={{ width: "100%", padding: "10px 36px 10px 12px", fontSize: "13px", borderRadius: "8px", outline: "none", background: INPUT_BG, border: `1px solid ${error ? "#ef4444" : BORDER}`, color: T1, boxSizing: "border-box" }}
              placeholder="••••••••"
            />
            <button
              type="button" onClick={() => setShowPw(!showPw)}
              style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", cursor: "pointer", color: T3, display: "flex" }}
            >
              {showPw ? <EyeOff size={15} strokeWidth={1.5} /> : <Eye size={15} strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {error && (
          <p style={{ fontSize: "11px", color: "#ef4444", display: "flex", alignItems: "center", gap: "6px" }}>
            {error}
          </p>
        )}

        <button
          type="submit" disabled={loading}
          style={{ width: "100%", padding: "11px", fontSize: "13px", fontWeight: 600, borderRadius: "8px", background: ACCENT, color: "#fff", border: "none", cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", opacity: loading ? 0.65 : 1, marginTop: "4px" }}
        >
          {loading && <Loader2 size={14} strokeWidth={2} style={{ animation: "spin 0.8s linear infinite" }} />}
          {loading ? "Signing in…" : "Sign in"}
        </button>
      </form>

      <p style={{ fontSize: "12px", textAlign: "center", marginTop: "24px", color: T3 }}>
        Don&apos;t have an account?{" "}
        <button onClick={() => router.push("/signup")} style={{ color: ACCENT, background: "transparent", border: "none", cursor: "pointer", fontWeight: 600, fontSize: "12px" }}>
          Sign up
        </button>
      </p>

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
