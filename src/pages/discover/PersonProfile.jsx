import React from "react";
import { Link, useParams, useLocation } from "react-router-dom";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import ActivityProfile from "../../components/ActivityProfile";
import { allPeople, campusActivity } from "../../services/workspaceCatalog";
import { Avatar, Tags, Empty, AvailabilityBadge } from "../../components/UI";
import { LinkList } from "../../components/ProfileLinks";
import { Button } from "../../components/ui/button";

export default function PersonProfile({ data, open }) {
  const people = allPeople(data),
    communityPosts = campusActivity(data);
  const location = useLocation();
  const { id } = useParams();
  const p = people.find((x) => String(x.id) === id);
  if (!p) return <Empty title="Student not found" />;
  return (
    <>
      <Link className="inline-flex items-center gap-2 text-muted-foreground text-sm mb-[22px]" to={location.state?.from || "/teammates"}>
        <ArrowLeft size={16} />
        {location.state?.from?.startsWith("/student-posts")
          ? "Student Posts"
          : location.state?.from?.startsWith("/projects/")
            ? "Back to project"
            : "Find Teammates"}
      </Link>
      <div className="profile-header panel rounded-[12px] border border-line bg-white p-[32px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px] flex items-center flex-wrap gap-[20px] px-[30px] py-[28px] mb-[24px]">
        <Avatar name={p.initials} color={p.color} />
        <div>
          <h1>{p.name}</h1>
          {p.course && <p>{p.course}</p>}
        </div>
        <AvailabilityBadge open={p.open_to_projects !== false} />
        <Button  onClick={() => open("invite", p)}>
          Invite to team
        </Button>
      </div>
      <div className="detail-grid grid grid-cols-[minmax(0,1.8fr)_minmax(260px,1fr)] gap-[24px]">
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
          {p.role && <h2>{p.role}</h2>}
          <Tags items={p.skills} />
          {p.interests && (
            <>
              <h2>Interests</h2>
              <p>{p.interests}</p>
            </>
          )}
          {p.experience && (
            <>
              <h2>Project experience</h2>
              <p>{p.experience}</p>
            </>
          )}
          {p.availability && (
            <>
              <h2>Availability</h2>
              <p>{p.availability}</p>
            </>
          )}
          {p.links?.length > 0 && (
            <>
              <h2>Links</h2>
              <LinkList links={p.links} />
            </>
          )}
        </section>
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
          <h2>Project interests</h2>
          <p>Open to complementary teammates and practical campus projects.</p>
          <Link to="/projects" className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]">
            Explore shared opportunities <ArrowUpRight size={15} />
          </Link>
        </section>
      </div>
      <ActivityProfile
        posts={communityPosts.filter((post) => post.authorId === p.id)}
      />
    </>
  );
}
