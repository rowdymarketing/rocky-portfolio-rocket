"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styles from "./portal.module.css";

type Item = {
  id: string;
  kind: "sms" | "voicemail" | "missed";
  direction: "in" | "out";
  customer: string;
  body: string;
  at: string;
  status?: string;
  recordingSid?: string;
  duration?: number;
  transcriptStatus?: string;
  media?: { messageSid: string; mediaSid: string; contentType: string }[];
};

type Conversation = { customer: string; items: Item[]; last: Item };

const REFRESH_MS = 15000;
const SEEN_KEY = "shop-inbox-seen";

function prettyPhone(e164: string) {
  const m = /^\+1(\d{3})(\d{3})(\d{4})$/.exec(e164 || "");
  return m ? `(${m[1]}) ${m[2]}-${m[3]}` : e164 || "Unknown";
}

function toE164(input: string): string | null {
  const t = input.trim();
  const d = t.replace(/\D/g, "");
  if (t.startsWith("+") && d.length >= 8 && d.length <= 15) return `+${d}`;
  if (d.length === 10) return `+1${d}`;
  if (d.length === 11 && d.startsWith("1")) return `+${d}`;
  return null;
}

function when(iso: string, long = false) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  const time = d.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  if (sameDay) return time;
  const days = (now.getTime() - d.getTime()) / 86400000;
  const date =
    days < 6
      ? d.toLocaleDateString([], { weekday: "short" })
      : d.toLocaleDateString([], { month: "short", day: "numeric" });
  return long ? `${date}, ${time}` : date;
}

function preview(item: Item) {
  if (item.kind === "voicemail") return `🎙 Voicemail${item.body ? `: ${item.body}` : ""}`;
  if (item.kind === "missed") return "📵 Missed call";
  const prefix = item.direction === "out" ? "You: " : "";
  return prefix + (item.body || (item.media?.length ? "📷 Photo" : ""));
}

function loadSeen(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(SEEN_KEY) || "{}");
  } catch {
    return {};
  }
}

function saveSeen(seen: Record<string, string>) {
  try {
    localStorage.setItem(SEEN_KEY, JSON.stringify(seen));
  } catch {}
}

function mergeItems(a: Item[], b: Item[]) {
  const map = new Map<string, Item>();
  [...a, ...b].forEach((i) => map.set(i.id, i));
  return Array.from(map.values()).sort((x, y) => x.at.localeCompare(y.at));
}

