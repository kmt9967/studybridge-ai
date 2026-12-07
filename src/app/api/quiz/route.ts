import { handler } from "@/server/guard";
import { quiz } from "@/server/features";

export const POST = handler(quiz);
export const maxDuration = 60;
