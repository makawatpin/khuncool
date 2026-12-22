import { liveRoute } from "@/lib/live/server/store";
import { commandRoom } from "@/lib/live/server/handlers";

export const POST = liveRoute(commandRoom);
