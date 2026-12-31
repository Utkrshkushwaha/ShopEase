import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import "./auth.css";

export default function AccountForm({
  register, act, busy, open, email
}) {
  const [show, setShow] = useState(false);

  function submit(e) {
    e.preventDefault();

    const f = new FormData(e.currentTarget);

    const data = {
      email: f.get("email").trim(),
      password: f.get("password")
    };

    if (register) {
      data.name = f.get("name").trim();
      data.phone = f.get("phone").trim();
      data.address = f.get("address").trim();
    }

    act(register ? "register" : "login", data);
  }

  return (
    <form className="auth-form" onSubmit={submit}>
      <p className="auth-subtitle">
  {register
    ? "Create your account and start shopping."
    : "Sign in to your ShopEase account."}
</p>

      {register && (
        <label>
          Full name
          <input name="name" required
            autoComplete="name"
            maxLength={100}
            pattern=".*\S.*"
            placeholder="Enter your full name" />
        </label>
      )}

      <label>
        Email
        <input type="email" name="email"
          autoComplete="username"
          defaultValue={email}
          placeholder="you@example.com" required />
      </label>

      {register && (
        <>
          <label>
            Mobile number
            <input type="tel" name="phone"
              inputMode="numeric"
              autoComplete="tel-national"
              pattern="[0-9]{10}"
              maxLength={10}
              placeholder="10-digit mobile number"
              required />
          </label>

          <label>
            Address
            <input name="address"
              autoComplete="street-address"
              pattern=".*\S.*"
              maxLength={255}
              placeholder="Enter your address"
              required />
          </label>
        </>
      )}

      <label htmlFor="auth-password">Password</label>

      <div className="auth-password">
        <input id="auth-password"
          name="password"
          type={show ? "text" : "password"}
          autoComplete={register ? "new-password" : "current-password"}
          minLength={register ? 8 : 1}
          placeholder={register ? "Minimum 8 characters" : "Enter password"}
          required />

        <button type="button"
          aria-label={show ? "Hide password" : "Show password"}
          onClick={() => setShow(!show)}>
          {show ? <EyeOff size={19}/> : <Eye size={19}/>}
        </button>
      </div>

      {!register && (
        <button type="button" className="re-link re-forgot" disabled={busy}
          onClick={() => open("recovery")}>
          Forgot password?
        </button>
      )}

      <button className="auth-submit" disabled={busy}>
        {busy ? "Please wait..." :
          register ? "Create account" : "Sign in"}
      </button>

      <button type="button"
        className="switch"
        disabled={busy}
        onClick={() => open(register ? "login" : "register")}>
        {register ? "Already have an account? Sign in" : "Create account"}
      </button>
    </form>
  );
}

