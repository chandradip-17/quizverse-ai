import { z } from "zod";
import { authed } from "@/lib/api";
import { getLeaderboard } from "@/services/learners";

const board = z.enum(["global", "weekly", "battle"]);

export const GET = authed({}, ({ req, user }) =>
  getLeaderboard(user, board.parse(req.nextUrl.searchParams.get("board") ?? "global")),
);
