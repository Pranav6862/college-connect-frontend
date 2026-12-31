import React, { useState } from "react";
import { Heading, Modal, Empty, StatusPill } from "../components/UI";
import { Plus, Pencil, CalendarDays, Clock, MapPin } from "lucide-react";

/** "2026-11-02" -> "2 Nov 2026" (raw ISO kept if unparseable). */
const formatWorkshopDate = (iso) => {
  const d = new Date(`${iso}T00:00:00`);
  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      });
};
import { Button } from "../components/ui/button";
export default function Workshops({ data, update, open, role, notify }) {
  const [cancel, setCancel] = useState(null),
    [attendees, setAttendees] = useState(null);
  const registrations = data.registrations || [],
    managing = role !== "student";
  const canManage = (w) =>
    managing &&
    (!data.remote || w.host_id === data.user.id || role === "admin");
  // The person who posted a workshop can edit it in any view.
  const isHost = (w) =>
    data.remote ? w.host_id === data.user.id : w.host === data.profile.name;
  const today = new Date().toLocaleDateString("en-CA");
  function registration(workshop) {
    const existing = registrations.find(
      (r) => r.workshopId === workshop.id && r.userId === "self",
    );
    update(
      "registrations",
      existing
        ? registrations.map((r) =>
            r === existing
              ? {
                  ...r,
                  status:
                    r.status === "Registered" ? "Cancelled" : "Registered",
                }
              : r,
          )
        : [
            ...registrations,
            {
              id: Date.now(),
              userId: "self",
              name: data.profile.name,
              workshopId: workshop.id,
              status: "Registered",
            },
          ],
    );
    notify(
      existing?.status === "Registered"
        ? "Registration cancelled"
        : data.remote
          ? "Registered for workshop"
          : "Registration saved locally",
    );
  }
  return (
    <>
      <Heading title="Workshops">
        {managing && (
          <Button onClick={() => open("workshop")}>
            <Plus size={16} />
            Publish workshop
          </Button>
        )}
      </Heading>
      {!data.workshops.length && <Empty title="No workshops listed" />}
      {data.workshops.map((w) => {
        const status = w.status || "Scheduled";
        const registered = registrations.find(
          (r) =>
            r.workshopId === w.id &&
            r.userId === "self" &&
            r.status !== "Cancelled",
        );
        return (
          <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]" key={w.id}>
            <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
              <h2>{w.title}</h2>
              <StatusPill>{status}</StatusPill>
            </div>
            <p>
              {w.host} · {w.skills}
            </p>
            <div className="mt-[12px] flex flex-col gap-[6px] text-[14px] text-muted-foreground">
              <span className="inline-flex items-center gap-[8px]">
                <CalendarDays size={15} className="shrink-0 text-brand" />
                {formatWorkshopDate(w.date)}
              </span>
              <span className="inline-flex items-center gap-[8px]">
                <Clock size={15} className="shrink-0 text-brand" />
                {w.time || "Time to be announced"}
              </span>
              <span className="inline-flex items-center gap-[8px]">
                <MapPin size={15} className="shrink-0 text-brand" />
                {w.location || "Location to be announced"}
              </span>
            </div>
            {w.description && <p className="mt-[12px]">{w.description}</p>}
            <div className="button-row flex flex-wrap gap-2 items-center">
              {canManage(w) ? (
                <>
                  <Button
                    variant="secondary"
                    disabled={status !== "Scheduled"}
                    onClick={() => open("workshop", w)}
                  >
                    <Pencil size={14} />
                    Edit workshop
                  </Button>
                  <Button variant="secondary" onClick={() => setAttendees(w)}>
                    Registrations & attendance
                  </Button>
                  {status === "Scheduled" && (
                    <>
                      <button
                        className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]"
                        onClick={() => setCancel(w)}
                      >
                        Cancel workshop
                      </button>
                      {(!data.remote || w.date <= today) && (
                      <Button
                        variant="secondary"
                        onClick={() => {
                          update(
                            "workshops",
                            data.workshops.map((row) =>
                              row.id === w.id
                                ? { ...row, status: "Completed" }
                                : row,
                            ),
                          );
                          notify("Workshop marked completed");
                        }}
                      >
                        Mark completed
                      </Button>
                      )}
                    </>
                  )}
                </>
              ) : (
                <>
                {isHost(w) && (
                  <Button
                    variant="secondary"
                    disabled={status !== "Scheduled"}
                    onClick={() => open("workshop", w)}
                  >
                    <Pencil size={14} />
                    Edit workshop
                  </Button>
                )}
                <Button
                  variant={registered ? "secondary" : "default"}
                  disabled={
                    status !== "Scheduled" || registered?.status === "Attended"
                  }
                  onClick={() => registration(w)}
                >
                  {registered?.status === "Attended"
                    ? "Attendance recorded"
                    : status === "Cancelled"
                      ? "Workshop cancelled"
                      : registered
                        ? "Cancel registration"
                        : "Register"}
                </Button>
                </>
              )}
            </div>
          </section>
        );
      })}
      {cancel && (
        <Modal title="Cancel workshop?" onClose={() => setCancel(null)}>
          <p>{cancel.title}</p>
          <p>
            Existing registration records will remain, marked with the cancelled
            workshop.
          </p>
          <div className="flex gap-[10px] justify-end pt-[18px] mt-2 border-t border-line">
            <Button variant="secondary" onClick={() => setCancel(null)}>
              Keep workshop
            </Button>
            <Button
              variant="destructive"
              onClick={() => {
                update(
                  "workshops",
                  data.workshops.map((w) =>
                    w.id === cancel.id ? { ...w, status: "Cancelled" } : w,
                  ),
                );
                setCancel(null);
                notify("Workshop cancelled");
              }}
            >
              Confirm cancellation
            </Button>
          </div>
        </Modal>
      )}
      {attendees && (
        <Modal
          title="Registrations & attendance"
          onClose={() => setAttendees(null)}
        >
          <h3>{attendees.title}</h3>
          <p className="!text-[14px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
            Attendance records participation, not skill proficiency.
            {!data.remote && " Local-demo registrations only."}
          </p>
          {data.remote && attendees.date > today && (
            <p>Attendance can be recorded on or after the workshop date.</p>
          )}
          {registrations
            .filter((r) => r.workshopId === attendees.id)
            .map((r) => (
              <div className="list-row flex items-center justify-between gap-[16px] py-[18px] px-0 border-b border-line text-[16px]" key={r.id}>
                <div>
                  <strong>{r.name}</strong>
                  <p>{r.status}</p>
                </div>
                {r.status === "Registered" &&
                  data.workshops.find((w) => w.id === attendees.id)?.status !==
                    "Cancelled" &&
                  (!data.remote || attendees.date <= today) && (
                    <Button
                      variant="secondary"
                      onClick={() => {
                        update(
                          "registrations",
                          registrations.map((x) =>
                            x.id === r.id ? { ...x, status: "Attended" } : x,
                          ),
                        );
                        notify("Attendance recorded");
                      }}
                    >
                      Mark attended
                    </Button>
                  )}
              </div>
            ))}
          {!registrations.some((r) => r.workshopId === attendees.id) && (
            <p>No registrations yet.</p>
          )}
        </Modal>
      )}
    </>
  );
}
