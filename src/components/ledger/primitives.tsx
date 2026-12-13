import { useEffect, useState, type Ref } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { Link2, Check } from "lucide-react";
import { statusLabel } from "@/lib/ledger/format";

export function cx(...parts: Array<string | false | null | undefined>) {
  return parts.filter(Boolean).join(" ");
}

export function StatusMark({ status, label }: { status: string; label?: string }) {
  return (
    <span className={"status " + status}>
      {label ?? statusLabel(status)}
    </span>
  );
}

export function photoSource(src: string) {
  return (globalThis as any).photos?.[src] || src.replace(/^\/photos\/([a-z-]+)\.jpg$/, "/plates/$1.webp");
}

export function Photo({
  src,
  alt,
  className,
  sizes,
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  if(src.startsWith("sheet-"))src=(globalThis as any).photos?.[src]||"";
  return (
    <img
      src={photoSource(src)}
      sizes={sizes||"(max-width: 740px) 100vw, 52vw"}
      srcSet={src.startsWith("/photos/")&&!sizes?.includes("100vw")?photoSource(src).replace(".webp","-sm.webp")+" 800w, "+photoSource(src)+" 3240w":undefined}
      loading={eager ? "eager" : "lazy"}
      onLoad={e=>e.currentTarget.classList.add("loaded")}
      decoding="async"
      alt={alt}
      className={cx("photo", className)}
    />
  );
}

export function Field({
  label,
  children,
  error,
  hint,
  id,
}: {
  label: string;
  children: React.ReactNode;
  error?: string;
  hint?: string;
  id?: string;
}) {
  const errorId = id && error ? `${id}-error` : undefined;
  const hintId = id && hint ? `${id}-hint` : undefined;
  return (
    <div>
      <div className="fieldGroup">
        <label htmlFor={id}>{label}</label>
        {children}
      </div>
      {hint && !error ? (
        <p id={hintId} className="mt-2 text-sm text-body">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className="mt-2 text-sm text-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}

export const fieldClass = "control";
export const areaClass = "control area";
export const primaryClass = "btn primary";
export function PrimaryButton({
  children,
  type = "button",
  pill = false,
  disabled,
  onClick,
  className,
  buttonRef,
}: {
  children: React.ReactNode;
  type?: "button" | "submit";
  pill?: boolean;
  disabled?: boolean;
  onClick?: () => void;
  className?: string;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type={type}
      disabled={disabled}
      onClick={onClick}
      className={cx(primaryClass, pill ? "w-full rounded-full" : "rounded-sm", className)}
    >
      {children}
    </button>
  );
}

/** The one secondary look: buttons, Copy link and the header's Client view all use it. */
export const secondaryClass = "btn";

export function SecondaryButton({
  children,
  onClick,
  type = "button",
  className,
  disabled,
  expanded,
  buttonRef,
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
  className?: string;
  disabled?: boolean;
  expanded?: boolean;
  buttonRef?: Ref<HTMLButtonElement>;
}) {
  return (
    <button
      ref={buttonRef}
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-expanded={expanded}
      className={cx(secondaryClass, className)}
    >
      {children}
    </button>
  );
}

export function QuietButton({
  children,
  onClick,
  type = "button",
}: {
  children: React.ReactNode;
  onClick?: () => void;
  type?: "button" | "submit";
}) {
  return (
    <button type={type} onClick={onClick} className={secondaryClass}>
      {children}
    </button>
  );
}

export function SkipLink() {
  return (
    <a
      className="skip-link"
      href="#content"
      onClick={(event) => {
        const target = document.getElementById("content");
        if (!target) return;
        event.preventDefault();
        target.focus();
        target.scrollIntoView();
      }}
    >
      Skip to content
    </a>
  );
}

export function CopyLink({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [state, setState] = useState<"idle" | "copied" | "shown">("idle");
  const [url, setUrl] = useState("");

  useEffect(()=>{
    if(state!=="copied")return;
    const timer=window.setTimeout(()=>setState("idle"),2000);
    return ()=>window.clearTimeout(timer)
  },[state]);
  const resolve = () => {
    const href = router.buildLocation({
      to: "/approve/$requestId",
      params: { requestId },
    }).href;
    return new URL(href, window.location.href).toString();
  };

  return (
    <div className={"copy "+state}>
      <button
        type="button"
        onClick={async () => {
          const next = resolve();
          setUrl(next);
          try {
            await navigator.clipboard.writeText(next);
            setState("copied");window.dispatchEvent(new CustomEvent("ledger-notice",{detail:location.protocol==="file:"?"Local link copied · Opens in this browser only":"Approval link copied"}));
          } catch {
            setState("shown");
          }
        }}
        aria-label={state==="copied"?"Link copied":"Copy link"} className={secondaryClass}
      >
        {state === "copied" ? <><Check/> Copied</> : <><Link2/> Copy local link</>}
      </button>
      <span className="sr-only" role="status">
        {state === "copied" ? "Approval link copied." : ""}
      </span>
      {state === "shown" ? (
        <input
          readOnly
          value={url}
          onFocus={(event) => event.currentTarget.select()}
          className="h-12 w-full min-w-0 rounded-sm border border-hairline px-3 text-sm text-ink"
          aria-label="Approval link"
        />
      ) : null}
    </div>
  );
}

export function OpenClient({ requestId, label = "Open client view" }: { requestId: string; label?: string }) {
  return (
    <Link
      to="/approve/$requestId"
      params={{ requestId }}
      className="more"
    >
      {label}
    </Link>
  );
}

/** Gives each page its own tab title, most specific part first: "Drawings · Mehta residence, Pune · Ledger". */
export function usePageTitle(...parts: Array<string | undefined>) {
  const title = [...parts.filter(Boolean), "Ledger"].join(" · ");
  useEffect(() => {
    document.title = title;
  }, [title]);
}
