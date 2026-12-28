// Shared choice lists for form dropdowns and suggestion inputs.
//
// Why this file exists: dropdown options used to be inline arrays
// scattered across form components (or missing entirely, forcing
// free-typed values that drifted out of sync with seed data — e.g.
// "3rd year" vs "Year 3"). All structured choices now live here so
// they stay consistent and are easy to find when studying the code:
//
//   WEEKLY_AVAILABILITY_RANGES  utils/availability.js (profile + project forms)
//   YEAR_OPTIONS                MyProfile.jsx (academic year select)
//   PROJECT_CATEGORIES          below (project form category select)
//   EXCHANGE_AVAILABILITY_OPTIONS below (Skill Exchange form select)
//   COURSE_SUGGESTIONS          below (profile form datalist — typed
//                               values still allowed, list only suggests)
//   ROLE_SUGGESTIONS            below (profile + invite form datalists)

/** Project categories offered in the project-requirement form. */
export const PROJECT_CATEGORIES = [
  "Web Development",
  "Artificial Intelligence",
  "IoT",
  "Cybersecurity",
  "Mobile Apps",
  "Data Analysis",
  "Sustainability",
];

/**
 * When a student can help / meet, as day-parts. Seed listings use
 * "Weekday evenings", "Saturday afternoons" and "Weekends"; the
 * Skill Exchange form select preserves any legacy custom value as
 * an extra option (same pattern as WEEKLY_AVAILABILITY_RANGES).
 */
export const EXCHANGE_AVAILABILITY_OPTIONS = [
  "Weekday mornings",
  "Weekday afternoons",
  "Weekday evenings",
  "Saturday mornings",
  "Saturday afternoons",
  "Sundays",
  "Weekends",
  "Flexible",
];

/**
 * Course suggestions for the profile form's datalist. A datalist
 * (not a select) because course names vary by college — students
 * can pick a suggestion or type their own.
 */
export const COURSE_SUGGESTIONS = [
  "Computer Science",
  "Information Technology",
  "Electronics",
  "Electrical Engineering",
  "Mechanical Engineering",
  "Civil Engineering",
  "Artificial Intelligence",
  "Data Science",
];

/** Role suggestions for profile and invite-form datalists. */
export const ROLE_SUGGESTIONS = [
  "Frontend developer",
  "Backend developer",
  "Full-stack developer",
  "UI/UX designer",
  "IoT developer",
  "Mobile app developer",
  "Data analyst",
  "ML engineer",
  "DevOps engineer",
  "Project coordinator",
];
