import { expect, test, type Page } from "@playwright/test";
import { KEY, site } from "./key";

/** Answers the question on screen through the UI. The test knows the key; the page must not. */
async function answer(page: Page, right: boolean, previous?: string) {
  const heading = page.getByRole("heading", { level: 1 });
  // The outgoing question is still on screen while it slides away.
  if (previous) await expect(heading).not.toHaveText(previous);
  await expect(page.getByRole("button", { name: /Submit/ })).toBeVisible();
  const question = (await heading.innerText()).trim();
  const correct = KEY.get(question)!;
  expect(correct, "question comes from the bank").toBeTruthy();
  const options = page.getByRole("radiogroup", { name: "Answers" }).getByRole("radio");
  const texts = await options.evaluateAll((els) => els.map((e) => e.children[1].textContent));
  const at = texts.findIndex((t) => (t === correct) === right);
  await page.keyboard.press(String(at + 1));
  await expect(options.nth(at)).toHaveAttribute("aria-checked", "true");
  await page.keyboard.press("Enter");
  return question;
}

test("landing to analytics: the full guest journey", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  const leaks: string[] = [];
  page.on("response", async (r) => {
    if (!/\/api\/(sessions$|sessions\/[^/]+(\/next|\/hint)?$|quizzes)/.test(r.url())) return;
    const body = await r.text().catch(() => "");
    if (/correctAnswerIndex|"explanation"/.test(body)) leaks.push(r.url());
  });

  await page.goto("/");
  await page.getByRole("navigation", { name: "Main" }).getByRole("button", { name: "Try demo" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await expect(page.getByRole("heading", { name: /Welcome back, Guest/ })).toBeVisible();
  await expect(page.getByText("59", { exact: true })).toBeVisible();

  await page.getByRole("link", { name: "Generate AI quiz" }).click();
  await page.getByLabel("Topic").fill("database normalization");
  await page.getByRole("radio", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: "Build quiz" }).click();
  await expect(page.getByRole("heading", { name: "Database Systems quiz" })).toBeVisible();
  await expect(page.getByText("Curated bank", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();
  await page.getByRole("button", { name: "Start adaptive quiz" }).click();
  await expect(page).toHaveURL(/\/quiz\/.*session=/);

  for (let i = 0; i < 3; i++) {
    await answer(page, true);
    await expect(page.getByText("Correct, +100")).toBeVisible();
    if (i === 1) {
      // A refresh mid-quiz resumes at the next question instead of losing progress.
      await page.reload();
      await expect(page.getByText("question 3 of 5")).toBeVisible();
      continue;
    }
    if (i === 2) await expect(page.getByText(/Difficulty increased|New challenge unlocked/)).toBeVisible();
    await page.getByRole("button", { name: "Continue" }).click();
  }
  await answer(page, false);
  await expect(page.getByText("Let's reinforce this concept")).toBeVisible();
  await page.getByRole("button", { name: "Explain my mistake" }).click();
  const tutor = page.getByRole("dialog");
  await expect(tutor.getByText("Live AI is off.")).toBeVisible();
  await tutor.getByRole("button", { name: "Explain my mistake" }).click();
  await expect(tutor.getByText("From the curated notes.")).toBeVisible();
  await page.keyboard.press("Escape");
  await page.getByRole("button", { name: "Continue" }).click();
  await answer(page, true);
  await page.getByRole("button", { name: "See your results" }).click();

  await expect(page).toHaveURL(/\/results\//);
  await expect(page.getByLabel("4 of 5 right")).toBeVisible();
  await expect(page.getByText("+65", { exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Your path" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What to do next" })).toBeVisible();

  await page.getByRole("link", { name: "Learning Analytics" }).click();
  await expect(page.getByText("64", { exact: true }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Accuracy over time" })).toBeVisible();
  await page.getByRole("link", { name: "Leaderboard" }).click();
  await expect(page.getByText("The other players here are fictional.")).toBeVisible();
  expect(leaks).toEqual([]);
  expect(errors).toEqual([]);
});

test("a new learner sees onboarding, not made-up numbers, and can take an exam", async ({ page }) => {
  await page.goto("/login");
  // Without a database the page says accounts are off instead of showing a form that cannot work.
  if (test.info().project.name === "demo") await expect(page.getByText("email accounts are turned off")).toBeVisible();
  else await expect(page.getByLabel("Password")).toBeVisible();
  await page.getByRole("button", { name: "Start as a new guest" }).click();
  await expect(page.getByRole("heading", { name: /^Welcome, Guest/ })).toBeVisible();
  await expect(page.getByText("No answers yet").first()).toBeVisible();
  await page.goto("/analytics");
  await expect(page.getByText("Nothing to analyze yet")).toBeVisible();

  await page.goto("/generate");
  await page.getByRole("button", { name: "Physics" }).click();
  await page.getByRole("radio", { name: "Intermediate" }).click();
  await page.getByRole("radio", { name: "5", exact: true }).click();
  await page.getByRole("button", { name: "Build quiz" }).click();
  await page.getByRole("button", { name: "Take it as an exam" }).click();
  let previous: string | undefined;
  for (let i = 0; i < 4; i++) {
    await expect(page.getByText(new RegExp(`question ${i + 1} of`))).toBeVisible();
    await expect(page.getByRole("button", { name: /Hint/ })).toHaveCount(0);
    previous = await answer(page, true, previous);
    await expect(page.getByText("Correct, +100")).toHaveCount(0);
  }
  await expect(page.getByText("question 5 of 5")).toBeVisible();
  await page.getByRole("button", { name: "Hand in early" }).click();
  await page.getByRole("button", { name: "Hand in now" }).click();
  await expect(page.getByLabel("4 of 5 right")).toBeVisible();
});

test("a per-question timer that runs out counts as wrong", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Start as a new guest" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.goto("/generate");
  await page.getByRole("radio", { name: "15s" }).click();
  await page.getByRole("button", { name: "Build quiz" }).click();
  await page.getByRole("button", { name: "Start adaptive quiz" }).click();
  await expect(page.getByText("Time ran out")).toBeVisible({ timeout: 25_000 });
});

test("pages and data are private to their owner", async ({ page, browser }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/login/);
  await page.getByRole("button", { name: /sample history/ }).click();
  await expect(page).toHaveURL(/dashboard/);
  const made = await page.request.post("/api/quizzes/daily", { data: {}, headers: { origin: site() } });
  const quiz = (await made.json()).data.id as string;

  const other = await (await browser.newContext({ baseURL: site() })).newPage();
  await other.goto("/login");
  await other.getByRole("button", { name: "Start as a new guest" }).click();
  await expect(other).toHaveURL(/dashboard/);
  expect((await other.request.get(`/api/quizzes/${quiz}`)).status()).toBe(404);
  await other.goto(`/quiz/${quiz}`);
  await expect(other.getByRole("heading", { name: /doesn't exist/ })).toBeVisible();
  for (const origin of ["https://evil.example", "null"]) {
    const cross = await other.request.post("/api/quizzes/daily", { data: {}, headers: { origin } });
    expect(cross.status()).toBe(403);
  }
});

test("profile edits persist and the demo can be reset", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: /sample history/ }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.goto("/profile");
  await page.getByLabel("Display name").fill("Robin");
  await page.getByRole("radio", { name: "tide" }).click();
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("Display name")).toHaveValue("Robin");
  await page.goto("/settings");
  await page.getByRole("button", { name: "Clear everything" }).click();
  await page.getByRole("button", { name: "Clear profile" }).click();
  await expect(page.getByText("Profile cleared.")).toBeVisible();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "Welcome, Robin" })).toBeVisible();
});

test("a quiz carries on when requests or replies get lost", async ({ page }) => {
  await page.goto("/login");
  await page.getByRole("button", { name: "Start as a new guest" }).click();
  await expect(page).toHaveURL(/dashboard/);
  await page.goto("/generate");
  await page.getByRole("button", { name: "Build quiz" }).click();
  await page.getByRole("button", { name: "Start adaptive quiz" }).click();
  await expect(page.getByText("question 1 of")).toBeVisible();

  // The server saves the answer, but its reply never arrives.
  await page.route("**/answer", async (route) => { await route.fetch(); });
  const first = await answer(page, true);
  await expect(page.getByText("question 2 of")).toBeVisible({ timeout: 20_000 });
  await page.unroute("**/answer");

  // The request never reaches the server, so the same question can be sent again.
  await page.route("**/api/sessions/**", (route) => route.abort());
  await answer(page, true, first);
  await expect(page.getByText("Could not reach the server.")).toBeVisible();
  await page.unroute("**/api/sessions/**");
  await page.getByRole("button", { name: /Submit/ }).click();
  await expect(page.getByText(/^Correct/).first()).toBeVisible();
});
