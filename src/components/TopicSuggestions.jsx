import React, { useState } from "react";
import { post } from "../services/api";
import { Button } from "./ui/button";
import { ErrorText } from "./UI";
export default function TopicSuggestions({ source }) {
  const [topics, setTopics] = useState([]),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <>
      <button
        type="button"
         className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
        disabled={busy}
        onClick={async (e) => {
          const form = e.currentTarget.form;
          setBusy(true);
          setError("");
          try {
            const text = [
              form.elements.title?.value,
              form.elements[source]?.value,
            ]
              .filter(Boolean)
              .join(". ");
            setTopics((await post("/ai/keywords", { text })).keywords);
          } catch (e) {
            setError(e.message);
          } finally {
            setBusy(false);
          }
        }}
      >
        {busy ? "Extracting topics…" : "Suggest topics with KeyBERT"}
      </button>
      {topics.length > 0 && (
        <>
          <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
            Select relevant topics. These are keyword candidates, not verified
            skills.
          </p>
          <div className="button-row flex items-center gap-[8px]">
            {topics.map((topic) => (
              <Button
                type="button"
                 variant="secondary"
                key={topic.phrase}
                onClick={(e) => {
                  const field = e.currentTarget.form.elements.skills;
                  const values = field.value
                    .split(",")
                    .map((s) => s.trim())
                    .filter(Boolean);
                  if (
                    !values.some(
                      (s) => s.toLowerCase() === topic.phrase.toLowerCase(),
                    )
                  )
                    field.value = [...values, topic.phrase].join(", ");
                  setTopics((rows) =>
                    rows.filter((t) => t.phrase !== topic.phrase),
                  );
                }}
              >
                {topic.phrase}
              </Button>
            ))}
          </div>
        </>
      )}
      {error && (
        <ErrorText>
          {error}
        </ErrorText>
      )}
    </>
  );
}
