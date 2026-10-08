// Edit this file with your shop's real details. The phone menu, text
// auto-replies, and staff dashboard all read from here.

export const shop = {
  name: "our coffee shop", // e.g. "Rocky's Coffee"
  timeZone: "America/Chicago", // IANA time zone used for "are we open right now?"

  // 24-hour "HH:MM" open/close times. Use null for days you're closed.
  hours: {
    monday: ["06:30", "18:00"],
    tuesday: ["06:30", "18:00"],
    wednesday: ["06:30", "18:00"],
    thursday: ["06:30", "18:00"],
    friday: ["06:30", "18:00"],
    saturday: ["07:00", "16:00"],
    sunday: ["08:00", "14:00"],
  } as Record<Weekday, [string, string] | null>,

  hiring: {
    open: true,
    message:
      "We're hiring baristas! Stop by and ask for a manager, or leave a message after the menu with your name and number.",
    closedMessage:
      "We aren't hiring right now, but we'd love to keep your info. Leave a message with your name and number.",
  },

  loyaltyMessage:
    "Need help with your loyalty account? A team member will text you back to get it sorted.",
};

// Canned replies staff can pick from on the dashboard.
export const smsTemplates = [
  {
    label: "Loyalty reset done",
    body: `Hi! Your ${shop.name} loyalty account has been reset. You're all set to keep earning rewards. Reply here if anything looks off.`,
  },
  {
    label: "Got your voicemail",
    body: `Hi, this is ${shop.name}. We got your voicemail and wanted to follow up. How can we help?`,
  },
  {
    label: "Hiring follow-up",
    body: `Thanks for your interest in working at ${shop.name}! Could you stop by this week and ask for a manager?`,
  },
];

// --- helpers (no need to edit below) ---

export type Weekday =
  | "sunday"
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday";

const WEEKDAYS: Weekday[] = [
  "sunday",
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
];

const capitalize = (s: string) => s[0].toUpperCase() + s.slice(1);

function to12h(time: string) {
  const [h, m] = time.split(":").map(Number);
  const suffix = h >= 12 ? "PM" : "AM";
  const hour = h % 12 || 12;
  return m ? `${hour}:${String(m).padStart(2, "0")} ${suffix}` : `${hour} ${suffix}`;
}

export function isOpenNow(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: shop.timeZone,
    weekday: "long",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)?.value;
  const day = get("weekday").toLowerCase() as Weekday;
  const time = `${get("hour")}:${get("minute")}`;
  const today = shop.hours[day];
  return { open: !!today && time >= today[0] && time < today[1], today };
}

// "Monday through Friday, 6:30 AM to 6 PM. Saturday, 7 AM to 4 PM. ..."
export function describeHours() {
  const order = [...WEEKDAYS.slice(1), "sunday" as Weekday];
  const groups: { days: Weekday[]; hours: [string, string] | null }[] = [];
  for (const day of order) {
    const hours = shop.hours[day];
    const last = groups[groups.length - 1];
    if (last && String(last.hours) === String(hours)) last.days.push(day);
    else groups.push({ days: [day], hours });
  }
  return groups
    .map(({ days, hours }) => {
      const first = capitalize(days[0]);
      const range =
        days.length === 1
          ? first
          : `${first} ${days.length === 2 ? "and" : "through"} ${capitalize(days[days.length - 1])}`;
      return hours ? `${range}, ${to12h(hours[0])} to ${to12h(hours[1])}.` : `${range}, closed.`;
    })
    .join(" ");
}

export function openNowSentence() {
  const { open, today } = isOpenNow();
  if (open) return `We're open right now until ${to12h(today[1])}.`;
  return "We're closed right now.";
}
