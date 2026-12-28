import React from "react";
import { Textarea } from "@/components/ui/textarea";
/**
 * Team-update modal body: one textarea posted to the project activity.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function ActivityForm() {
  return (
    <>
        <label>
          Team update
          <Textarea name="update" required />
        </label>
    </>
  );
}
