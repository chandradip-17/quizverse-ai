import { authed } from "@/lib/api";
import { getSession } from "@/services/sessions";

export const GET = authed<{ id: string }>({}, ({ user, params }) => getSession(user, params.id));
