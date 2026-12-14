"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { LogIn, LogOut, UserRound, Library, Settings, Pencil } from "lucide-react";
import { useEffect, useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { useLibrary } from "@/lib/store";
import { SignInDialog, accountError } from "./auth-form";
import Link from "./ui/navigation-link";
import styles from "./account.module.css";

function SignOut() {
  const { signOut } = useClerk();
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  async function logout() {
    setBusy(true);
    try {
      await signOut();
      useLibrary.getState().clear();
      try { localStorage.removeItem("gmt-searches"); } catch { /* Storage is disabled. */ }
      router.refresh();
    } catch (error) {
      toast.error(accountError(error));
    } finally {
      setBusy(false);
    }
  }
  return (
    <button type="button" disabled={busy} onClick={logout} className="button button-outline">
      <LogOut size={16} />
      Sign out
    </button>
  );
}

export function AccountMenu() {
  const { user } = useUser();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    function close(e: PointerEvent) {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    }
    function key(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false);
        ref.current?.querySelector("button")?.focus();
      }
    }
    document.addEventListener("pointerdown", close);
    document.addEventListener("keydown", key);
    return () => {
      document.removeEventListener("pointerdown", close);
      document.removeEventListener("keydown", key);
    };
  }, [open]);
  if (!user)
    return (
      <>
        <SignInDialog>
          <button className="guest-avatar" aria-label="Sign in to GMT">
            <UserRound size={19} />
          </button>
        </SignInDialog>
        <SignInDialog>
          <button className="button button-sm button-outline">
            <LogIn size={16} />
            Sign in
          </button>
        </SignInDialog>
      </>
    );
  const email = user.primaryEmailAddress?.emailAddress;
  return (
    <div
      className={styles.menu}
      ref={ref}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
    >
      <button
        className="guest-avatar"
        aria-label="Account menu"
        aria-expanded={open}
        onClick={() => setOpen(!open)}
      >
        {(user.firstName || email || "G")[0].toUpperCase()}
      </button>
      {open && (
        <div className={styles.dropdown}>
          <strong>{user.fullName || "GMT listener"}</strong>
          <small>{email}</small>
          <Link href="/profile" onClick={() => setOpen(false)}>
            <UserRound size={17} />
            Your profile
          </Link>
          <Link href="/library" onClick={() => setOpen(false)}>
            <Library size={17} />
            Your Library
          </Link>
          <Link href="/settings" onClick={() => setOpen(false)}>
            <Settings size={17} />
            Settings
          </Link>
          <SignOut />
        </div>
      )}
    </div>
  );
}

export function AccountPanel() {
  const { user, isLoaded } = useUser();
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  if (!isLoaded)
    return (
      <section className="panel" role="status">
        Loading account…
      </section>
    );
  if (!user)
    return (
      <section className="panel">
        <h2>Your stories, wherever you are</h2>
        <p>Sign in with Google or email to sync your library.</p>
        <div className="form-actions">
          <SignInDialog>
            <button className="button button-gold">
              <LogIn size={16} />
              Sign in
            </button>
          </SignInDialog>
        </div>
      </section>
    );
  return (
    <section className="panel">
      <h2>{user.fullName || "Your account"}</h2>
      <p>{user.primaryEmailAddress?.emailAddress}</p>
      {editing ? (
        <form
          className={styles.edit}
          onSubmit={async (e) => {
            e.preventDefault();
            setBusy(true);
            setError("");
            const fields = new FormData(e.currentTarget);
            try {
              await user.update({
                firstName: String(fields.get("firstName")).trim(),
                lastName: String(fields.get("lastName")).trim(),
              });
              setEditing(false);
            } catch (error) {
              setError(accountError(error));
            } finally {
              setBusy(false);
            }
          }}
        >
          <label>
            First name
            <input
              name="firstName"
              className="form-input"
              defaultValue={user.firstName || ""}
              autoComplete="given-name"
              required
            />
          </label>
          <label>
            Last name
            <input
              name="lastName"
              className="form-input"
              defaultValue={user.lastName || ""}
              autoComplete="family-name"
            />
          </label>
          {error && <p role="alert">{error}</p>}
          <button className="button button-gold" disabled={busy}>
            Save changes
          </button>
          <button className="button button-outline" type="button" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </form>
      ) : (
        <div className="form-actions">
          <button className="button button-outline" onClick={() => setEditing(true)}>
            <Pencil size={16} />
            Edit name
          </button>
          <SignOut />
        </div>
      )}
    </section>
  );
}

export function AdminSignIn() {
  const { isSignedIn } = useUser();
  return isSignedIn ? (
    <SignOut />
  ) : (
    <SignInDialog>
      <button className="button button-gold">Sign in as an administrator</button>
    </SignInDialog>
  );
}
