import { useEffect, useState } from "react";
import { ArrowLeft, CircleCheck, Eye, EyeOff, MailCheck } from "lucide-react";
import { accountRequest } from "../../services/accountRequest";
import "./recovery.css";

function Secret({ name, label }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <label htmlFor={name}>{label}</label>
      <div className="auth-password">
        <input
          id={name}
          name={name}
          required
          minLength={8}
          maxLength={72}
          autoComplete="new-password"
          type={visible ? "text" : "password"}
          placeholder={
            name === "newPassword"
              ? "At least 8 characters"
              : "Repeat your password"
          }
        />
        <button
          type="button"
          aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}
          onClick={() => setVisible(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
    </>
  );
}

function Resend({ deadline, busy, onSend }) {
  const [left, setLeft] = useState(() =>
    Math.max(0, Math.ceil((deadline - Date.now()) / 1000)),
  );
  useEffect(() => {
    const timer = setInterval(() => {
      const seconds = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      setLeft(seconds);
      if (!seconds) clearInterval(timer);
    }, 500);
    return () => clearInterval(timer);
  }, [deadline]);
  return (
    <button
      className="re-link"
      type="button"
      disabled={busy || left > 0}
      onClick={onSend}
    >
      {left ? "Resend in " + left + "s" : "Resend code"}
    </button>
  );
}

export default function PasswordRecovery({ open, email, notify, dismissToast }) {
  const [address, setAddress] = useState(email || "");
  const [stage, setStage] = useState("email");
  const [deadline, setDeadline] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  async function send(reset) {
    if (busy) return;
    setError("");
    if (reset) dismissToast();
    setBusy(true);
    try {
      const recipient = address.trim();
      if (reset) {
        await accountRequest("/users/reset-password", null, {
          email: recipient,
          otp: code,
          newPassword: reset,
        });
        setCode("");
        setStage("done");
        notify("Password changed successfully");
      } else {
        await accountRequest("/users/forgot-password", null, {
          email: recipient,
        });
        setAddress(recipient);
        setDeadline(Date.now() + 60000);
        setCode("");
        setStage("code");
      }
    } catch (err) {
      if (err.status === 429)
        setError(
          "Too many attempts. Please wait 15 minutes before trying again.",
        );
      else if (err.status === 400)
        setError(
          reset
            ? "Check the code and password. If the code expired, request another."
            : "Check your email address.",
        );
      else if (err.status === 503)
        setError("Email service is busy. Please try again shortly.");
      else
        setError(
          "Could not complete the request. Check your connection and try again.",
        );
    } finally {
      setBusy(false);
    }
  }

  function submit(event) {
    event.preventDefault();
    if (stage === "email") return send();
    const fields = new FormData(event.currentTarget);
    const password = fields.get("newPassword");
    if (!password.trim() || new TextEncoder().encode(password).length > 72)
      return setError("Use a nonblank password of at most 72 UTF-8 bytes.");
    if (password !== fields.get("confirmPassword"))
      return setError("The passwords do not match.");
    return send(password);
  }

  if (stage === "done")
    return (
      <div className="auth-form recovery">
        <div className="re-success" role="status">
          <CircleCheck size={32} />
          <strong>Password changed</strong>
          <p>
            Sign in with your new password. Previous sessions are no longer
            valid.
          </p>
        </div>
        <button
          type="button"
          className="auth-submit"
          onClick={() => open("login")}
        >
          Sign in
        </button>
      </div>
    );

  return (
    <form className="auth-form recovery" onSubmit={submit} aria-busy={busy}>
      <div className="re-progress" aria-hidden="true">
        <span />
        <span className={stage === "code" ? "filled" : ""} />
      </div>
      {stage === "email" ? (
        <>
          <p>Enter your account email to request a six-digit code.</p>
          <label htmlFor="re-email">Email</label>
          <input
            id="re-email"
            autoComplete="email"
            type="email"
            required
            maxLength={255}
            value={address}
            placeholder="you@example.com"
            readOnly={busy}
            onChange={(event) => setAddress(event.target.value)}
          />
        </>
      ) : (
        <>
          <div className="re-info" role="status">
            <MailCheck size={22} />
            <div>
              If <strong>{address}</strong> is registered, look for a code in
              your inbox or spam folder. It expires in 5 minutes.
            </div>
          </div>
          <div className="re-row">
            <button
              className="re-link"
              type="button"
              disabled={busy}
              onClick={() => {
                setStage("email");
                setError("");
                setCode("");
              }}
            >
              Change email
            </button>
            <Resend
              key={deadline}
              deadline={deadline}
              busy={busy}
              onSend={() => send()}
            />
          </div>
          <label htmlFor="re-code">Verification code</label>
          <input
            id="re-code"
            type="text"
            required
            inputMode="numeric"
            maxLength={6}
            pattern="[0-9]{6}"
            autoComplete="one-time-code"
            placeholder="000000"
            value={code}
            onChange={(event) =>
              setCode(event.target.value.replace(/[^0-9]/g, ""))
            }
          />
          <Secret name="newPassword" label="New password" />
          <Secret name="confirmPassword" label="Confirm password" />
        </>
      )}
      {error && (
        <p role="alert" className="re-error">
          {error}
        </p>
      )}
      <button type="submit" className="auth-submit" disabled={busy}>
        {busy
          ? "Please wait..."
          : stage === "code"
            ? "Reset password"
            : "Send code"}
      </button>
      <button
        type="button"
        className="re-back"
        disabled={busy}
        onClick={() => open("login")}
      >
        <ArrowLeft size={16} />
        Back to sign in
      </button>
    </form>
  );
}
