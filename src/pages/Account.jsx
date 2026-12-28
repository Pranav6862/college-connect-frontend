import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import AccountArtwork from "../components/experience/AccountArtwork";
import AccountForm, { AccountError } from "../components/account/AccountForm";
import useAccountAccess from "../hooks/useAccountAccess";
import { Heading, Eyebrow } from "../components/UI";
import { Button } from "../components/ui/button";

export default function Account({ data, ...props }) {
  const access = useAccountAccess(props);
  const { busy, pending, phase, refresh, signOut } = access;
  return (
    <div className="max-w-[1080px] mx-auto">
      <Heading
        title="Account"
        description="Your campus. Your people. Your next idea."
      />
      {data.remote ? (
        <section className="panel rounded-[12px] border border-line bg-white p-[38px] mb-[28px] shadow-xs transition-[border-color,box-shadow] duration-[180ms] max-w-[600px] mx-auto text-center [@media(max-width:700px)]:p-[26px_20px]">
          <span className="grid place-items-center mx-auto mt-0 mb-[20px] w-[64px] h-[64px] bg-[#eaf1e1] text-[#457043] rounded-[16px] shadow-[0_4px_0_#d9e5cc]">
            <CheckCircle2 size={30} />
          </span>
          <Eyebrow className="text-[13px]! tracking-[1.5px]! text-[#6b8554]!">YOU’RE ALL SET</Eyebrow>
          <h2 className="text-[30px]! tracking-[-1px]! m-[12px_0]">You’re signed in.</h2>
          <p className="leading-[1.6]">Your campus workspace is ready, {data.user.name.split(" ")[0]}.</p>
          <div className="p-[20px] m-[24px_0] border border-[var(--border)] bg-[#f6f8f2] rounded-[8px] [overflow-wrap:anywhere]">
            <strong className="block mb-[5px]">{data.user.name}</strong>
            <span className="block mb-[5px] text-[#74826a]! text-[14px]!">{data.user.email}</span>
            <p className="m-[10px_0_0] text-[13px]! text-[#5f7b4f]!">{data.user.role} · Connected to PostgreSQL</p>
          </div>
          {data.sessionTransport === "preview" && (
            <p className="!text-[13px] !text-[#64745a] leading-[1.6] m-[0_0_20px]">
              Preview session · this browser tab · expires after 8 hours
            </p>
          )}
          <AccountError access={access} />
          <Button asChild className="flex items-center justify-center gap-[12px] min-h-[44px]"><Link to="/">
            Open workspace <ArrowRight size={16} />
          </Link></Button>
          <div className="flex flex-wrap justify-center gap-[10px] mt-[16px] [@media(max-width:700px)]:flex-col">
            <Button
              className="[@media(max-width:700px)]:min-h-[44px]"
               variant="secondary"
              disabled={busy || pending}
              onClick={refresh}
            >
              {phase === "refresh" ? "Refreshing…" : "Refresh workspace"}
            </Button>
            <Button
              className="[@media(max-width:700px)]:min-h-[44px]"
               variant="secondary"
              disabled={busy || pending}
              onClick={signOut}
            >
              {phase === "logout" ? "Signing out…" : "Sign out"}
            </Button>
          </div>
        </section>
      ) : (
        <section className="grid grid-cols-[minmax(0,0.96fr)_minmax(0,1fr)] bg-white border border-[var(--border)] rounded-[16px] overflow-hidden shadow-[var(--shadow-lg)] [@media(max-width:700px)]:grid-cols-[minmax(0,1fr)] [@media(max-width:700px)]:rounded-[12px]">
          <aside className="bg-[#eaf0df] pt-[30px] px-[32px] pb-[24px] relative flex flex-col overflow-hidden [@media(max-width:1100px)_and_(min-width:701px)]:px-[22px] [@media(max-width:700px)]:px-[24px] [@media(max-width:700px)]:py-[20px] [@media(max-width:700px)]:min-h-[170px]">
            <div className="flex items-center gap-[8px] text-[13px] font-semibold tracking-[1.2px] text-[#5d754a] [@media(max-width:700px)]:hidden">
              <span className="w-[5px] h-[5px] rounded-full bg-[#6f9351]" /> MADE FOR CAMPUS CONNECTIONS
            </div>
            <AccountArtwork />
            <div className="relative z-[1] [@media(max-width:700px)]:pointer-events-none">
              <h2 className="text-[clamp(28px,2.5vw,37px)] leading-[1.2] tracking-[-0.02em]! mt-[8px] mb-[17px] mx-0 text-[#214a35] [@media(max-width:1100px)_and_(min-width:701px)]:text-[30px] [@media(max-width:700px)]:text-[23px] [@media(max-width:700px)]:mt-[2px] [@media(max-width:700px)]:max-w-[65%]">
                Good ideas.
                <br />
                Great people.
                <br />
                <span className="text-[#6b8554]">Better together.</span>
              </h2>
              <p className="max-w-[290px] text-[14px] leading-[1.65] text-[#5e6d54]! m-[0_0_28px] [@media(max-width:700px)]:max-w-[57%] [@media(max-width:700px)]:m-[9px_0_0] [@media(max-width:700px)]:text-[13px]">
                Find your collaborators, build something meaningful, and make
                your next idea happen.
              </p>
            </div>
          </aside>
          <AccountForm access={access} />
        </section>
      )}
    </div>
  );
}
