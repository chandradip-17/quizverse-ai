import { authed } from "@/lib/api";
import * as sessions from "@/services/sessions";

export const POST = authed<{ id: string }>({}, ({ user, params }) => sessions.useHint(user, params.id));
