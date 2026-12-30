import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import * as api from "../services/api";
import { splitSkills } from "../services/profileSignals";
import { previewIdentity } from "../utils/previewIdentity";
import { Modal, ErrorText } from "./UI";
import { Button } from "./ui/button";
import { makeFieldHelpers } from "./forms/helpers";
import ReportForm from "./forms/ReportForm";
import PostForm from "./forms/PostForm";
import RequirementForm from "./forms/RequirementForm";
import ApplyForm from "./forms/ApplyForm";
import InviteForm from "./forms/InviteForm";
import ExchangeForm from "./forms/ExchangeForm";
import ConnectForm from "./forms/ConnectForm";
import ActivityForm from "./forms/ActivityForm";
import WorkshopForm from "./forms/WorkshopForm";
// "Activity intent" used to be a separate select overlapping the type
// choices; it is now derived from the type (field kept for existing data).
const derivedIntent = (cat) =>
  cat === "Learning update"
    ? "learning"
    : cat === "Workshop"
      ? "teaching"
      : cat === "Skill Exchange"
        ? "want-to-learn"
        : "activity";
/**
 * Modal orchestrator: owns modal state, titles, the submit handler
 * (one branch per form type), and the delete confirmation. Each
 * form's fields live in ./forms/<Type>Form.jsx (presentational;
 * input names are the contract with submit() below). To study one
 * form, open its file in ./forms/; to study submission, read the
 * matching branch of submit().
 */
