import { ok } from "@/lib/api";
import { runtimeStatus } from "@/lib/env";

export const dynamic = "force-dynamic";
export const GET = async () => ok(runtimeStatus());
