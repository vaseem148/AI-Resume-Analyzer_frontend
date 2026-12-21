/** Makes the pictures of the README. The API and the web app must be running. */
import { mkdir } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { click, launch, open, settled, signIn, sleep } from "./browser.mjs";

const folder = fileURLToPath(new URL("../docs/screenshots/", import.meta.url));
await mkdir(folder, { recursive: true });
const browser = await launch();

async function take(page, name) {
  await sleep(600);
  const png = await page.screenshot();
  await sharp(png).webp({ quality: 86 }).toFile(`${folder}${name}.webp`);
  console.log(name);
}
async function newPage(width, height, deviceScaleFactor = 1) {
  const page = await browser.newPage();
  await page.setViewport({ width, height, deviceScaleFactor });
  return page;
}
/** Chooses the line of the bill that has this text. */
const choose = (page, text) =>
  page.evaluate((wanted) => {
    const rows = [...document.querySelectorAll("[id^=row-] > button")];
    const row = rows.find((r) => r.textContent.includes(wanted));
    if (row && row.getAttribute("aria-expanded") !== "true") row.click();
  }, text);

try {
  const page = await newPage(1440, 900);
  await open(page, "/");
  await sleep(1800);
  await take(page, "start");

  await signIn(page, "candidate");
  await click(page, "[data-match]", -1);
  await page.waitForSelector("[data-total]");
  await settled(page);
  await take(page, "match");

  await click(page, "[role=tab]", 1);
  await click(page, "[data-paragraph]", 1);
  await page.waitForSelector("[data-by]");
  await page.evaluate(() => [...document.querySelectorAll("[data-by] ~ button")].at(-1).click());
  await page.waitForSelector("textarea");
  await page.$eval("textarea", (e) => {
    e.value = "Answered 300 questions a day about Kafka and Terraform";
    e.dispatchEvent(new Event("input"));
  });
  await page.waitForSelector("form fieldset input[type=checkbox]");
  await page.evaluate(() => document.activeElement.blur());
  await take(page, "new-facts");

  await open(page, "/cvs");
  await click(page, "[data-cv] h2 a", -1);
  await page.waitForSelector("[data-finding='layout.columns'] button");
  await settled(page);
  await click(page, "[data-finding='layout.columns'] button");
  await sleep(300);
  await take(page, "machine");

  await open(page, "/cvs");
  await click(page, "[data-sample=marketer]");
  await page.waitForSelector("[data-total]", { timeout: 20_000 });
  await click(page, "main a[href*='/cvs/']");
  await page.waitForSelector("[data-finding='hidden.sameColour'] button");
  await settled(page);
  await click(page, "[data-finding='hidden.sameColour'] button");
  await sleep(1500);
  await take(page, "hidden-text");

  await open(page, "/ar/cvs");
  await click(page, "[data-match]", -1);
  await page.waitForSelector("[data-total]");
  await settled(page);
  await take(page, "arabic");
  await page.close();

  const employer = await newPage(1440, 900);
  await signIn(employer, "recruiter");
  await click(employer, "[data-job]");
  await employer.waitForSelector("[data-ranking] li");
  await take(employer, "ranking");
  await click(employer, "[data-candidate]", 1);
  await employer.waitForSelector("[data-total]");
  await settled(employer);
  await take(employer, "blind");
  await employer.goBack();
  await employer.waitForSelector("[data-ranking] li");
  await click(employer, "[data-ranking] input", 1);
  await click(employer, "[data-ranking] input", 6);
  await click(employer, "[data-compare]");
  await employer.waitForSelector("[data-two] tbody tr");
  await take(employer, "two-people");
  await employer.close();

  const phone = await newPage(390, 844, 2);
  await signIn(phone, "candidate");
  await click(phone, "[data-match]", -1);
  await phone.waitForSelector("[data-total]");
  await settled(phone);
  await choose(phone, "ASP.NET");
  await phone.evaluate(() => window.scrollTo(0, 260));
  await sleep(1500);
  await take(phone, "phone");
} finally {
  await browser.close();
}
