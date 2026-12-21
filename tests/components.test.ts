import { flushPromises, mount } from "@vue/test-utils";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MatchView, NewFact, Requirement, ScoreLine } from "../app/api/types";
import BillSheet from "../app/components/BillSheet.vue";
import BillStrip from "../app/components/BillStrip.vue";
import RequirementEditor from "../app/components/RequirementEditor.vue";
import WordingEditor from "../app/components/WordingEditor.vue";

const skills = {
  docker: { en: "Docker", ar: "دوكر", category: "devops" },
  kafka: { en: "Kafka", ar: "كافكا", category: "devops" },
};
const requirement = (id: string, skill: string, years: number | null = null): Requirement => ({
  id,
  kind: "skill",
  need: "must",
  skills: [skill],
  terms: [],
  years,
  language: null,
  level: "unknown",
  degree: "none",
  fields: [],
  quote: `We need ${skill}`,
});
const lines: ScoreLine[] = [
  {
    requirement: requirement("r1", "docker", 3),
    available: 500,
    earned: 250,
    strength: "partly",
    evidence: { at: [{ line: 0, from: 0, to: 0 }], match: "same", skill: "docker", place: "list", job: null },
    others: [],
    factors: [{ code: "place.list", value: 0.5 }],
    monthsFound: null,
    behind: null,
  },
  {
    requirement: requirement("r2", "kafka"),
    available: 500,
    earned: 0,
    strength: "missing",
    evidence: null,
    others: [],
    factors: [],
    monthsFound: null,
    behind: 0,
  },
];
const view = {
  id: "m1",
  score: { lines, total: 250, musts: 2, mustsProven: 0, mustsMissing: 1 },
  fixes: [{ code: "skill.add", requirement: "r2", gain: 500, edit: null, facts: [] }],
  document: { lines: [] },
  skills,
} as unknown as MatchView;

describe("BillSheet", () => {
  it("shows every requirement with its points and the sum", () => {
    const text = mount(BillSheet, { props: { view, selected: null } }).text();
    expect(text).toContain("Docker");
    expect(text).toContain("25.0 / 50.0");
    expect(text).toContain("0.0 / 50.0");
    expect(text).toContain("25.0 / 100.0");
  });

  it("explains the chosen line and offers its fix", async () => {
    const sheet = mount(BillSheet, { props: { view, selected: "r1" } });
    expect(sheet.text()).toContain("Only in a list");
    expect(sheet.text()).toContain("× 0.5");
    await sheet.setProps({ selected: "r2" });
    expect(sheet.text()).toContain("Nothing in the CV shows this");
    await sheet
      .findAll("button")
      .find((b) => b.text().includes("50.0 points"))!
      .trigger("click");
    expect(sheet.emitted("fix")?.[0]).toEqual([view.fixes[0]]);
  });
});

describe("BillStrip", () => {
  it("says to screen readers what the colours show", () => {
    const bill = lines.map((l) => ({
      id: l.requirement.id,
      earned: l.earned,
      available: l.available,
      strength: l.strength,
    }));
    const strip = mount(BillStrip, { props: { bill, names: { r1: "Docker", r2: "Kafka" } } });
    expect(strip.attributes("aria-label")).toBe("Docker: 25.0 / 50.0, Kafka: 0.0 / 50.0");
  });
});

describe("WordingEditor", () => {
  const post = vi.fn();
  let facts: NewFact[] = [];
  beforeEach(() => {
    post.mockReset();
    post.mockImplementation(async (path: string, { body }: { body: { text: string } }) =>
      path.endsWith("/check") ? { text: body.text, facts, gain: 45 } : { id: "m1" },
    );
    vi.stubGlobal("useApi", () => ({ POST: post }));
    vi.stubGlobal("need", (answer: Promise<unknown>) => answer);
  });
  const editor = () =>
    mount(WordingEditor, {
      props: {
        matchId: "m1",
        line: 3,
        kind: "replace",
        bullet: true,
        source: "own",
        start: "Cut costs by 40%",
      },
    });

  it("cannot be saved before every new fact is confirmed", async () => {
    facts = [{ kind: "number", text: "40%", elsewhere: false }];
    const form = editor();
    await flushPromises();
    expect(form.text()).toContain("The number 40%");
    expect(form.find(".btn-pen").attributes("disabled")).toBeDefined();
    await form.find("input[type=checkbox]").setValue(true);
    expect(form.find(".btn-pen").attributes("disabled")).toBeUndefined();
    await form.trigger("submit");
    await flushPromises();
    expect(post.mock.lastCall![1].body).toMatchObject({ confirmed: ["40%"], source: "own" });
    expect(form.emitted("saved")).toHaveLength(1);
  });

  it("is ready at once when nothing is new", async () => {
    facts = [];
    const form = editor();
    await flushPromises();
    expect(form.text()).toContain("No new facts");
    expect(form.text()).toContain("+4.5");
    expect(form.find(".btn-pen").attributes("disabled")).toBeUndefined();
  });

  it("waits for the check of what was typed last", async () => {
    facts = [];
    const form = editor();
    await flushPromises();
    await form.find("textarea").setValue("Cut costs by 90%");
    expect(form.find(".btn-pen").attributes("disabled")).toBeDefined();
  });
});

describe("RequirementEditor", () => {
  it("changes years and need, and removes", async () => {
    vi.stubGlobal("useApi", () => ({}));
    const ad = { id: "a", title: "", text: "", requirements: [], leftOut: [], readBy: "rules", skills };
    const editor = mount(RequirementEditor, {
      props: {
        ad,
        modelValue: [requirement("r1", "docker", 3), requirement("r2", "kafka")],
        "onUpdate:modelValue": (list: Requirement[]) => editor.setProps({ modelValue: list }),
      },
    });
    await editor.find("[aria-label='More years of Docker']").trigger("click");
    await editor.find("[aria-label^='Kafka: Must have']").trigger("click");
    let list = editor.props("modelValue") as Requirement[];
    expect(list.map((r) => [r.years, r.need])).toEqual([
      [4, "must"],
      [null, "nice"],
    ]);
    await editor.find("[aria-label='Remove Docker']").trigger("click");
    list = editor.props("modelValue") as Requirement[];
    expect(list.map((r) => r.id)).toEqual(["r2"]);
  });
});
