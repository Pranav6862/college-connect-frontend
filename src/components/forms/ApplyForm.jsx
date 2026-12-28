import React from "react";
import { FormHint } from "../UI";
import { Textarea } from "@/components/ui/textarea";
/**
 * Apply-to-project modal body: role select (from the project's open
 * roles) plus a short note. The applicant's profile is attached
 * by the submit handler; no resume needed.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function ApplyForm({ item }) {
  return (
    <>
        <>
          <h3>{item.title}</h3>
          <label>
            Role
            <select name="role">
              {item.roles.map((r) => (
                <option key={r}>{r}</option>
              ))}
            </select>
          </label>
          <label>
            Why are you interested?
            <Textarea name="note" required maxLength={1000} />
          </label>
          <FormHint>
            Your profile is included. No resume required.
          </FormHint>
        </>
    </>
  );
}
