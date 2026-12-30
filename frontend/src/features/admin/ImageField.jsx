import { useRef } from "react";

async function compress(file) {
  if (
    !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
    file.size > 5 * 1024 * 1024
  )
    throw Error();
  const img = await createImageBitmap(file);
  try {
    const canvas = document.createElement("canvas");
    const scale = Math.min(1, 960 / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const data = canvas.toDataURL("image/jpeg", 0.86);
    if (data.length > 1000000) throw Error();
    return data;
  } finally {
    img.close();
  }
}
export default function ImageField({ value, change, warn, busy, processing }) {
  const file = useRef(null);
  const local = /^(data:|\/images\/)/.test(value);
  return (
    <fieldset
      disabled={busy}
      style={{
        padding: "12px 16px",
        border: "1px solid #d4dcea",
        borderRadius: 14,
        minWidth: 0,
        marginTop: 16,
      }}
    >
      <legend>Store image</legend>
      <label>
        Upload photo
        <input
          ref={file}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const selected = e.target.files?.[0];
            if (!selected) return;
            processing(true);
            try {
              change(await compress(selected));
            } catch {
              file.current.value = "";
              warn("Choose a JPG, PNG or WebP up to 5 MB.");
            } finally {
              processing(false);
            }
          }}
        />
      </label>
      <label>
        Or paste an HTTPS image URL
        <input
          type="url"
          maxLength={2048}
          pattern="https://.+"
          value={local ? "" : value}
          placeholder="https://…"
          onChange={(e) => {
            file.current.value = "";
            change(e.target.value.trim());
          }}
        />
      </label>
      <button
        className="switch"
        type="button"
        onClick={() => {
          file.current.value = "";
          change("");
        }}
      >
        Use automatic image
      </button>
    </fieldset>
  );
}
