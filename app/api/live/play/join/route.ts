import { liveRoute } from "@/lib/live/server/store";
import { join } from "@/lib/live/server/handlers";

export const POST = liveRoute(join);
