import React from "react";
import { EXCHANGE_AVAILABILITY_OPTIONS } from "../../utils/options";
/**
 * Skill Exchange listing body: type (Offering/Looking for help),
 * skill, description, and a day-part availability select.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function ExchangeForm({item, field, text}) {
  return (
    <>
        <>
          <label>
            Type
            <select name="type" defaultValue={item?.type || "Offering"}>
              <option value="Offering">Offering help</option>
              <option value="Requesting">Looking for help</option>
            </select>
          </label>
          {field("skill", "Skill", { required: true })}
          {text("description", "What would you like to work on?")}
          <label>
            Availability
            <select
              name="availability"
              defaultValue={item?.availability || "Weekday evenings"}
              required
            >
              {item?.availability &&
                !EXCHANGE_AVAILABILITY_OPTIONS.includes(
                  item.availability,
                ) && <option>{item.availability}</option>}
              {EXCHANGE_AVAILABILITY_OPTIONS.map((a) => (
                <option key={a}>{a}</option>
              ))}
            </select>
          </label>
        </>
    </>
  );
}
