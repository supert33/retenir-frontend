"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { isDisposableEmail } from "@/lib/disposable-domains";
import { Eye, EyeOff, ArrowLeft, Loader2 } from "lucide-react";

const ACCENT = "#7C5CFC";
const BORDER = "#242424";
const T1 = "#FFFFFF";
const T2 = "rgba(255,255,255,0.5)";
const T3 = "rgba(255,255,255,0.25)";
const INPUT_BG = "#0D0D0D";

export default function SignupPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    if (password.length < 8) { setError("Password must be at least 8 characters"); return; }

    // Client-side: block disposable/temporary domains instantly
    if (isDisposableEmail(email)) {
      setError("Temporary or disposable email addresses aren't allowed. Please use your real email.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error: err } = await supabase.auth.signUp({
        email,
        password,
        options: {
          data: { display_name: name },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (err) {
        // Map the Edge Function hook error to a friendly message
        const msg = err.message ?? '';
        if (
          msg.toLowerCase().includes('disposable') ||
          msg.toLowerCase().includes('temporary') ||
          msg.toLowerCase().includes('real email')
        ) {
          setError("Temporary or disposable email addresses aren't allowed. Please use your real email.");
        } else {
          setError(err.message);
        }
        return;
      }
      if (data.user && (!data.user.identities || data.user.identities.length === 0)) {
        if (isDisposableEmail(email)) {
          setError("Temporary or disposable email addresses aren't allowed. Please use your real email.");
        } else {
          setError("An account with this email already exists. Try signing in.");
        }
        return;
      }
      setEmailSent(true);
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

  // ── Email sent confirmation ─────────────────────────────────────────────────
  if (emailSent) {
    return (
      <div style={{ width: "100%", textAlign: "center" }}>
        <div style={{ fontSize: "40px", marginBottom: "16px" }}>📧</div>
        <h1 style={{ fontSize: "22px", fontWeight: 700, letterSpacing: "-0.025em", color: T1, marginBottom: "10px" }}>
          Check your email
        </h1>
        <p style={{ fontSize: "13px", color: T2, lineHeight: 1.65, marginBottom: "28px" }}>
          We sent a verification link to{" "}
          <strong style={{ color: T1 }}>{email}</strong>.<br />
          Click the link to activate your account.
        </p>
        <button
          onClick={() => router.push("/login")}
          style={{ width: "100%", padding: "11px", fontSize: "13px", fontWeight: 600, borderRadius: "8px", background: ACCENT, color: "#fff", border: "none", cursor: "pointer", marginBottom: "10px" }}
        >
          Go to sign in
        </button>
        <button
          onClick={() => setEmailSent(false)}
          style={{ width: "100%", padding: "11px", fontSize: "13px", fontWeight: 500, borderRadius: "8px", background: "transparent", border: `1px solid ${BORDER}`, color: T2, cursor: "pointer" }}
        >
          Use a different email
        </button>
      </div>
    );
  }

  // ── Main signup view ────────────────────────────────────────────────────────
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
          Create your account
        </h1>
        <p style={{ fontSize: "13px", color: T2 }}>Start studying smarter in seconds</p>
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

      <form onSubmit={handleSignup} style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
        <div>
          <label style={{ fontSize: "11px", fontWeight: 500, display: "block", marginBottom: "6px", color: T2 }}>Name</label>
          <input
            type="text" value={name} onChange={e => setName(e.target.value)} required
            style={{ width: "100%", padding: "10px 12px", fontSize: "13px", borderRadius: "8px", outline: "none", background: INPUT_BG, border: `1px solid ${BORDER}`, color: T1, boxSizing: "border-box" }}
            placeholder="Your name"
          />
        </div>
        <div>
          <label style={{ fontSize: "11px", fontWeight: 500, display: "block", marginBottom: "6px", color: T2 }}>Email</label>
          <input
            type="email" value={email} onChange={e => setEmail(e.target.value)} required
            style={{ width: "100%", padding: "10px 12px", fontSize: "13px", borderRadius: "8px", outline: "none", background: INPUT_BG, border: `1px solid ${BORDER}`, color: T1, boxSizing: "border-box" }}
            placeholder="you@university.edu"
          />
        </div>
        <div>
          <label style={{ fontSize: "11px", fontWeight: 500, display: "block", marginBottom: "6px", color: T2 }}>Password</label>
          <div style={{ position: "relative" }}>
            <input
              type={showPw ? "text" : "password"}
              value={password} onChange={e => setPassword(e.target.value)} required minLength={8}
              style={{ width: "100%", padding: "10px 36px 10px 12px", fontSize: "13px", borderRadius: "8px", outline: "none", background: INPUT_BG, border: `1px solid ${error && error.includes("8") ? "#ef4444" : BORDER}`, color: T1, boxSizing: "border-box" }}
              placeholder="Min 8 characters"
            />
            <button
              type="button" onClick={() => setShowPw(!showPw)}
              style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", background: "transparent", border: "none", cursor: "pointer", color: T3, display: "flex" }}
            >
              {showPw ? <EyeOff size={15} strokeWidth={1.5} /> : <Eye size={15} strokeWidth={1.5} />}
            </button>
          </div>
        </div>

        {error && <p style={{ fontSize: "11px", color: "#ef4444" }}>{error}</p>}

        <button
          type="submit" disabled={loading}
          style={{ width: "100%", padding: "11px", fontSize: "13px", fontWeight: 600, borderRadius: "8px", background: ACCENT, color: "#fff", border: "none", cursor: loading ? "not-allowed" : "pointer", display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", opacity: loading ? 0.65 : 1, marginTop: "4px" }}
        >
          {loading && <Loader2 size={14} strokeWidth={2} style={{ animation: "spin 0.8s linear infinite" }} />}
          {loading ? "Creating account…" : "Create account"}
        </button>
      </form>

      <p style={{ fontSize: "12px", textAlign: "center", marginTop: "24px", color: T3 }}>
        Already have an account?{" "}
        <button onClick={() => router.push("/login")} style={{ color: ACCENT, background: "transparent", border: "none", cursor: "pointer", fontWeight: 600, fontSize: "12px" }}>
          Sign in
        </button>
      </p>

      <style>{`@keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}`}</style>
    </div>
  );
}
