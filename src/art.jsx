import React from "react";

const paths = {
  tag: "M3 4h9l9 9-8 8-10-10Z M7.5 8h.01",
  target:
    "M12 2v4m0 12v4M2 12h4m12 0h4 M20 12a8 8 0 1 0-16 0a8 8 0 1 0 16 0 M14 12a2 2 0 1 1-4 0a2 2 0 1 1 4 0",
  swap: "M4 8h16l-4-4M20 16H4l4 4",
  go: "M5 12h14m-6-6 6 6-6 6",
  plus: "M4 12h16M12 4v16",
  minus: "M4 12h16",
  check: "M4 12l5.5 5L20 6",
  down: "m6 9 6 6 6-6",
  laptop: "M4 16V5h16v11 M2 18h20l-1 2H3Z",
  close: "M5 5l14 14M5 19 19 5",
  code: "m7 6-5 6 5 6m10-12 5 6-5 6M14 3l-4 18",
  copy: "M9 8h11v13H9zM5 16H3V3h11v2",
  paper: "M5 3h14v18l-3-2-4 2-4-2-3 2ZM9 8h6m-6 4h6",
  save: "M12 3v12m5-5-5 5-5-5M4 15v5h16v-5",
  pen: "m3 21 1-5L17 3l4 4L8 20ZM14 6l4 4",
  alert: "M12 8v5m0 3h.01M21 12a9 9 0 1 0-18 0a9 9 0 1 0 18 0",
  rows: "M4 6h3m4 0h9M4 12h3m4 0h9M4 18h3m4 0h9",
  box: "M4 5h16v15H4zM4 10h16m-12 4h3",
  search: "M17 10a7 7 0 1 0-14 0a7 7 0 1 0 14 0M15 15l6 6",
  bolt: "M14 2 4 14h7l-1 8L20 9h-7Z",
  user: "M16 7a4 4 0 1 0-8 0a4 4 0 1 0 8 0M4 21v-3c0-7 16-7 16 0v3",
  lock: "M5 11h14v10H5zM8 11V8a4 4 0 1 1 8 0v3M12 15v2",
  undo: "M5 9V3M5 9h6M5 9a8 8 0 1 1 1 9",
  monitor: "M3 4h18v13H3zm9 13v4m-4 0h8",
  Battery: "M3 6h16v12H3zM22 10v4M7 10v4M11 10v4M15 10v4",
  Storage: "M5 4h14l3 11v5H2v-5zM2 15h20M6 18h1",
  Ports: "M5 4h14v9l-4 4H9l-4-4zM12 17v5M9 8v3m6-3v3",
  Screen: "M3 4h18v13H3zm9 13v4m-4 0h8m1-12-3 3m8-5-5 5",
};
export function Icon({ name, n = 18 }) {
  return (
    <svg
      width={n}
      height={n}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
export function Mark() {
  return (
    <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
      <path fill="#f85729" d="M0 3Q0 0 3 0H22L36 14V33Q36 36 33 36H3Q0 36 0 33Z" />
      <path
        d="M10 8v20h10a5.6 5.6 0 0 0 0-11h-8m-2-9h7a4.6 4.6 0 0 1 0 9"
        fill="none"
        stroke="white"
        strokeWidth="3.6"
      />
      <circle cx="27.4" cy="12.2" r="1.65" fill="#fff" />
    </svg>
  );
}
const shade = (id) => "url(#" + id + ")";

function LCD({ prefix }) {
  const p = prefix + "-";
  return (
    <>
      <defs>
        <linearGradient id={p + "sky"} x1="0" y1=".9" x2="1" y2=".05">
          <stop stopColor="#f7bb72" />
          <stop offset=".5" stopColor="#ff935b" />
          <stop offset="1" stopColor="#e24e29" />
        </linearGradient>
        <clipPath id={p + "mask"}>
          <rect x="0" y="0" width="190" height="110" rx="4" />
        </clipPath>
      </defs>
      <g clipPath={shade(p + "mask")}>
        <rect width="190" height="110" fill={shade(p + "sky")} />
        <circle cx="130" cy="50" r="32" fill="#ffe0a1" />
        <path d="M0 87Q41 42 98 63T202 42V110H0Z" fill="#fb7443" />
        <path d="M0 68Q40 46 100 82T202 58V110H0Z" fill="#a93d37" />
        <path d="M0 59C56 92 81 100 190 73V110H0Z" fill="#28294d" />
        <path d="M-20 111Q28 65 152 100T204 88V120H-20Z" fill="#131b32" />
        {Array.from({ length: 16 }, (_, i) => (
          <path
            key={i}
            d={
              "M-10 " +
              (60 + i * 1.6) +
              "C40 " +
              (91 + i * 1.3) +
              " 81 " +
              (100 + i * 1.4) +
              " 204 " +
              (68 + i * 1.2)
            }
            stroke="#dd8c68"
            opacity=".31"
            fill="none"
            strokeWidth=".52"
          />
        ))}
        <path d="M8 6H27M165 6h7m3 0h6" stroke="white" strokeWidth="1.5" opacity=".78" />
      </g>
    </>
  );
}

// Original SVG sketches. No seller photo, brand asset or remote request.
export function Computer({ machine, slot, small = false }) {
  const prefix = React.useId().replace(/[^a-zA-Z0-9_-]/g, "") + slot;
  const ref = (name) => shade(prefix + name);
  const laptop = machine?.startsWith("MacBook");
  const tall = machine === "Mac Studio" || machine === "Mac Pro";
  return (
    <svg
      className={"machine-art" + (small ? " thumb" : "")}
      viewBox="0 0 360 178"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={prefix + "top"} x1=".2" y1="0" x2=".9" y2="1">
          <stop stopColor="#fbfbfa" />
          <stop offset=".45" stopColor="#dfe1e3" />
          <stop offset="1" stopColor="#b7bfc2" />
        </linearGradient>
        <linearGradient id={prefix + "front"} x1=".01" y1=".26" x2=".99" y2=".18">
          <stop stopColor="#abb6b9" />
          <stop offset=".047" stopColor="#f9f9f4" />
          <stop offset=".24" stopColor="#d8dede" />
          <stop offset=".55" stopColor="#c9d0d2" />
          <stop offset=".65" stopColor="#a6b0b5" />
          <stop offset=".72" stopColor="#69747a" />
          <stop offset="1" stopColor="#939fa6" />
        </linearGradient>
        <linearGradient id={prefix + "deck"} x1=".28" y1="1" x2=".9" y2="0">
          <stop stopColor="#e0e2e1" />
          <stop offset="1" stopColor="#8a959e" />
        </linearGradient>
        <radialGradient id={prefix + "shadow"}>
          <stop stopColor="#23312d" stopOpacity=".5" />
          <stop offset="1" stopColor="#23312d" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse cx="181" cy={laptop ? 153 : 143} rx="147" ry="20" fill={ref("shadow")} />
      {!machine ? (
        <g transform="translate(118 31)">
          <rect
            width="125"
            height="110"
            rx="22"
            stroke="#294d49"
            strokeDasharray="6 4"
            strokeWidth="1.5"
          />
          <text x="63" y="75" textAnchor="middle" fontFamily="Georgia" fontSize="65" fill="#294d49">
            ?
          </text>
        </g>
      ) : laptop ? (
        <>
          <g transform="translate(29,1)">
            <path
              d="M76 30Q76 23 83 22L252 10Q261 10 262 18L269 127 85 141Z"
              stroke="#5c6166"
              fill="#484e53"
              strokeWidth="2"
            />
            <path
              d="M79 31Q79 25 84 24L254 11Q261 10 262 19L270 127 86 142Z"
              stroke="#030b0f"
              fill="#121317"
              strokeWidth="2"
            />
            <g transform="matrix(.91 -.069 .071 .95 84 29)">
              <LCD prefix={prefix} />
            </g>
            <path d="m269 126-64 41-189-19-4-7 78-17Z" fill="#899396" />
            <path d="m11 140 77-16 181 1-55 32-190-10q-13-1-13-7" fill={ref("front")} />
            <path d="m11 140 76-20 180-2-53 34-201-10Z" fill={ref("top")} stroke="#8b949a" />
            <path d="m53 134 46-13 155-1-33 17Z" fill={ref("deck")} />
            {Array.from({ length: 5 }, (_, j) => (
              <g
                key={j}
                transform={"matrix(.96 .010 -1 .215 " + (96 - 7 * j) + " " + (121 + 2.9 * j) + ")"}
              >
                {Array.from({ length: 14 }, (_, i) => (
                  <rect
                    key={i}
                    x={i * 11.1}
                    y="0"
                    width="9.7"
                    height="10"
                    rx="1.6"
                    fill="#292c32"
                  />
                ))}
              </g>
            ))}
            <path d="m85 143 17-7 63 2-15 8Z" stroke="#a4aaad" strokeWidth="1" />
            <path d="m95 146 40 2-4 2-32-1Z" fill="#657277" />
            <path
              d="M260 125l-10 6M245 134l-5 3"
              stroke="#46515b"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </g>
        </>
      ) : machine === "iMac" ? (
        <g transform="translate(73 4)">
          <path d="M100 114h24l3 35 18 9H79l15-9Z" fill={ref("deck")} />
          <rect width="217" height="133" y="8" rx="9" fill="#e4e8e7" stroke="#bac8c8" />
          <g transform="translate(7 14) scale(1.07 .96)">
            <LCD prefix={prefix} />
          </g>
          <rect width="217" y="122" height="18" rx="3" fill="#b0caca" />
        </g>
      ) : machine === "Mac Pro" ? (
        <g transform="translate(133 14)">
          <path d="M8 21V5h72v16m-69 100v24m65-24v24" stroke="#909b9c" strokeWidth="7" />
          <rect width="91" y="14" height="121" rx="8" fill={ref("front")} />
          {Array.from({ length: 9 }, (_, i) => (
            <path
              key={i}
              d={"M9 " + (27 + i * 11) + "H84"}
              stroke="#4c5a60"
              strokeDasharray="5 4"
              strokeWidth="5"
              opacity=".8"
            />
          ))}
        </g>
      ) : (
        <g transform={tall ? "translate(0 -11)" : "translate(0 9)"}>
          <path d="M91 107Q96 140 183 142T263 106" fill="#4c5c5d" />
          <path
            d="M69 74 292 59v46Q292 113 278 117L197 140Q184 145 165 142L86 132Q69 130 69 119Z"
            fill={ref("front")}
          />
          {tall && (
            <path
              d="M69 45 292 38v69Q292 114 278 118L197 141Q184 146 165 143L86 133Q69 131 69 120Z"
              fill={ref("front")}
            />
          )}
          <g transform={tall ? "translate(0 -23)" : ""}>
            <path
              d="M77 67 159 34Q171 30 188 30L279 46Q307 56 282 66L195 97Q182 102 162 101L82 89Q59 82 77 67Z"
              fill={ref("top")}
              stroke="#f6f8f7"
              strokeWidth="1.4"
            />
            <path d="m154 61 18-6 22 3 6 6-19 8-20-2Z" fill="#9aa6ae" opacity=".34" />
            <path d="m160 61 14-5 14 2-14 6zm8 6 13-5 15 2-14 6Z" fill="#79868e" opacity=".8" />
          </g>
          <ellipse cx="168" cy="117" rx="2.2" ry="2.3" fill="#fff" />
          <path
            d="M204 121 215 118M222 116 231 113M243 109 264 103"
            stroke="#293a40"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <path d="M87 132 165 142" stroke="#e7e7e7" strokeWidth="1.2" opacity=".65" />
        </g>
      )}
    </svg>
  );
}
