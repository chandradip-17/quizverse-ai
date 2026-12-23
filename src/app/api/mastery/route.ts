import { authed } from "@/lib/api";
import { getStore } from "@/lib/database";

export const GET = authed({}, ({ user }) => getStore().getMastery(user.id));
