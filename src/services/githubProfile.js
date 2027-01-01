/**
 * githubProfile.js — public GitHub profile data for profile pages.
 *
 * College Connect reads only PUBLIC information through the GitHub REST
 * API (api.github.com/users/{username}), directly from the browser:
 * no access token exists in this frontend (tokens must never ship in
 * client code), nothing GitHub returns is stored, and unauthenticated
 * requests are limited by GitHub to 60/hour per visitor IP — a
 * successful fetch is therefore cached in memory for 5 minutes.
 *
 * This is deliberately separate from RepositoryCard: a post's linked
 * repository is previewed server-side in remote mode, while a
 * profile's GitHub account is public by definition and can be read
 * here in both local and remote modes. GitHub languages are display
 * evidence only — they are never written to a profile's skills and
 * never feed the recommendation score (see FRONTEND_TECH_STACK.md).
 */

const API = "https://api.github.com";
const CACHE_TTL_MS = 5 * 60 * 1000;
const TIMEOUT_MS = 12000;

// GitHub usernames: 1–39 chars, alphanumerics and single hyphens,
// not starting or ending with a hyphen.
const USERNAME_RE = /^[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,37}[a-zA-Z0-9])?$/;

/**
 * Extract a GitHub username from what a student typed: a profile URL
 * (https://github.com/name, www.github.com/name, a repo URL's owner),
 * a bare "github.com/name", "@name", or a plain username. Returns
 * null for anything that is not recognisably a GitHub username.
 */
