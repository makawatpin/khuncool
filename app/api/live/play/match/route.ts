import { liveRoute } from "@/lib/live/server/store";
import { match } from "@/lib/live/server/handlers";

export const POST = liveRoute(match);
