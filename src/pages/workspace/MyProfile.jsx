import React, { useState } from "react";
import { Button } from "../../components/ui/button";
import { Link } from "react-router-dom";
import { Pencil, ExternalLink, Briefcase, Clock, Github } from "lucide-react";
import { ownParticipation } from "../../services/teamParticipation";
import ProfileSuggestions from "../../components/ProfileSuggestions";
import { LinkEditor, LinkList } from "../../components/ProfileLinks";
import GitHubProfileCard from "../../components/GitHubProfileCard";
import ActivityProfile from "../../components/ActivityProfile";
import InfoHint from "../../components/InfoHint";
import { Heading, Avatar, AvailabilityBadge, ErrorText } from "../../components/UI";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { WEEKLY_AVAILABILITY_RANGES } from "../../utils/availability";
import {
  COURSE_SUGGESTIONS,
  ROLE_SUGGESTIONS,
} from "../../utils/options";

// Short ⓘ tooltip per recommendation-affecting field (edit form).
// Anchored by grid column in the map below: left column "start",
// right column "end" — keeps every tooltip on-screen at all widths.
const RECOMMENDATION_HINTS = {
  role: "Matched with open project roles. This is 15% of your recommendation score.",
  skills: "Matched with skills projects need. This is 30% of your recommendation score.",
  interests:
    "Topics you want to explore. With your About, this is 35% of your recommendation score.",
  availability:
    "Matched with a project's weekly hours. This is 5% of your recommendation score.",
};

