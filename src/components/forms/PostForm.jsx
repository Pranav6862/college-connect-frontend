import React, { useEffect, useState } from "react";
import { Github } from "lucide-react";
import TopicSuggestions from "../TopicSuggestions";
import { FormHint } from "../UI";
import { Input } from "@/components/ui/input";
import {
  fetchGitHubRepositories,
  githubUsernameFromLinks,
} from "../../services/githubProfile";
/**
 * Create/edit post modal body. Category-driven progressive disclosure:
 * link + media only for showcase-style posts, status only where
 * it applies (see the category lists above the component).
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */


const categories = [
  "Project showcase",
  "Personal experiment",
  "Hackathon / competition",
  "Achievement / certification",
  "Workshop",
  "Learning update",
  "Academic / technical activity",
  "Skill Exchange",
];

// Progressive disclosure for the post form: link/status/media only
// apply to project-style posts; a learning update stays short.
const SHOW_URL_CATEGORIES = [
  "Project showcase",
  "Personal experiment",
  "Hackathon / competition",
  "Achievement / certification",
];
const SHOW_STATUS_CATEGORIES = [
  "Project showcase",
  "Personal experiment",
  "Hackathon / competition",
];
export default function PostForm({item, field, text, data, category, setCategory}) {
  // Assisted import, never automatic posting: when creating a NEW
  // post and the student has linked GitHub on their profile, offer
  // their recent public repositories. Choosing one prefills this
  // form (title/description/primary skill/repository link) and
  // switches to a showcase category; the student reviews, edits,
  // and publishes — different repositories become different posts
  // only by their choice. Editing an existing post shows no import.
  const githubUsername = !item
    ? githubUsernameFromLinks(data.profile?.links)
    : null;
  const [ghRepos, setGhRepos] = useState([]);
  const [ghState, setGhState] = useState("idle");
  const [ghKind, setGhKind] = useState(null);
  const [ghQuery, setGhQuery] = useState("");
  const [ghMode, setGhMode] = useState("all");
  const [ghIncludeForks, setGhIncludeForks] = useState(false);
  const [ghSelected, setGhSelected] = useState(null);

  useEffect(() => {
    if (!githubUsername) return undefined;
    const controller = new AbortController();
    setGhState("loading");
    // Fetch forks too; the picker excludes them by default and
    // the toggle is then instant (service caches the full list).
    fetchGitHubRepositories(githubUsername, {
      signal: controller.signal,
      includeForks: true,
    })
      .then((repos) => {
        setGhRepos(repos);
        setGhState("ok");
      })
      .catch((error) => {
        if (error?.name === "AbortError") return;
        setGhKind(error?.kind || "error");
        setGhState("error");
      });
    return () => controller.abort();
  }, [githubUsername]);

  const formatRepoDate = (value) => {
    const date = new Date(value);
    return Number.isNaN(date.getTime())
      ? null
      : date.toLocaleDateString("en", {
          year: "numeric",
          month: "short",
          day: "numeric",
        });
  };

  const visibleRepos = ghRepos.filter((repo) => {
    if (!ghIncludeForks && repo.fork) return false;
    if (ghMode === "recent") {
      const t = repo.updatedAt ? new Date(repo.updatedAt).getTime() : NaN;
      if (Number.isNaN(t) || Date.now() - t > 90 * 24 * 60 * 60 * 1000)
        return false;
    }
    const q = ghQuery.trim().toLowerCase();
    return (
      !q ||
      repo.name.toLowerCase().includes(q) ||
      (repo.description || "").toLowerCase().includes(q)
    );
  });

  const importRepo = (repo, event) => {
    if (!repo) return;
    setGhSelected(repo.name);
    setCategory("Project showcase");
    const form = event.currentTarget.closest("form");
    const setVal = (name, value) => {
      const el = form?.querySelector(`[name="${name}"]`);
      if (el && value) el.value = value;
    };
    setVal("title", repo.name);
    setVal("description", repo.description || repo.name);
    if (repo.language) setVal("skills", repo.language);
    // The URL field only renders for showcase categories; fill it
    // once the category switch has re-rendered the form.
    requestAnimationFrame(() => setVal("url", repo.url));
  };

  return (
    <>
        <>
          <p className="text-sm bg-[#f1f5eb] p-[12px] px-[15px] rounded-[6px] text-[#5d7350] mb-5">
            Share personal work or learning. This post will appear in
            Student Posts and your Activity & Learning profile.
          </p>
          {githubUsername && (
            <div role="group" aria-label="Import from GitHub">
              <span className="inline-flex items-center gap-[6px] font-medium">
                <Github size={15} /> Import from GitHub (optional)
              </span>
              <div className="flex flex-wrap items-center gap-[8px] mt-[8px]">
                <Input
                  aria-label="Search repositories by name"
                  placeholder="Search by repository name"
                  value={ghQuery}
                  onChange={(e) => setGhQuery(e.target.value)}
                  className="flex-1 min-w-[180px] h-[42px]"
                />
                <select
                  aria-label="Repository filter"
                  value={ghMode}
                  onChange={(e) => setGhMode(e.target.value)}
                >
                  <option value="all">All repositories</option>
                  <option value="recent">Recently updated</option>
                </select>
                <label className="checkbox-label !flex-row items-center !gap-[8px] !font-normal">
                  <input
                    type="checkbox"
                    checked={ghIncludeForks}
                    onChange={(e) => setGhIncludeForks(e.target.checked)}
                    className="!w-[16px] h-[16px] !min-h-[16px] flex-shrink-0 [accent-color:var(--green)]"
                  />
                  Include forks
                </label>
              </div>
              {ghState === "loading" && (
                <FormHint>Loading your public repositories…</FormHint>
              )}
              {ghState === "error" && (
                <FormHint>
                  {ghKind === "rate_limited"
                    ? "GitHub's public API rate limit has been reached. You can still fill this form in manually."
                    : ghKind === "not_found"
                      ? "That GitHub user was not found. Check the GitHub link on your profile, or fill this form in manually."
                      : "Could not load GitHub repositories. You can still fill this form in manually."}
                </FormHint>
              )}
              {ghState === "ok" &&
                (visibleRepos.length ? (
                  <ul className="list-none p-0 m-[10px_0_0] flex flex-col gap-[6px] max-h-[224px] overflow-y-auto pr-[2px]">
                    {visibleRepos.map((repo) => (
                      <li key={repo.name}>
                        <button
                          type="button"
                          aria-pressed={ghSelected === repo.name}
                          onClick={(e) => importRepo(repo, e)}
                          className={`w-full text-left rounded-[10px] border px-[12px] py-[10px] cursor-pointer transition-[border-color,background] duration-150 ${
                            ghSelected === repo.name
                              ? "border-[var(--green)] bg-[var(--green-light)]"
                              : "border-line bg-white hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <span className="font-semibold text-[var(--green-dark)]">
                            {repo.name}
                          </span>
                          {repo.fork && (
                            <span className="text-muted-foreground text-[13px]">
                              {" "}
                              (fork)
                            </span>
                          )}
                          {repo.language && (
                            <span className="text-[13px]"> · {repo.language}</span>
                          )}
                          {formatRepoDate(repo.updatedAt) && (
                            <span className="text-muted-foreground text-[13px]">
                              {" "}
                              · Updated {formatRepoDate(repo.updatedAt)}
                            </span>
                          )}
                          {repo.description && (
                            <span className="block text-muted-foreground text-[13px] leading-[1.5] mt-[3px] line-clamp-2">
                              {repo.description}
                            </span>
                          )}
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <FormHint>
                    No repositories match — try a different search or
                    filter.
                  </FormHint>
                ))}
              <FormHint>
                Selecting a repository prefills the title, description,
                primary skill and repository link from @{githubUsername}.
                Review and edit everything before posting — nothing is
                posted automatically.
                {ghSelected ? ` Selected: ${ghSelected}.` : ""}
              </FormHint>
            </div>
          )}
          {field("title", "Title", { required: true, maxLength: 120 })}
          <label>
            Type of post
            <select
              name="category"
              aria-label="Type of post"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
            >
              {categories.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {text("description", "Description")}
          {data.remote && (
            <label>
              Visibility
              <select
                name="visibility"
                aria-label="Visibility"
                defaultValue={item?.visibility || "campus"}
              >
                <option value="campus">Campus</option>
                <option value="private">Only me</option>
              </select>
            </label>
          )}
          {field("skills", "Skills & technologies (comma separated)", {
            required: true,
            placeholder: "e.g. React, Python, CSS",
          })}
          <label className="checkbox-label !flex-row items-start !font-normal leading-[1.6]">
            <input
              className="!w-[16px] h-[16px] flex-shrink-0 mt-[2px] [accent-color:var(--green)]"
              name="recommendationUse"
              type="checkbox"
              defaultChecked={item?.recommendationUse !== false}
            />
            Use my skills from this post for teammate and project suggestions
          </label>
          {data.remote && <TopicSuggestions source="description" />}
          {SHOW_URL_CATEGORIES.includes(category) &&
            field("url", "GitHub repository or live demo URL", {
              type: "url",
            })}
          <div className="form-grid grid grid-cols-2 gap-4 [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:gap-[0px]">
            {field("date", "Date", {
              type: "date",
              required: true,
              defaultValue:
                item?.date || new Date().toISOString().slice(0, 10),
            })}
            {SHOW_STATUS_CATEGORIES.includes(category) && (
              <label>
                Status
                <select
                  name="status"
                  defaultValue={item?.status || "In progress"}
                >
                  <option>In progress</option>
                  <option>Completed</option>
                </select>
              </label>
            )}
          </div>
          {SHOW_URL_CATEGORIES.includes(category) && (
            <>
              <label>
                Supporting media & files
                <Input
                  name="media"
                  type="file"
                  multiple
                  accept="image/png,image/jpeg,image/webp,video/mp4,.pdf,.txt"
                />
              </label>
              {data.remote && (
                <FormHint>
                  PDF, PNG, JPEG, WebP, MP4 or UTF-8 text. Up to 10 MB per file; access follows post visibility.
                </FormHint>
              )}
            </>
          )}
        </>
    </>
  );
}
