/**
 * Goes through the whole product in Chrome, in English and Arabic and at three widths. The API and the web app must be
 * running. Ends with 1 when anything is wrong.
 */
import { mkdtemp, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { WEB, click, launch, open, settled, signIn, sleep } from "./browser.mjs";

const browser = await launch();
const folder = await mkdtemp(join(tmpdir(), "sira-"));
let done = 0;
const wrong = [];
function check(name, good, more = "") {
  done++;
  if (!good) wrong.push(`${name} ${more}`);
  console.log(`${good ? "ok   " : "WRONG"} ${name} ${good ? "" : more}`);
}

async function newPage(width = 1440) {
  const page = await browser.newPage();
  await page.setViewport({ width, height: width < 500 ? 844 : 900 });
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warn") wrong.push(`console at ${page.url()}: ${m.text()}`);
  });
  page.on("pageerror", (e) => wrong.push(`error at ${page.url()}: ${e}`));
  return page;
}
const text = (page, selector) => page.$eval(selector, (e) => e.textContent.trim());
const count = async (page, selector) => (await page.$$(selector)).length;
const tab = (page, at) => click(page, "[role=tab]", at);

/** What must hold on every page and at every width. */
async function look(page, name) {
  const found = await page.evaluate(() => {
    const seen = (e) => {
      const box = e.getBoundingClientRect();
      return box.width > 0 && box.height > 0 && getComputedStyle(e).visibility !== "hidden";
    };
    const small = [];
    if (innerWidth < 500) {
      for (const e of document.querySelectorAll("button, select, a.btn, input:not([type=file])")) {
        const box = (e.closest("label") ?? e).getBoundingClientRect();
        if (
          seen(e) &&
          !e.closest("p, [data-page], .sr-only, [data-order], #panel-cv-parts") &&
          box.height < 43.5
        )
          small.push(`${e.textContent.trim().slice(0, 30)} ${Math.round(box.height)}px`);
      }
    }
    const tiny = [...document.querySelectorAll("main *")].filter(
      (e) =>
        seen(e) &&
        !e.closest("[data-page], svg, .sr-only") &&
        [...e.childNodes].some((n) => n.nodeType === 3 && n.data.trim()) &&
        parseFloat(getComputedStyle(e).fontSize) < 13,
    );
    return {
      sideways: document.documentElement.scrollWidth - innerWidth,
      small,
      tiny: tiny.map((e) => e.textContent.trim().slice(0, 30)),
      raw: document.body.innerText.match(
        /\b(?:errors|finding|bill|fix|tab|home|hiring|factor|left)\.[a-z]\w*(?:\.\w+)*/,
      )?.[0],
      heading: document.querySelectorAll("h1").length,
      nameless: [...document.querySelectorAll("button, a")].filter(
        (e) => seen(e) && !e.textContent.trim() && !e.getAttribute("aria-label"),
      ).length,
    };
  });
  const problems = [
    found.sideways > 0 && `${found.sideways}px too wide`,
    found.small.length > 0 && `small targets: ${found.small.join("; ")}`,
    found.tiny.length > 0 && `small text: ${found.tiny.join("; ")}`,
    found.raw && `message without text: ${found.raw}`,
    found.heading !== 1 && `${found.heading} main headings`,
    found.nameless > 0 && `${found.nameless} controls without a name`,
  ].filter(Boolean);
  check(name, problems.length === 0, problems.join(", "));
}

/** A real PDF to upload: the first sample, asked for as a visitor would. */
async function samplePdf() {
  const post = (path, body, token) =>
    fetch(WEB + path, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token && { Authorization: `Bearer ${token}` }) },
      body: JSON.stringify(body),
    }).then((r) => r.json());
  const { accessToken } = await post("/api/auth/guest", {});
  const files = [];
  for (const sample of ["analyst", "nurse", "site-engineer"]) {
    const cv = await post("/api/cvs/sample", { sample }, accessToken);
    const pdf = await fetch(`${WEB}/api/cvs/${cv.id}/page.pdf`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    files.push(join(folder, `${sample}.pdf`));
    await writeFile(files.at(-1), Buffer.from(await pdf.arrayBuffer()));
  }
  return files;
}

