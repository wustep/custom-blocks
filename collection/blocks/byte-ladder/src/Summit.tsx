// A woodcut of the summit above the treeline.
export function Summit() {
  return (
    <svg className="summit" viewBox="0 0 360 120" aria-hidden="true">
      <defs>
        <pattern
          id="scree"
          width="4"
          height="4"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(35)"
        >
          <path d="M0 0V4" stroke="currentColor" strokeWidth="1.5" />
        </pattern>
        <path id="fir" d="M0 0l-4 8h2l-4 7h4l-5 8h14l-5-8h4l-4-7h2Z" />
      </defs>
      <circle cx="271" cy="56" r="35" fill="var(--sun)" />
      <path
        d="M32 120l69-41 22 6 47-30 29 5 35-12 36 10 27 11 42-27 21 7v71Z"
        fill="currentColor"
        opacity=".17"
      />
      <path d="M80 120l131-88 25 27 14 5 28 25 8 1 41 30Z" fill="var(--paper)" />
      <path
        d="M80 120l131-88 25 27 14 5 28 25 8 1 41 30Z"
        stroke="currentColor"
        strokeWidth="1.5"
        fill="none"
      />
      <path
        d="M211 32l-18 34-10 2-21 25 26-19 8 3 16-24-8 40-16 27h144l-60-36-13-10-10-10-12-4Z"
        fill="currentColor"
      />
      <path
        d="M212 34l15 32 4-1 16 21 8 1 26 21-29-36-17-12ZM215 53l5 34 6-6 5 16-14 3Z"
        fill="var(--paper)"
        opacity=".8"
      />
      <path
        d="M55 120l142-77-34 35-61 42Zm80 0 48-43-27 43Zm44 0 29-46-12 46Z"
        fill="url(#scree)"
      />
      <path d="M210 32V9" stroke="var(--ink)" strokeWidth="2" />
      <path d="M211 9l22 5-22 6Z" fill="var(--orange)" />
      <path d="M0 120q66-26 109-10t122 0l129-31v41Z" fill="currentColor" opacity=".6" />
      <g fill="currentColor">
        {Array.from({ length: 32 }, (_, i) => (
          <use
            key={i}
            href="#fir"
            transform={
              "translate(" +
              (355 - i * 5) +
              " " +
              (56 + i * 1.87 + ((i * 17) % 13)) +
              ") scale(" +
              (1.7 - 0.035 * i) +
              ")"
            }
          />
        ))}
        <path d="M225 120l135-45v45Z" />
      </g>
      <path
        d="M87 45q5-3 10 1 5-6 11-5m9-11q5-3 9 1 5-6 10-5"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </svg>
  )
}
