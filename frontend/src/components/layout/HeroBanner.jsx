import { ArrowRight } from "lucide-react";
import shoe from "../../assets/runner.webp";

export default function HeroBanner({ footwear, browse }) {
  return (
    <section className="campaign">
      <div>
        <strong>THE FOOTWEAR EDIT</strong>
        <h1>
          Step into
          <br />
          your <em>stride.</em>
        </h1>
        <p>Everyday sneakers for life on the move.</p>
        <button
          className="pill"
          onClick={() =>
            footwear
              ? browse({ category: footwear })
              : document.getElementById("products").scrollIntoView()
          }
        >
          {footwear ? "Shop footwear" : "Shop products"}{" "}
          <ArrowRight size={19} />
        </button>
      </div>
      <img
        width={1536}
        height={1024}
        fetchPriority="high"
        loading="eager"
        sizes="(max-width: 760px) min(90vw, 400px), min(52vw, 864px)"
        srcSet={`/runner-420.webp 420w, /runner-768.webp 768w, /runner-1152.webp 1152w, ${shoe} 1536w`}
        src={shoe} alt="Illustration of a cream and orange running shoe" />
    </section>
  );
}
