// Original, title-seeded two-colour prints. No poster requests or remote artwork.
const palettes = [
  ["#263854", "#acdad6", "#f9e8bf"],
  ["#e19050", "#402b48", "#ffdf93"],
  ["#26574f", "#ec9c79", "#ffebba"],
  ["#172d54", "#78afd8", "#f4dfa9"],
  ["#a14444", "#f2bf98", "#fbecc8"],
  ["#854126", "#f7b46d", "#fff0bb"],
]
function Seascape() {
  return (
    <>
      <circle cx="226" cy="78" r="56" fill="var(--light)" />
      <path d="M0 88L56 78 88 80 129 98 206 112 0 130ZM360 58L310 70 286 88 231 99 201 119 360 139Z" />
      <path d="M0 104H360V180H0Z" />
      {Array.from({ length: 11 }, (_, i) => (
        <path
          key={i}
          d={
            "M0 " +
            (106 + i * 7) +
            " Q85 " +
            (110 + i * 7) +
            " 182 " +
            (106 + i * 7) +
            "T360 " +
            (106 + i * 7)
          }
          fill="none"
          stroke="var(--ground)"
          strokeWidth={3 - i * 0.16}
        />
      ))}
      {Array.from({ length: 8 }, (_, i) => (
        <rect
          key={i}
          x={185 + i * 4 + 7 * Math.sin(i * 4)}
          y={107 + i * 7}
          width={83 - i * 9}
          height="3"
          fill="var(--light)"
        />
      ))}
      <g fill="var(--light)" transform="translate(88,54)">
        <path d="M0 57H54L45 63H8ZM26 0V52H0ZM30 12L51 52H30Z" />
      </g>
      <path
        d="M47 30q7 0 10 5q5-6 11-6m10 15q6 0 9 4q4-6 10-6"
        stroke="currentColor"
        strokeWidth="2"
        fill="none"
      />
    </>
  )
}

function Orbit() {
  return (
    <>
      {Array.from({ length: 44 }, (_, i) => (
        <circle
          key={i}
          cx={(i * 97 + 7) % 360}
          cy={(i ** 2 * 31 + 15) % 180}
          r={i % 4 === 0 ? 1.4 : 0.7}
          fill="var(--light)"
        />
      ))}
      <g transform="rotate(-22 180 90)">
        {[0, 1, 2, 3].map((i) => (
          <ellipse
            key={i}
            cx="180"
            cy="90"
            rx={108 + i * 30}
            ry={29 + i * 12}
            stroke="currentColor"
            fill="none"
            strokeWidth="1"
          />
        ))}
        <circle cx="180" cy="90" r="63" fill="var(--light)" />
        <circle cx="203" cy="77" r="54" />
        <path d="M72 90a108 29 0 0 0 216 0" fill="none" stroke="var(--ground)" strokeWidth="5" />
        <path d="M72 90a108 29 0 0 0 216 0" fill="none" stroke="var(--light)" strokeWidth="1.5" />
        <circle cx="72" cy="90" r="7" fill="var(--light)" />
      </g>
    </>
  )
}
function Arches() {
  return (
    <>
      <circle cx="255" cy="60" r="36" fill="var(--light)" />
      {Array.from({ length: 7 }, (_, i) => (
        <path
          key={i}
          d="M0 188V83A68 68 0 0 1 136 83V188"
          transform={"translate(" + (i * 28 - 28) + "," + i * 7 + ")"}
          strokeWidth="6"
          fill="var(--ground)"
          stroke="currentColor"
        />
      ))}
      <path d="M151 180V130A57 57 0 0 1 265 130V180Z" />
      <path d="M110 176H289L238 119H202Z" fill="var(--light)" />
      {Array.from({ length: 7 }, (_, i) => (
        <rect
          key={i}
          fill="var(--ground)"
          x="82"
          y={124 + i * i * 1.45}
          width="218"
          height={i * 0.7 + 1}
        />
      ))}
    </>
  )
}
function printIndex(title: string) {
  let h = 0
  for (const ch of title) h = Math.imul(h, 31) + ch.charCodeAt(0)
  return Math.abs(h) % palettes.length
}
const prints = [Orbit, Seascape, Arches, Orbit, Arches, Seascape]
export function Artwork({ title, other }: { title: string; other?: string }) {
  let index = printIndex(title)
  if (other && prints[index] === prints[printIndex(other)]) index = (index + 1) % prints.length
  const Print = prints[index]
  const [ground, ink, light] = palettes[index]
  return (
    <svg
      className="print"
      viewBox="0 0 360 180"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      style={
        {
          background: ground,
          color: ink,
          "--light": light,
          "--ground": ground,
        } as React.CSSProperties
      }
      fill="currentColor"
    >
      <Print />
    </svg>
  )
}
