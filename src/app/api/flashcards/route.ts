import { handler } from "@/server/guard";
import { flashcards } from "@/server/features";

export const POST = handler(flashcards);
export const maxDuration = 60;
