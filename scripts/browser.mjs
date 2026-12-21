import { existsSync } from "node:fs";
import puppeteer from "puppeteer-core";

export const WEB = (process.env.WEB_URL ?? "http://localhost:3014").replace(/\/$/, "");

const places = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
];

export function launch() {
  const executablePath = places.find((path) => path && existsSync(path));
  if (!executablePath) throw new Error("Chrome was not found. Set CHROME_PATH.");
  return puppeteer.launch({ executablePath, args: ["--ignore-gpu-blocklist", "--hide-scrollbars"] });
}

export const sleep = (ms) => new Promise((done) => setTimeout(done, ms));

/** Opens a page inside the app without a reload, or by address the first time. */
export async function open(page, path) {
  await page.goto(WEB + path, { waitUntil: "networkidle0", timeout: 60_000 });
}

export async function click(page, selector, at = 0) {
  await page.waitForSelector(selector, { timeout: 20_000 });
  const found = (await page.$$(selector)).at(at);
  if (!found) throw new Error(`Nothing at ${at} for ${selector}`);
  await found.evaluate((element) => {
    element.scrollIntoView({ block: "center" });
    element.click();
  });
}

export async function signIn(page, role, before = "") {
  await open(page, `${before}/signin`);
  await click(page, "section button", role === "candidate" ? 0 : 1);
  await page.waitForFunction(() => !location.pathname.endsWith("/signin"), { timeout: 30_000 });
  await page.waitForSelector(role === "candidate" ? "[data-cv]" : "[data-job]", { timeout: 30_000 });
}

/** Waits until the pages of the CV are drawn and the strokes and the thread have come to rest. */
export async function settled(page) {
  await page.waitForFunction(
    () =>
      [...document.querySelectorAll("[data-page] canvas")].every((c) => c.classList.contains("opacity-100")),
    {
      timeout: 30_000,
    },
  );
  await sleep(1800);
}
