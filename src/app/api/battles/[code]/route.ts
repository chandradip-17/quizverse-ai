import { authed } from "@/lib/api";
import { roomCodeSchema } from "@/lib/validation/schemas";
import { getBattle } from "@/services/battles";

export const GET = authed<{ code: string }>({}, ({ user, params }) => getBattle(user, roomCodeSchema.parse(params.code)));
