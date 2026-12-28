import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap } from "lucide-react";
import { projects } from "../../data/mock";
import CollaborationVisual from "../../components/experience/CollaborationVisual";
import { ProjectCard, Eyebrow } from "../../components/UI";
import { Button } from "../../components/ui/button";

export default function LandingPage() {
  return (
    <div className="landing max-w-[1240px] m-auto p-[30px_42px]">
      <nav className="flex items-center justify-between">
        <Link to="/" className="brand">
          <span className="inline-flex items-center justify-center bg-brand rounded-lg w-[34px] h-9 text-white">
            <GraduationCap />
          </span>
          college<span>connect</span>
        </Link>
        <div className="flex gap-[25px] items-center text-[14px]">
          <Link to="/projects">Explore Projects</Link>
          <Button asChild><Link to="/">
            Enter workspace <ArrowRight size={16} />
          </Link></Button>
        </div>
      </nav>
      <section className="landing-hero premium-landing-hero pt-[90px] pb-[65px]">
        <div className="landing-hero-copy">
          <Eyebrow>YOUR CAMPUS. YOUR COLLABORATORS.</Eyebrow>
          <h1 className="text-[52px] m-[20px_0_22px] tracking-[-2px] leading-[1.15]">
            Good projects start
            <br />
            with the right people.
          </h1>
          <p className="text-[18px] mb-[30px]">Find academic projects, build a team, and share what you make.</p>
          <div className="button-row flex items-center gap-[8px]">
            <Button asChild><Link to="/profile">
              Get started <ArrowRight size={16} />
            </Link></Button>
            <Button asChild variant="secondary"><Link to="/projects">
              Explore Projects
            </Link></Button>
          </div>
        </div>
        <CollaborationVisual />
      </section>
      <div className="section-heading flex items-center justify-between gap-[12px] mb-[16px]">
        <h2>Open on campus</h2>
        <Link to="/projects">
          All projects <ArrowRight size={16} />
        </Link>
      </div>
      <div className="explore-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[16px] items-stretch">
        {projects.slice(0, 3).map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </div>
      <div className="landing-steps grid grid-cols-3 gap-10 pt-[60px] pb-[35px] [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:gap-[20px] [@media(max-width:700px)]:pt-[35px]">
        {[
          [
            "01",
            "Find your project",
            "Explore opportunities by skill, topic, or interest.",
          ],
          [
            "02",
            "Build your team",
            "Apply for a role or invite complementary teammates.",
          ],
          [
            "03",
            "Share your work",
            "Keep a record of what you built and contributed.",
          ],
        ].map(([n, t, d]) => (
          <div key={n}>
            <span className="block text-[14px] text-[#98aa87] mb-[15px]">{n}</span>
            <h2>{t}</h2>
            <p className="text-[14px]">{d}</p>
          </div>
        ))}
      </div>
      <section className="panel rounded-[12px] border border-line bg-white p-[32px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
        <Eyebrow>STUDENT SHOWCASE</Eyebrow>
        <h2>A more accessible campus map</h2>
        <p>A keyboard-friendly campus map built with React and CSS.</p>
        <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/portfolio">
          Explore student work <ArrowRight size={16} />
        </Link>
      </section>
      <footer className="page-footer flex justify-between border-t border-line mt-[27px] p-[16px_0_0] text-[#617554] text-[13px] [@media(max-width:700px)]:gap-[16px] [@media(max-width:700px)]:text-[12px] [@media(max-width:700px)]:leading-[1.6] [@media(max-width:390px)]:flex-col !pb-[20px]">
        College Connect <span>Frontend prototype · No sign-up required</span>
      </footer>
    </div>
  );
}
