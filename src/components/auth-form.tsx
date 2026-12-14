"use client";
import { artwork } from "@/lib/images";
import Image from "next/image";
import { HandleSSOCallback, useClerk, useSignIn, useSignUp, useUser } from "@clerk/nextjs";
import { isClerkAPIResponseError } from "@clerk/nextjs/errors";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowRight, Eye, EyeOff, LoaderCircle, Mail, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent, type ReactElement } from "react";
import Link from "./ui/navigation-link";
import styles from "./account.module.css";

type Entry = "login" | "register" | "email" | "recover";
type Challenge = "login-code" | "register-code" | "device-code" | "reset-code";
type Screen = Entry | Challenge | "new-password";
const headings: Record<Screen, string> = {
  login: "Welcome back",
  register: "Create your account",
  email: "Sign in by email",
  recover: "Reset your password",
  "login-code": "Check your email",
  "register-code": "Verify your email",
  "device-code": "Verify this device",
  "reset-code": "Check your email",
  "new-password": "Choose a new password",
};
const prompts: Record<Entry, string> = {
  login: "Sign in to take your stories across devices.",
  register: "Keep your favorites, playlists and progress together.",
  email: "We’ll send a one-time code to your email.",
  recover: "We’ll send a code to help you reset your password.",
};

export function accountError(error: unknown) {
  if (isClerkAPIResponseError(error)) {
    const detail = error.errors[0];
    if (detail?.longMessage || detail?.message) return detail.longMessage || detail.message;
  }
  return "We couldn’t complete that request. Please try again.";
}

async function checked(request: Promise<{ error: unknown }>) {
  const { error } = await request;
  if (error) throw error;
}

function GoogleMark() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
      <path
        fill="#4285f4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.57c2.09-1.92 3.27-4.75 3.27-8.09Z"
      />
      <path
        fill="#34a853"
        d="M12 23c2.97 0 5.46-.98 7.29-2.66l-3.57-2.76c-.99.66-2.25 1.05-3.72 1.05-2.86 0-5.29-1.93-6.16-4.53H2.15v2.84A11 11 0 0 0 12 23Z"
      />
      <path fill="#fbbc05" d="M5.84 14.1a6.6 6.6 0 0 1 0-4.2V7.06H2.15a11 11 0 0 0 0 9.88Z" />
      <path
        fill="#ea4335"
        d="M12 5.37c1.62 0 3.07.56 4.21 1.65l3.15-3.15A10.6 10.6 0 0 0 12 1a11 11 0 0 0-9.85 6.06L5.84 9.9C6.71 7.3 9.14 5.37 12 5.37Z"
      />
    </svg>
  );
}

