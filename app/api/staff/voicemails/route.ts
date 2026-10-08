import { shopPhoneNumber, twilioClient } from "@/app/twilio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const TOPICS: [string, RegExp][] = [
  ["Hiring", /\b(hiring|hire|jobs?|apply|application|position|resume|interview|barista)\b/i],
  ["Loyalty", /\b(loyalty|rewards?|points|account|reset|card|password)\b/i],
  ["Hours", /\b(hours?|open|close[ds]?|closing|today|tomorrow|holiday)\b/i],
];

const topicFor = (text: string | null) =>
  (text && TOPICS.find(([, pattern]) => pattern.test(text))?.[0]) || "Other";

// Lists recent voicemails with who called, the transcription, and a topic tag.
export async function GET() {
  const client = twilioClient();
  const [recordings, transcriptions, calls] = await Promise.all([
    client.recordings.list({ limit: 50 }),
    client.transcriptions.list({ limit: 100 }),
    client.calls.list({ to: shopPhoneNumber, limit: 200 }),
  ]);

  const transcriptionByRecording = new Map(transcriptions.map((t) => [t.recordingSid, t]));
  const callerByCall = new Map(calls.map((c) => [c.sid, c.from]));

  const voicemails = recordings
    .filter((r) => r.source === "RecordVerb")
    .map((r) => {
      const transcription = transcriptionByRecording.get(r.sid);
      const text = transcription?.status === "completed" ? transcription.transcriptionText : null;
      return {
        sid: r.sid,
        from: callerByCall.get(r.callSid) || "Unknown",
        receivedAt: r.dateCreated,
        durationSeconds: Number(r.duration),
        transcription: text,
        transcriptionStatus: transcription?.status || "pending",
        topic: topicFor(text),
      };
    });

  return Response.json({ voicemails });
}
