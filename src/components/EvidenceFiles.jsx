import { apiUrl, isNative } from "../mobile/config.js";
import React, { useState } from "react";
import { remove, previewSession, downloadEvidence } from "../services/api";
import { ErrorText } from "./UI";
export default function EvidenceFiles({ files = [], own = false }) {
  const [deleted, setDeleted] = useState([]),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(null);
  return (
    <>
      {files
        .filter((f) => !deleted.includes(f.id))
        .map((file) => (
          <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={file.id}>
            <a
              className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
              href={isNative() ? "#" : apiUrl(`/files/${file.id}`)}
              download
              onClick={async (e) => {
                if (!isNative() && !previewSession()) return;
                e.preventDefault();
                setError("");
                try {
                  await downloadEvidence(file.id, file.original_name);
                } catch (error) {
                  setError(error.message);
                }
              }}
            >
              {file.original_name}
            </a>
            {own && (
              <button
                className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                disabled={busy === file.id}
                onClick={async () => {
                  setBusy(file.id);
                  setError("");
                  try {
                    await remove(`/files/${file.id}`);
                    setDeleted((ids) => [...ids, file.id]);
                  } catch (e) {
                    setError(e.message);
                  } finally {
                    setBusy(null);
                  }
                }}
                aria-label={`Remove ${file.original_name}`}
              >
                Remove
              </button>
            )}
          </div>
        ))}
      {error && (
        <ErrorText>
          {error}
        </ErrorText>
      )}
    </>
  );
}
