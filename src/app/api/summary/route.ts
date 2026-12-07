import { handler } from "@/server/guard";
import { summarize } from "@/server/features";

export const POST = handler(summarize);
export const maxDuration = 60;
