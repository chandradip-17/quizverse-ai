import { z } from "zod";
import { authed } from "@/lib/api";
import { getAnalytics } from "@/services/learners";

const days = z.coerce.number().int().min(7).max(90);

export const GET = authed({}, ({ req, user }) =>
  getAnalytics(user, days.parse(req.nextUrl.searchParams.get("days") ?? 14)),
);
