import React, { useEffect, useState } from "react";
import {
  ArrowRight,
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import { Button } from "../ui/button";
import { Input } from "@/components/ui/input";

export function AccountError({ access }) {
  return (
    access.error && (
      <p
        ref={access.errorRef}
        className="bg-[#fcf3ed] border border-[#ebd2c3] rounded-[8px] p-[12px] text-[14px] leading-[1.6] text-[#87452f]! m-[0_0_20px] [overflow-wrap:anywhere] focus:[outline:2px_solid_#c28c6b]! focus:outline-offset-[3px]!"
        role="alert"
        tabIndex={-1}
      >
        {access.error}
      </p>
    )
  );
}
function TextField({ name, title, access, ...input }) {
  const issue = access.issues[name];
  return (
    <div>
      <label htmlFor={`account-${name}`} className="block text-[14px] font-semibold text-[#3a5033] mb-[18px]">
        {title}
        <Input
          className="w-full h-[46px] bg-white border border-[#d9e3d4] rounded-[8px] text-[14px] px-[13px] py-[12px] text-[#25432e] mt-[8px] shadow-[0_1px_2px_#193e3003] placeholder:text-[#a1aa99] placeholder:font-normal focus:border-[#6e9356] focus:[outline:3px_solid_var(--ring)]! focus:outline-offset-[1px]! aria-invalid:border-[#b66d51] [@media(max-width:700px)]:text-[18px]"
          id={`account-${name}`}
          name={name}
          required
          {...input}
          value={access.fields[name]}
          onChange={access.change}
          aria-invalid={Boolean(issue)}
          aria-describedby={issue ? `${name}-error` : undefined}
        />
      </label>
      {issue && (
        <p className="block text-[13px] leading-[1.6] text-[#a55439]! font-normal m-[-12px_0_20px]" id={`${name}-error`}>
          {issue}
        </p>
      )}
    </div>
  );
}
export default function AccountForm({ access }) {
  const {
    register,
    authenticated,
    health,
    phase,
    busy,
    pending,
    fields,
    issues,
    formRef,
    change,
    submit,
    retryConnection,
    retryWorkspace,
    switchMode,
  } = access;
  const [showPassword, setShowPassword] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  useEffect(() => {
    setShowPassword(false);
    setCapsLock(false);
  }, [register]);
  return (
    <div data-server-health={health} className="self-center pt-[42px] px-[clamp(22px,3vw,46px)] pb-[32px] [@media(max-width:1100px)_and_(min-width:701px)]:px-[24px] [@media(max-width:700px)]:row-start-1 [@media(max-width:700px)]:px-[24px] [@media(max-width:700px)]:py-[29px]">
      <div className="flex items-center gap-[8px] text-[#697860] text-[12px] font-medium tracking-[1.2px]">
        <LockKeyhole size={14} /> YOUR COLLEGE CONNECT ACCOUNT
      </div>
      <h2 className="text-[29px] tracking-[-0.9px]! leading-[1.25] mt-[20px] mb-[9px] mx-0 text-[#213f2e] [@media(max-width:700px)]:text-[28px]">
        {authenticated
          ? "One more step."
          : register
            ? "Start something great."
            : "Welcome back."}
      </h2>
      <p className="text-[14px] text-[#6c7764]! leading-[1.6] m-[0_0_16px]">
        {authenticated
          ? "Your sign-in was accepted. Let’s finish opening your workspace."
          : register
            ? "Create a student account and find your people."
            : "Sign in to pick up where your ideas left off."}
      </p>
      {/* Health is surfaced only when it is a problem. A permanent
          "server reachable" line is noise on a sign-in form, and showing a
          healthy dot here could read as "connected" when the session itself
          is what failed. The state stays on data-server-health for tests. */}
      {health === "offline" && (
        <div role="status" className="flex items-center flex-wrap gap-[6px] min-h-[26px] m-[10px_0_24px] text-[13px] text-[#9a562c]">
          <span className="w-[5px] h-[5px] rounded-full bg-[#bc7448]" />
          Campus server is unavailable
          <button type="button" onClick={retryConnection} className="inline-flex items-center gap-[4px] border-0 bg-transparent text-[#476b38] text-[13px] p-[5px] underline">
            <RefreshCw size={12} /> Retry connection
          </button>
        </div>
      )}
      {health === "offline" && (
        <p className="bg-[#fcf3ed] border border-[#ebd2c3] rounded-[8px] p-[12px] text-[14px] leading-[1.6] text-[#87452f]! m-[0_0_20px] [overflow-wrap:anywhere]">
          The app can’t reach its server. Retry the connection before
          submitting. Your details stay on this page.
        </p>
      )}
      <AccountError access={access} />
      {authenticated ? (
        <Button
           className="flex w-full min-h-[46px] rounded-[8px] text-[14px] font-semibold gap-[10px] justify-center items-center shadow-[0_3px_0_#153e2c] mt-[8px] hover:bg-[#214f3b] disabled:cursor-wait disabled:opacity-[0.72]"
          disabled={busy || pending}
          onClick={retryWorkspace}
        >
          {busy ? (
            <>
              <LoaderCircle size={17} className="auth-spinner" /> Loading your
              workspace…
            </>
          ) : (
            <>
              Retry loading workspace <ArrowRight size={16} />
            </>
          )}
        </Button>
      ) : (
        <form
          ref={formRef}
          onSubmit={submit}
          noValidate
          aria-label={register ? "Create student account" : "Sign in"}
          aria-busy={busy}
        >
          <fieldset disabled={busy || pending} className="m-0 min-w-0 border-0 p-0">
            {register && (
              <TextField
                name="name"
                title="Name"
                access={access}
                minLength={2}
                maxLength={100}
                autoComplete="name"
                placeholder="Your full name"
              />
            )}
            <TextField
              name="email"
              title="Email"
              access={access}
              type="email"
              maxLength={254}
              autoComplete="username"
              inputMode="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@college.edu"
            />
            <label htmlFor="account-password" className="block text-[14px] font-semibold text-[#3a5033] mb-[8px]">Password</label>
            <div className="relative">
              <Input
                className="w-full h-[46px] bg-white border border-[#d9e3d4] rounded-[8px] text-[14px] px-[13px] py-[12px] text-[#25432e] mt-[8px] shadow-[0_1px_2px_#193e3003] placeholder:text-[#a1aa99] placeholder:font-normal focus:border-[#6e9356] focus:[outline:3px_solid_var(--ring)]! focus:outline-offset-[1px]! aria-invalid:border-[#b66d51] [@media(max-width:700px)]:text-[18px] mt-[0px] pr-[48px]"
                id="account-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={12}
                maxLength={160}
                autoComplete={register ? "new-password" : "current-password"}
                placeholder={
                  register ? "Create a strong password" : "Enter your password"
                }
                value={fields.password}
                onChange={change}
                onKeyUp={(event) =>
                  setCapsLock(event.getModifierState("CapsLock"))
                }
                onBlur={() => setCapsLock(false)}
                aria-invalid={Boolean(issues.password)}
                aria-describedby={`password-hint${issues.password ? " password-error" : ""}${capsLock ? " caps-warning" : ""}`}
              />
              <button
                className="absolute top-[1px] right-[1px] bottom-[1px] left-auto w-[44px] rounded-[8px] bg-transparent text-[#7b8972] grid place-items-center p-0 border-0 hover:bg-[#f0f4e9] hover:text-[#315b3a]"
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                onClick={() => setShowPassword((value) => !value)}
              >
                {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </div>
            <p className="text-[13px] text-[#6f7667]! leading-[1.6] m-[8px_0_22px]" id="password-hint">
              At least 12 characters. Spaces and passphrases welcome.
            </p>
            {issues.password && (
              <p className="block text-[13px] leading-[1.6] text-[#a55439]! font-normal m-[-12px_0_20px]" id="password-error">
                {issues.password}
              </p>
            )}
            {capsLock && (
              <p className="block text-[13px] leading-[1.6] text-[#a55439]! font-normal m-[-12px_0_20px]" id="caps-warning">
                Caps Lock is on.
              </p>
            )}
            <Button
               className="flex w-full min-h-[46px] rounded-[8px] text-[14px] font-semibold gap-[10px] justify-center items-center shadow-[0_3px_0_#153e2c] mt-[8px] hover:bg-[#214f3b] disabled:cursor-wait disabled:opacity-[0.72]"
              type="submit"
              disabled={busy || pending}
            >
              {busy ? (
                <>
                  <LoaderCircle size={17} className="auth-spinner" />
                  {phase === "workspace"
                    ? "Loading your workspace…"
                    : register
                      ? "Creating your account…"
                      : "Signing in…"}
                </>
              ) : (
                <>
                  {register ? "Create account" : "Sign in"}
                  <ArrowRight size={17} />
                </>
              )}
            </Button>
          </fieldset>
          <div className="flex flex-wrap items-center justify-center gap-[5px] m-[25px_0_24px] text-[13px] text-[#6d7665]">
            <span>
              {register
                ? "Already part of the community?"
                : "New to College Connect?"}
            </span>
            <button
              className="p-[3px] text-[#2d6140] text-[13px] font-semibold bg-transparent border-0 underline underline-offset-[3px]"
              type="button"
              disabled={busy || pending}
              onClick={switchMode}
            >
              {register ? "I have an account" : "Create account"}
            </button>
          </div>
        </form>
      )}
      <p className="flex items-start gap-[8px] text-[12px] leading-[1.6] text-[#6f7667]! m-[24px_0_0] pt-[18px] border-t border-[var(--border)]">
        <ShieldCheck size={15} className="shrink-0 mt-[2px] text-[#8ba078]" />
        <span>
          Your connected campus records stay separate from the local demo.{" "}
          {register && "New accounts have the student role."}
        </span>
      </p>
    </div>
  );
}
