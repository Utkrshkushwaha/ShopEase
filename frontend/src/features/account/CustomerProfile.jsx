import { useState } from "react";
import { Pencil, Package, Heart, LogOut, Store, MapPin, LockKeyhole } from "lucide-react";
import "./profile.css";

export default function CustomerProfile({profile, email, act, open, busy, showWishlist, admin}) {
  const [editing, edit] = useState(false);
  const [note, notify] = useState("");
  const name = profile?.name?.trim() || "ShopEase member";
  const initials = name.split(/\s+/).slice(0,2).map(word => Array.from(word)[0]).join("").toUpperCase();

  async function save(event) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const get = field => form.get(field).trim();
    const data = { name: get("name"), phone: get("phone"), address: get("address") };
    if (data.name.length < 2) return notify("Enter at least two characters for your name.");
    notify("");
    if (await act("saveProfile", data)) {
      edit(false);
      notify("Your details are saved.");
    }
  }

  return <section className="my-profile">
    <div className="profile-id">
      <span aria-hidden="true">{initials}</span>
      <div><strong>{name}</strong><div>{profile?.email || email}</div></div>
    </div>
    {!profile ? <button className="pill" disabled={busy} onClick={() => act("profile")}>Load my profile</button>
    : editing ? <form onSubmit={save}>
      <label>Full name<input name="name" autoComplete="name" defaultValue={name} required minLength={2} maxLength={100}/></label>
      <label>Mobile number (optional)<input name="phone" autoComplete="tel-national" type="tel" inputMode="numeric"
        pattern="[0-9]{10}" title="Use 10 digits without a country code" placeholder="10 digits" defaultValue={profile.phone || ""}/></label>
      <label>Delivery address (optional)<textarea name="address" rows={3} autoComplete="street-address"
        maxLength={255} defaultValue={profile.address || ""}/></label>
      <div className="profile-buttons">
        <button type="button" disabled={busy} onClick={() => {edit(false); notify(""); open("account");}}>Cancel</button>
        <button className="pill" disabled={busy}>Save changes</button>
      </div>
    </form> : <>
      <div className="profile-heading"><h3>Personal details</h3>
        <button disabled={busy} onClick={() => { edit(true); notify(""); }}><Pencil size={15}/> Edit</button>
      </div>
      <dl>
        <dt>Mobile number</dt><dd>{profile.phone || "Not added"}</dd>
        <dt><MapPin size={15}/> Delivery address</dt><dd>{profile.address || "Not added"}</dd>
      </dl>
    </>}
    {note && <div role="status">{note}</div>}
    {!editing && <div className="profile-actions">
      {admin && <button disabled={busy} onClick={() => open("admin")}><Store size={18}/> Admin dashboard</button>}
      <button disabled={busy} onClick={() => act("history")}><Package size={18}/> My orders</button>
      <button disabled={busy} onClick={showWishlist}><Heart size={18}/> Wishlist</button>
      <button disabled={busy} onClick={() => open("changePassword")}><LockKeyhole size={18}/> Change password</button>
      <button disabled={busy} onClick={() => act("logout")}><LogOut size={18}/> Sign out</button>
    </div>}
  </section>;
}
