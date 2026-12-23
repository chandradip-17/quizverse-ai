import { test } from "@playwright/test";
import { computing } from "../../src/constants/bank/computing";
import { humanities } from "../../src/constants/bank/humanities";
import { sciences } from "../../src/constants/bank/sciences";

/** Question text to right answer. The bank index is server-only, so read the topic files directly. */
export const KEY = new Map(
  [...computing, ...sciences, ...humanities].flatMap((t) => t.concepts.flatMap((c) => c.rows.map((r) => [r[0], r[1][0]] as [string, string]))),
);

/** The address of the server this run is testing: demo mode or with a database. */
export const site = () => test.info().project.use.baseURL!;
