import React from "react";
/**
 * Publish/edit workshop body: title, date + time, skills covered,
 * location or meeting URL, details. (Workshops are organised
 * sessions — separate from the peer-to-peer Skill Exchange.)
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function WorkshopForm({field, text}) {
  return (
    <>
        <>
          {field("title", "Workshop title", { required: true })}
          {field("date", "Date", { required: true, type: "date" })}
          {field("time", "Time", { type: "time" })}
          {field("skills", "Skills covered", { required: true })}
          {field("location", "Location or meeting URL")}
          {text("description", "Workshop details", false)}
        </>
    </>
  );
}
