import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";

function SecretField({id, label, current = false}) {
  const [visible, setVisible] = useState(false);
  return <>
    <label htmlFor={id}>{label}</label>
    <div className="auth-password">
      <input id={id} name={id} type={visible ? "text" : "password"}
        autoComplete={current ? "current-password" : "new-password"}
        required minLength={current ? 1 : 8} />
      <button type="button" onClick={() => setVisible(!visible)}
        aria-label={(visible ? "Hide " : "Show ") + label.toLowerCase()}>
        {visible ? <EyeOff size={18}/> : <Eye size={18}/>}
      </button>
    </div>
  </>;
}

export default function ChangePassword({email, busy, act, open}) {
  const [error, setError] = useState("");
  function submit(event) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const currentPassword = values.get("currentPassword");
    const newPassword = values.get("newPassword");
    if (newPassword !== values.get("confirmation")) return setError("The new passwords don’t match.");
    if (newPassword === currentPassword) return setError("Choose a different password.");
    if (!newPassword.trim() || new TextEncoder().encode(newPassword).length > 72)
      return setError("Use a nonblank password of at most 72 UTF-8 bytes.");
    setError("");
    act("changePassword", {currentPassword, newPassword});
  }
  return <form className="auth-form" onSubmit={submit}>
    <p className="auth-subtitle">Use at least 8 characters. Changing your password signs you out on all devices.</p>
    <input type="hidden" autoComplete="username" value={email || ""} readOnly/>
    <SecretField id="currentPassword" label="Current password" current/>
    <SecretField id="newPassword" label="New password"/>
    <SecretField id="confirmation" label="Confirm new password"/>
    {error && <p role="alert">{error}</p>}
    <button className="auth-submit" disabled={busy}>{busy ? "Saving…" : "Update password"}</button>
    <button type="button" className="switch" disabled={busy} onClick={() => open("account")}>Back to account</button>
  </form>;
}
