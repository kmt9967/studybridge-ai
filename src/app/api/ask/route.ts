import { handler } from "@/server/guard";
import { ask } from "@/server/features";

export const POST = handler(ask);
export const maxDuration = 60;
