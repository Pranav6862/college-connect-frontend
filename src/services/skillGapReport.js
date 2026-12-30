/**
 * skillGapReport.js — faculty aggregate skill-gap report (prototype side).
 *
 * Groups demand (skills projects ask for) against supply (skills students
 * declare). The local demo cohort is sample data, so every count is shown
 * directly — faculty need the real numbers to decide whether another
 * workshop is needed. The connected version of this report is computed by
 * backend/app/reports.py and hides exact counts for very small groups
 * (MIN_REPORT_GROUP) to protect student privacy on real data; that
 * protection lives server-side, not in this demo builder.
 */
import { projects, people } from "../data/mock";
import { splitSkills, normalize } from "./profileSignals";
export const normalizeSkill = normalize;
export const MIN_REPORT_GROUP = 5;
export function buildSkillGaps(data) {
  if (data.remote) return data.facultyRows || [];
  const recruiting = [...projects, ...data.requirements].filter(
    (p) => p.status === "Recruiting" && p.members < p.size,
  );
  const profiles = [
    ...people,
    { ...data.profile, id: "self", skills: splitSkills(data.profile.skills) },
  ];
  const rows = new Map();
  for (const p of recruiting)
    for (const skill of splitSkills(p.skills)) {
      const key = normalize(skill);
      if (!rows.has(key)) rows.set(key, { key, name: skill, projects: [] });
      rows.get(key).projects.push(p);
    }
  return [...rows.values()]
    .map((row) => {
      const count = profiles.filter((p) =>
        splitSkills(p.skills).some((s) => normalize(s) === row.key),
      ).length;
      return {
        ...row,
        demand: row.projects.length,
        supply: count,
        suppressed: false,
        cohort: profiles.length,
        gap: Math.max(0, row.projects.length - count),
        status:
          count === 0
            ? "No students listed"
            : row.projects.length > count
              ? "Demand exceeds supply"
              : "Enough students listed",
      };
    })
    .sort((a, b) => b.demand - a.demand || a.name.localeCompare(b.name));
}
