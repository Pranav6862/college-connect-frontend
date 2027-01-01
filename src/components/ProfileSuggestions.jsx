import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import { activitySuggestions } from "../services/profileSignals";
import { Button } from "./ui/button";
import { Input } from "@/components/ui/input";
import { CountBadge } from "./UI";
import InfoHint from "./InfoHint";
export default function ProfileSuggestions({ data, update, notify }) {
  const [editing, setEditing] = useState(null);
  // One computation per render — reviewedSignals() recomputes
  // activitySuggestions internally, so derive Accepted from the
  // same pass (identical mapping to reviewedSignals).
  const suggestions = activitySuggestions(data);
  const pending = suggestions.filter((s) => !s.review);
  const accepted = suggestions
    .filter((s) => s.review?.status === "Accepted")
    .map((s) => ({ ...s, skill: s.review.skill, destination: s.review.destination }));
  function save(
    suggestion,
    status,
    skill = suggestion.skill,
    destination = "learning",
  ) {
    update("profileReviews", {
      ...(data.profileReviews || {}),
      [suggestion.id]: {
        status,
        skill,
        destination,
        revision: suggestion.revision,
        reviewedAt: new Date().toISOString(),
      },
    });
    setEditing(null);
    notify(
      status === "Accepted"
        ? "Profile update reviewed."
        : "Suggestion dismissed",
    );
  }
  return (
    <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]" id="profile-updates">
      <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
        <div className="flex items-center gap-[8px]">
          <h2>
            Review profile updates <CountBadge>{pending.length}</CountBadge>
          </h2>
          <InfoHint align="endAlways" text="Choose what your activity adds to your profile." />
        </div>
      </div>
      {pending.length === 0 && (
        <p>
          No pending updates. New learning and activity posts can suggest
          updates.
        </p>
      )}
      {pending.map((s) => (
        <div className="list-row border-b border-line py-[18px] text-[16px]" key={s.id}>
          {/* Wrap when squeezed (narrow rail/mobile): the skill
              text keeps a readable column and the actions drop
              to their own row instead of overlapping the title —
              measured overlap at 1024px before this fix. */}
          <div className="flex items-start justify-between gap-[12px] flex-wrap">
            <div className="min-w-0 flex-[1_1_120px]">
              <strong className="break-words">{s.skill}</strong>
              <p>
                <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to={`/posts#post-${s.post.id}`}>
                  {s.post.title}
                </Link>
              </p>
            </div>
            <div className="button-row flex shrink-0 items-center gap-[10px]">
              <button  className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" onClick={() => save(s, "Dismissed")}>
                Dismiss
              </button>
              <Button
                 variant="secondary"
                aria-label={
                  editing === s.id
                    ? `Cancel reviewing ${s.skill}`
                    : `Review ${s.skill} from ${s.post.title}`
                }
                onClick={() => setEditing(editing === s.id ? null : s.id)}
              >
                {editing === s.id ? (
                  "Cancel"
                ) : (
                  <>
                    <Pencil size={14} />
                    Review
                  </>
                )}
              </Button>
            </div>
          </div>
          {editing === s.id && (
            <form
              className="profile-review-form mt-[16px] grid grid-cols-[minmax(0,1fr)_auto] items-end gap-[12px] max-[700px]:grid-cols-1"
              onSubmit={(e) => {
                e.preventDefault();
                const f = new FormData(e.currentTarget);
                save(
                  s,
                  "Accepted",
                  f.get("skill").trim(),
                  f.get("destination"),
                );
              }}
            >
              <label className="col-span-2 flex flex-col gap-[7px] max-[700px]:col-span-1">
                Skill or topic
                <Input
                  name="skill"
                  className="w-full"
                  defaultValue={s.skill}
                  required
                  pattern=".*\S.*"
                />
              </label>
              <label
                className="flex min-w-[200px] flex-col gap-[7px]"
              >
                Add as
                <select name="destination" className="w-full">
                  <option value="learning">Currently learning</option>
                  <option value="teaching">Can offer help</option>
                  <option value="interest">Interest</option>
                </select>
              </label>
              <Button  type="submit" className="shrink-0">
                Save reviewed update
              </Button>
            </form>
          )}
        </div>
      ))}
      {accepted.length > 0 && (
        <>
          <h3>Reviewed activity updates</h3>
          {accepted.map((s) => (
            <div className="list-row flex items-start justify-between gap-[12px] flex-wrap py-[18px] px-0 border-b border-line text-[16px]" key={s.id}>
              <div className="min-w-0 flex-[1_1_120px]">
                <strong className="break-words">{s.skill}</strong>
                <p>
                  {s.destination === "learning"
                    ? "Currently learning"
                    : s.destination === "teaching"
                      ? "Offers help"
                      : "Interest"}{" "}
                  · {s.post.title}
                </p>
              </div>
              <button
                 className="text-link inline-flex shrink-0 items-center gap-[8px] whitespace-nowrap p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                onClick={() => save(s, "Dismissed")}
              >
                Remove update
              </button>
            </div>
          ))}
        </>
      )}
    </section>
  );
}
