/**
 * GitHubProfileCard.jsx — a profile's public GitHub presence.
 *
 * Shown on profile views when the student has added a GitHub link
 * (Links editor, label "GitHub"): avatar, bio, public activity facts,
 * languages across recent repositories, and the recent repositories
 * themselves — fetched live from the public GitHub REST API by
 * services/githubProfile.js. Nothing is stored and no token is used.
 *
 * Placement is deliberate: the identity/outbound side of the profile
 * (own profile: under "Portfolio & Links"; another student's: inside
 * the identity panel under Links; edit form: as a live preview under
 * the Links editor) — never in the Activity/posts column, and never
 * written into profile skills or recommendation scoring. Languages
 * here are public evidence a visitor can read; adding them to Skills
 * stays the student's own edit.
 *
 * Props
 *   username       explicit GitHub username (wins over links)
 *   links          profile links to derive the username from
 *   variant        "panel" (own profile) | "embedded" (inside a panel/form)
 *   title          heading text ("GitHub", or "GitHub preview" while editing)
 *   hint           extra sentence for the footnote (edit-form guidance)
 *   debounceMs     delay before fetching (edit preview: while typing)
 *   declaredSkills own profile only: skills already declared, so
 *                  languages among them show a ✓ instead of "+ Add"
 *   onAddSkill     own profile only: confirmed-add handler — clicking
 *                  "+ Add" on a language appends it to the student's
 *                  declared Skills (user-confirmed, never automatic,
 *                  and the only way GitHub data reaches matching).
 *                  Omit on profiles viewed by others (read-only).
 *   showcaseRepos  repo names (max 3) the owner chose to show on
 *                  their profile; null/undefined = default first 3
 *                  most recent. Only these names are stored (with
 *                  the profile) — fetched GitHub data itself is not.
 *   onShowcaseChange  edit-preview only: checkbox handler in the
 *                  repository list (choose up to 3, replacing the
 *                  defaults). Omit everywhere else (read-only).
 *                  The card then always shows at most 3 repos —
 *                  no expander, no adding beyond the chosen 3.
 */
import React, { useEffect, useRef, useState } from "react";
import { Github, Star, ExternalLink, Plus, Check, RefreshCw } from "lucide-react";
import {
  fetchGitHubProfile,
  fetchGitHubRepoLanguages,
  refreshGitHubProfile,
  githubUsernameFromLinks,
} from "../services/githubProfile";
import InfoHint from "./InfoHint";

function errorMessage(username, kind) {
  switch (kind) {
    case "not_found":
      return `GitHub user "${username}" was not found. Check the username in the GitHub link.`;
    case "rate_limited":
      return "GitHub's public API rate limit (60 requests/hour without sign-in) has been reached. Please try again later.";
    case "unreachable":
      return "Could not reach GitHub. Check your connection and try again.";
    default:
      return "GitHub returned an unexpected response.";
  }
}

function formatFetchedAt(ts) {
  const date = new Date(ts);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleString("en", {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit",
      });
}

const LINK_CLASS =
  "text-link inline-flex items-center gap-[6px] p-0 text-brand text-[14px] font-semibold shrink-0";

// At most this many repositories ever show on the card.
const GITHUB_SHOWCASE_LIMIT = 3;

