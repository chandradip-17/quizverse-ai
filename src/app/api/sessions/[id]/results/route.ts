import { authed } from "@/lib/api";
import { getResults } from "@/services/sessions";

export const GET = authed<{ id: string }>({}, ({ user, params }) => getResults(user, params.id));