export function extractGitHubUsername(input) {
  if (!input) return null;
  const raw = String(input).trim().replace(/^@/, "");
  if (!raw) return null;

  const urlMatch = raw.match(/github\.com\/([^/?#\s]+)/i);
  const candidate = urlMatch ? urlMatch[1] : raw;
  if (/[\s/]/.test(candidate)) return null;
  return USERNAME_RE.test(candidate) ? candidate : null;
}

/**
 * Find the GitHub username among a profile's links. A link labelled
 * anything like "GitHub" wins; otherwise the first URL that resolves
 * to a github.com username is used.
 */
export function githubUsernameFromLinks(links = []) {
  const valid = (links || []).filter((link) => link?.url);
  const labelled = valid.find((link) => /git\s*hub/i.test(link.label || ""));
  return (
    extractGitHubUsername(labelled?.url) ||
    valid.map((link) => extractGitHubUsername(link.url)).find(Boolean) ||
    null
  );
}

/** Count primary languages across repositories, most-used first. */
export function summarizeLanguages(repos = []) {
  const counts = new Map();
  for (const repo of repos) {
    if (repo?.language) counts.set(repo.language, (counts.get(repo.language) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([language, count]) => ({ language, count }))
    .sort((a, b) => b.count - a.count || a.language.localeCompare(b.language));
}

/**
 * Normalize one repository's language map ({ language: bytes }
 * from GET /repos/{owner}/{repo}/languages) into a byte-sorted
 * list. Any failure or unexpected shape falls back to the
 * repo's primary language alone, so a failed extra call never
 * blanks a row — it just shows the one language we already had.
 */
export function summarizeRepoLanguages(languageBytes, primaryLanguage = null) {
  const fallback = primaryLanguage
    ? [{ language: primaryLanguage, bytes: 0 }]
    : [];
  if (!languageBytes || typeof languageBytes !== "object" || Array.isArray(languageBytes)) {
    return fallback;
  }
  const entries = Object.entries(languageBytes)
    .filter(([name, bytes]) => name && Number.isFinite(bytes) && bytes > 0)
    .map(([language, bytes]) => ({ language, bytes }))
    .sort((a, b) => b.bytes - a.bytes || a.language.localeCompare(b.language));
  return entries.length ? entries : fallback;
}

export class GitHubProfileError extends Error {
  constructor(kind, message) {
    super(message);
    this.name = "GitHubProfileError";
    this.kind = kind; // not_found | rate_limited | unreachable | error
  }
}

const cache = new Map();
const reposCache = new Map();
const languagesCache = new Map();

export function clearGitHubProfileCache() {
  cache.clear();
  reposCache.clear();
  languagesCache.clear();
  statusCache.clear();
}

async function fetchJson(fetchImpl, url, signal) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
  const onAbort = () => controller.abort();
  signal?.addEventListener?.("abort", onAbort, { once: true });
  try {
    const response = await fetchImpl(url, {
      signal: controller.signal,
      headers: { Accept: "application/vnd.github+json" },
    });
    if (response.status === 404) {
      throw new GitHubProfileError("not_found", "GitHub user not found.");
    }
    if (response.status === 403 || response.status === 429) {
      throw new GitHubProfileError(
        "rate_limited",
        "GitHub API rate limit reached.",
      );
    }
    if (!response.ok) {
      throw new GitHubProfileError(
        "error",
        `GitHub returned an unexpected response (${response.status}).`,
      );
    }
    return await response.json();
  } catch (error) {
    if (error instanceof GitHubProfileError) throw error;
    if (error?.name === "AbortError") {
      if (signal?.aborted) throw error; // caller cancelled; not an error state
      throw new GitHubProfileError("unreachable", "Could not reach GitHub.");
    }
    throw new GitHubProfileError("unreachable", "Could not reach GitHub.");
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener?.("abort", onAbort);
  }
}

function normalizeRepo(repo) {
  return {
    name: repo.name,
    url: repo.html_url,
    description: repo.description || "",
    language: repo.language || null,
    stars: repo.stargazers_count ?? 0,
    forks: repo.forks_count ?? 0,
    updatedAt: repo.pushed_at || repo.updated_at || null,
    fork: Boolean(repo.fork),
  };
}

/**
 * Fetch a user's own public repositories, newest activity first,
 * forks excluded. Used by the profile card (language summary,
 * recent list) and by Create Post's "import a repository" picker,
 * which prefills a new post from the chosen repository — the
 * student still reviews and publishes it themselves; repositories
 * are never turned into posts automatically. Cached 5 minutes
 * like the profile fetch.
 */
export async function fetchGitHubRepositories(
  username,
  {
    fetchImpl = (...args) => fetch(...args),
    signal,
    limit = 30,
    includeForks = false,
  } = {},
) {
  const key = String(username || "").toLowerCase();
  const cached = reposCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) {
    // Cache holds every fetched repository (forks included); the
    // fork filter is applied per call so the import picker's
    // "Include forks" toggle (off by default) is instant.
    return cached.data
      .filter((repo) => includeForks || !repo.fork)
      .slice(0, limit);
  }
  // Always fetch GitHub's maximum page (100) in ONE call, whatever
  // this caller asked for: a page costs one API call regardless
  // of per_page, and the shared cache then serves the picker
  // (30) and the profile card (100) alike — in any visit order.
  // (Previously the first caller's limit was cached, so opening
  // Create Post before the profile silently capped the chooser
  // and the language summary at 30 repos.)
  const rawRepos = await fetchJson(
    fetchImpl,
    `${API}/users/${encodeURIComponent(username)}/repos?type=owner&sort=updated&direction=desc&per_page=100`,
    signal,
  );
  const repos = (Array.isArray(rawRepos) ? rawRepos : []).map(normalizeRepo);
  reposCache.set(key, { at: Date.now(), data: repos });
  return repos
    .filter((repo) => includeForks || !repo.fork)
    .slice(0, limit);
}

/**
 * Fetch a public GitHub profile and its recent own repositories.
 * Resolves to { profile, repos, allRepos, languages } where repos
 * excludes forks (newest first; only the top 3 are pre-enriched
 * with `languages` — every language in that repo by bytes,
 * primary-language fallback on any per-repo failure — because
 * only those 3 display by default; older repos enrich on demand
 * when chosen), allRepos is the full fetched list (up to 100)
 * for the Edit chooser, and languages is the primary-language
 * summary across ALL fetched repositories. Rejects with
 * GitHubProfileError for displayable failure states.
 */
export async function fetchGitHubProfile(
  username,
  { fetchImpl = (...args) => fetch(...args), signal } = {},
) {
  const key = String(username || "").toLowerCase();
  const cached = cache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;

  const rawUser = await fetchJson(
    fetchImpl,
    `${API}/users/${encodeURIComponent(username)}`,
    signal,
  );
  const profile = {
    login: rawUser.login,
    name: rawUser.name || rawUser.login,
    avatarUrl: rawUser.avatar_url || "",
    bio: rawUser.bio || "",
    url: rawUser.html_url || `https://github.com/${rawUser.login}`,
    publicRepos: rawUser.public_repos ?? 0,
    followers: rawUser.followers ?? 0,
    following: rawUser.following ?? 0,
  };

  let repos = [];
  let reposError = null;
  try {
    // One list call at per_page=100 (GitHub's max) so the Edit
    // chooser can offer ANY repo — including older ones beyond
    // the recent few — not just the recently active ones. The
    // shared repos cache slices per caller (picker asks 30).
    repos = await fetchGitHubRepositories(username, {
      fetchImpl,
      signal,
      limit: 100,
    });
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    reposError = error instanceof GitHubProfileError ? error.kind : "error";
  }

  // Enrich only the top-3 candidate repos (the ones that display
  // by default) with their full language breakdown, in parallel.
  // Per-repo failures (rate limit, deleted in between, timeout)
  // degrade that row to its primary language; a caller abort
  // still propagates. Deliberately NOT fetched per repo beyond
  // these: that would multiply unauthenticated API calls
  // (60/hour/IP) for data the card may never display — the 4th
  // repo onward enriches on demand the moment it is chosen
  // (fetchGitHubRepoLanguages), so a cold profile load costs
  // 2 list/profile calls + 3 language calls, not 5+.
  const topRepos = repos.slice(0, 3);
  let enrichedRepos = topRepos;
  if (!reposError && topRepos.length) {
    const owner = encodeURIComponent(profile.login || username);
    enrichedRepos = await Promise.all(
      topRepos.map(async (repo) => {
        try {
          const languageBytes = await fetchJson(
            fetchImpl,
            `${API}/repos/${owner}/${encodeURIComponent(repo.name)}/languages`,
            signal,
          );
          return {
            ...repo,
            languages: summarizeRepoLanguages(languageBytes, repo.language),
          };
        } catch (error) {
          if (error?.name === "AbortError") throw error;
          return {
            ...repo,
            languages: summarizeRepoLanguages(null, repo.language),
          };
        }
      }),
    );
  }

  // Full candidate list for the chooser: every fetched repo in
  // recent-activity order, with the enriched top-3 swapped in.
  // Older entries carry no `languages` yet — the card enriches
  // them on demand (fetchGitHubRepoLanguages) once selected, so
  // picking an old repo never costs calls for unpicked ones.
  const enrichedByName = new Map(enrichedRepos.map((r) => [r.name, r]));
  const allRepos = repos.map((r) => enrichedByName.get(r.name) || r);

  const data = {
    profile,
    repos: enrichedRepos,
    allRepos,
    // Decisive scope choice: languages summarize ALL fetched
    // recent repos (up to 100, forks excluded), NOT just the
    // sliced/shown ones — the card showcases max 3 repos, but
    // languages are broader evidence and the "+ Add" pool.
    languages: summarizeLanguages(repos),
    reposError,
    // When this snapshot was fetched (survives cache hits) so the
    // UI can honestly show "last fetched …" and offer a refresh.
    fetchedAt: Date.now(),
  };
  cache.set(key, { at: data.fetchedAt, data });
  return data;
}

/**
 * Fetch every language in ONE repository (used on demand when an
 * older repo beyond the enriched top-3 is selected/shown, so
 * unpicked repos cost no API calls). Cached 5 minutes per
 * owner/repo. Any failure degrades to the primary language.
 */
export async function fetchGitHubRepoLanguages(
  username,
  repoName,
  { fetchImpl = (...args) => fetch(...args), signal, primaryLanguage = null } = {},
) {
  const key = `${String(username || "").toLowerCase()}/${String(repoName || "").toLowerCase()}`;
  const cached = languagesCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.data;
  let languages;
  try {
    const languageBytes = await fetchJson(
      fetchImpl,
      `${API}/repos/${encodeURIComponent(username)}/${encodeURIComponent(repoName)}/languages`,
      signal,
    );
    languages = summarizeRepoLanguages(languageBytes, primaryLanguage);
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    languages = summarizeRepoLanguages(null, primaryLanguage);
  }
  languagesCache.set(key, { at: Date.now(), data: languages });
  return languages;
}

/**
 * Force-refresh a profile: drop the cached snapshot for this user
 * (profile + repositories) and fetch again. Display data only —
 * callers must not let a refresh alter anything the student
 * declared themselves (skills, posts, experience are untouched).
 */
export async function refreshGitHubProfile(
  username,
  { fetchImpl = (...args) => fetch(...args), signal } = {},
) {
  const key = String(username || "").toLowerCase();
  cache.delete(key);
  reposCache.delete(key);
  for (const langKey of [...languagesCache.keys()]) {
    if (langKey.startsWith(`${key}/`)) languagesCache.delete(langKey);
  }
  return fetchGitHubProfile(username, { fetchImpl, signal });
}

/** Parse "owner/repo" from a github.com repository URL (any sub-path). */
export function parseGitHubRepoRef(input) {
  if (!input) return null;
  const match = String(input).match(/github\.com\/([^/?#\s]+)\/([^/?#\s]+)/i);
  if (!match) return null;
  const [, owner, repo] = match;
  if (!USERNAME_RE.test(owner) || !/^[A-Za-z0-9._-]+$/.test(repo)) return null;
  return { owner, repo };
}

const statusCache = new Map();

/**
 * Availability of one public repository: "available" |
 * "unavailable" (GitHub confirms 404 — deleted or private) |
 * "unknown" (rate-limit/network/other — never claim unavailable
 * on guesswork). Cached 5 minutes for confirmed answers only.
 * Display-only: callers keep the student's post and link intact
 * either way; an unavailable repository changes nothing about
 * the post's own skills/evidence.
 */
export async function fetchGitHubRepoStatus(
  refOrUrl,
  { fetchImpl = (...args) => fetch(...args), signal } = {},
) {
  const ref =
    refOrUrl && typeof refOrUrl === "object"
      ? refOrUrl
      : parseGitHubRepoRef(refOrUrl);
  if (!ref?.owner || !ref?.repo) return "unknown";
  const key = `${ref.owner}/${ref.repo}`.toLowerCase();
  const cached = statusCache.get(key);
  if (cached && Date.now() - cached.at < CACHE_TTL_MS) return cached.status;
  try {
    await fetchJson(
      fetchImpl,
      `${API}/repos/${encodeURIComponent(ref.owner)}/${encodeURIComponent(ref.repo)}`,
      signal,
    );
    statusCache.set(key, { at: Date.now(), status: "available" });
    return "available";
  } catch (error) {
    if (error?.name === "AbortError") throw error;
    if (error instanceof GitHubProfileError && error.kind === "not_found") {
      statusCache.set(key, { at: Date.now(), status: "unavailable" });
      return "unavailable";
    }
    return "unknown";
  }
}
