import { handler } from "@/server/guard";
import { plan } from "@/server/features";

export const POST = handler(plan);
export const maxDuration = 60;
