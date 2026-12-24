"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { BATTLE } from "@/constants/config";
import { api, ApiError, messageOf } from "@/lib/client-api";
import type { BattleView } from "@/types";

/**
 * Keeps one battle room in step with the server.
 *
 * - With a database, clients ask for their own view about once a second. In the
 *   single-process demo, a push channel says "something changed" instead. It
 *   carries no game data, so nobody can listen in on answers.
 * - A timer refetches at the moment the server state is due to change by itself.
 * - A heartbeat every few seconds proves presence and repairs anything missed.
 */
export function useBattle(initial: BattleView, realtime: "poll" | "local") {
  const { code } = initial;
  const [view, setView] = useState(initial);
  // Server clock minus local clock, from the quickest exchange seen so far.
  const [offset, setOffset] = useState<number | null>(null);
  const [online, setOnline] = useState(true);
  const best = useRef(Infinity);
  const version = useRef(initial.version);
  const stamp = useRef(initial.serverNow);

  const request = useCallback(
    async (path: string, body?: unknown) => {
      const sent = Date.now();
      const v = await api<BattleView>(
        `/battles/${code}${path}`,
        body,
        body === undefined ? "GET" : "POST",
        BATTLE.requestTimeoutMs,
      );
      const got = Date.now();
      if (got - sent <= best.current + 40) {
        best.current = Math.min(best.current, got - sent);
        setOffset(v.serverNow - (sent + got) / 2);
      }
      setOnline(true);
      // Replies can arrive out of order. Never step back to an older one.
      if (v.version > version.current || (v.version === version.current && v.serverNow >= stamp.current)) {
        version.current = v.version;
        stamp.current = v.serverNow;
        setView(v);
      }
      return v;
    },
    [code],
  );

  const refresh = useCallback(
    () =>
      request("").then(
        () => {},
        (e) => setOnline(!(e instanceof ApiError && e.code === "network")),
      ),
    [request],
  );

  const over = view.status === "completed" || view.status === "cancelled";

  const waiting = view.status === "waiting";
  useEffect(() => {
    if (over || realtime !== "poll") return;
    // The next request waits for the last reply, so a slow network is never flooded.
    let id: ReturnType<typeof setTimeout>;
    let live = true;
    const poll = async () => {
      if (document.visibilityState === "visible") await refresh();
      if (live) id = setTimeout(poll, waiting ? BATTLE.pollLobbyMs : BATTLE.pollMs);
    };
    id = setTimeout(poll, BATTLE.pollMs);
    return () => {
      live = false;
      clearTimeout(id);
    };
  }, [realtime, refresh, over, waiting]);

  useEffect(() => {
    if (over || realtime !== "local") return;
    const events = new EventSource(`/api/battles/${code}/events`);
    events.addEventListener("changed", () => void refresh());
    events.addEventListener("open", () => void refresh());
    return () => events.close();
  }, [code, realtime, refresh, over]);

  useEffect(() => {
    if (over) return;
    const beat = () => {
      if (!view.joined) return void refresh();
      request("/heartbeat", {}).catch((e) => setOnline(!(e instanceof ApiError && e.code === "network")));
    };
    const id = setInterval(beat, BATTLE.heartbeatMs);
    const wake = () => document.visibilityState === "visible" && beat();
    document.addEventListener("visibilitychange", wake);
    window.addEventListener("online", wake);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", wake);
      window.removeEventListener("online", wake);
    };
  }, [over, view.joined, refresh, request]);

  // One exchange straight away, to measure the clock before anything is timed.
  useEffect(() => {
    const id = setTimeout(() => void refresh(), 0);
    return () => clearTimeout(id);
  }, [refresh]);

  // The server only moves when asked, so ask at the moment something is due.
  useEffect(() => {
    if (over || view.nextTickAt === null || offset === null) return;
    const wait = Math.max(0, view.nextTickAt - (Date.now() + offset)) + 40;
    const id = setTimeout(() => void refresh(), wait);
    return () => clearTimeout(id);
  }, [over, view, offset, refresh]);

  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const act = useCallback(
    async (path: string, body: unknown = {}) => {
      setBusy(path);
      setError(null);
      try {
        return await request(path, body);
      } catch (e) {
        setError(messageOf(e));
        void refresh();
        return null;
      } finally {
        setBusy(null);
      }
    },
    [request, refresh],
  );

  return { view, offset, online, busy, error, act };
}