async function asGuest() {
  const page = await newPage();
  await open(page, "/");
  await page.waitForSelector("[data-thread] path", { timeout: 10_000 });
  await click(page, "[data-try]");
  await page.waitForSelector("[data-total]", { timeout: 30_000 });
  await settled(page);
  check("a visitor opens a sample without an account", page.url().includes("/matches/"));
  check("strokes lie on the page", (await count(page, "[data-page] svg path")) > 5);
  check("a thread connects the bill and the proof", (await count(page, "[data-thread] path")) === 2);

  const sum = await page.evaluate(() => {
    const rows = [...document.querySelectorAll("[id^=row-] > button > .num")].map((e) =>
      Math.round(parseFloat(e.textContent) * 10),
    );
    const total = Math.round(parseFloat(document.querySelector("[data-total] .sr-only").textContent) * 10);
    return { rows: rows.reduce((a, b) => a + b, 0), total };
  });
  check(
    "the lines of the bill add up to the total",
    sum.rows === sum.total && sum.total > 0,
    JSON.stringify(sum),
  );

  await click(page, "[data-strength=missing]");
  await sleep(900);
  check(
    "what is missing gets an empty stroke",
    (await count(page, "[data-page] path[stroke-dasharray]")) === 1,
  );

  await tab(page, 2);
  await page.waitForSelector("[data-fair]", { timeout: 20_000 });
  const fair = await page.$$eval(
    "[role=tabpanel] tbody td .num, [role=tabpanel] tbody td span",
    (all) => new Set(all.map((e) => e.textContent.trim())).size,
  );
  check(
    "everybody gets the same points",
    fair === 1 && (await text(page, "[data-fair]")).startsWith("Everybody"),
  );

  await tab(page, 1);
  await click(page, "[data-paragraph]", 1);
  await page.waitForSelector("[data-by]", { timeout: 20_000 });
  check("the page says who suggested the wording", /fixed rules|Claude/.test(await text(page, "[data-by]")));
  const before = await text(page, "[data-total] .sr-only");
  const own = await page.$$("[aria-label='Other wording'] > button");
  await own.at(-1).click();
  await page.waitForSelector("textarea");
  await page.$eval("textarea", (e) => {
    e.value = "Built the billing with Kafka and Terraform for 45,000 customers";
    e.dispatchEvent(new Event("input"));
  });
  await page.waitForSelector("form fieldset input[type=checkbox]", { timeout: 10_000 });
  const facts = await page.$$eval("form fieldset label", (all) =>
    all.map((e) => e.textContent.trim()).join("; "),
  );
  check(
    "new facts are named one by one",
    /45,?000/.test(facts) && /Kafka/.test(facts) && /Terraform/.test(facts),
    facts,
  );
  check("they cannot be saved unseen", await page.$eval("form .btn-pen", (e) => e.disabled));
  for (const box of await page.$$("form fieldset input")) await box.evaluate((e) => e.click());
  await page.waitForFunction(() => !document.querySelector("form .btn-pen").disabled, { timeout: 10_000 });
  await page.click("form .btn-pen");
  await page.waitForSelector("[data-strip]", { timeout: 20_000 });
  await sleep(900);
  const after = await text(page, "[data-total] .sr-only");
  check(
    "a confirmed line changes the points",
    after !== before && (await count(page, "[data-first]")) === 1,
    `${before} to ${after}`,
  );

  const cdp = await page.createCDPSession();
  await cdp.send("Browser.setDownloadBehavior", { behavior: "allow", downloadPath: folder });
  await page.evaluate(() =>
    [...document.querySelectorAll(".btn-pen")].find((b) => b.textContent.includes("Word")).click(),
  );
  let docx;
  for (let i = 0; i < 40 && !docx; i++) {
    await sleep(250);
    docx = (await readdir(folder)).find((f) => f.endsWith(".docx"));
  }
  const bytes = docx ? await readFile(join(folder, docx)) : Buffer.alloc(0);
  check("the CV comes out as a Word file", bytes.length > 2000 && bytes.subarray(0, 2).toString() === "PK");
  await click(page, "[data-edit] button");
  await page.waitForFunction(
    (b) => document.querySelector("[data-total] .sr-only").textContent === b,
    { timeout: 10_000 },
    before,
  );
  check("taking the line out brings the old points back", true);
  await open(page, "/cvs");
  check("a guest is told how to upload", (await count(page, "aside a[href='/register']")) === 1);
  await page.close();
}