export function SignInDialog({ children, visible, onVisibleChange }: { children?: ReactElement;visible?:boolean;onVisibleChange?:(open:boolean)=>void }) {
  const [local, setLocal] = useState(false);
  const open=visible??local;
  const setOpen=onVisibleChange??setLocal;
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      {children&&<Dialog.Trigger asChild>{children}</Dialog.Trigger>}
      <Dialog.Portal>
        <Dialog.Overlay className="modal-overlay" />
        <Dialog.Content className={styles.dialog}>
          <Dialog.Title className="sr-only">GMT account</Dialog.Title>
          <Dialog.Description className="sr-only">
            Sign in or create an account to sync your library.
          </Dialog.Description>
          <Dialog.Close aria-label="Close dialog" className={styles.close}>
            <X size={19} />
          </Dialog.Close>
          <AuthForm onDone={() => setOpen(false)} />
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function AuthForm({ onDone, initial = "login" }: { onDone: () => void; initial?: Entry }) {
  const { signIn } = useSignIn();
  const { signUp } = useSignUp();
  const { loaded } = useClerk();
  const router = useRouter();
  const [screen, setScreen] = useState<Screen>(initial);
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [visible, setVisible] = useState(false);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [cooldown, setCooldown] = useState(0);
  const challenge =
    screen === "login-code" ||
    screen === "device-code" ||
    screen === "register-code" ||
    screen === "reset-code";
  const social = screen === "login" || screen === "register";
  const disabled = busy || !loaded;

  useEffect(() => {
    if (!cooldown) return;
    const timer = setTimeout(() => setCooldown(cooldown - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  function change(next: Screen) {
    setScreen(next);
    setError("");
    setPassword("");
    setCode("");
    setVisible(false);
  }
  async function run(action: () => Promise<void>) {
    if (disabled) return;
    setBusy(true);
    setError("");
    try {
      await action();
    } catch (error) {
      setError(accountError(error));
    } finally {
      setBusy(false);
    }
  }
  async function send(next: Challenge) {
    if (next === "register-code") await checked(signUp.verifications.sendEmailCode());
    else if (next === "device-code") await checked(signIn.mfa.sendEmailCode());
    else if (next === "reset-code") await checked(signIn.resetPasswordEmailCode.sendCode());
    else await checked(signIn.emailCode.sendCode({ emailAddress: email.trim() }));
    change(next);
    setCooldown(30);
  }
  async function finish(register = false) {
    if (
      !register &&
      (signIn.status === "needs_client_trust" || signIn.status === "needs_second_factor") &&
      signIn.supportedSecondFactors.some((f) => f.strategy === "email_code")
    )
      return send("device-code");
    const attempt = register ? signUp : signIn;
    if (attempt.status !== "complete") {
      setError("More verification is required. Try another sign-in method.");
      return;
    }
    await checked(
      attempt.finalize({
        navigate: ({ session }) => {
          if (session?.currentTask) {
            setError("Your account needs another verification step.");
            return;
          }
          onDone();
          router.refresh();
        },
      }),
    );
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void run(async () => {
      const emailAddress = email.trim();
      switch (screen) {
        case "login":
          await checked(signIn.password({ emailAddress, password }));
          return finish();
        case "register":
          await checked(signUp.password({
            emailAddress,
            password,
            firstName: firstName.trim(),
            lastName: lastName.trim(),
          }));
          if (signUp.status === "complete") return finish(true);
          return send("register-code");
        case "email":
          return send("login-code");
        case "recover":
          await checked(signIn.create({ identifier: emailAddress }));
          return send("reset-code");
        case "reset-code":
          await checked(signIn.resetPasswordEmailCode.verifyCode({ code }));
          return change("new-password");
        case "new-password":
          await checked(
            signIn.resetPasswordEmailCode.submitPassword({ password, signOutOfOtherSessions: true }),
          );
          return finish();
        case "login-code":
          await checked(signIn.emailCode.verifyCode({ code }));
          return finish();
        case "register-code":
          await checked(signUp.verifications.verifyEmailCode({ code }));
          return finish(true);
        case "device-code":
          await checked(signIn.mfa.verifyEmailCode({ code }));
          return finish();
      }
    });
  }
  function google() {
    void run(async () => {
      const destination = onAccountPage(window.location.pathname) ? "/library" : window.location.href;
      await checked(
        signIn.sso({
          strategy: "oauth_google",
          redirectUrl: destination,
          redirectCallbackUrl: "/sso-callback",
        }),
      );
    });
  }
  const action = challenge
    ? "Verify code"
    : screen === "login"
    ? "Sign in"
    : screen === "register"
    ? "Create account"
    : screen === "new-password"
    ? "Update password"
    : "Send code";
  return (
    <div className={styles.card}>
      <div className={styles.banner} lang="bn" style={{ "--gmt-banner": "url(" + artwork("/images/midnight-mansion.png") + ")" } as React.CSSProperties}>
        <Image
          className="brand-portrait"
          src={artwork("/images/mir-loader-portrait.jpg")}
          width={42}
          height={42}
          alt=""
        />
        গপ্পো মীরের ঠেক
      </div>
      <form className={styles.form} onSubmit={submit}>
        <h2 aria-live="polite">{headings[screen]}</h2>
        <p>
          {challenge ? (
            <>
              Enter the six-digit code sent to <strong>{email}</strong>.
            </>
          ) : screen === "new-password" ? (
            "Choose a password for your GMT account."
          ) : (
            prompts[screen]
          )}
        </p>
        {social && (
          <>
            <button type="button" disabled={disabled} className={styles.google} onClick={google}>
              <GoogleMark />
              Continue with Google
            </button>
            <div className={styles.divider}>or</div>
          </>
        )}
        {screen === "register" && (
          <div className={styles.names}>
            <label>
              First name
              <span className={styles.input}>
                <input
                  autoComplete="given-name"
                  required
                  pattern=".*\S.*"
                  value={firstName}
                  onChange={(event) => setFirstName(event.target.value)}
                />
              </span>
            </label>
            <label>
              Last name
              <span className={styles.input}>
                <input
                  autoComplete="family-name"
                  required
                  pattern=".*\S.*"
                  value={lastName}
                  onChange={(event) => setLastName(event.target.value)}
                />
              </span>
            </label>
          </div>
        )}
        {!challenge && screen !== "new-password" && (
          <label>
            Email address
            <span className={styles.input}>
              <Mail size={17} />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                required
                autoComplete="email"
              />
            </span>
          </label>
        )}
        {(social || screen === "new-password") && (
          <label>
            {screen === "new-password" ? "New password" : "Password"}
            <span className={styles.input}>
              <input
                type={visible ? "text" : "password"}
                autoComplete={screen === "login" ? "current-password" : "new-password"}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={screen === "login" ? "Enter your password" : "Choose a password"}
              />
              <button
                type="button"
                aria-label={visible ? "Hide password" : "Show password"}
                onClick={() => setVisible(!visible)}
              >
                {visible ? <EyeOff size={18} /> : <Eye size={18} />}
              </button>
            </span>
          </label>
        )}
        {screen === "login" && (
          <div className={styles.options}>
            <button type="button" disabled={busy} onClick={() => change("email")}>
              Use an email code
            </button>
            <button type="button" disabled={busy} onClick={() => change("recover")}>
              Forgot password?
            </button>
          </div>
        )}
        {challenge && (
          <>
            <label>
              Verification code
              <span className={styles.input}>
                <input
                  autoFocus
                  className={styles.code}
                  required
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="000000"
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                />
              </span>
            </label>
            <button
              className={styles.resend}
              disabled={disabled || cooldown > 0}
              type="button"
              onClick={() => run(() => send(screen))}
            >
              Resend code{cooldown ? ` in ${cooldown}s` : ""}
            </button>
          </>
        )}
        <div id="clerk-captcha" />
        {error && (
          <div role="alert" className={styles.error}>
            {error}
          </div>
        )}
        <button type="submit" className="button button-gold" disabled={disabled}>
          {busy ? <LoaderCircle className="spin" size={18} /> : null}
          {action}
          <ArrowRight size={17} />
        </button>
        <div className={styles.switch}>
          {screen === "login" ? "New to GMT? " : screen === "register" ? "Already have an account? " : ""}
          <button
            type="button"
            disabled={busy}
            onClick={() => change(screen === "login" ? "register" : "login")}
          >
            {screen === "login" ? "Create account" : screen === "register" ? "Sign in" : "Back to sign in"}
          </button>
        </div>
      </form>
    </div>
  );
}

function onAccountPage(path: string) {
  return ["/sign-in", "/sign-up", "/sso-callback"].includes(path);
}

export function AccountPage({ route }: { route: string }) {
  const router = useRouter();
  const { isSignedIn } = useUser();
  const [fallback, setFallback] = useState<Entry | null>(null);
  if (isSignedIn)
    return (
      <Link className="button button-gold" href="/profile">
        Go to your profile
      </Link>
    );
  if (route === "sso-callback" && !fallback)
    return (
      <div className={styles.callback}>
        <LoaderCircle className="spin" />
        Finishing sign-in…
        <HandleSSOCallback
          navigateToApp={({ decorateUrl }) => window.location.replace(decorateUrl("/library"))}
          navigateToSignIn={() => setFallback("login")}
          navigateToSignUp={() => setFallback("register")}
        />
      </div>
    );
  return (
    <div className={styles.page}>
      {fallback && <p role="alert">Google sign-in couldn’t finish. Please continue with email.</p>}
      <AuthForm
        initial={fallback || (route === "sign-up" ? "register" : "login")}
        onDone={() => router.replace("/library")}
      />
    </div>
  );
}
