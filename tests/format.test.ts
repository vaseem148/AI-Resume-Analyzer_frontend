import { describe, expect, it } from "vitest";
import { dayAndTime, isArabic, monthFromText, monthName, points } from "../app/utils/format";
import { problemFrom } from "../app/utils/problem";

describe("points", () => {
  it("shows tenths without rounding errors", () => {
    expect([0, 7, 10, 735, 1000, -45].map(points)).toEqual(["0.0", "0.7", "1.0", "73.5", "100.0", "−4.5"]);
  });
});

describe("dates", () => {
  it("reads and names months", () => {
    expect(monthName(monthFromText("2024-03"), "en")).toBe("Mar 2024");
    expect(monthName(monthFromText("2023-12"), "en")).toBe("Dec 2023");
  });

  it("keeps Latin digits in Arabic", () => {
    expect(monthName(monthFromText("2024-03"), "ar")).toMatch(/2024/);
    expect(dayAndTime("2026-12-21T10:30:00Z", "ar")).toMatch(/21/);
  });
});

describe("isArabic", () => {
  it("decides by the letters", () => {
    expect(isArabic("مهندس مدني")).toBe(true);
    expect(isArabic("Civil engineer 2024")).toBe(false);
    expect(isArabic("خبرة في AutoCAD ومتابعة المواقع")).toBe(true);
  });
});

describe("problems", () => {
  it("prefers the exact code of a field", () => {
    const problem = problemFrom(400, { code: "request.invalid", errors: { File: ["file.type"] } });
    expect(problem.code).toBe("file.type");
    expect(problem.fields).toEqual({ file: "file.type" });
  });

  it("has an answer when the server gave none", () => {
    expect(problemFrom(502, undefined).code).toBe("server.error");
    expect(problemFrom(400, undefined).code).toBe("request.invalid");
  });

  it("carries the facts that were refused", () => {
    const facts = [{ kind: "number" as const, text: "40%", elsewhere: false }];
    expect(problemFrom(422, { code: "edit.newFacts", facts }).facts).toEqual(facts);
  });
});
