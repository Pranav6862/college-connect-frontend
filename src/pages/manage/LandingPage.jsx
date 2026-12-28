import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, GraduationCap } from "lucide-react";
import { projects } from "../../data/mock";
import CollaborationVisual from "../../components/experience/CollaborationVisual";
import { ProjectCard, Eyebrow } from "../../components/UI";
import { Button } from "../../components/ui/button";
import SplitText from "../../components/SplitText";
import FadeContent from "../../components/FadeContent";

export default function LandingPage() {
  return (
    <div className="landing max-w-[1240px] m-auto p-[30px_42px]">
      <nav className="flex items-center justify-between">
        <Link to="/" className="brand" style={{ fontFamily: 'var(--font-display)' }}>
          <span className="inline-flex items-center justify-center bg-[#1f5c42] rounded-lg w-[34px] h-9 text-white">
            <GraduationCap />
          </span>
          college<span style={{ fontFamily: 'var(--font-ui)', fontWeight: 400 }}>connect</span>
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
          <Eyebrow>Your campus. Your collaborators.</Eyebrow>
          <SplitText
            text="Good projects start with the right people."
            tag="h1"
            splitType="words"
            effect="rise"
            trigger="view"
            duration={0.8}
            stagger={0.08}
            className="text-[52px] m-[20px_0_22px] tracking-[-0.02em] leading-[1.12] font-semibold text-[var(--ink)]"
          />
          <p className="text-[18px] mb-[30px] text-[#5a6b52]">Find academic projects, build a team, and share what you make.</p>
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
      <div className="section-heading flex items-center justify-between gap-[12px] mb-[20px]">
        <h2>Open on campus</h2>
        <Link to="/projects">
          All projects <ArrowRight size={16} />
        </Link>
      </div>
      <FadeContent
        effect="fade"
        trigger="view"
        duration={0.6}
        stagger={0.1}
        className="explore-grid grid grid-cols-[repeat(3,minmax(0,1fr))] gap-[16px] items-stretch"
      >
        {projects.slice(0, 3).map((p) => (
          <ProjectCard key={p.id} project={p} />
        ))}
      </FadeContent>
      <FadeContent
        effect="fade"
        trigger="view"
        duration={0.6}
        stagger={0.12}
        className="landing-steps grid grid-cols-3 gap-10 pt-[60px] pb-[35px] [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:gap-[20px] [@media(max-width:700px)]:pt-[35px]"
      >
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
            <span className="block text-[13px] text-[#5c6b5d] mb-[15px] font-medium">{n}</span>
            <h2>{t}</h2>
            <p className="text-[14px] text-[#5a6b52]">{d}</p>
          </div>
        ))}
      </FadeContent>
      <FadeContent effect="fade" trigger="view" duration={0.6} className="mb-[28px]">
        <section className="panel rounded-[12px] border border-line bg-white p-[32px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-[700px]:p-[20px]">
          <Eyebrow>Student showcase</Eyebrow>
          <h2>A more accessible campus map</h2>
          <p>A keyboard-friendly campus map built with React and CSS.</p>
          <Link className="text-link inline-flex items-center gap-[8px] p-0 text-brand text-[14px] font-semibold !transition-[color] !duration-[120ms] !ease-[ease]" to="/portfolio">
            Explore student work <ArrowRight size={16} />
          </Link>
        </section>
      </FadeContent>
      <footer className="flex justify-between border-t border-line mt-[32px] p-[20px_0] text-[#6c7868] text-[13px] [@media(max-width:700px)]:gap-[16px] [@media(max-width:700px)]:text-[13px] [@media(max-width:700px)]:leading-[1.6] [@media(max-width:390px)]:flex-col">
        College Connect <span className="[@media(max-width:700px)]:max-w-[50%]">No sign-up required</span>
      </footer>
    </div>
  );
}
