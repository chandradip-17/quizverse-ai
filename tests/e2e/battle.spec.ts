import { expect, test, type Browser, type Page } from "@playwright/test";
import { KEY, site } from "./key";


/** A separate browser context has its own cookies, so this is a genuinely different player. */
async function player(browser: Browser, name: string) {
  const page = await (await browser.newContext({ baseURL: site() })).newPage();
  await page.goto("/login");
  await page.getByRole("button", { name: "Start as a new guest" }).click();
  await expect(page).toHaveURL(/dashboard/);
  const res = await page.request.patch("/api/profile", {
    data: { displayName: name, avatar: "tide", preferredTopics: [], learningGoal: "", dailyGoal: 10 },
    headers: { origin: site() },
  });
  expect(res.ok()).toBe(true);
  return page;
}
const options = (p: Page) => p.getByRole("radiogroup", { name: "Answers" }).getByRole("radio");
async function lockIn(p: Page, right: boolean) {
  const correct = KEY.get((await p.getByRole("heading", { level: 1 }).innerText()).trim());
  const texts = await options(p).evaluateAll((els) => els.map((e) => e.children[1].textContent));
  await options(p).nth(texts.findIndex((t) => (t === correct) === right)).click();
}

test("two people play a full match in step", async ({ browser }) => {
  const [host, guest] = await Promise.all([player(browser, "Asha"), player(browser, "Ben")]);
  const leaks: string[] = [];
  guest.on("response", async (r) => {
    if (!/\/api\/battles\/[A-Z0-9]{6}/.test(r.url()) || r.url().endsWith("/events")) return;
    const v = await r.json().catch(() => null);
    if (v?.data?.status === "active" && (v.data.reveal || /correctAnswerIndex|explanation/.test(JSON.stringify(v)))) leaks.push(r.url());
  });

  await host.goto("/battle");
  await host.getByRole("radiogroup", { name: "Seconds per round" }).getByRole("radio", { name: "10" }).click();
  await host.getByRole("button", { name: "Create battle room" }).click();
  const code = await host.getByTestId("room-code").innerText();
  await expect(host.getByRole("button", { name: "Start battle" })).toBeDisabled();

  await guest.goto("/battle?tab=join");
  await guest.getByLabel("Room code").fill(code.toLowerCase());
  await guest.getByRole("button", { name: "Join battle" }).click();
  await expect(guest.getByRole("heading", { name: "Lobby" })).toBeVisible();
  // The host sees the join and the ready change without touching the page.
  await expect(host.getByText("Ben", { exact: true })).toBeVisible({ timeout: 2500 });
  await expect(host.getByText("Waiting for Ben to get ready.")).toBeVisible();
  await guest.getByRole("button", { name: "I'm ready" }).click();
  await expect(host.getByText("Everyone is ready.")).toBeVisible({ timeout: 2500 });
  await host.getByRole("button", { name: "Start battle" }).click();
  await expect(guest.getByText("Get ready")).toBeVisible({ timeout: 2500 });

  for (let round = 1; round <= 5; round++) {
    await Promise.all([host, guest].map((p) => expect(options(p).first()).toBeEnabled()));
    const [a, b] = await Promise.all([host, guest].map((p) => p.getByRole("heading", { level: 1 }).innerText()));
    expect(a).toBe(b);
    if (round === 2) {
      // Nobody answers: the server closes the round when its clock runs out.
      await Promise.all([host, guest].map((p) => expect(p.getByText("No answer this round")).toBeVisible({ timeout: 14_000 })));
    } else {
      await lockIn(guest, true);
      await expect(guest.getByText("Locked in. Waiting for the others.")).toBeVisible();
      await expect(host.getByText("1 of 2 locked in")).toBeVisible({ timeout: 2500 });
      if (round === 3) {
        await guest.reload();
        await expect(guest.getByText("Locked in. Waiting for the others.")).toBeVisible();
      }
      await lockIn(host, round === 1);
      await Promise.all([host, guest].map((p) => expect(p.getByText(`After round ${round}`)).toBeVisible({ timeout: 3000 })));
    }
    await host.getByRole("button", { name: round === 5 ? "Show the podium" : "Next round now" }).click();
  }

  await expect(guest.getByRole("heading", { name: "You won the battle" })).toBeVisible();
  await expect(host.getByRole("heading", { name: "Ben wins" })).toBeVisible();
  const total = async (p: Page, name: string) =>
    p.getByRole("region", { name: "Final standings" }).getByRole("listitem").filter({ hasText: name }).locator(".num").last().innerText();
  expect(await total(host, "Ben")).toBe(await total(guest, "You"));
  expect(await total(host, "You")).toBe(await total(guest, "Asha"));
  await expect(guest.getByText("plus 75 for the win")).toBeVisible();
  await guest.goto("/leaderboard?board=battle");
  await expect(guest.getByRole("row", { name: /Ben/ })).toContainText("1");
  expect(leaks).toEqual([]);
});

