"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

/** Recharts is heavy, so it loads after the page is usable. */
const loading = () => <Skeleton className="h-64 w-full rounded-xl" />;
export const LazyAccuracyChart = dynamic(() => import("./charts").then((m) => m.AccuracyChart), { ssr: false, loading });
export const LazyVolumeChart = dynamic(() => import("./charts").then((m) => m.VolumeChart), { ssr: false, loading });
export const LazyResultDonut = dynamic(() => import("./charts").then((m) => m.ResultDonut), { ssr: false, loading });
export const LazyDifficultyChart = dynamic(() => import("./charts").then((m) => m.DifficultyChart), { ssr: false, loading });
