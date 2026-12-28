import React from "react";
import { FormHint } from "../UI";
import { Textarea } from "@/components/ui/textarea";
/**
 * Connect modal body for a Skill Exchange listing: a short message
 * to the listing owner.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function ConnectForm({item, data}) {
  return (
    <>
        <>
          <h3>{item.skill}</h3>
          <label>
            Message
            <Textarea
              name="message"
              required
              placeholder="What would you like to work on together?"
            />
          </label>
          {data.remote && (
            <FormHint>
              Sent to the exchange owner’s account.
            </FormHint>
          )}
        </>
    </>
  );
}
