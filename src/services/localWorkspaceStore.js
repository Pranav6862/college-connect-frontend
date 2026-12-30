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
export function saveData(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}
