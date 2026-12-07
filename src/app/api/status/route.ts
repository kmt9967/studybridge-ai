import { connection } from "next/server";
import { aiConfigured, primaryModel } from "@/server/gemini";

/** Lets the UI show whether live AI is available (never exposes the key). */
export async function GET() {
  await connection();
  return Response.json(
    { aiConfigured: aiConfigured(), provider: "Google Gemini", model: primaryModel() },
    { headers: { "Cache-Control": "no-store" } },
  );
}
