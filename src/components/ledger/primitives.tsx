import { useEffect, useState, type Ref } from "react";
import { Link, useRouter } from "@tanstack/react-router";
import { clsx } from "clsx";
import { dotClass, statusLabel } from "@/lib/ledger/format";

export function cx(...parts: Array<string | false | null | undefined>) {
  return clsx(parts);
}

export function StatusMark({ status, label }: { status: string; label?: string }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm text-ink">
      <span className={cx("size-1.5 shrink-0 rounded-full", dotClass(status))} aria-hidden />
      {label ?? statusLabel(status)}
    </span>
  );
}

/**
 * Sample photos ship in two smaller widths beside the original (name-480.jpg, name-1200.jpg).
 * `sizes` says how wide the photo is drawn, so a 56px thumbnail loads the 480 copy and a full-width sheet the 1200 one.
 */
export function Photo({
  src,
  alt,
  className,
  sizes = "12rem",
  eager = false,
}: {
  src: string;
  alt: string;
  className?: string;
  sizes?: string;
  eager?: boolean;
}) {
  const sized = /^\/photos\/[a-z-]+\.jpg$/.test(src);
  return (
    <img
      src={sized ? src.replace(".jpg", "-1200.jpg") : src}
      srcSet={sized ? `${src.replace(".jpg", "-480.jpg")} 480w, ${src.replace(".jpg", "-1200.jpg")} 1200w` : undefined}
      sizes={sized ? sizes : undefined}
      loading={eager ? "eager" : "lazy"}
      decoding="async"
      alt={alt}
      className={cx("bg-surface object-cover ring-1 ring-hairline", className)}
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
      <label className="block" htmlFor={id}>
        <span className="mb-2 block text-sm font-medium text-ink">{label}</span>
        {children}
      </label>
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

export const fieldClass =
  "h-14 w-full rounded-sm border border-hairline bg-canvas px-3 text-base text-ink outline-none placeholder:text-muted-soft focus:border-ink aria-[invalid=true]:border-error";

export const areaClass =
  "min-h-32 w-full rounded-sm border border-hairline bg-canvas px-3 py-3 text-base text-ink outline-none placeholder:text-muted-soft focus:border-ink aria-[invalid=true]:border-error";

export const primaryClass =
  "inline-flex h-12 items-center justify-center px-6 text-base font-medium text-on-primary bg-primary transition-[background-color,transform] duration-[120ms] ease-[var(--ease-instant)] hover:bg-primary-active active:scale-[0.98] disabled:bg-primary-soft disabled:text-muted disabled:active:scale-100";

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
export const secondaryClass =
  "inline-flex h-12 shrink-0 items-center justify-center rounded-sm border border-hairline bg-canvas px-5 text-sm font-medium text-ink hover:bg-surface disabled:opacity-60";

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

  const resolve = () => {
    const href = router.buildLocation({
      to: "/approve/$requestId",
      params: { requestId },
    }).href;
    return new URL(href, window.location.origin).toString();
  };

  return (
    <div className="flex flex-col items-start gap-2">
      <button
        type="button"
        onClick={async () => {
          const next = resolve();
          setUrl(next);
          try {
            await navigator.clipboard.writeText(next);
            setState("copied");
          } catch {
            setState("shown");
          }
        }}
        className={secondaryClass}
      >
        {state === "copied" ? "Link copied" : "Copy link"}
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
      className="inline-flex h-12 items-center text-sm font-medium text-ink underline-offset-4 hover:underline"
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
