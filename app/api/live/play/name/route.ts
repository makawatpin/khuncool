import { liveRoute } from "@/lib/live/server/store";
import { rename } from "@/lib/live/server/handlers";

export const POST = liveRoute(rename);
