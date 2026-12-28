import React, { useState } from "react";
import { Link } from "react-router-dom";
import { Pencil } from "lucide-react";
import {
  activitySuggestions,
  reviewedSignals,
} from "../services/profileSignals";
import { Button } from "./ui/button";
import { Input } from "@/components/ui/input";
import { CountBadge } from "./UI";
export default function ProfileSuggestions({ data, update, notify }) {
  const [editing, setEditing] = useState(null);
  const suggestions = activitySuggestions(data);
  const pending = suggestions.filter((s) => !s.review);
  const accepted = reviewedSignals(data);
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
        ? "Profile update reviewed. No expertise was verified."
        : "Suggestion dismissed",
    );
  }
  return (
    <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]" id="profile-updates">
      <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
        <h2>
          Review profile updates <CountBadge>{pending.length}</CountBadge>
        </h2>
      </div>
      <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
        Choose what your activity adds to your profile. Reviewed updates are not
        verified skills.
      </p>
      {pending.length === 0 && (
        <p>
          No pending updates. New learning and activity posts can suggest
          updates.
        </p>
      )}
      {pending.map((s) => (
        <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={s.id}>
          <div>
            <strong>{s.skill}</strong>
            <p>
              <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to={`/posts#post-${s.post.id}`}>
                {s.post.title}
              </Link>
            </p>
            {editing === s.id && (
              <form
                className="profile-review-form flex flex-wrap gap-[12px] items-end m-[15px_0]"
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
                <label>
                  Skill or topic
                  <Input
                    name="skill"
                    defaultValue={s.skill}
                    required
                    pattern=".*\S.*"
                  />
                </label>
                <label>
                  Add as
                  <select name="destination">
                    <option value="learning">Currently learning</option>
                    <option value="teaching">
                      Can offer help (self-declared)
                    </option>
                    <option value="interest">Interest</option>
                  </select>
                </label>
                <Button  type="submit">
                  Save reviewed update
                </Button>
              </form>
            )}
          </div>
          <div className="button-row flex items-center gap-[8px]">
            <button  className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" onClick={() => save(s, "Dismissed")}>
              Dismiss
            </button>
            <Button
               variant="secondary"
              aria-label={`Review ${s.skill} from ${s.post.title}`}
              onClick={() => setEditing(editing === s.id ? null : s.id)}
            >
              <Pencil size={14} />
              Review
            </Button>
          </div>
        </div>
      ))}
      {accepted.length > 0 && (
        <>
          <h3>Reviewed activity updates</h3>
          {accepted.map((s) => (
            <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={s.id}>
              <div>
                <strong>{s.skill}</strong>
                <p>
                  {s.destination === "learning"
                    ? "Currently learning"
                    : s.destination === "teaching"
                      ? "Offers help (self-declared)"
                      : "Interest"}{" "}
                  · {s.post.title}
                </p>
              </div>
              <button
                 className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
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
