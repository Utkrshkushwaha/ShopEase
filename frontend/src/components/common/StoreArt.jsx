import { studioPhoto } from "./studioPhoto";
import { useState } from "react";
const base = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api"
).replace(/\/$/, "");

export default function StoreArt({ art, src, width, onFail }) {
  const [render, setRender] = useState(null);
  const [plain, setPlain] = useState("");
  const [failed, setFailed] = useState("");
  const url = /^\/images\/[a-f0-9-]{36}$/.test(src)
    ? base + src
    : /^(https:\/\/|data:image\/jpeg;base64,)/i.test(src)
      ? src
      : "";
  if (!url || failed === url)
    return (
      <span
        aria-hidden="true"
        className="art"
        style={{ ...art.style, width }}
      />
    );
  const processed = render?.url === url ? render.photo : "";
  const cors = !processed && plain !== url && !url.startsWith("data:");
  return (
    <img
      key={url + (cors ? "cors" : "plain")}
      crossOrigin={cors ? "anonymous" : undefined}
      data-studio={processed ? "yes" : "no"}
      onLoad={(event) => {
        if (processed || plain === url) return;
        try {
          const photo = studioPhoto(event.currentTarget);
          if (photo) setRender({ url, photo });
        } catch {
          // Keep the original image if canvas access is unavailable.
        }
      }}
      className="art"
      alt=""
      referrerPolicy="no-referrer"
      src={processed || url}
      onError={() => {
        if (cors) {
          setPlain(url);
          return;
        }
        setFailed(url);
        onFail?.();
      }}
      style={{
        width,
        background: "none",
        maskImage: "none",
        borderRadius: 12,
        objectFit: "contain",
        height: "auto",
        aspectRatio: "1",
      }}
    />
  );
}
