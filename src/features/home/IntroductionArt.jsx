import React from "react";

export default function IntroductionArt() {
  return (
    <svg
      className="introduction-illustration"
      viewBox="0 0 720 420"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient
          id="arena-blue"
          x1="40"
          y1="80"
          x2="620"
          y2="410"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#2866c0" />
          <stop offset="1" stopColor="#10254b" />
        </linearGradient>
        <linearGradient
          id="ball-gold"
          x1="410"
          y1="180"
          x2="600"
          y2="370"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#ffe58c" />
          <stop offset=".45" stopColor="#e9a836" />
          <stop offset="1" stopColor="#bd5b21" />
        </linearGradient>
        <linearGradient
          id="controller-blue"
          x1="150"
          y1="150"
          x2="400"
          y2="350"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#edf6ff" />
          <stop offset="1" stopColor="#7ca5e0" />
        </linearGradient>
      </defs>
      <path
        d="M205 0h290L340 420H45L205 0Z"
        fill="url(#arena-blue)"
        opacity=".8"
      />
      <path d="M545-40h29L400 450h-29L545-40Z" fill="#236de1" />
      <path d="M591-40h12L429 450h-12L591-40Z" fill="#e84150" />
      <path d="M620-40h6L452 450h-6L620-40Z" fill="#f5cb32" />
      <g
        transform="translate(357 207) rotate(-25) skewX(-12)"
        stroke="#81b9ff"
        strokeOpacity=".32"
        strokeWidth="2"
      >
        <rect x="-240" y="-130" width="480" height="260" rx="2" />
        <path d="M0-130v260M-240-65h80V65h-80m480-130h-80V65h80" />
        <circle r="58" />
        <path d="M-160-65a87 87 0 0 1 0 130m320-130a87 87 0 0 0 0 130" />
      </g>
      <ellipse cx="497" cy="371" rx="115" ry="18" fill="#081b3a" opacity=".5" />
      <g transform="rotate(17 506 282)">
        <circle
          cx="506"
          cy="282"
          r="98"
          fill="url(#ball-gold)"
          stroke="#ffde85"
          strokeWidth="2"
        />
        <g stroke="#6d3b1e" strokeWidth="4" strokeOpacity=".85">
          <path d="M408 282h196M506 184v196M438 212c85 30 85 110 0 140M574 212c-85 30-85 110 0 140" />
        </g>
        <path
          d="M431 240a84 84 0 0 1 93-39"
          stroke="#fff3bd"
          strokeWidth="3"
          strokeLinecap="round"
          opacity=".8"
        />
      </g>
      <g transform="translate(47 20) rotate(-14 275 245)">
        <path
          d="M208 179c-37-18-67 2-76 39l-17 68c-9 36 19 54 41 30l39-43h121l38 43c23 24 51 7 42-30l-17-68c-9-37-40-57-76-39Z"
          fill="#081a36"
          transform="translate(3 12)"
          opacity=".55"
        />
        <path
          d="M208 179c-37-18-67 2-76 39l-17 68c-9 36 19 54 41 30l39-43h121l38 43c23 24 51 7 42-30l-17-68c-9-37-40-57-76-39Z"
          fill="url(#controller-blue)"
          stroke="#ebf5ff"
          strokeWidth="3"
        />
        <path
          d="M169 205h14v14h14v14h-14v14h-14v-14h-14v-14h14Z"
          fill="#173962"
        />
        <circle cx="332" cy="209" r="8" fill="#e84150" />
        <circle cx="349" cy="226" r="8" fill="#e7b82b" />
        <circle cx="315" cy="226" r="8" fill="#2259a1" />
        <circle cx="332" cy="243" r="8" fill="#187c78" />
        <circle
          cx="221"
          cy="252"
          r="17"
          fill="#1c467f"
          stroke="#638dca"
          strokeWidth="3"
        />
        <circle
          cx="284"
          cy="252"
          r="17"
          fill="#1c467f"
          stroke="#638dca"
          strokeWidth="3"
        />
        <path
          d="M239 211h10m15 0h10"
          stroke="#466c9e"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <path
        d="m528 70 45-26m-409 286-53 31"
        stroke="#83baf9"
        strokeWidth="3"
        strokeLinecap="round"
        opacity=".7"
      />
    </svg>
  );
}
