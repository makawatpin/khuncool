import { liveRoute } from "@/lib/live/server/store";
import { getCapacity } from "@/lib/live/server/handlers";

export const GET = liveRoute(getCapacity);