async function asCandidate(files) {
  const page = await newPage();
  await signIn(page, "candidate");
  check("the desk of a new visitor has two compared CVs", (await count(page, "[data-match]")) === 2);
  const input = await page.$("input[type=file]");
  await input.uploadFile(files[0]);
  await page.waitForFunction(() => document.querySelectorAll("[data-cv]").length === 3, { timeout: 30_000 });
  await page.waitForFunction(
    () => document.querySelector("[data-cv] h2 a")?.textContent.includes("Draftson"),
    { timeout: 30_000 },
  );
  check("an uploaded CV is read", true);
  await input.dispose();
  const bad = join(folder, "broken.pdf");
  await writeFile(bad, "%PDF-1.7 this is no PDF at all");
  await (await page.$("input[type=file]")).uploadFile(bad);
  await page.waitForSelector("[data-cv] [role=alert], [role=alert]", { timeout: 30_000 });
  check(
    "a broken file gets a clear answer",
    /damaged|no text/i.test(await page.evaluate(() => document.body.innerText)),
  );

  await click(page, "[data-cv] h2 a[href*='/cvs/']", -1);
  await page.waitForSelector("[data-finding]", { timeout: 20_000 });
  await settled(page);
  check("the two columns are reported", (await count(page, "[data-finding='layout.columns']")) === 1);
  await click(page, "[data-finding='layout.columns'] button");
  await page.waitForSelector("[data-plain] .mark-missing");
  check("mixed lines are marked in the plain text", (await count(page, "[data-plain] .mark-missing")) > 3);
  await tab(page, 2);
  await sleep(300);
  check("skills, jobs and languages are listed", (await count(page, "#panel-cv-parts button")) > 12);
  await page.focus("[role=tab][aria-selected=true]");
  await page.keyboard.press("ArrowLeft");
  await sleep(200);
  check(
    "arrow keys move between tabs",
    await page.evaluate(() => document.activeElement.getAttribute("aria-controls") === "panel-cv-text"),
  );

  await open(page, "/compare");
  await page.waitForSelector("[data-sample-ad] option:nth-child(3)");
  await page.select("[data-sample-ad]", "accountant");
  await click(page, "form .btn");
  await page.waitForSelector("[data-requirements] li");
  const rows = await count(page, "[data-requirements] li");
  await click(page, "[data-requirements] li button[aria-label^=Remove]");
  check("a requirement can be removed", (await count(page, "[data-requirements] li")) === rows - 1);
  await page.type("[data-requirements] input", "tableau");
  await page.waitForFunction(
    () => /Tableau/.test(document.querySelector("[data-requirements] ul.sheet")?.textContent ?? ""),
    { timeout: 10_000 },
  );
  await click(page, "[data-requirements] ul.sheet button");
  await page.evaluate(() => [...document.querySelectorAll("[data-requirements] .btn-pen")].at(-1).click());
  await page.waitForSelector("[data-total]", { timeout: 20_000 });
  check(
    "the corrected requirements are what is counted",
    (await page.evaluate(() => document.body.innerText)).includes("Tableau"),
  );
  await page.close();
}

/** Two tabs that ask for a new token at the same moment both show the cookie that only one of them may use. */
async function twoTabs() {
  const a = await newPage();
  await signIn(a, "candidate");
  const b = await newPage();
  await open(b, "/cvs");
  for (let i = 0; i < 5; i++) await Promise.all([a, b].map((p) => p.reload({ waitUntil: "networkidle0" })));
  const inside = await Promise.all(
    [a, b].map(async (p) => new URL(p.url()).pathname === "/cvs" && (await count(p, "[data-cv]")) === 2),
  );
  check("two tabs that reload together stay signed in", inside.every(Boolean), inside.join());
  await a.bringToFront();
  await click(a, "[aria-controls=account]");
  await click(a, "#account button", 0);
  await a.waitForFunction(() => location.pathname === "/", { timeout: 15_000, polling: 200 });
  await b.waitForFunction(() => location.pathname === "/", { timeout: 15_000, polling: 200 });
  await open(b, "/cvs");
  check("signing out in one tab ends the other", new URL(b.url()).pathname === "/signin");
  await a.close();
  await b.close();
}

async function asRecruiter(files) {
  const page = await newPage();
  await signIn(page, "recruiter");
  await click(page, "[data-job]");
  await page.waitForSelector("[data-ranking] li");
  await click(page, "[data-ranking] + button");
  await sleep(200);
  const totals = await page.$$eval("[data-ranking] li > .num:last-child", (all) =>
    all.map((e) => parseFloat(e.textContent)),
  );
  check(
    "forty applicants in order of points",
    totals.length === 40 && totals.every((t, i) => i === 0 || t <= totals[i - 1]),
  );
  const names = () =>
    page.$$eval("[data-candidate] bdi:first-of-type", (all) => all.map((e) => e.textContent));
  check(
    "names are covered at first",
    (await names()).filter((n, i) => i % 2 === 0).every((n) => /^Applicant \d+$/.test(n)),
  );
  await click(page, "[data-blind]");
  await page.waitForFunction(
    () => !document.querySelector("[data-ranking]").innerText.includes("Applicant"),
    { timeout: 15_000 },
  );
  const uncovered = await page.$$eval("[data-ranking] li > .num:last-child", (all) =>
    all.map((e) => parseFloat(e.textContent)),
  );
  check(
    "uncovering changes no points",
    JSON.stringify(uncovered.slice(0, 20)) === JSON.stringify(totals.slice(0, 20)),
  );
  await click(page, "[data-blind]");
  await page.waitForFunction(() => document.querySelector("[data-ranking]").innerText.includes("Applicant"), {
    timeout: 15_000,
  });
  await click(page, "[data-ranking] input", 0);
  await click(page, "[data-ranking] input", 2);
  await click(page, "[data-compare]");
  await page.waitForSelector("[data-two] tbody tr", { timeout: 15_000 });
  check(
    "two people side by side",
    (await count(page, "[data-two] tbody tr")) > 10 &&
      /ahead|same/.test(await text(page, "[data-difference]")),
  );

  await open(page, "/hiring");
  await page.waitForSelector("[data-sample-ad] option:nth-child(3)");
  await page.select("[data-sample-ad]", "analyst");
  await click(page, "form .btn-pen");
  await page.waitForSelector("[data-add-samples]", { timeout: 15_000 });
  await (await page.$("input[type=file]")).uploadFile(...files);
  await page.waitForFunction(
    () =>
      document.querySelectorAll("[data-ranking] li").length === 3 &&
      !document.querySelector("[data-waiting]"),
    { timeout: 60_000 },
  );
  check("several uploaded CVs are read and ranked", true);
  await click(page, "[data-add-samples]");
  await page.waitForFunction(() => document.querySelectorAll("[data-ranking] li").length === 20, {
    timeout: 90_000,
  });
  check(
    "forty made-up applicants can be added",
    (await page.evaluate(() => document.querySelector("main").innerText)).includes("43 applicants"),
  );
  await page.close();
}

