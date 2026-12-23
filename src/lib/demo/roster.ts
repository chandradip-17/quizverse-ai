import type { LeaderboardRow } from "@/lib/database/store";

/** Fictional players. Shown to guests only, always under a "Demo data" label. */
export const DEMO_ROSTER: LeaderboardRow[] = [
  { id: "demo-1", displayName: "Nova Quill", avatar: "orbit", xp: 7420, periodXp: 640, wins: 21 },
  { id: "demo-2", displayName: "Kestrel Vane", avatar: "ridge", xp: 5180, periodXp: 815, wins: 26 },
  { id: "demo-3", displayName: "Juniper Sol", avatar: "tide", xp: 4365, periodXp: 390, wins: 9 },
  { id: "demo-4", displayName: "Orin Blaze", avatar: "ember", xp: 3710, periodXp: 720, wins: 17 },
  { id: "demo-5", displayName: "Lyra Finch", avatar: "prism", xp: 2890, periodXp: 255, wins: 6 },
  { id: "demo-6", displayName: "Caspian Rook", avatar: "delta", xp: 2140, periodXp: 480, wins: 12 },
  { id: "demo-7", displayName: "Wren Halloway", avatar: "pulse", xp: 1620, periodXp: 175, wins: 4 },
  { id: "demo-8", displayName: "Tamsin Ode", avatar: "helix", xp: 1075, periodXp: 310, wins: 3 },
  { id: "demo-9", displayName: "Bram Thistle", avatar: "orbit", xp: 640, periodXp: 95, wins: 1 },
  { id: "demo-10", displayName: "Isla Fenn", avatar: "tide", xp: 310, periodXp: 140, wins: 2 },
];
