"use client";
import { useEffect, useState, type FormEvent } from "react";
import { Eye, EyeOff, LockKeyhole } from "lucide-react";

async function post(body: Record<string, string>) {
  const result = await fetch("/api/studio-key", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
    cache: "no-store",
  });
  const data = (await result.json().catch(() => null)) as {
    ok?: boolean;
    error?: string;
  } | null;
  if (!result.ok || !data?.ok)
    throw Error(data?.error ?? "Couldn’t reach the studio. Please try again.");
}
function Field({
  label,
  name,
  fresh = false,
}: {
  label: string;
  name: string;
  fresh?: boolean;
}) {
  const [visible, show] = useState(false);
  return (
    <div className="pw-field">
      <label htmlFor={"pw-" + name}>{label}</label>
      <div>
        <input
          id={"pw-" + name}
          required
          name={name}
          type={visible ? "text" : "password"}
          autoComplete={fresh ? "new-password" : "current-password"}
          minLength={fresh ? 12 : 1}
          maxLength={128}
          autoCapitalize="none"
          spellCheck={false}
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          aria-pressed={visible}
          onClick={() => show(!visible)}
        >
          {visible ? <EyeOff size={19} /> : <Eye size={19} />}
        </button>
      </div>
    </div>
  );
}

export function PasswordForm({
  mode,
}: {
  mode: "setup" | "unlock" | "change";
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const fresh = mode !== "unlock";
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (busy) return;
    const form = new FormData(e.currentTarget);
    const password = String(form.get("password"));
    if (fresh && password.trim().length < 12) {
      setError("Use at least 12 characters.");
      return;
    }
    if (fresh && form.get("confirm") !== password) {
      setError("The passwords don’t match.");
      return;
    }
    if (mode === "change" && form.get("current") === password) {
      setError("Please choose a different password.");
      return;
    }
    setError("");
    setBusy(true);
    try {
      await post({
        action: mode,
        password,
        ...(mode === "change" ? { current: String(form.get("current")) } : {}),
      });
      const status = await fetch("/api/studio-key", { cache: "no-store" });
      if (!status.ok)
        throw Error(
          "Please allow cookies for this site and reload to unlock your studio.",
        );
      if (mode === "change") {
        try {
          sessionStorage.setItem(
            "studio-saved",
            "Your studio password was changed.",
          );
        } catch {}
        history.replaceState(null, "", "/studio#settings");
      }
      window.location.reload();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Please try again.");
      setBusy(false);
    }
  }
  return (
    <form onSubmit={submit} className="pw-form" method="post">
      {mode === "change" && <Field name="current" label="Current password" />}
      <Field
        name="password"
        label={fresh ? "New password" : "Studio password"}
        fresh={fresh}
      />
      {fresh && (
        <>
          <span className="pw-hint">Use at least 12 characters.</span>
          <Field label="Confirm new password" name="confirm" fresh />
        </>
      )}
      {error && <p role="alert">{error}</p>}
      <button className="primary" disabled={busy}>
        <LockKeyhole size={18} />
        {busy
          ? "Please wait…"
          : mode === "setup"
            ? "Set password and enter"
            : mode === "change"
              ? "Change password"
              : "Unlock studio"}
      </button>
    </form>
  );
}

export function LockControl({ remaining }: { remaining: number }) {
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  useEffect(() => {
    function reload() {
      window.location.replace("/studio");
    }
    const timeout = window.setTimeout(reload, Math.max(0, remaining));
    function shown(event: PageTransitionEvent) {
      if (event.persisted) reload();
    }
    async function check() {
      if (!document.hidden) {
        try {
          const r = await fetch("/api/studio-key", { cache: "no-store" });
          if (r.status === 403 || r.status === 401) reload();
        } catch {}
      }
    }
    window.addEventListener("pageshow", shown);
    document.addEventListener("visibilitychange", check);
    const channel =
      typeof BroadcastChannel !== "undefined"
        ? new BroadcastChannel("mc-studio-lock")
        : null;
    if (channel) channel.onmessage = reload;
    return () => {
      window.clearTimeout(timeout);
      window.removeEventListener("pageshow", shown);
      document.removeEventListener("visibilitychange", check);
      channel?.close();
    };
  }, [remaining]);
  async function lock() {
    setBusy(true);
    setError("");
    try {
      await post({ action: "lock" });
      if (typeof BroadcastChannel !== "undefined") {
        const c = new BroadcastChannel("mc-studio-lock");
        c.postMessage("locked");
        c.close();
      }
      window.location.replace("/studio");
    } catch {
      setBusy(false);
      setError("Couldn’t lock. Try again.");
    }
  }
  return (
    <div className="lock-action">
      <button className="secondary" onClick={lock} disabled={busy}>
        <LockKeyhole size={16} />
        {busy ? "Locking…" : "Lock studio"}
      </button>
      {error && <p role="alert">{error}</p>}
    </div>
  );
}
