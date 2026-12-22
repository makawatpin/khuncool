import { liveRoute } from "@/lib/live/server/store";
import { getState } from "@/lib/live/server/handlers";

export const GET = liveRoute(getState);
