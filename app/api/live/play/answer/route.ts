import { liveRoute } from "@/lib/live/server/store";
import { answer } from "@/lib/live/server/handlers";

export const POST = liveRoute(answer);
