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

  useEffect(() => {
    if (!githubUsername) return undefined;
    const controller = new AbortController();
    setGhState("loading");
    fetchGitHubRepositories(githubUsername, { signal: controller.signal })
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

  const importRepo = (event) => {
    const repo = ghRepos.find((r) => r.name === event.target.value);
    if (!repo) return;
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
            <label>
              <span className="inline-flex items-center gap-[6px]">
                <Github size={15} /> Import from GitHub (optional)
              </span>
              <select
                aria-label="Import a GitHub repository"
                defaultValue=""
                disabled={ghState === "loading"}
                onChange={importRepo}
              >
                <option value="" disabled>
                  {ghState === "loading"
                    ? "Loading your public repositories…"
                    : "Choose a public repository to prefill this post"}
                </option>
                {ghRepos.map((repo) => (
                  <option key={repo.name} value={repo.name}>
                    {repo.name}
                    {repo.language ? ` — ${repo.language}` : ""}
                  </option>
                ))}
              </select>
              <FormHint>
                Prefills the title, description, primary skill and
                repository link from @{githubUsername}. Review and edit
                everything before posting — nothing is posted
                automatically.
              </FormHint>
              {ghState === "error" && (
                <FormHint>
                  {ghKind === "rate_limited"
                    ? "GitHub's public API rate limit has been reached. You can still fill this form in manually."
                    : ghKind === "not_found"
                      ? "That GitHub user was not found. Check the GitHub link on your profile, or fill this form in manually."
                      : "Could not load GitHub repositories. You can still fill this form in manually."}
                </FormHint>
              )}
            </label>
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
