import React from "react";
/**
 * Report modal body: a reason submitted for administrator review.
 *
 * Presentational only: submission is handled by submit() in
 * ../Forms.jsx. The input `name` attributes in this file are the
 * contract with that handler — rename them and the form breaks.
 */

export default function ReportForm({item, text}) {
  return (
    <>
        <>
          <h3>{item.title}</h3>
          {text("reason", "Reason")}
        </>
    </>
  );
}