export default function Portal() {
  const [items, setItems] = useState<Item[]>([]);
  const [shopName, setShopName] = useState("");
  const [shopNumber, setShopNumber] = useState("");
  const [quickReplies, setQuickReplies] = useState<string[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [composingNew, setComposingNew] = useState(false);
  const [newNumber, setNewNumber] = useState("");
  const [draft, setDraft] = useState("");
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [sendError, setSendError] = useState("");
  const [sending, setSending] = useState(false);
  const [seen, setSeen] = useState<Record<string, string>>({});
  const threadEnd = useRef<HTMLDivElement>(null);

  const refresh = useCallback(async () => {
    try {
      const res = await fetch("/api/portal/inbox", { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/portal/login";
        return;
      }
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Couldn't load messages");
      setItems((prev) => mergeItems(prev, data.items));
      setShopName(data.shopName);
      setShopNumber(data.shopNumber);
      setQuickReplies(data.quickReplies || []);
      setError("");
    } catch (e: any) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Initial load, deep link from SMS alerts (?c=+1555...), and polling.
  useEffect(() => {
    setSeen(loadSeen());
    const c = new URLSearchParams(window.location.search).get("c");
    if (c) setSelected(toE164(c) || c);
    refresh();
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, REFRESH_MS);
    const onVisible = () => document.visibilityState === "visible" && refresh();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [refresh]);

  // Pull the full history for the open conversation.
  useEffect(() => {
    if (!selected) return;
    fetch(`/api/portal/inbox?customer=${encodeURIComponent(selected)}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => data && setItems((prev) => mergeItems(prev, data.items)))
      .catch(() => {});
  }, [selected]);

  const conversations = useMemo<Conversation[]>(() => {
    const map = new Map<string, Item[]>();
    items.forEach((i) => {
      if (!map.has(i.customer)) map.set(i.customer, []);
      map.get(i.customer)!.push(i);
    });
    return Array.from(map.entries())
      .map(([customer, list]) => ({ customer, items: list, last: list[list.length - 1] }))
      .sort((a, b) => b.last.at.localeCompare(a.last.at));
  }, [items]);

  const isUnread = useCallback(
    (c: Conversation) => {
      const lastIn = [...c.items].reverse().find((i) => i.direction === "in");
      return !!lastIn && lastIn.at > (seen[c.customer] || "");
    },
    [seen]
  );

  const current = conversations.find((c) => c.customer === selected);

  // Mark the open conversation as read.
  useEffect(() => {
    if (current && isUnread(current)) {
      const next = { ...seen, [current.customer]: current.last.at };
      setSeen(next);
      saveSeen(next);
    }
  }, [current, isUnread, seen]);

  // Scroll to the newest message when a thread opens or something new arrives.
  const lastId = current?.last.id;
  useEffect(() => {
    threadEnd.current?.scrollIntoView({ block: "end" });
  }, [selected, lastId]);

  const unreadCount = conversations.filter(isUnread).length;
  useEffect(() => {
    document.title = unreadCount ? `(${unreadCount}) Shop Inbox` : "Shop Inbox";
  }, [unreadCount]);

  const filtered = conversations.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    const digits = q.replace(/\D/g, "");
    return (
      (digits && c.customer.includes(digits)) ||
      c.items.some((i) => i.body.toLowerCase().includes(q))
    );
  });

  function open(customer: string) {
    setSelected(customer);
    setComposingNew(false);
    setSendError("");
    const url = new URL(window.location.href);
    url.searchParams.set("c", customer);
    window.history.replaceState(null, "", url.toString());
  }

  function closeThread() {
    setSelected(null);
    setComposingNew(false);
    const url = new URL(window.location.href);
    url.searchParams.delete("c");
    window.history.replaceState(null, "", url.toString());
  }

  async function send() {
    const to = composingNew ? toE164(newNumber) : selected;
    if (!to) {
      setSendError("Enter a valid phone number, e.g. (555) 123-4567.");
      return;
    }
    if (!draft.trim()) return;
    setSending(true);
    setSendError("");
    const res = await fetch("/api/portal/send", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ to, body: draft }),
    });
    const data = await res.json().catch(() => ({}));
    setSending(false);
    if (!res.ok) {
      setSendError(data.error || "Sending failed");
      return;
    }
    setItems((prev) => mergeItems(prev, [data.item]));
    setDraft("");
    if (composingNew) {
      setNewNumber("");
      open(to);
    }
  }

  async function logout() {
    await fetch("/api/portal/logout", { method: "POST" });
    window.location.href = "/portal/login";
  }

  const threadOpen = !!selected || composingNew;
  const segments = Math.max(1, Math.ceil(draft.length / 160));

  return (
    <div className={styles.app}>
      <aside className={`${styles.sidebar} ${threadOpen ? styles.hideOnMobile : ""}`}>
        <header className={styles.sidebarHeader}>
          <div>
            <div className={styles.brand}>☕ {shopName || "Shop Inbox"}</div>
            {shopNumber && <div className={styles.subtle}>{prettyPhone(shopNumber)}</div>}
          </div>
          <div className={styles.headerActions}>
            <button
              className={styles.primarySmall}
              onClick={() => {
                setComposingNew(true);
                setSelected(null);
                setSendError("");
              }}
            >
              New text
            </button>
            <button className={styles.ghost} onClick={logout} title="Sign out">
              Sign out
            </button>
          </div>
        </header>
        <input
          className={styles.search}
          placeholder="Search number or message"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {error && <div className={styles.errorBanner}>{error}</div>}
        <ul className={styles.list}>
          {loading && <li className={styles.empty}>Loading…</li>}
          {!loading && filtered.length === 0 && (
            <li className={styles.empty}>
              {search ? "No matches." : "No voicemails or texts yet."}
            </li>
          )}
          {filtered.map((c) => {
            const unread = isUnread(c);
            return (
              <li key={c.customer}>
                <button
                  className={`${styles.row} ${c.customer === selected ? styles.rowActive : ""}`}
                  onClick={() => open(c.customer)}
                >
                  <div className={styles.rowTop}>
                    <span className={unread ? styles.rowNameUnread : styles.rowName}>
                      {unread && <span className={styles.dot} aria-label="unread" />}
                      {prettyPhone(c.customer)}
                    </span>
                    <span className={styles.subtle}>{when(c.last.at)}</span>
                  </div>
                  <div className={styles.rowPreview}>{preview(c.last)}</div>
                </button>
              </li>
            );
          })}
        </ul>
      </aside>

      <main className={`${styles.thread} ${threadOpen ? "" : styles.hideOnMobile}`}>
        {!threadOpen ? (
          <div className={styles.placeholder}>
            <div className={styles.loginMark}>☕</div>
            <p>Pick a conversation, or start a new text.</p>
          </div>
        ) : (
          <>
            <header className={styles.threadHeader}>
              <button className={styles.back} onClick={closeThread} aria-label="Back">
                ‹
              </button>
              {composingNew ? (
                <input
                  autoFocus
                  className={styles.input}
                  placeholder="Customer's phone number"
                  value={newNumber}
                  inputMode="tel"
                  onChange={(e) => setNewNumber(e.target.value)}
                />
              ) : (
                <div>
                  <div className={styles.threadTitle}>{prettyPhone(selected!)}</div>
                  <div className={styles.subtle}>Texts go out from {prettyPhone(shopNumber)}</div>
                </div>
              )}
            </header>

            <div className={styles.messages}>
              {current?.items.map((i) => <Bubble key={i.id} item={i} />)}
              {!composingNew && !current && (
                <div className={styles.empty}>No history with this number yet.</div>
              )}
              <div ref={threadEnd} />
            </div>

            <footer className={styles.composer}>
              {quickReplies.length > 0 && (
                <div className={styles.quick}>
                  {quickReplies.map((q) => (
                    <button key={q} className={styles.chip} onClick={() => setDraft(q)}>
                      {q.length > 34 ? q.slice(0, 32) + "…" : q}
                    </button>
                  ))}
                </div>
              )}
              {sendError && <div className={styles.error}>{sendError}</div>}
              <div className={styles.composeRow}>
                <textarea
                  className={styles.textarea}
                  placeholder="Type a text message"
                  value={draft}
                  rows={2}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      send();
                    }
                  }}
                />
                <button
                  className={styles.primary}
                  onClick={send}
                  disabled={sending || !draft.trim()}
                >
                  {sending ? "Sending…" : "Send"}
                </button>
              </div>
              <div className={styles.subtle}>
                {draft.length} characters
                {draft.length > 160 ? ` · ${segments} SMS segments` : ""} · Enter to send,
                Shift+Enter for a new line
              </div>
            </footer>
          </>
        )}
      </main>
    </div>
  );
}

function Bubble({ item }: { item: Item }) {
  if (item.kind === "missed") {
    return (
      <div className={styles.event}>
        📵 Missed call, no voicemail · {when(item.at, true)}
      </div>
    );
  }

  if (item.kind === "voicemail") {
    return (
      <div className={`${styles.bubble} ${styles.in} ${styles.voicemail}`}>
        <div className={styles.vmLabel}>
          🎙 Voicemail · {Math.floor((item.duration || 0) / 60)}:
          {String((item.duration || 0) % 60).padStart(2, "0")}
        </div>
        <audio
          controls
          preload="none"
          src={`/api/portal/recording/${item.recordingSid}`}
          className={styles.audio}
        />
        <div className={styles.transcript}>
          {item.body
            ? item.body
            : item.transcriptStatus === "failed"
              ? "Transcript unavailable — please listen."
              : "Transcribing…"}
        </div>
        <div className={styles.meta}>{when(item.at, true)}</div>
      </div>
    );
  }

  const failed = item.status === "failed" || item.status === "undelivered";
  return (
    <div className={`${styles.bubble} ${item.direction === "in" ? styles.in : styles.out}`}>
      {item.media?.map((m) =>
        m.contentType.startsWith("image/") ? (
          <a
            key={m.mediaSid}
            href={`/api/portal/media/${m.messageSid}/${m.mediaSid}`}
            target="_blank"
            rel="noreferrer"
          >
            <img
              className={styles.photo}
              src={`/api/portal/media/${m.messageSid}/${m.mediaSid}`}
              alt="Attachment"
            />
          </a>
        ) : (
          <a
            key={m.mediaSid}
            href={`/api/portal/media/${m.messageSid}/${m.mediaSid}`}
            target="_blank"
            rel="noreferrer"
          >
            📎 Attachment
          </a>
        )
      )}
      {item.body && <div className={styles.body}>{item.body}</div>}
      <div className={styles.meta}>
        {when(item.at, true)}
        {item.direction === "out" && (failed ? " · ⚠️ Not delivered" : item.status === "delivered" ? " · Delivered" : "")}
      </div>
    </div>
  );
}