export default function MyProfile({ data, update, notify }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState(""),
    [saving, setSaving] = useState(false);
  const [links, setLinks] = useState(() => data.profile.links || []);
  // Owner's chosen GitHub showcase repos (names, max 3);
  // null = first 3 most recent by default. Saved with the
  // profile like links; only names, never fetched GitHub data.
  const [githubShowcaseRepos, setGithubShowcaseRepos] = useState(
    () => data.profile.githubShowcaseRepos ?? null,
  );
  const [openToProjects, setOpenToProjects] = useState(
    data.profile.open_to_projects !== false,
  );
  const p = data.profile;
  // Languages detected on the linked public GitHub account,
  // reported by GitHubProfileCard on every successful fetch
  // (including manual refreshes). Only used to mark matching
  // declared-skill chips with a small GitHub logo — never writes.
  const [ghLanguages, setGhLanguages] = useState([]);
  const ghLanguageSet = new Set(
    ghLanguages.map((l) => l.trim().toLowerCase()),
  );
  const YEAR_OPTIONS = ["Year 1", "Year 2", "Year 3", "Year 4"];
  const yearValue = YEAR_OPTIONS.includes(p.year)
    ? p.year
    : `Year ${String(p.year || "").match(/[1-4]/)?.[0] || "1"}`;
  const availabilityOptions = [
    ...(p.availability &&
    !WEEKLY_AVAILABILITY_RANGES.includes(p.availability)
      ? [p.availability]
      : []),
    ...WEEKLY_AVAILABILITY_RANGES,
  ];

  const hasContent =
    p.bio ||
    p.skills.trim() ||
    p.interests ||
    p.role ||
    p.availability ||
    p.portfolio ||
    (p.links?.length > 0);

  return (
    <>
      <Heading title="My Profile">
        <Button variant="secondary" onClick={() => setEditing(!editing)}>
          <Pencil size={16} />
          {editing ? "Cancel" : "Edit profile"}
        </Button>
      </Heading>

      {editing ? (
        <form
          className="panel rounded-[16px] border border-line bg-white p-[32px] mb-[28px] shadow-sm transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] profile-form"
          onSubmit={async (e) => {
            e.preventDefault();
            setSaving(true);
            setError("");
            try {
              await update("profile", {
                ...data.profile,
                ...Object.fromEntries(new FormData(e.currentTarget)),
                links,
                // Empty = no explicit choice = first-3 default.
                githubShowcaseRepos:
                  Array.isArray(githubShowcaseRepos) &&
                  githubShowcaseRepos.length > 0
                    ? githubShowcaseRepos
                    : null,
                open_to_projects: openToProjects,
              });
              setEditing(false);
              notify("Profile saved");
            } catch (error) {
              setError(error.message);
            } finally {
              setSaving(false);
            }
          }}
        >
          <div className="form-grid grid grid-cols-2 gap-4">
            {[
              ["name", "Full name"],
              ["course", "Course"],
              ["year", "Academic year"],
              ["role", "Preferred role"],
              ["skills", "Skills (comma separated)"],
              ["interests", "Interests (comma separated)"],
              ["availability", "Weekly availability"],
              ["portfolio", "Portfolio URL"],
            ].map(([key, label], i) => (
              <label key={key}>
                <span className="inline-flex flex-wrap items-center gap-[6px]">
                  {label}
                  {RECOMMENDATION_HINTS[key] && (
                    <InfoHint
                      align={
                        key === "role"
                          ? "endNarrowCenter"
                          : key === "interests"
                            ? "endAbove"
                            : i % 2 === 0
                              ? "start"
                              : "end"
                      }
                      text={RECOMMENDATION_HINTS[key]}
                    />
                  )}
                </span>
                {key === "year" ? (
                  <select name="year" defaultValue={yearValue} required>
                    {YEAR_OPTIONS.map((y) => (
                      <option key={y}>{y}</option>
                    ))}
                  </select>
                ) : key === "availability" ? (
                  <select
                    name="availability"
                    defaultValue={p.availability || "4–6 hours / week"}
                  >
                    {availabilityOptions.map((a) => (
                      <option key={a}>{a}</option>
                    ))}
                  </select>
                ) : (
                  <Input
                    name={key}
                    defaultValue={p[key]}
                    required={["name", "course", "year", "interests"].includes(key)}
                    type={key === "portfolio" ? "url" : "text"}
                    list={
                      key === "course"
                        ? "course-suggestions"
                        : key === "role"
                          ? "role-suggestions"
                          : undefined
                    }
                    placeholder={
                      key === "skills" ? "e.g. React, Python, CSS" : undefined
                    }
                  />
                )}
              </label>
            ))}
          </div>
          <datalist id="course-suggestions">
            {COURSE_SUGGESTIONS.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          <datalist id="role-suggestions">
            {ROLE_SUGGESTIONS.map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
          <label>
            <span className="flex w-full items-center justify-between gap-[6px]">
              About you
              <InfoHint
                align="endAlways"
                text="Helps find similar projects. With your interests, this is 35% of your recommendation score."
              />
            </span>
            <Textarea name="bio" defaultValue={p.bio} required />
          </label>
          <LinkEditor value={links} onChange={setLinks} />
          {/* Live public preview of the GitHub link above: shows
              exactly what visitors will see, before saving. */}
          <GitHubProfileCard
            links={links}
            variant="embedded"
            title="GitHub preview"
            debounceMs={800}
            hint="Add matching languages in Skills above — GitHub never edits your profile."
            showcaseRepos={githubShowcaseRepos}
            onShowcaseChange={(next) => setGithubShowcaseRepos(next)}
          />
          <label className="checkbox-label !flex-row items-start !gap-[10px] !font-normal leading-[1.6] max-w-[60ch]">
            <input
              className="!w-[16px] h-[16px] flex-shrink-0 mt-[2px] [accent-color:var(--green)]"
              type="checkbox"
              name="open_to_projects"
              checked={openToProjects}
              onChange={(e) => setOpenToProjects(e.target.checked)}
            />
            Available for new projects. Unchecked shows "Not available" on your
            profile and hides you from Find Teammates.
          </label>
          {error && <ErrorText>{error}</ErrorText>}
          <Button disabled={saving}>
            {saving ? "Saving…" : "Save profile"}
          </Button>
        </form>
      ) : (
        <>
          {/* ── Identity hero ──
              The avatar with its green ring is the single memorable element.
              Everything around it is quiet and disciplined. */}
          <div className="profile-identity profile-animate profile-animate-1 rounded-[16px] border border-line bg-white p-[32px] mb-[24px] shadow-sm">
            <div className="flex items-center flex-wrap gap-[20px]">
              <Avatar
                name={p.name
                  .split(" ")
                  .map((x) => x[0])
                  .join("")}
                color="sage"
              />
              <div className="min-w-0">
                <h1>{p.name}</h1>
                {(p.course || p.year) && (
                  <p className="identity-meta">
                    {[p.course, p.year].filter(Boolean).join(" · ")}
                  </p>
                )}
                {p.role && (
                  <p className="identity-meta flex items-center gap-[6px] mt-[4px]">
                    <Briefcase size={14} />
                    {p.role}
                  </p>
                )}
                {p.availability && (
                  <p className="identity-meta flex items-center gap-[6px] mt-[2px]">
                    <Clock size={14} />
                    {p.availability}
                  </p>
                )}
              </div>
              <div className="identity-actions flex items-center gap-[10px]">
                <AvailabilityBadge open={p.open_to_projects !== false} />
              </div>
            </div>
          </div>

          {/* ── Two-column layout ──
              Left: identity content (About, Skills, Interests, outbound).
              Right: activity and participation records.
              Internal dividers separate identity sections so they read as
              distinct blocks, not a stack of text. */}
          <div className="detail-grid grid grid-cols-[minmax(0,1.6fr)_minmax(280px,1fr)] items-start gap-[24px] mb-[24px]">
            {/* LEFT: Identity content */}
            <div className="profile-animate profile-animate-2 flex flex-col gap-[20px]">
              <section className="panel rounded-[16px] border border-line bg-white p-[32px] shadow-sm transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
                {/* About — a lead paragraph, not a form field. */}
                {p.bio && (
                  <>
                    <h2>About</h2>
                    <p className="!text-[16px] !leading-[1.7] !text-[var(--ink)]">{p.bio}</p>
                  </>
                )}
              </section>

              {/* Skills and Interests — grouped together as identity
                  attributes, separated by a divider inside one panel. */}
              {(p.skills.trim() || p.interests) && (
                <section className="panel rounded-[16px] border border-line bg-white p-[32px] shadow-sm transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
                  {p.skills.trim() && (
                    <>
                      <h2>Skills</h2>
                      <div className="profile-skills mt-[8px] flex flex-wrap gap-[8px]">
                        {p.skills.split(",").map((x) => x.trim()).filter(Boolean).map((skill) => (
                          <span
                            key={skill}
                            className="profile-skill inline-flex items-center gap-[6px] rounded-[10px] bg-[var(--green-light)] px-[14px] py-[7px] text-[14px] font-medium text-[var(--green-dark)] border border-[var(--border)] !transition-[transform,box-shadow] !duration-[150ms] !ease-[ease] hover:-translate-y-[1px] hover:shadow-xs"
                          >
                            <span className="h-[5px] w-[5px] rounded-[50%] bg-[var(--green)]" />
                            {skill}
                            {ghLanguageSet.has(skill.trim().toLowerCase()) && (
                              <span
                                title="Seen in this student's public GitHub repositories"
                                role="img"
                                aria-label="From GitHub: seen in public repositories"
                                className="inline-flex"
                              >
                                <Github size={12} aria-hidden />
                              </span>
                            )}
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                  {p.interests && (
                    <>
                      {p.skills.trim() && (
                        <div className="mt-[20px] pt-[20px] border-t border-[var(--border)]">
                          <h2>Interests</h2>
                          <div className="profile-interests mt-[8px] flex flex-wrap gap-[8px]">
                            {p.interests.split(",").map((x) => x.trim()).filter(Boolean).map((interest) => (
                              <span
                                key={interest}
                                className="inline-flex items-center rounded-[10px] bg-[var(--surface-soft)] px-[14px] py-[7px] text-[14px] font-medium text-[var(--muted)] border border-[var(--border)]"
                              >
                                {interest}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}
                      {!p.skills.trim() && (
                        <>
                          <h2>Interests</h2>
                          <div className="profile-interests mt-[8px] flex flex-wrap gap-[8px]">
                            {p.interests.split(",").map((x) => x.trim()).filter(Boolean).map((interest) => (
                              <span
                                key={interest}
                                className="inline-flex items-center rounded-[10px] bg-[var(--surface-soft)] px-[14px] py-[7px] text-[14px] font-medium text-[var(--muted)] border border-[var(--border)]"
                              >
                                {interest}
                              </span>
                            ))}
                          </div>
                        </>
                      )}
                    </>
                  )}
                </section>
              )}

              {/* Portfolio + Links — grouped as outbound actions. */}
              {(p.portfolio || (p.links?.length > 0)) && (
                <section className="panel rounded-[16px] border border-line bg-white p-[32px] shadow-sm transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
                  <h2>Portfolio & Links</h2>
                  <div className="mt-[8px]">
                    {p.portfolio && (
                      <a
                        href={p.portfolio}
                        target="_blank"
                        rel="noreferrer"
                        className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                      >
                        {p.portfolio} <ExternalLink size={15} />
                      </a>
                    )}
                    {p.links?.length > 0 && (
                      <div className="mt-[12px]">
                        <LinkList links={p.links} />
                      </div>
                    )}
                  </div>
                </section>
              )}

              {/* Public GitHub presence, derived from the GitHub
                  link in Portfolio & Links above. Identity/outbound
                  content stays in this left column; the Activity
                  timeline on the right is untouched. */}
              <GitHubProfileCard
                links={p.links}
                showcaseRepos={p.githubShowcaseRepos}
                declaredSkills={p.skills}
                hint="+ Add a language to save it as a Skill — then it counts in matching."
                onLanguages={(languages) =>
                  setGhLanguages(languages.map((l) => l.language))
                }
                onAddSkill={(language) => {
                  const current = p.skills
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (
                    current.some(
                      (s) => s.toLowerCase() === language.toLowerCase(),
                    )
                  )
                    return;
                  update("profile", {
                    ...data.profile,
                    skills: [...current, language].join(", "),
                  });
                  notify(`Added ${language} to your skills`);
                }}
              />

              {/* An empty profile is worse than a prompt. */}
              {!hasContent && (
                <section className="panel rounded-[16px] border border-line bg-white p-[32px] shadow-sm max-[700px]:p-[20px]">
                  <p className="text-muted-foreground text-sm">
                    Your profile is empty. Add a course, your skills and
                    availability so teammates can find you.
                  </p>
                </section>
              )}

            </div>

            {/* RIGHT: Activity and participation */}
            <div className="profile-animate profile-animate-3 flex flex-col gap-[20px]">
              {/* No "Recent work" panel: it listed the same posts as
                  the Activity & Learning timeline at the bottom of
                  this column. Portfolio stays reachable via the
                  My Portfolio tab. */}

              <section className="panel rounded-[16px] border border-line bg-white p-[32px] shadow-sm transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
                <h2>Recorded project participation</h2>
                {!data.teams.some((t) => t.status === "Completed") && (
                  <p className="text-muted-foreground text-sm">
                    No completed team projects yet. Contributions appear here once a
                    project you joined is completed.
                  </p>
                )}
                {data.teams
                  .filter((t) => t.status === "Completed")
                  .map((t) => {
                    const member = ownParticipation(t, data.profile);
                    return (
                      <div
                        className="activity-link block border-t border-line px-0 py-[18px] !transition-[background] !duration-[120ms] !ease-[ease]"
                        key={t.id}
                      >
                        <h3>{t.title}</h3>
                        <p>
                          {member?.role || t.role} ·{" "}
                          {member?.contribution || "Contribution not recorded"}
                        </p>
                        <Link
                          className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                          to="/teams?tab=completed"
                        >
                          View participation record
                        </Link>
                      </div>
                    );
                  })}
              </section>

              {/* Activity & Learning timeline — bottom of the right
                  column (see left column note). */}
              <ActivityProfile
                posts={data.posts}
                own
                declaredSkills={(p.skills || "")
                  .split(",")
                  .map((s) => s.trim())
                  .filter(Boolean)}
              />

              {/* Reviewable profile updates — below Activity &
                  Learning in this (right) column: the suggestions
                  are generated from the activity posts directly
                  above, so the reading order is posts → what they
                  suggest for your profile. On mobile (single
                  stacked column) this also lands at the very end
                  of the page, after everything it refers to. The
                  left column now ends cleanly with the GitHub
                  card above. */}
              <ProfileSuggestions
                data={data}
                update={update}
                notify={notify}
              />
            </div>
          </div>
        </>
      )}
    </>
  );
}
