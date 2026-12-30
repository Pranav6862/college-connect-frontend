import initials from "./initials";

/**
 * previewIdentity — display identity for the local "View as" preview.
 *
 * Locally, every role previews the same demo workspace, whose profile
 * is the demo student — so faculty/admin previews would otherwise be
 * labelled with the student's name in the shell (sidebar footer,
 * topbar avatar) and would stamp newly posted requirements as
 * authored by the student. This returns a role-appropriate preview
 * persona for display/ownership labelling in local mode only.
 * Remote mode always uses the signed-in account's own profile, and
 * the student preview keeps the demo student's identity.
 */
export function previewIdentity(data, role) {
  if (data.remote || role === "student") {
    return {
      name: data.profile.name,
      initials: initials(data.profile.name),
      sub: [data.profile.course, data.profile.year]
        .filter(Boolean)
        .join(" · "),
    };
  }
  return role === "faculty"
    ? { name: "Dr. Meera Nair", initials: "MN", sub: "Faculty" }
    : { name: "Administrator", initials: "AD", sub: "Admin" };
}