export default function Forms({ modal, close, data, update, notify, role }) {
  const { type, item } = modal;
  const navigate = useNavigate();
  const [category, setCategory] = useState(item?.category || "Learning update");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [roleNames, setRoleNames] = useState(item?.roles || []);
  const done = (msg) => {
    notify(msg);
    close();
  };
  const { field, text } = makeFieldHelpers(item);
  async function submit(e) {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const blankRequired = [...e.currentTarget.elements].find((element) =>
        element.required && ["INPUT", "TEXTAREA"].includes(element.tagName) &&
        typeof element.value === "string" && !element.value.trim());
      if (blankRequired) {
        setError("Complete the required fields. Spaces alone are not a valid answer.");
        blankRequired.focus();
        return;
      }
      const f = Object.fromEntries([...new FormData(e.currentTarget)].map(([key, value]) =>
        [key, typeof value === "string" ? value.trim() : value]));
      if (f.title && !f.title.trim()) {
        setError("Enter a title, not only spaces.");
        return;
      }
      if (type === "post") {
        const files = [...(e.currentTarget.elements.media?.files || [])];
        if (files.some((x) => x.size > 10 * 1024 * 1024)) {
          setError("Each supporting file must be under 10 MB.");
          return;
        }
        const p = {
          ...item,
          ...f,
          id: item?.id || Date.now(),
          recommendationUse: f.recommendationUse === "on",
          intent: f.intent || derivedIntent(f.category || item?.category),
          updatedAt: new Date().toISOString(),
          ...(data.remote ? { pendingFiles: files } : {}),
          attachments: files.length
            ? files.map((x) => x.name)
            : item?.attachments || [],
        };
        delete p.media;
        const saved = await update(
          "posts",
          item
            ? data.posts.map((x) => (x.id === item.id ? p : x))
            : [p, ...data.posts],
        );
        done(
          saved?.uploadErrors?.length
            ? `Post saved; supporting file upload failed: ${saved.uploadErrors.join("; ")}`
            : item
              ? "Post and activity profile updated"
              : "Post published. Activity profile updated.",
        );
        if (!item) navigate(`/student-posts#post-${saved?.id || p.id}`);
      }
      if (type === "requirement") {
        const ownerIdentity = previewIdentity(data, role);
        const p = {
          ...item,
          ...f,
          id: item?.id || Date.now(),
          skills: f.skills
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          roles: f.roles
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          size: Number(f.size),
          members: item?.members || 1,
          owner: ownerIdentity.name,
          initials: ownerIdentity.initials,
          color: "sage",
          icon: "book",
          status: item?.status || "Recruiting",
        };
        p.roleRequirements = Object.fromEntries(
          p.roles.map((name, index) => [
            name,
            {
              required: splitSkills(f[`required-${index}`]),
              desired: splitSkills(f[`desired-${index}`]),
              vacancies: Number(f[`vacancies-${index}`] || 1),
            },
          ]),
        );
        const saved = await update(
          "requirements",
          item
            ? data.requirements.map((row) => (row.id === item.id ? p : row))
            : [p, ...data.requirements],
        );
        done(
          item
            ? "Project requirement updated"
            : data.remote
              ? "Project requirement published"
              : "Project requirement published. Review the example member shortlist below.",
        );
        navigate(
          `/projects/${saved?.id || p.id}?context=${role === "faculty" ? "faculty" : "recruitment"}#recommended-members`,
          {
            state: { from: role === "faculty" ? "/faculty" : "/recruitment" },
          },
        );
      }
      if (type === "apply") {
        await update("applications", [
          {
            id: Date.now(),
            projectId: item.id,
            title: item.title,
            role: f.role,
            note: f.note,
            status: "Under review",
            date: "Oct 24",
          },
          ...data.applications,
        ]);
        done(data.remote ? "Application sent" : "Application sent locally");
      }
      if (type === "invite") {
        const selectedProject = [...data.requirements, ...data.teams].find(
          (p) => String(p.id) === f.team,
        );
        if (!selectedProject) {
          setError("Choose one of your projects.");
          return;
        }
        if (
          (data.sentInvitations || []).some(
            (i) =>
              i.personId === item.id &&
              i.projectId === selectedProject.id &&
              i.status === "Sent",
          )
        ) {
          setError(
            "You already have an invitation saved for this student and project.",
          );
          return;
        }
        await update("sentInvitations", [
          {
            id: Date.now(),
            personId: item.id,
            projectId: selectedProject.id,
            projectTitle: selectedProject.title,
            role: f.role,
            message: f.message,
            status: "Sent",
          },
          ...(data.sentInvitations || []),
        ]);
        if (!data.remote)
          await update("notifications", [
            {
              id: Date.now(),
              text: `Invitation saved for ${item.name} for ${selectedProject.title}.`,
              path: "/recruitment?tab=sent",
              read: false,
            },
            ...data.notifications,
          ]);
        done(`Invitation to ${item.name} saved`);
      }
      if (type === "exchange") {
        const exchange = {
          ...f,
          id: item?.id || Date.now(),
          name: data.profile.name,
          initials: data.profile.name
            .split(" ")
            .map((s) => s[0])
            .join(""),
          ownerId: "self",
        };
        await update(
          "exchanges",
          item
            ? data.exchanges.map((x) => (x.id === item.id ? exchange : x))
            : [exchange, ...data.exchanges],
        );
        done("Skill exchange published");
      }
      if (type === "connect") {
        if (
          (data.connections || []).some(
            (c) =>
              c.exchangeId === item.id &&
              ["Pending", "Accepted"].includes(c.status),
          )
        ) {
          setError("An active request already exists for this exchange.");
          return;
        }
        await update("connections", [
          {
            id: Date.now(),
            exchangeId: item.id,
            name: item.name,
            skill: item.skill,
            message: f.message,
            status: "Pending",
            direction: "outgoing",
          },
          ...(data.connections || []),
        ]);
        if (!data.remote)
          await update("notifications", [
            {
              id: Date.now(),
              text: `Your request to connect with ${item.name} about ${item.skill} is saved.`,
              path: "/skills?tab=requests",
              read: false,
            },
            ...data.notifications,
          ]);
        done(
          data.remote
            ? "Connection request sent"
            : "Connection request saved locally",
        );
      }
      if (type === "activity") {
        await update(
          "teams",
          data.teams.map((t) =>
            t.id === item.id
              ? { ...t, activity: f.update, date: "Just now" }
              : t,
          ),
        );
        done("Team update added");
      }
      if (type === "report") {
        await api.post("/reports", {
          entity_type: item.entity_type,
          entity_id: item.id,
          reason: f.reason,
        });
        done("Report sent for administrator review");
      }
      if (type === "workshop") {
        const workshop = {
          ...f,
          id: item?.id || Date.now(),
          host: item?.host || data.profile.name,
          status: item?.status || "Scheduled",
        };
        await update(
          "workshops",
          item?.id
            ? data.workshops.map((w) => (w.id === item.id ? workshop : w))
            : [workshop, ...data.workshops],
        );
        done("Workshop published");
      }
    } catch (error) {
      setError(error.message);
    } finally {
      setSaving(false);
    }
  }
  const titles = {
    report: "Report content",
    post: item ? "Edit Post" : "Create Post",
    requirement: item
      ? "Edit project requirement"
      : "Post a Project Requirement",
    apply: "Apply to project",
    invite: `Invite ${item?.name}`,
    delete: "Delete post?",
    exchange: "Offer or request help",
    connect: `Connect with ${item?.name}`,
    activity: "Add team update",
    workshop: item?.id ? "Edit workshop" : "Publish workshop",
  };
  return (
    <Modal title={titles[type]} onClose={close}>
      {type === "delete" ? (
        <>
          <p>Delete “{item.title}”? This cannot be undone.</p>
          {error && (
            <ErrorText>
              {error}
            </ErrorText>
          )}
          <div className="flex gap-[10px] justify-end pt-[18px] mt-2 border-t border-line">
            <Button  variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button
               variant="destructive"
              disabled={saving}
              onClick={async () => {
                setSaving(true);
                try {
                  await update(
                    "posts",
                    data.posts.filter((x) => x.id !== item.id),
                  );
                  done("Post deleted");
                } catch (error) {
                  setError(error.message);
                } finally {
                  setSaving(false);
                }
              }}
            >
              Delete post
            </Button>
          </div>
        </>
      ) : (
        <form onSubmit={submit}>
          {type === "report" && (
            <ReportForm item={item} text={text} />
          )}
          {type === "post" && (
            <PostForm item={item} field={field} text={text} data={data} category={category} setCategory={setCategory} />
          )}
          {type === "requirement" && (
            <RequirementForm item={item} field={field} text={text} data={data} roleNames={roleNames} setRoleNames={setRoleNames} />
          )}
          {type === "apply" && (
            <ApplyForm item={item} text={text} />
          )}
          {type === "invite" && (
            <InviteForm item={item} data={data} role={role} />
          )}
          {type === "exchange" && (
            <ExchangeForm item={item} field={field} text={text} />
          )}
          {type === "connect" && (
            <ConnectForm item={item} data={data} />
          )}
          {type === "activity" && (
            <ActivityForm />
          )}
          {type === "workshop" && (
            <WorkshopForm field={field} text={text} />
          )}
          {error && (
            <ErrorText>
              {error}
            </ErrorText>
          )}
          <div className="flex gap-[10px] justify-end pt-[18px] mt-2 border-t border-line">
            <Button type="button"  variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button  type="submit" disabled={saving}>
              {saving
                ? "Saving…"
                : {
                    report: "Submit report",
                    post: item ? "Save changes" : "Publish post",
                    requirement: item
                      ? "Save requirement"
                      : "Publish requirement",
                    apply: "Send application",
                    invite: "Send invitation",
                    exchange: "Publish",
                    connect: "Save request",
                    activity: "Add update",
                    workshop: item?.id ? "Edit workshop" : "Publish workshop",
                  }[type]}
            </Button>
          </div>
        </form>
      )}
    </Modal>
  );
}
