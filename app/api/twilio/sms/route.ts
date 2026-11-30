// Incoming text webhook. Set this as the phone number's
// "A message comes in" URL (HTTP POST): https://YOUR-APP/api/twilio/sms
import { portalLink } from "@/app/lib/config";
import {
  MessagingResponse,
  forbidden,
  isStaff,
  notifyStaff,
  prettyPhone,
  readTwilioWebhook,
  twiml,
} from "@/app/lib/twilio";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  const params = await readTwilioWebhook(req);
  if (!params) return forbidden();

  const from = params.From || "";
  const response = new MessagingResponse();

  if (isStaff(from)) {
    // Staff replying to an alert would otherwise text the shop number itself.
    response.message(`To reply to a customer, use the inbox: ${portalLink()}`);
    return twiml(response);
  }

  const media = Number(params.NumMedia || 0);
  const attachment = media ? `\n[${media} photo/attachment${media > 1 ? "s" : ""}]` : "";
  await notifyStaff(
    `💬 New text from ${prettyPhone(from)}:\n"${(params.Body || "").trim().slice(0, 900)}"${attachment}\n\nReply: ${portalLink(from)}`
  );

  return twiml(response); // empty reply: no automatic text back to the customer
}
