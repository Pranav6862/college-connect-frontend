import React from "react";
import { Empty, StatusPill } from "./UI";
import { Button } from "./ui/button";
export default function ConnectionRequests({ data, update, notify }) {
  function change(id, status) {
    update("connections", (current) =>
      current.map((c) => (c.id === id ? { ...c, status } : c)),
    );
    notify(`Connection request ${status.toLowerCase()}`);
  }
  return (
    <>
      {!(data.connections || []).length && (
        <Empty title="No connection requests" />
      )}
      {(data.connections || []).map((c) => (
        <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] application-card flex items-center gap-[20px] !transition-[border-color] !duration-[180ms] !ease-[ease]" key={c.id}>
          <div>
            <h2>{c.skill}</h2>
            <p>
              {c.direction === "incoming" ? `From ${c.name}` : `To ${c.name}`} ·{" "}
              {c.message}
            </p>
            {!data.remote && (
              <p className="!text-[13px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
                Local demo record; no external message delivered.
              </p>
            )}
          </div>
          <StatusPill>{c.status}</StatusPill>
          {c.status === "Pending" &&
            (c.direction === "incoming" ? (
              <div className="button-row flex items-center gap-[8px]">
                <Button
                   variant="secondary"
                  onClick={() => change(c.id, "Declined")}
                >
                  Decline
                </Button>
                <Button
                  
                  onClick={() => change(c.id, "Accepted")}
                >
                  Accept
                </Button>
              </div>
            ) : (
              <Button
                 variant="secondary"
                onClick={() => change(c.id, "Withdrawn")}
              >
                Withdraw request
              </Button>
            ))}
        </article>
      ))}
    </>
  );
}
