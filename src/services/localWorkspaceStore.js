/**
 * localWorkspaceStore.js — browser-only prototype persistence.
 *
 * Stores the labelled sample workspace in localStorage so the site is usable and
 * demo-able before anyone signs in. This is NOT the product database: connected
 * mode never reads or writes here, and private campus records must never be
 * copied into it.
 */
import { initial } from "../data/mock";
// v3: re-seeds the demo workspace with the "Project Recruitment"
// sample requirement (PR #37); older saved demo data is discarded.
// v4: also seeds the faculty-posted "Smart Campus Energy"
// requirement (PR #43) so the faculty workspace demo shows a
// posted project with its owner actions; v3 demo data discarded.
const KEY = "college-connect-v4";
export function loadData() {
  try {
    return {
      profileReviews: {},
      connections: [],
      registrations: [],
      sentInvitations: [],
      ...initial,
      ...JSON.parse(localStorage.getItem(KEY) || "{}"),
    };
  } catch {
    return initial;
  }
}
// Persist only durable workspace state. Session/transport keys
// (remote, user, catalog, sessionTransport) and transient upload
// queues (posts[].pendingFiles — File objects serialise to empty
// husks that are useless after a reload) are stripped, as are the
// empty default collections (loadData re-creates them). This keeps
// the stored payload to real records only — the same rows the
// backend phase will table-ise — instead of re-saving derived and
// one-off state on every edit.
function persistable(data) {
  const {
    remote: _remote,
    user: _user,
    catalog: _catalog,
    sessionTransport: _sessionTransport,
    profileReviews,
    connections,
    registrations,
    sentInvitations,
    posts,
    ...rest
  } = data || {};
  const out = { ...rest };
  const keepIfNonEmpty = (key, value) => {
    const empty = Array.isArray(value) ? value.length === 0 : !value || Object.keys(value).length === 0;
    if (!empty) out[key] = value;
  };
  keepIfNonEmpty("profileReviews", profileReviews);
  keepIfNonEmpty("connections", connections);
  keepIfNonEmpty("registrations", registrations);
  keepIfNonEmpty("sentInvitations", sentInvitations);
  if (Array.isArray(posts)) {
    out.posts = posts.map((post) => {
      if (!post || typeof post !== "object" || !("pendingFiles" in post)) return post;
      const { pendingFiles: _pendingFiles, ...durable } = post;
      return durable;
    });
  }
  return out;
}

export function saveData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(persistable(data)));
    return true;
  } catch {
    return false;
  }
}
