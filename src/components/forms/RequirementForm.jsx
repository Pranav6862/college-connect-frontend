import React from "react";
import TopicSuggestions from "../TopicSuggestions";
import { Input } from "@/components/ui/input";
import { splitSkills } from "../../services/profileSignals";
import { WEEKLY_AVAILABILITY_RANGES } from "../../utils/availability";
import { PROJECT_CATEGORIES } from "../../utils/options";
/**
 * Post/edit a project requirement: category, required skills, open
 * roles with per-role requirements, team size, availability, level.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function RequirementForm({item, field, text, data, roleNames, setRoleNames}) {
  return (
    <>
        <>
          {field("title", "Project title", { required: true })}
          <label>
            Category
            <select
              name="category"
              aria-label="Category"
              defaultValue={item?.category}
            >
              {PROJECT_CATEGORIES.map((x) => (
                <option key={x}>{x}</option>
              ))}
            </select>
          </label>
          {text("summary", "Project objective")}
          {field("skills", "Required skills (comma separated)", {
            required: true,
            placeholder: "e.g. React, Python, Firebase",
          })}
          {data.remote && <TopicSuggestions source="summary" />}
          {field("roles", "Open roles (comma separated)", {
            required: true,
            onChange: (e) => setRoleNames(splitSkills(e.target.value)),
          })}
          {roleNames.map((name, index) => (
            <fieldset className="member-contribution border border-line rounded-[8px] p-[17px] my-[18px]" key={index}>
              <legend>{name}</legend>
              <label>
                Required skills for {name}
                <Input
                  name={`required-${index}`}
                  defaultValue={
                    item?.roleRequirements?.[name]?.required?.join(", ") ||
                    ""
                  }
                  placeholder="Comma separated"
                />
              </label>
              <label>
                Desirable skills for {name}
                <Input
                  name={`desired-${index}`}
                  defaultValue={
                    item?.roleRequirements?.[name]?.desired?.join(", ") ||
                    ""
                  }
                  placeholder="Comma separated"
                />
              </label>
              <label>
                Vacancy limit for {name}
                <Input
                  name={`vacancies-${index}`}
                  type="number"
                  min="1"
                  max="20"
                  defaultValue={
                    item?.roleRequirements?.[name]?.vacancies || 1
                  }
                  required
                />
              </label>
            </fieldset>
          ))}
          <div className="form-grid grid grid-cols-2 gap-4 [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:gap-[0px]">
            {field("size", "Total team size", {
              type: "number",
              min: 2,
              max: 20,
              required: true,
            })}
            <label>
              Weekly availability
              <select
                name="availability"
                defaultValue={item?.availability || "4–6 hours / week"}
                required
              >
                {item?.availability &&
                  !WEEKLY_AVAILABILITY_RANGES.includes(item.availability) && (
                    <option>{item.availability}</option>
                  )}
                {WEEKLY_AVAILABILITY_RANGES.map((a) => (
                  <option key={a}>{a}</option>
                ))}
              </select>
            </label>
          </div>
          <label>
            Experience expectations
            <select name="level" defaultValue={item?.level}>
              <option>Beginners welcome</option>
              <option>All levels welcome</option>
              <option>Some project experience</option>
            </select>
          </label>
        </>
    </>
  );
}
