import React from "react";
import { FormHint } from "../UI";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { ROLE_SUGGESTIONS } from "../../utils/options";
/**
 * Invite-a-student modal body: pick a current team/project, a
 * proposed role (suggestions datalist, still free text), and a
 * message.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function InviteForm({item, data}) {
  return (
    <>
        <>
          <label>
            Project
            <select
              name="team"
              aria-label="Project"
              required
              defaultValue={item.project?.id || ""}
            >
              <option value="">Choose a current team or project</option>
              {(data.remote
                ? data.requirements.filter((p) => p.status === "Recruiting")
                : [
                    ...data.teams.filter((t) => t.status !== "Completed"),
                    ...data.requirements.filter(
                      (p) => p.status === "Recruiting",
                    ),
                  ]
              ).map((t) => (
                <option key={t.id} value={t.id}>
                  {t.title}
                </option>
              ))}
            </select>
          </label>
          <label>
            Proposed role
            <Input
              name="role"
              required
              defaultValue={item.role}
              list="role-suggestions"
            />
            <datalist id="role-suggestions">
              {ROLE_SUGGESTIONS.map((r) => (
                <option key={r} value={r} />
              ))}
            </datalist>
          </label>
          <label>
            Message
            <Textarea name="message" required />
          </label>
          {data.remote && (
            <FormHint>
              The recipient can accept or decline in their account.
            </FormHint>
          )}
        </>
    </>
  );
}
