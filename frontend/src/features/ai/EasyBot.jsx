import { useId } from "react";
import "./easyBot.css";

export default function EasyBot() {
  const id = useId().replace(/:/g, "");
  const paint = (name) => "url(#" + id + name + ")";
  return (
    <svg
      className="easy-bot"
      viewBox="0 0 100 104"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <radialGradient id={id + "shell"} cx=".42" cy=".23" r=".8">
          <stop stopColor="#fff" />
          <stop offset=".57" stopColor="#f6faff" />
          <stop offset=".87" stopColor="#c6d8ec" />
          <stop offset="1" stopColor="#8fa7c4" />
        </radialGradient>
        <linearGradient id={id + "glass"} x2=".3" y2="1">
          <stop stopColor="#3d5374" />
          <stop offset=".48" stopColor="#152744" />
          <stop offset="1" stopColor="#081427" />
        </linearGradient>
        <linearGradient id={id + "orange"} x2=".24" y2="1">
          <stop stopColor="#ffcf72" />
          <stop offset=".45" stopColor="#ff8a27" />
          <stop offset="1" stopColor="#e7500b" />
        </linearGradient>
        <linearGradient id={id + "iris"} x2="0" y2="1">
          <stop stopColor="#f2ffff" />
          <stop offset="1" stopColor="#55deff" />
        </linearGradient>
      </defs>
      <g className="easy-hover">
        <g transform="rotate(-6 49 49)">
          <path
            d="M32 29V23C32 1 64 1 64 23V29"
            fill="none"
            stroke={paint("orange")}
            strokeWidth="8"
          />
          <path
            d="M34 19C37 5 56 5 61 17"
            fill="none"
            stroke="#ffe3a2"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <rect
            x="2"
            y="38"
            width="92"
            height="28"
            rx="13"
            fill={paint("orange")}
          />
          <path
            d="M25 84Q24 65 48 64T71 84C70 105 27 105 25 84Z"
            fill={paint("shell")}
            stroke="#fff"
            strokeWidth="1.8"
          />
          <path
            d="M38 83Q48 95 58 83"
            fill="none"
            stroke="#f8771d"
            strokeWidth="4"
            strokeLinecap="round"
          />
          <path
            d="M26 78Q11 72 13 90Q16 98 23 90Z"
            fill={paint("shell")}
            stroke="#fff"
            strokeWidth="1.6"
          />
          <g className="easy-wave">
            <path
              d="M69 83Q87 82 89 67Q91 61 83 60Q74 62 69 83Z"
              fill={paint("shell")}
              stroke="#fff"
              strokeWidth="2"
            />
            <ellipse cx="82" cy="69" rx="4" ry="5" fill={paint("orange")} />
          </g>
          <rect
            x="9"
            y="21"
            width="78"
            height="56"
            rx="25"
            fill={paint("shell")}
            stroke="#fff"
            strokeWidth="2"
          />
          <rect
            x="16"
            y="30"
            width="64"
            height="40"
            rx="19"
            fill={paint("glass")}
            stroke="#95abc8"
            strokeWidth="1.6"
          />
          <path
            d="M24 40Q29 32 44 34"
            fill="none"
            stroke="#fff"
            opacity=".24"
            strokeWidth="2.5"
            strokeLinecap="round"
          />
          <g className="easy-eyes" fill={paint("iris")}>
            <rect x="30" y="41" width="8" height="15" rx="4" />
            <rect x="58" y="41" width="8" height="15" rx="4" />
          </g>
          <path
            d="M42 56Q48 63 54 56"
            fill="none"
            stroke="#a6f4ff"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M25 56h4m38 0h4"
            stroke="#ff9964"
            strokeWidth="3"
            strokeLinecap="round"
          />
        </g>
        <path
          className="easy-star"
          d="M86 4Q87 15 97 16Q87 17 86 28Q84 17 75 16Q84 15 86 4"
          fill="#ff9b38"
        />
      </g>
    </svg>
  );
}
