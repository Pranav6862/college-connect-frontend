import React from "react";
import { Link } from "react-router-dom";
import { StatusPill } from "./UI";
export default function ApplicantReview({
  data,
  update,
  notify,
  pending = false,
}) {
  const incoming = data.applications.filter(
    (a) =>
      a.studentId !== data.user.id &&
      data.requirements.some((p) => p.id === a.projectId),
  );
  return (
    <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
      <h2>Applications to your projects</h2>
      {incoming.length === 0 && <p>No applications yet.</p>}
      {incoming.map((a) => (
        <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={a.id}>
          <div>
            <strong>
              <Link to={`/people/${a.studentId}`}>{a.student_name}</Link>
            </strong>
            <p>
              {a.title} · {a.role}
            </p>
            <p>{a.note}</p>
          </div>
          {a.status !== "Under review" ? (
            <StatusPill>{a.status}</StatusPill>
          ) : (
            <div className="button-row flex items-center gap-[8px]">
              {["Declined", "Accepted"].map((status) => (
                <button
                  key={status}
                  disabled={pending}
                  className={status === "Accepted" ? "primary" : "secondary"}
                  onClick={() => {
                    update(
                      "applications",
                      data.applications.map((row) =>
                        row.id === a.id ? { ...row, status } : row,
                      ),
                    );
                    notify(`Application ${status.toLowerCase()}`);
                  }}
                >
                  {status === "Accepted" ? "Accept" : "Decline"}
                </button>
              ))}
            </div>
          )}
        </div>
      ))}
    </section>
  );
}
