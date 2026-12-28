import React, { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search,
  ArrowUpRight,
  CalendarDays,
  Users,
  FolderKanban,
  Info,
  Download,
} from "lucide-react";
import { Heading, Empty, Modal, StatusPill } from "../components/UI";
import { buildSkillGaps, normalizeSkill } from "../services/skillGapReport";
import { Button } from "../components/ui/button";
import { Input } from "@/components/ui/input";

/**
 * How to display a gap value in the report table.
 * A suppressed row hides its numbers entirely, a shortage is shown as "+n",
 * and a balanced row shows "0" — three different meanings, so name them.
 */
function gapLabel(row) {
  if (row.suppressed) return "—";
  if (row.gap > 0) return `+${row.gap}`;
  return "0";
}
export default function SkillGaps({ data, open }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("All requested skills");
  const [sort, setSort] = useState("Largest gap");
  const [selectedKey, setSelectedKey] = useState(null);
  const rows = useMemo(() => buildSkillGaps(data), [data]);
  const selected = rows.find((r) => r.key === selectedKey);
  const result = rows
    .filter(
      (r) =>
        r.name.toLowerCase().includes(q.toLowerCase()) &&
        (filter === "All requested skills" ||
          (filter === "Demand exceeds supply" ? r.gap > 0 : r.supply === 0)),
    )
    .sort((a, b) =>
      sort === "Most requested"
        ? b.demand - a.demand || b.gap - a.gap
        : sort === "Skill A–Z"
          ? a.name.localeCompare(b.name)
          : b.gap - a.gap ||
            b.demand - a.demand ||
            a.name.localeCompare(b.name),
    );
  const gaps = rows.filter((r) => r.gap > 0),
    zero = rows.filter((r) => r.supply === 0);
  const plan = (row) => {
    setSelectedKey(null);
    open("workshop", {
      title: `${row.name}: practical foundations`,
      skills: row.name,
    });
  };
  function exportCSV() {
    const escape = (v) => {
      const safe =
        typeof v === "string" && /^[=+\-@\t\r]/.test(v) ? "'" + v : String(v);
      return '"' + safe.replaceAll('"', '""') + '"';
    };
    const csv = [
      [
        "Skill",
        "Recruiting projects requesting skill",
        "Students listing skill",
        "Demand-supply difference",
        "Status",
        ...(data.remote ? ["Applicants without declaration"] : []),
      ],
      ...rows.map((r) => [
        r.name,
        r.demand,
        r.suppressed ? "Suppressed" : r.supply,
        r.suppressed ? "Suppressed" : r.gap,
        r.status,
        ...(data.remote ? [r.unmet === null ? "Suppressed" : r.unmet] : []),
      ]),
    ]
      .map((r) => r.map(escape).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = "college-connect-skill-gaps.csv";
    a.click();
    URL.revokeObjectURL(url);
  }
  return (
    <>
      <Heading title="Skill Gaps">
        <Button  variant="secondary" onClick={exportCSV}>
          <Download size={16} />
          Export CSV
        </Button>
        <Button asChild variant="secondary"><Link to="/workshops">
          <CalendarDays size={16} />
          Workshops
        </Link></Button>
      </Heading>
      <div className="skill-gap-overview grid grid-cols-3 gap-4 mb-5 [@media(max-width:850px)]:gap-[12px] [@media(max-width:500px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:500px)]:gap-[10px]!">
        <div>
          <FolderKanban size={21} />
          <strong>
            {new Set(rows.flatMap((r) => r.projects.map((p) => p.id))).size}
          </strong>
          <span>Recruiting projects</span>
        </div>
        <div>
          <Users size={21} />
          <strong>{gaps.length}</strong>
          <span>Reportable demand-pressure signals</span>
        </div>
        <div>
          <Info size={21} />
          <strong>{zero.length}</strong>
          <span>Requested skills with no students listed</span>
        </div>
      </div>
      <div className="gap-method">
        <Info size={18} />
        <div>
          <strong>Project demand vs. self-declared student skills</strong>
          <p>
            Demand counts recruiting projects requesting each skill, once per
            project, including required skills of unfilled roles as well as global
            project tags. Desirable-only role skills are not demand. Supply counts
            students listing that skill, once per
            student. The difference is a planning signal—not an
            unfilled-position count. Post mentions and workshop attendance do
            not count as skill proficiency.
          </p>
          <span>
            {data.remote ? "Campus cohort" : "Local demo cohort"} · Groups
            smaller than 5 and their complements are suppressed · No individual
            student drilldowns
          </span>
        </div>
      </div>
      <div className="rounded-[16px] border border-line bg-white p-[20px] mb-[24px] gap-filters">
        <div className="flex items-center gap-[10px] rounded-[8px] border border-line pl-[14px] text-[#6c7868] flex-1 min-w-0 [@media(max-width:850px)]:basis-full focus-within:outline-2 focus-within:outline-solid focus-within:outline-[var(--ring)] focus-within:outline-offset-2">
          <Search size={18} />
          <Input
            aria-label="Search skill gaps" className="flex-1 border-0 bg-transparent text-[15px] w-full"
            placeholder="Search a skill"
            value={q}
            onChange={(e) => setQ(e.target.value)}
          />
        </div>
        <select
          aria-label="Filter skill gaps"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        >
          {[
            "All requested skills",
            "Demand exceeds supply",
            "No students listed",
          ].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
        <select
          aria-label="Sort skill gaps"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
        >
          {["Largest gap", "Most requested", "Skill A–Z"].map((x) => (
            <option key={x}>{x}</option>
          ))}
        </select>
      </div>
      <div className="results-line flex items-center justify-between mt-[20px] mb-[18px] text-[14px] text-[#5d7053] max-[700px]:gap-[10px]">{result.length} requested skills</div>
      {result.length ? (
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] gap-table">
          <table>
            <thead>
              <tr>
                <th>Skill</th>
                <th>Projects requesting</th>
                <th>Students listing skill</th>
                {data.remote && <th>Applicants without declaration</th>}
                <th>Demand − supply</th>
                <th>Status</th>
                <th>
                  <span className="sr-only">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody>
              {result.map((r) => (
                <tr key={r.key}>
                  <th scope="row">
                    <button onClick={() => setSelectedKey(r.key)}>
                      {r.name}
                      <ArrowUpRight size={13} />
                    </button>
                  </th>
                  <td>
                    <button
                       className="border-b border-dotted border-[#8b9f7a] min-w-[27px] min-h-8 text-sm"
                      aria-label={`${r.demand} projects requesting ${r.name}`}
                      onClick={() => setSelectedKey(r.key)}
                    >
                      {r.demand}
                    </button>
                  </td>
                  <td>
                    <button
                       className="border-b border-dotted border-[#8b9f7a] min-w-[27px] min-h-8 text-sm"
                      aria-label={`${r.supply} students listing ${r.name}`}
                      onClick={() => setSelectedKey(r.key)}
                    >
                      {r.suppressed ? "Suppressed" : r.supply}
                    </button>
                  </td>
                  {data.remote && (
                    <td>{r.unmet === null ? "Suppressed" : r.unmet}</td>
                  )}
                  <td>
                    <strong className={r.gap ? "gap-shortage" : ""}>
                      {gapLabel(r)}
                    </strong>
                  </td>
                  <td>
                    <StatusPill tone={r.gap ? "warn" : "success"}>
                      {r.status}
                    </StatusPill>
                  </td>
                  <td>
                    <Button  variant="secondary" onClick={() => plan(r)}>
                      <CalendarDays size={14} />
                      Plan workshop
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      ) : (
        <Empty title="No matching skill gaps">
          <button
             className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
            onClick={() => {
              setQ("");
              setFilter("All requested skills");
            }}
          >
            Reset filters
          </button>
        </Empty>
      )}
      {selected && (
        <Modal
          title={`${selected.name} — demand & supply`}
          onClose={() => setSelectedKey(null)}
        >
          <div className="gap-detail-summary">
            <div>
              <strong>{selected.demand}</strong>
              <span>Recruiting projects</span>
            </div>
            <div>
              <strong>{selected.suppressed ? "—" : selected.supply}</strong>
              <span>Students listing skill</span>
            </div>
            <StatusPill tone={selected.gap ? "warn" : "success"}>
              {selected.status}
            </StatusPill>
          </div>
          <h3>Projects requesting {selected.name}</h3>
          <div className="gap-source-list">
            {selected.projects.map((p) => (
              <Link
                to={`/projects/${p.id}`}
                onClick={() => setSelectedKey(null)}
                key={p.id}
              >
                <FolderKanban size={17} />
                <div>
                  <strong>{p.title}</strong>
                  <span>
                    {p.owner} · {p.size - p.members} total team seats open
                  </span>
                </div>
                <ArrowUpRight size={15} />
              </Link>
            ))}
          </div>
          <h3>Student representation (aggregate)</h3>
          <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
            {selected.suppressed
              ? "Representation is suppressed to protect small groups and complementary counts."
              : selected.supply === 0
                ? data.remote
                  ? "No student in this campus cohort lists this skill. This does not mean nobody is learning it."
                  : "No student in this mock campus lists this skill. This does not mean nobody is learning it."
                : `${selected.supply} of ${selected.cohort} students list this skill.`}{" "}
            Individual profiles are not exposed by this report.
          </p>
          {data.remote && (
            <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
              Applicants without a self-declaration for the selected role:{" "}
              {selected.unmet === null ? "Suppressed" : selected.unmet}. Missing
              declarations are not proof of missing ability. Applicant counts
              use a separate fixed campus cohort and the same small-cell
              protections.
            </p>
          )}
          <h3>Related workshops</h3>
          {data.workshops
            .filter((w) =>
              (w.skills || "")
                .split(",")
                .some((s) => normalizeSkill(s) === selected.key),
            )
            .map((w) => (
              <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={w.id}>
                <Link to="/workshops" onClick={() => setSelectedKey(null)}>
                  {w.title}
                </Link>
                <span>{w.date}</span>
              </div>
            ))}
          {!data.workshops.some((w) =>
            (w.skills || "")
              .split(",")
              .some((s) => normalizeSkill(s) === selected.key),
          ) && (
            <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">No workshop lists this skill yet.</p>
          )}
          <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
            This is an aggregate planning report, not an individual skill
            assessment or vacancy count.
          </p>
          <div className="flex gap-[10px] justify-end pt-[18px] mt-2 border-t border-line">
            <Button  variant="secondary" onClick={() => setSelectedKey(null)}>
              Close
            </Button>
            <Button  onClick={() => plan(selected)}>
              <CalendarDays size={16} />
              Plan {selected.name} workshop
            </Button>
          </div>
        </Modal>
      )}
    </>
  );
}