test("the server refuses cheating and misuse", async ({ browser }) => {
  const [host, guest] = await Promise.all([player(browser, "Host"), player(browser, "Guest")]);
  const post = async (p: Page, path: string, data: unknown = {}) => {
    const r = await p.request.post(`/api/battles${path}`, { data, headers: { origin: site() } });
    return { status: r.status(), body: await r.json() };
  };
  const made = await post(host, "", { source: { kind: "topic", slug: "physics", difficulty: "beginner" }, rounds: 5, secondsPerRound: 10, bots: 0 });
  const code = made.body.data.code;
  expect((await post(guest, "/ZZZZZZ/join")).status).toBe(404);
  expect((await post(guest, "/bad!/join")).status).toBe(400);
  await post(guest, `/${code}/join`);
  expect((await post(guest, `/${code}/start`)).status).toBe(403);
  expect((await post(guest, `/${code}/bots`, { count: 3 })).status).toBe(403);
  expect((await post(host, `/${code}/start`)).status).toBe(409);
  await post(guest, `/${code}/ready`, { ready: true });
  expect((await post(host, `/${code}/start`)).status).toBe(200);
  expect((await post(guest, `/${code}/answer`, { round: 0, selectedIndex: 0 })).status).toBe(409);
  await guest.waitForTimeout(3700);
  const burst = await Promise.all([0, 1, 2, 3].map((i) => post(guest, `/${code}/answer`, { round: 0, selectedIndex: i })));
  expect(burst.filter((r) => r.status === 200)).toHaveLength(1);
  expect((await post(guest, `/${code}/answer`, { round: 4, selectedIndex: 0 })).status).toBe(409);
});

test("one person can play labelled bots, and the host can leave safely", async ({ browser }) => {
  const [host, guest] = await Promise.all([player(browser, "Solo"), player(browser, "Mate")]);
  await host.goto("/battle");
  await host.getByRole("radiogroup", { name: "Bots" }).getByRole("radio", { name: "2" }).click();
  await host.getByRole("radiogroup", { name: "Seconds per round" }).getByRole("radio", { name: "10" }).click();
  await host.getByRole("button", { name: "Create battle room" }).click();
  await expect(host.getByText("Simulated", { exact: true })).toHaveCount(2);
  const code = await host.getByTestId("room-code").innerText();
  await guest.goto(`/battle/${code}`);
  await guest.getByRole("button", { name: "Join this room" }).click();
  await expect(guest.getByRole("heading", { name: "Lobby" })).toBeVisible();
  await host.getByRole("button", { name: "Leave room" }).click();
  await host.getByRole("button", { name: "Leave", exact: true }).click();
  await expect(guest.getByRole("button", { name: "Start battle" })).toBeEnabled({ timeout: 4000 });
  await guest.getByRole("button", { name: "Start battle" }).click();
  for (let round = 1; round <= 5; round++) {
    await expect(options(guest).first()).toBeEnabled();
    await lockIn(guest, true);
    await expect(guest.getByText(`After round ${round}`)).toBeVisible({ timeout: 25_000 });
    await guest.getByRole("button", { name: round === 5 ? "Show the podium" : "Next round now" }).click();
  }
  await expect(guest.getByText("This match doesn't count towards rankings,")).toBeVisible();
});

test("a player who loses the connection catches up when it returns", async ({ browser }) => {
  const [host, guest] = await Promise.all([player(browser, "Kai"), player(browser, "Lin")]);
  await host.goto("/battle");
  await host.getByRole("radiogroup", { name: "Seconds per round" }).getByRole("radio", { name: "10" }).click();
  await host.getByRole("button", { name: "Create battle room" }).click();
  const code = await host.getByTestId("room-code").innerText();
  await guest.goto(`/battle/${code}`);
  await guest.getByRole("button", { name: "Join this room" }).click();
  await guest.getByRole("button", { name: "I'm ready" }).click();
  await host.getByRole("button", { name: "Start battle" }).click();
  await expect(options(guest).first()).toBeEnabled();

  await guest.context().setOffline(true);
  await expect(guest.getByText("Reconnecting.")).toBeVisible();
  await lockIn(host, true);
  await expect(host.getByText("After round 1")).toBeVisible({ timeout: 14_000 });
  await host.getByRole("button", { name: "Next round now" }).click();
  await expect(options(host).first()).toBeEnabled();

  await guest.context().setOffline(false);
  await expect(guest.getByText("Reconnecting.")).toBeHidden({ timeout: 7_000 });
  await expect(guest.getByText("Round 2 of 5")).toBeVisible();
  const [a, b] = await Promise.all([host, guest].map((p) => p.getByRole("heading", { level: 1 }).innerText()));
  expect(a).toBe(b);
});

test("a player whose requests get no reply is told, and recovers", async ({ browser }) => {
  const host = await player(browser, "Noor");
  await host.goto("/battle");
  await host.getByRole("button", { name: "Create battle room" }).click();
  await expect(host.getByTestId("room-code")).toBeVisible();

  // Not offline: requests leave and nothing ever comes back, as on a bad mobile connection.
  await host.route("**/api/battles/**", () => {});
  await expect(host.getByText("Reconnecting.")).toBeVisible({ timeout: 15_000 });
  await host.unroute("**/api/battles/**");
  await expect(host.getByText("Reconnecting.")).toBeHidden({ timeout: 15_000 });
});
