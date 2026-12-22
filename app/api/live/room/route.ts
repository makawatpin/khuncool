import { liveRoute } from "@/lib/live/server/store";
import { getRoom, openRoom } from "@/lib/live/server/handlers";

export const GET = liveRoute(getRoom);
export const POST = liveRoute(openRoom);
