// Builds the inbox straight from Twilio's own records (texts, calls,
// recordings, transcripts), so there is no separate database to run.
import { config } from "./config";
import { isStaff, twilioClient } from "./twilio";

export type InboxItem = {
  id: string;
  kind: "sms" | "voicemail" | "missed";
  direction: "in" | "out";
  customer: string; // the customer's phone number, E.164
  body: string;
  at: string; // ISO timestamp
  status?: string;
  recordingSid?: string;
  duration?: number;
  transcriptStatus?: string;
  media?: { messageSid: string; mediaSid: string; contentType: string }[];
};

type MessageLike = {
  sid: string;
  from: string;
  to: string;
  body: string;
  direction: string;
  status: string;
  dateCreated: Date;
  dateSent: Date | null;
  numMedia: string;
};

export async function loadInbox(customer?: string): Promise<InboxItem[]> {
  const client = twilioClient();
  const shop = config.shopNumber;
  const limit = customer ? 500 : 300;

  const [inbound, outbound, calls] = await Promise.all([
    client.messages.list({ to: shop, ...(customer ? { from: customer } : {}), limit }),
    client.messages.list({ from: shop, ...(customer ? { to: customer } : {}), limit }),
    client.calls.list({ to: shop, ...(customer ? { from: customer } : {}), limit: 200 }),
  ]);

  const items: InboxItem[] = [];

  const addMessage = async (m: MessageLike, direction: "in" | "out") => {
    const other = direction === "in" ? m.from : m.to;
    if (!other || isStaff(other)) return; // hide staff alert texts
    const item: InboxItem = {
      id: m.sid,
      kind: "sms",
      direction,
      customer: other,
      body: m.body || "",
      at: (m.dateSent || m.dateCreated).toISOString(),
      status: m.status,
    };
    if (Number(m.numMedia) > 0) {
      const media = await client.messages(m.sid).media.list().catch(() => []);
      item.media = media.map((x) => ({
        messageSid: m.sid,
        mediaSid: x.sid,
        contentType: x.contentType,
      }));
    }
    items.push(item);
  };
  await Promise.all([
    ...inbound.map((m) => addMessage(m as MessageLike, "in")),
    ...outbound.map((m) => addMessage(m as MessageLike, "out")),
  ]);

  // Voicemails: join each inbound call to its recording and transcript.
  const inboundCalls = calls.filter((c) => c.direction === "inbound" && !isStaff(c.from));
  if (inboundCalls.length) {
    const callSids = new Set(inboundCalls.map((c) => c.sid));
    const oldest = inboundCalls[inboundCalls.length - 1].dateCreated;
    const [recordings, transcriptions, answeredLegs] = await Promise.all([
      client.recordings.list({ dateCreatedAfter: oldest, limit: 400 }),
      client.transcriptions.list({ limit: 400 }),
      // When calls ring staff phones first, an answered call has a completed
      // child leg; those shouldn't show up as missed.
      config.forwardNumbers.length
        ? client.calls.list({ startTimeAfter: oldest, status: "completed", limit: 400 })
        : Promise.resolve([]),
    ]);
    const answered = new Set(
      answeredLegs.filter((l) => l.parentCallSid).map((l) => l.parentCallSid)
    );
    const recByCall = new Map(
      recordings.filter((r) => callSids.has(r.callSid)).map((r) => [r.callSid, r])
    );
    const txByRec = new Map(transcriptions.map((t) => [t.recordingSid, t]));

    for (const c of inboundCalls) {
      if (c.status === "in-progress" || c.status === "ringing" || c.status === "queued") continue;
      const rec = recByCall.get(c.sid);
      const tx = rec ? txByRec.get(rec.sid) : undefined;
      if (rec) {
        items.push({
          id: c.sid,
          kind: "voicemail",
          direction: "in",
          customer: c.from,
          body: tx?.transcriptionText || "",
          transcriptStatus: tx?.status || "pending",
          at: c.dateCreated.toISOString(),
          recordingSid: rec.sid,
          duration: Number(rec.duration || 0),
        });
      } else if (!answered.has(c.sid)) {
        // No voicemail and nobody picked up: show it so it isn't forgotten.
        items.push({
          id: c.sid,
          kind: "missed",
          direction: "in",
          customer: c.from,
          body: "",
          at: c.dateCreated.toISOString(),
        });
      }
    }
  }

  return items.sort((a, b) => a.at.localeCompare(b.at));
}
