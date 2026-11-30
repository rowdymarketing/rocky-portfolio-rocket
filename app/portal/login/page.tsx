"use client";

import { useState } from "react";
import styles from "../portal.module.css";

export default function LoginPage() {
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/portal/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    if (res.ok) {
      const next = new URLSearchParams(window.location.search).get("next");
      window.location.href = next && next.startsWith("/portal") ? next : "/portal";
    } else {
      const data = await res.json().catch(() => ({}));
      setError(data.error || "Sign in failed");
      setBusy(false);
    }
  }

  return (
    <div className={styles.page}>
      <form className={styles.login} onSubmit={submit}>
        <div className={styles.loginMark}>☕</div>
        <h1>Shop Inbox</h1>
        <p>Voicemails and texts for the shop number.</p>
        <input
          type="password"
          autoFocus
          placeholder="Staff password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className={styles.input}
        />
        {error && <div className={styles.error}>{error}</div>}
        <button className={styles.primary} disabled={busy || !password}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
      </form>
    </div>
  );
}
