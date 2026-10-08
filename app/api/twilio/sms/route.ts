import { describeHours, openNowSentence, shop } from "@/app/coffee-shop-config";
import { MessagingResponse, forbidden, readTwilioWebhook, twiml } from "@/app/twilio";

export const runtime = "nodejs";

// Twilio already handles these (opt-out/opt-in/help); replying again would
// double-message the customer.
const CARRIER_KEYWORDS = /^(stop|stopall|unsubscribe|cancel|end|quit|start|unstop|yes|help|info)$/i;

// Twilio calls this when a customer texts the shop number. Every inbound text
// also shows up on the staff dashboard so someone can follow up.
export async function POST(request: Request) {
  const params = await readTwilioWebhook(request);
  if (!params) return forbidden();

  const text = (params.Body || "").trim();
  const response = new MessagingResponse();

  if (CARRIER_KEYWORDS.test(text)) return twiml(response);

  if (/\b(hours?|open|close[ds]?)\b/i.test(text)) {
    response.message(`${openNowSentence()} ${describeHours()}`);
  } else if (/\b(jobs?|hiring|apply|work)\b/i.test(text)) {
    response.message(shop.hiring.open ? shop.hiring.message : shop.hiring.closedMessage);
  } else if (/\b(loyalty|rewards?|points|reset|account)\b/i.test(text)) {
    response.message(shop.loyaltyMessage);
  } else {
    response.message(
      `Thanks for texting ${shop.name}! A team member will reply soon. ` +
        "Text HOURS for our hours or JOBS for hiring info."
    );
  }
  return twiml(response);
}
