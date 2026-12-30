import React from "react";
import { Plus, Clock } from "lucide-react";
import useQueryState from "../../hooks/useQueryState";
import ConnectionRequests from "../../components/ConnectionRequests";
import { Heading, Empty, Avatar, StatusPill, CountBadge } from "../../components/UI";
import { Button } from "../../components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "../../components/ui/tabs";

export default function SkillExchange({ data, open, update, notify, role }) {
  const [tab, setTab] = useQueryState("tab", "discover");
  const [q, setQ] = useQueryState("q", "");
  const [type, setType] = useQueryState("type", "All");
  const list = data.exchanges.filter(
    (x) =>
      (x.skill + " " + x.description).toLowerCase().includes(q.toLowerCase()) &&
      (type === "All" || x.type === type),
  );
  return (
    <>
      <Heading title="Skill Exchange">
        {role === "student" && (
          <Button  onClick={() => open("exchange")}>
            <Plus size={16} />
            Offer or request help
          </Button>
        )}
      </Heading>
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList>
          <TabsTrigger
            value="discover"
          >
            Discover exchanges
          </TabsTrigger>
          <TabsTrigger
            value="requests"
          >
            Connection requests{" "}
            <CountBadge>{(data.connections || []).length}</CountBadge>
          </TabsTrigger>
        </TabsList>
        <TabsContent value={tab}>
      {tab === "requests" ? (
        <ConnectionRequests data={data} update={update} notify={notify} />
      ) : (
        <>
          <div className="rounded-[16px] border border-line bg-white p-[20px] mb-[24px] filter-row flex flex-wrap items-center gap-[10px] max-[700px]:gap-[8px]">
            <Input
              aria-label="Search skills"
              placeholder="Search a skill"
              value={q}
              onChange={(e) => setQ(e.target.value)}
            />
            <select
              aria-label="Exchange type"
              value={type}
              onChange={(e) => setType(e.target.value)}
            >
              <option value="All">All</option>
              <option value="Offering">Offering help</option>
              <option value="Requesting">Looking for help</option>
            </select>
          </div>
          <div className="people-grid grid grid-cols-2 gap-5">
            {list.map((x) => (
              <article className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] exchange-card" key={x.id}>
                <StatusPill tone={x.type === "Requesting" ? "warn" : "success"}>
                  {x.type === "Offering" ? "Offering help" : "Looking for help"}
                </StatusPill>
                <h2>{x.skill}</h2>
                <p>{x.description}</p>
                <div className="member-list flex items-center flex-wrap gap-[10px] text-[15px]">
                  <Avatar name={x.initials} small />
                  <strong>{x.name}</strong>
                </div>
                <p className="text-muted-foreground text-sm">
                  <Clock size={14} />
                  {x.availability}
                </p>
                {role === "student" && (
                <Button
                   variant="secondary" className="w-full"
                  disabled={
                    x.ownerId !== "self" &&
                    (data.connections || []).some(
                      (c) =>
                        c.exchangeId === x.id &&
                        ["Pending", "Accepted"].includes(c.status),
                    )
                  }
                  onClick={() =>
                    open(x.ownerId === "self" ? "exchange" : "connect", x)
                  }
                >
                  {x.ownerId === "self"
                    ? "Edit exchange"
                    : (data.connections || []).some(
                          (c) =>
                            c.exchangeId === x.id &&
                            ["Pending", "Accepted"].includes(c.status),
                        )
                      ? data.remote
                        ? "Request active"
                        : "Request saved"
                      : x.type === "Offering" ? "Request help" : "Offer help"}
                </Button>
                )}
              </article>
            ))}
          </div>
          {!list.length && <Empty title="No matching exchanges" />}
        </>
      )}
        </TabsContent>
      </Tabs>
    </>
  );
}

