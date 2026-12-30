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
      <img src={shoe} alt="Illustration of a cream and orange running shoe" />
    </section>
  );
}
