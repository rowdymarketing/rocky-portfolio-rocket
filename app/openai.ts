import OpenAI from "openai";

// The placeholder lets the app build and deploy without an OpenAI key (the
// shop inbox doesn't use OpenAI); the example pages only work with a real key.
export const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY || "not-configured",
});