/** Every page in both languages and at three widths. */
async function everywhere() {
  const page = await newPage();
  const links = {};
  for (const role of ["candidate", "recruiter"]) {
    await signIn(page, role);
    const first = (selector) => page.$eval(selector, (a) => a.getAttribute("href"));
    if (role === "candidate") {
      links.match = await first("[data-match]");
      links.cv = await first("[data-cv] h2 a");
    } else {
      links.hiring = await first("[data-job]");
      await open(page, links.hiring);
      const people = await page.$$eval("[data-candidate]", (all) =>
        all.slice(0, 2).map((a) => a.getAttribute("href")),
      );
      links.person = people[0];
      links.two = `${links.hiring}/compare?a=${people[0].split("/").at(-1)}&b=${people[1].split("/").at(-1)}`;
    }
    const pages =
      role === "candidate"
        ? {
            home: "/",
            signin: "/signin",
            register: "/register",
            desk: "/cvs",
            cv: links.cv,
            compare: "/compare",
            match: links.match,
          }
        : { jobs: "/hiring", ranking: links.hiring, person: links.person, two: links.two };
    for (const language of ["", "/ar"]) {
      for (const width of [390, 768, 1440]) {
        await page.setViewport({ width, height: width < 500 ? 844 : 900 });
        for (const [name, path] of Object.entries(pages)) {
          await open(page, path === "/" && language ? "/ar" : language + path);
          await sleep(250);
          await look(page, `${name}, ${language ? "Arabic" : "English"}, ${width} px`);
        }
      }
      if (role === "candidate") {
        await open(page, language + links.match);
        await settled(page);
        const sides = await page.evaluate(() => ({
          dir: document.documentElement.dir,
          paper: document.querySelector("[data-page]").getBoundingClientRect().left,
          bill: document.querySelector("[data-total]").getBoundingClientRect().left,
        }));
        const right = language
          ? sides.dir === "rtl" && sides.paper > sides.bill
          : sides.dir === "ltr" && sides.paper < sides.bill;
        check(`the desk is mirrored in ${language ? "Arabic" : "English"}`, right, JSON.stringify(sides));
      }
    }
    await page.setViewport({ width: 1440, height: 900 });
  }
  await open(page, "/nothing-here");
  check(
    "an unknown address says so",
    (await page.evaluate(() => document.body.innerText)).includes("There is nothing here"),
  );
  // The browser reports the 404 itself, which is right here.
  const own = wrong.findIndex((w) => w.includes("404") && w.includes("nothing-here"));
  if (own >= 0) wrong.splice(own, 1);
  await page.close();
}

try {
  const files = await samplePdf();
  const parts = {
    guest: asGuest,
    candidate: () => asCandidate(files),
    tabs: twoTabs,
    recruiter: () => asRecruiter(files),
    everywhere,
  };
  const wanted = process.argv.slice(2);
  for (const [name, part] of Object.entries(parts)) {
    if (wanted.length > 0 && !wanted.includes(name)) continue;
    try {
      await part();
    } catch (error) {
      wrong.push(`${name} stopped: ${error}`);
      console.log(`WRONG ${name} stopped: ${error}`);
    }
  }
} finally {
  await browser.close();
  await rm(folder, { recursive: true, force: true });
}
console.log(`\n${done} checks, ${wrong.length} wrong`);
for (const line of wrong) console.log(`- ${line}`);
process.exitCode = wrong.length > 0 ? 1 : 0;
