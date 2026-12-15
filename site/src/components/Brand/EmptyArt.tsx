import {
  FiCalendar,
  FiCheck,
  FiMonitor,
  FiSearch,
  FiZap,
} from "react-icons/fi";

const icons = {
  calendar: FiCalendar,
  tasks: FiCheck,
  search: FiSearch,
  devices: FiMonitor,
  automations: FiZap,
};

export default function EmptyArt({ kind }: { kind: keyof typeof icons }) {
  const Icon = icons[kind];
  return (
    <svg
      className="empty-art"
      viewBox="0 0 168 110"
      width="148"
      height="97"
      aria-hidden="true"
    >
      <ellipse cx="82" cy="91" rx="68" ry="8" fill="var(--cv-primary-soft)" />
      <g fill="var(--cv-primary)" opacity=".6">
        <path d="M23 44q1 8 8 8-7 1-8 9-1-8-8-9 7-1 8-8M140 15q1 9 9 10-8 0-9 10-1-9-9-10 8-1 9-10" />
        <circle cx="38" cy="24" r="2" />
        <circle cx="146" cy="60" r="2" />
      </g>
      <rect
        x="47"
        y="18"
        width="65"
        height="72"
        rx="9"
        fill="#92a3ff"
        transform="rotate(-13 79 54)"
      />
      <g transform="rotate(8 84 50)">
        <rect
          x="55"
          y="10"
          width="64"
          height="79"
          rx="9"
          fill="#f9fbff"
          stroke="#a1b0ff"
          strokeWidth="1.5"
        />
        <path
          d="M68 29h23"
          stroke="#657bf8"
          strokeWidth="5"
          strokeLinecap="round"
        />
        <path
          d="M68 43h36M68 55h36M68 67h19"
          stroke="#ced6ff"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </g>
      <circle
        cx="113"
        cy="76"
        r="21"
        fill="#4355ed"
        stroke="var(--cv-surface)"
        strokeWidth="3"
      />
      <Icon
        x="102"
        y="65"
        width="22"
        height="22"
        color="white"
        strokeWidth="2.4"
      />
    </svg>
  );
}