export default function GitHubProfileCard({
  username: usernameProp,
  links,
  variant = "panel",
  title = "GitHub",
  hint = "",
  debounceMs = 0,
  declaredSkills = [],
  onAddSkill = null,
  onLanguages = null,
  showcaseRepos = null,
  onShowcaseChange = null,
}) {
  const username = usernameProp || githubUsernameFromLinks(links);
  const [state, setState] = useState({ status: "idle", data: null, kind: null });
  const [added, setAdded] = useState(() => new Set());
  const declared = new Set(
    (Array.isArray(declaredSkills)
      ? declaredSkills
      : String(declaredSkills || "").split(",")
    )
      .map((s) => String(s).trim().toLowerCase())
      .filter(Boolean),
  );
  const [refreshing, setRefreshing] = useState(false);
  const [refreshError, setRefreshError] = useState(false);
  // Languages beyond the first six stay behind a "+N more" chip so
  // a long language list never stretches/crowds the card; expanding
  // reveals the rest (including their + Add actions on own profile).
  const [showAllLanguages, setShowAllLanguages] = useState(false);
  // Chooser search (edit preview only): filters the full fetched
  // repo list (up to 100) by name so older repos are reachable
  // without dumping every row into the form.
  const [repoSearch, setRepoSearch] = useState("");
  const enrichingRef = useRef(new Set());
  // Latest onLanguages callback without retriggering the fetch
  // effect when the parent passes a new inline function.
  const onLanguagesRef = useRef(onLanguages);
  useEffect(() => {
    onLanguagesRef.current = onLanguages;
  }, [onLanguages]);

  useEffect(() => {
    setAdded(new Set());
    setShowAllLanguages(false);
    setRepoSearch("");
    if (!username) {
      setState({ status: "idle", data: null, kind: null });
      return undefined;
    }
    const controller = new AbortController();
    const timer = setTimeout(() => {
      setState({ status: "loading", data: null, kind: null });
      fetchGitHubProfile(username, { signal: controller.signal })
        .then((data) => {
          setState({ status: "ok", data, kind: null });
          onLanguagesRef.current?.(data.languages);
        })
        .catch((error) => {
          if (error?.name === "AbortError") return;
          onLanguagesRef.current?.([]);
          setState({
            status: "error",
            data: null,
            kind: error?.kind || "error",
          });
        });
    }, debounceMs);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [username, debounceMs]);

  // Manual refresh: bypasses the 5-minute cache and refetches.
  // Display data only — declared skills (typed or +Added), posts,
  // and experience records are never touched by a refresh.
  const handleRefresh = async () => {
    if (!username || refreshing) return;
    setRefreshing(true);
    setRefreshError(false);
    try {
      const data = await refreshGitHubProfile(username);
      setState({ status: "ok", data, kind: null });
      onLanguagesRef.current?.(data.languages);
    } catch (error) {
      if (error?.name !== "AbortError") {
        // Keep showing the previously fetched snapshot (and its
        // language marks) — a failed refresh never blanks the card.
        if (state.status !== "ok") onLanguagesRef.current?.([]);
        setRefreshError(true);
      }
    } finally {
      setRefreshing(false);
    }
  };

  const { status, data, kind } = state;
  const profile = data?.profile;

  // Which repositories show: exactly the owner's chosen few
  // (max GITHUB_SHOWCASE_LIMIT), or the first 3 most recent when
  // nothing was chosen. "Nothing chosen" covers both null and a
  // legacy empty array, so the showcase is never blank while
  // repositories exist — and the chooser's last checked box is
  // locked, so a new empty state cannot be created either. In
  // chooser mode (edit preview) the full fetched list (up to
  // 100, most recent first) is listed with a checkbox behind a
  // search box + scrollable region, so older repos can replace
  // a default too; the heading pill always states the count.
  const allRepos = data?.allRepos || data?.repos || [];
  const isChooser = Boolean(onShowcaseChange);
  // Prune saved choices to repos that exist on THIS account: a
  // stale set (e.g. the GitHub link was changed to a different
  // username after choosing) must fall back to the defaults —
  // otherwise the chooser pill claims "3 of 3 selected" with no
  // box checked and no way to check one (deadlock).
  const validShowcase = (
    Array.isArray(showcaseRepos) ? showcaseRepos : []
  ).filter((name) => allRepos.some((r) => r.name === name));
  const effectiveShowcase =
    validShowcase.length > 0
      ? validShowcase
      : allRepos.slice(0, GITHUB_SHOWCASE_LIMIT).map((r) => r.name);
  const chosenRepos = allRepos.filter((r) =>
    effectiveShowcase.includes(r.name),
  );
  const displayedRepos = isChooser
    ? allRepos
    : chosenRepos.length > 0
      ? chosenRepos
      : // Stale choice (username changed / chosen repo left the
        // recent list): fall back to the first 3, never blank.
        allRepos.slice(0, GITHUB_SHOWCASE_LIMIT);
  const toggleShowcaseRepo = (repo) => {
    if (!isChooser) return;
    const next = new Set(effectiveShowcase);
    if (next.has(repo.name)) next.delete(repo.name);
    else {
      if (next.size >= GITHUB_SHOWCASE_LIMIT) return;
      next.add(repo.name);
    }
    onShowcaseChange(
      allRepos.filter((r) => next.has(r.name)).map((r) => r.name),
    );
  };

  // Is any fetched language still addable by the owner? The
  // footnote "+ Add a language…" guidance only shows while it is
  // true — once every language is a declared Skill, the hint is
  // stale (user screenshot). Views without onAddSkill (edit
  // preview, read-only) keep their hint unconditionally.
  const hasAddableLanguage =
    Boolean(onAddSkill) &&
    (data?.languages || []).some(
      (l) =>
        !declared.has(l.language.trim().toLowerCase()) &&
        !added.has(l.language),
    );

  // Chooser candidates after search (name substring, recent first).
  const repoSearchLower = repoSearch.trim().toLowerCase();
  const filteredCandidates = repoSearchLower
    ? allRepos.filter((r) => r.name.toLowerCase().includes(repoSearchLower))
    : allRepos;

  // On-demand enrichment: repos beyond the pre-enriched top-3
  // fetch their full language list the moment they are shown
  // (profile view) or ticked (chooser), then patch into place.
  // Unpicked older repos cost no API calls. The login guard
  // prevents a slow response for a previous username from
  // patching the current snapshot.
  const wantedNamesKey = (
    isChooser ? effectiveShowcase : displayedRepos.map((r) => r.name)
  ).join("\u0000");
  useEffect(() => {
    if (!username || status !== "ok" || !data) return;
    const wanted = new Set(wantedNamesKey.split("\u0000").filter(Boolean));
    const targets = allRepos.filter(
      (r) =>
        wanted.has(r.name) &&
        !r.languages &&
        !enrichingRef.current.has(`${username.toLowerCase()}/${r.name.toLowerCase()}`),
    );
    if (!targets.length) return;
    targets.forEach((r) =>
      enrichingRef.current.add(`${username.toLowerCase()}/${r.name.toLowerCase()}`),
    );
    Promise.all(
      targets.map(async (repo) => {
        try {
          const languages = await fetchGitHubRepoLanguages(
            username,
            repo.name,
            { primaryLanguage: repo.language },
          );
          return { name: repo.name, languages };
        } catch {
          return null;
        }
      }),
    ).then((results) => {
      const byName = new Map(
        results.filter(Boolean).map((p) => [p.name, p.languages]),
      );
      if (!byName.size) return;
      setState((prev) => {
        if (
          prev.status !== "ok" ||
          !prev.data ||
          prev.data.profile?.login?.toLowerCase() !== username.toLowerCase()
        ) {
          return prev;
        }
        const patchList = (list) =>
          list?.map((r) =>
            byName.has(r.name) ? { ...r, languages: byName.get(r.name) } : r,
          );
        return {
          ...prev,
          data: {
            ...prev.data,
            repos: patchList(prev.data.repos),
            allRepos: patchList(prev.data.allRepos),
          },
        };
      });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, status, wantedNamesKey]);

  if (!username) return null;

  const wrapper =
    variant === "embedded"
      ? "mt-[20px] pt-[20px] border-t border-[var(--border)]"
      : "panel rounded-[16px] border border-line bg-white p-[32px] shadow-sm max-[700px]:p-[20px]";

  return (
    <section className={wrapper} aria-label={title}>
      <div className="flex items-center justify-between flex-wrap gap-x-[16px] gap-y-[8px]">
        <div className="flex items-center gap-[10px] flex-wrap">
          <h2 className="m-0 flex items-center gap-[8px] leading-none">
            <Github size={18} /> {title}
          </h2>
          {/* Trust signal, stated precisely: this data was retrieved
              live from that public account just now — it is not typed
              in by the student. It does NOT verify identity (anyone
              can link any public username); a "verified" badge would
              require GitHub OAuth sign-in, a backend-phase feature. */}
          {status === "ok" && (
            <span className="inline-flex items-center gap-[5px] rounded-full bg-[var(--green-light)] border border-[var(--border)] text-[var(--green-dark)] px-[10px] py-[3px] text-[12px] font-semibold">
              <Github size={12} /> Live from GitHub
            </span>
          )}
        </div>
        <div className="flex items-center gap-[14px] flex-wrap">
          {/* Refresh is an owner action (own panel + edit
              preview). On a visitor's read-only embedded view it
              only burns the visitor's API quota — the snapshot
              was just fetched for the page load anyway. */}
          {(variant !== "embedded" || isChooser) && (
            <button
              type="button"
              onClick={handleRefresh}
              disabled={refreshing || status === "loading"}
              aria-label="Refresh GitHub data"
              className="text-link inline-flex items-center gap-[6px] p-0 text-brand text-[13px] font-semibold disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw size={13} />{" "}
              {refreshing ? "Refreshing…" : "Refresh"}
            </button>
          )}
          {profile && (
            <a
              className="text-link inline-flex items-center gap-[6px] p-0 text-brand text-[13px] font-semibold shrink-0"
              href={profile.url}
              target="_blank"
              rel="noreferrer noopener"
            >
              View GitHub profile <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
      {refreshError && (
        <p className="text-muted-foreground text-[13px] mt-[6px] mb-0">
          Refresh failed — showing the previously fetched data.
        </p>
      )}

      {status === "loading" && (
        <p role="status" className="text-muted-foreground text-sm mt-[10px]">
          Loading public GitHub profile…
        </p>
      )}

      {status === "error" && (
        <>
          <p className="text-muted-foreground text-sm mt-[10px]">
            {errorMessage(username, kind)}
          </p>
          <p className="mt-[8px]">
            <a
              className={LINK_CLASS}
              href={`https://github.com/${username}`}
              target="_blank"
              rel="noreferrer noopener"
            >
              github.com/{username} <ExternalLink size={14} />
            </a>
          </p>
        </>
      )}

      {status === "ok" && profile && (
        <>
          <div className="flex items-center gap-[16px] mt-[14px]">
            {profile.avatarUrl && (
              <span className="relative shrink-0">
                <img
                  src={profile.avatarUrl}
                  alt={`${profile.name} on GitHub`}
                  width="56"
                  height="56"
                  loading="lazy"
                  className="w-[56px] h-[56px] rounded-[50%] border border-line object-cover"
                />
                {/* Small GitHub logo badge: marks this identity block
                    as imported live from GitHub, automatically, so
                    viewers get the assurance at a glance. */}
                <span
                  title="Imported live from GitHub"
                  className="absolute -bottom-[2px] -right-[2px] w-[20px] h-[20px] rounded-[50%] bg-[#1f2328] text-white border border-white flex items-center justify-center shadow-xs"
                >
                  <Github size={11} aria-hidden />
                  <span className="sr-only">Imported live from GitHub</span>
                </span>
              </span>
            )}
            <div className="min-w-0">
              <p className="!text-[16px] font-semibold !text-[var(--ink)] m-0">
                {profile.name}{" "}
                <span className="font-normal text-muted-foreground">
                  @{profile.login}
                </span>
              </p>
              {profile.bio && <p className="mt-[2px] mb-0">{profile.bio}</p>}
              <p className="mt-[4px] mb-0 text-[13px]">
                {profile.publicRepos} public{" "}
                {profile.publicRepos === 1 ? "repository" : "repositories"}{" "}
                · {profile.followers} followers · {profile.following} following
              </p>
            </div>
          </div>

          {data.languages.length > 0 && (
            <div className="mt-[18px]">
              <h3 className="flex items-center gap-[8px] text-[14px] font-semibold !text-[var(--ink)] m-0">
                Languages in recent repositories
                {/* Definition lives here (contextual ⓘ) instead of
                    as a footnote line — keeps the footnote to one
                    compact metadata line. Scope is deliberately
                    broader than the showcased 3 (see service). */}
                <InfoHint
                  align="end"
                  text="Main programming language of each recent repository — across all recent repos, not just the 3 shown. Each repo row lists every language in that repo."
                />
              </h3>
              <div className="flex flex-wrap gap-[8px] mt-[8px]">
                {(showAllLanguages
                  ? data.languages
                  : data.languages.slice(0, 6)
                ).map(({ language, count }) => {
                  const isDeclared =
                    declared.has(language.trim().toLowerCase()) ||
                    added.has(language);
                  const canAdd = Boolean(onAddSkill) && !isDeclared;
                  return (
                    <span
                      key={language}
                      className="inline-flex max-w-full items-center gap-[5px] rounded-[10px] bg-[var(--surface-soft)] px-[12px] py-[6px] text-[13px] font-medium text-[var(--muted)] border border-[var(--border)]"
                    >
                      {isDeclared && (
                        <Check size={12} className="shrink-0 text-[var(--green)]" />
                      )}
                      <span className="min-w-0 truncate">
                        {language} · {count}{" "}
                        {count === 1 ? "repo" : "repos"}
                      </span>
                      {canAdd && (
                        <button
                          type="button"
                          aria-label={`Add ${language} to my skills`}
                          className="inline-flex shrink-0 items-center gap-[2px] ml-[4px] p-0 border-0 bg-transparent text-brand font-semibold cursor-pointer text-[12.5px]"
                          onClick={() => {
                            onAddSkill(language);
                            setAdded((prev) => new Set(prev).add(language));
                          }}
                        >
                          <Plus size={12} /> Add
                        </button>
                      )}
                    </span>
                  );
                })}
                {data.languages.length > 6 && (
                  <button
                    type="button"
                    aria-expanded={showAllLanguages}
                    onClick={() => setShowAllLanguages((v) => !v)}
                    className="inline-flex items-center rounded-[10px] bg-[var(--surface-soft)] px-[12px] py-[6px] text-[13px] font-medium text-[var(--muted)] border border-[var(--border)] cursor-pointer hover:text-brand"
                  >
                    {showAllLanguages
                      ? "Show less"
                      : `+${data.languages.length - 6} more`}
                  </button>
                )}
              </div>
            </div>
          )}

          <div className="mt-[18px]">
            <div className="flex items-center justify-between gap-[12px]">
              {/* Heading deliberately drops "Recent": the rows are
                  the owner's chosen repositories (max 3), which may
                  be older repos picked via search — not necessarily
                  the most recent ones. */}
              <h3 className="text-[14px] font-semibold !text-[var(--ink)] m-0">
                Public repositories
              </h3>
              {isChooser && allRepos.length > 0 && (
                <span className="shrink-0 whitespace-nowrap rounded-full border border-[var(--border)] bg-[var(--surface-soft)] px-[10px] py-[3px] text-[12px] font-semibold text-[var(--muted)]">
                  {effectiveShowcase.length} of {GITHUB_SHOWCASE_LIMIT}{" "}
                  selected
                </span>
              )}
            </div>
            {data.reposError ? (
              <p className="text-muted-foreground text-sm mt-[6px]">
                Repository details could not be loaded right now.
              </p>
            ) : displayedRepos.length ? (
              <>
              {isChooser && (
                <>
                <p className="text-muted-foreground text-[12.5px] mt-[6px] mb-0">
                  {effectiveShowcase.length >= GITHUB_SHOWCASE_LIMIT
                    ? "3 selected — deselect one to choose a different repository."
                    : effectiveShowcase.length === 1 && allRepos.length > 1
                      ? "1 selected — choose another repository first to replace this one."
                      : "Choose up to 3 repositories to show on your profile."}
                </p>
                <input
                  type="search"
                  value={repoSearch}
                  onChange={(e) => setRepoSearch(e.target.value)}
                  placeholder="Search your repositories"
                  aria-label="Search repositories by name"
                  className="mt-[10px] w-full"
                />
                </>
              )}
              <div
                className={
                  isChooser
                    ? "mt-[8px] max-h-[320px] overflow-y-auto pr-[6px] [scrollbar-width:thin]"
                    : undefined
                }
              >
              <ul className="list-none p-0 m-[4px_0_0]">
                {/* One clean row per repo: name + ALL its fetched
                    languages beside it (top 3 by bytes, then +N;
                    full list in the title), on the left; ☆ stars
                    on the right. Nothing else — clicking through
                    shows everything on GitHub. At most 3 repos
                    ever show (chosen, or first 3 by default);
                    in edit preview every fetched repo gets a
                    checkbox so the choice can replace a default.
                    (The Create Post picker keeps richer details,
                    where choosing a repo to import needs them.) */}
                {(isChooser ? filteredCandidates : displayedRepos).map((repo) => {
                  const checked = effectiveShowcase.includes(repo.name);
                  const repoLanguages =
                    repo.languages?.length > 0
                      ? repo.languages
                      : repo.language
                        ? [{ language: repo.language, bytes: 0 }]
                        : [];
                  const shownLanguages = repoLanguages
                    .slice(0, 3)
                    .map((l) => l.language)
                    .join(" · ");
                  const extraLanguages = repoLanguages.length - 3;
                  // Narrow screens show 2 languages (+N accordingly)
                  // so the repo name itself never has to truncate
                  // just to fit a third language beside it.
                  const shownLanguagesNarrow = repoLanguages
                    .slice(0, 2)
                    .map((l) => l.language)
                    .join(" · ");
                  const extraLanguagesNarrow = repoLanguages.length - 2;
                  // Lock both ends: no 4th row at 3 selected, and
                  // the final selected repo cannot be deselected
                  // (the showcase is never empty while repos exist).
                  const disabled =
                    isChooser &&
                    ((!checked &&
                      effectiveShowcase.length >= GITHUB_SHOWCASE_LIMIT) ||
                      (checked && effectiveShowcase.length <= 1));
                  return (
                  <li
                    key={repo.name}
                    className="flex items-center gap-[10px] border-t border-[var(--border)] py-[10px] first:border-t-0"
                  >
                    {isChooser && (
                      <span className="inline-flex shrink-0 items-center">
                        <input
                          type="checkbox"
                          checked={checked}
                          disabled={disabled}
                          aria-label={`Show ${repo.name} on my profile`}
                          onChange={() => toggleShowcaseRepo(repo)}
                          className="!w-[16px] !min-h-[16px] h-[16px] shrink-0 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40 [accent-color:var(--green)]"
                        />
                      </span>
                    )}
                    <a
                      className={`inline-flex min-w-0 flex-1 items-center justify-between gap-[16px] p-0 text-[14px] ${
                        isChooser && !checked
                          ? "text-[var(--ink)] font-medium hover:underline"
                          : "text-link text-brand font-semibold"
                      }`}
                      href={repo.url}
                      target="_blank"
                      rel="noreferrer noopener"
                    >
                      <span className="inline-flex min-w-0 items-center gap-[8px]">
                        <span title={repo.name} className="truncate">{repo.name}</span>
                        <ExternalLink size={13} className="shrink-0" />
                        {shownLanguages && (
                          <span
                            title={repoLanguages.map((l) => l.language).join(", ")}
                            className="min-w-0 truncate whitespace-nowrap text-[12.5px] font-normal text-muted-foreground [flex-shrink:2]"
                          >
                            <span className="hidden min-[480px]:inline">
                              {shownLanguages}
                              {extraLanguages > 0 ? ` +${extraLanguages}` : ""}
                            </span>
                            <span className="min-[480px]:hidden">
                              {shownLanguagesNarrow}
                              {extraLanguagesNarrow > 0
                                ? ` +${extraLanguagesNarrow}`
                                : ""}
                            </span>
                          </span>
                        )}
                      </span>
                      <span className="inline-flex shrink-0 items-center gap-[5px] text-[13px] font-normal text-muted-foreground">
                        <Star size={13} />
                        {repo.stars}
                      </span>
                    </a>
                  </li>
                  );
                })}
              </ul>
              {isChooser && filteredCandidates.length === 0 && (
                <p className="text-muted-foreground text-sm py-[10px] m-0">
                  No repositories match “{repoSearch.trim()}”.
                </p>
              )}
              </div>
              </>
            ) : (
              <p className="text-muted-foreground text-sm mt-[6px]">
                No public repositories yet.
              </p>
            )}
          </div>

          {/* Compact footnote: ONE metadata line (privacy ·
              freshness, no seconds) plus the guidance hint only
              where it applies. The "Live from GitHub" trust mark
              lives in the header chip above — repeating it here
              only crowded the card (user feedback). The Languages
              definition/scope lives in the ⓘ next to its heading
              above, so this block never reads as a
              paragraph/disclaimer. */}
          <div className="mt-[14px] text-[12.5px] leading-[1.55] text-muted-foreground space-y-[3px]">
            {/* Unbreakable segments with trailing "·" separators:
                a wrap can only fall BETWEEN segments, so no line
                ever starts with "·" and the fetched date/time
                never splits off into a widow fragment. */}
            <p className="m-0">
              <Github
                size={13}
                aria-hidden
                className="mr-[6px] inline align-[-2px]"
              />
              <span className="whitespace-nowrap">
                Public data only — nothing stored here
                {data.fetchedAt ? " ·" : "."}
              </span>
              {data.fetchedAt && (
                <>
                  {" "}
                  <span className="whitespace-nowrap">
                    Last fetched {formatFetchedAt(data.fetchedAt)}.
                  </span>
                </>
              )}
            </p>
            {hint && (!onAddSkill || hasAddableLanguage) && (
              <p className="m-0">{hint}</p>
            )}
          </div>
        </>
      )}
    </section>
  );
}
