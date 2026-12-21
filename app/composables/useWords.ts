import type { Factor, FactorWords } from "~/utils/words";
import type { NewFact, Requirement, SkillName } from "~/api/types";

/** Sentences that are made from codes of the API. */
export function useWords() {
  const { t, te, locale } = useI18n();

  const say = (key: string, params: Record<string, unknown> = {}, fallback = "") =>
    te(key) || te(key, "en") ? t(key, params) : fallback;

  function error(problem: unknown): string {
    if (problem instanceof Problem) return say(`errors.${problem.code}`, {}, t("errors.server.error"));
    return t("errors.offline");
  }

  function skill(id: string, names: Record<string, SkillName>): string {
    const name = names[id];
    if (!name) return id;
    return locale.value === "ar" ? name.ar : name.en;
  }

  function requirement(r: Requirement, names: Record<string, SkillName>): string {
    switch (r.kind) {
      case "skill": {
        const all = [...r.skills.map((id) => skill(id, names)), ...r.terms];
        return all.join(` ${t("requirement.or")} `);
      }
      case "experience":
        return t("requirement.experience");
      case "language":
        return t(`language.${r.language}`);
      case "degree":
        return r.fields[0]
          ? t("requirement.degreeIn", { degree: t(`degree.${r.degree}`), field: t(`field.${r.fields[0]}`) })
          : t(`degree.${r.degree}`);
      case "visa":
        return t("requirement.visa");
      default:
        return t("requirement.licence");
    }
  }

  /** What is asked beyond the name: "5 years", "fluent". */
  function detail(r: Requirement): string {
    if (r.kind === "language" && r.level !== "unknown") return t(`level.${r.level}`);
    if (r.years) return t("requirement.years", { n: r.years }, r.years);
    return "";
  }

  function span(months: number): string {
    const [years, rest] = [Math.floor(months / 12), months % 12];
    if (years === 0) return t("time.months", { n: rest }, rest);
    if (rest === 0) return t("time.years", { n: years }, years);
    return t("time.both", {
      years: t("time.years", { n: years }, years),
      months: t("time.months", { n: rest }, rest),
    });
  }

  const factor = (f: Factor): FactorWords => ({ text: say(`factor.${f.code}`, {}, f.code), value: f.value });

  const fact = (f: NewFact) => t(f.elsewhere ? "fact.elsewhere" : `fact.${f.kind}`, { text: f.text });

  return { say, error, skill, requirement, detail, span, factor, fact };
}
