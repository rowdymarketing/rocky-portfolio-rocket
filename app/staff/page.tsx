"use client";

import React, { useCallback, useEffect, useState } from "react";
import { smsTemplates } from "@/app/coffee-shop-config";
import styles from "./page.module.css";

type Voicemail = {
  sid: string;
  from: string;
  receivedAt: string;
  durationSeconds: number;
  transcription: string | null;
  transcriptionStatus: string;
  topic: string;
};

type Message = {
  sid: string;
  direction: "inbound" | "outbound";
  customer: string;
  body: string;
  status: string;
  sentAt: string;
};

const formatTime = (iso: string) =>
  new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

const StaffDashboard = () => {
  const [voicemails, setVoicemails] = useState<Voicemail[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [topic, setTopic] = useState("All");
  const [loadError, setLoadError] = useState("");

  const [to, setTo] = useState("");
  const [body, setBody] = useState("");
  const [sending, setSending] = useState(false);
  const [sendResult, setSendResult] = useState("");

  const load = useCallback(async () => {
    setLoadError("");
    try {
      const [vm, msg] = await Promise.all([
        fetch("/api/staff/voicemails").then((r) => r.json()),
        fetch("/api/staff/messages").then((r) => r.json()),
      ]);
      setVoicemails(vm.voicemails || []);
      setMessages(msg.messages || []);
    } catch {
      setLoadError("Couldn't load from Twilio. Check the TWILIO_* settings.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const replyTo = (phone: string) => {
    setTo(phone);
    setSendResult("");
    document.getElementById("send")?.scrollIntoView({ behavior: "smooth" });
  };

  const deleteVoicemail = async (sid: string) => {
    if (!confirm("Delete this voicemail? This can't be undone.")) return;
    await fetch(`/api/staff/voicemails/${sid}`, { method: "DELETE" });
    setVoicemails((list) => list.filter((v) => v.sid !== sid));
  };

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setSendResult("");
    const res = await fetch("/api/staff/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, body }),
    });
    const data = await res.json();
    setSending(false);
    if (res.ok) {
      setSendResult("Sent!");
      setBody("");
      load();
    } else {
      setSendResult(data.error || "Couldn't send.");
    }
  };

  const topics = ["All", "Hiring", "Hours", "Loyalty", "Other"];
  const shown = topic === "All" ? voicemails : voicemails.filter((v) => v.topic === topic);

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <h1>Customer support</h1>
        <button onClick={load}>Refresh</button>
      </header>
      {loadError && <p className={styles.error}>{loadError}</p>}

      <section>
        <h2>Voicemails</h2>
        <div className={styles.filters}>
          {topics.map((t) => (
            <button
              key={t}
              className={t === topic ? styles.active : undefined}
              onClick={() => setTopic(t)}
            >
              {t}
              {t !== "All" && ` (${voicemails.filter((v) => v.topic === t).length})`}
            </button>
          ))}
        </div>
        {shown.length === 0 && <p className={styles.empty}>No voicemails.</p>}
        {shown.map((v) => (
          <article key={v.sid} className={styles.card}>
            <div className={styles.cardHeader}>
              <strong>{v.from}</strong>
              <span className={styles.tag}>{v.topic}</span>
              <span className={styles.meta}>
                {formatTime(v.receivedAt)} · {v.durationSeconds}s
              </span>
            </div>
            <p>
              {v.transcription ||
                (v.transcriptionStatus === "failed"
                  ? "(Couldn't transcribe — play the audio.)"
                  : "(Transcription in progress…)")}
            </p>
            <audio controls preload="none" src={`/api/staff/voicemails/${v.sid}/audio`} />
            <div className={styles.actions}>
              {v.from !== "Unknown" && <button onClick={() => replyTo(v.from)}>Text back</button>}
              <button className={styles.danger} onClick={() => deleteVoicemail(v.sid)}>
                Delete
              </button>
            </div>
          </article>
        ))}
      </section>

      <section id="send">
        <h2>Text a customer</h2>
        <form className={styles.form} onSubmit={send}>
          <input
            type="tel"
            placeholder="Customer phone, e.g. (555) 123-4567"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            required
          />
          <div className={styles.filters}>
            {smsTemplates.map((t) => (
              <button type="button" key={t.label} onClick={() => setBody(t.body)}>
                {t.label}
              </button>
            ))}
          </div>
          <textarea
            rows={4}
            placeholder="Message"
            value={body}
            onChange={(e) => setBody(e.target.value)}
            required
          />
          <div className={styles.actions}>
            <button type="submit" disabled={sending}>
              {sending ? "Sending…" : "Send text"}
            </button>
            {sendResult && <span>{sendResult}</span>}
          </div>
        </form>
      </section>

      <section>
        <h2>Recent texts</h2>
        {messages.length === 0 && <p className={styles.empty}>No texts yet.</p>}
        {messages.map((m) => (
          <article key={m.sid} className={`${styles.card} ${styles[m.direction]}`}>
            <div className={styles.cardHeader}>
              <strong>
                {m.direction === "inbound" ? `From ${m.customer}` : `To ${m.customer}`}
              </strong>
              <span className={styles.meta}>
                {formatTime(m.sentAt)}
                {m.direction === "outbound" && ` · ${m.status}`}
              </span>
            </div>
            <p>{m.body}</p>
            {m.direction === "inbound" && (
              <div className={styles.actions}>
                <button onClick={() => replyTo(m.customer)}>Reply</button>
              </div>
            )}
          </article>
        ))}
      </section>
    </main>
  );
};

export default StaffDashboard;
