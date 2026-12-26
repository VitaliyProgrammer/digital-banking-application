import type { ReactNode } from 'react';

/* The stroke icons of the approved mockup. */

interface IconProps {
  size?: number;
}

function Icon({
  size = 18,
  strokeWidth,
  children,
}: IconProps & { strokeWidth: number; children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {children}
    </svg>
  );
}

export const PlusIcon = () => (
  <Icon strokeWidth={2.4}>
    <path d="M12 5v14M5 12h14" />
  </Icon>
);

/** An arrow back to the message being answered. */
export const ReplyIcon = () => (
  <svg
    width="18"
    height="18"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 6 6v4" />
  </svg>
);

export const SendIcon = () => (
  <Icon strokeWidth={2.4}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Icon>
);

export const PayIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
    <path d="M9 8h6M9 12h6" />
  </Icon>
);

export const ExchangeIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M7 7h12l-3-3M17 17H5l3 3" />
  </Icon>
);

export const LockIcon = () => (
  <Icon size={15} strokeWidth={2.2}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V7a4 4 0 0 1 8 0v4" />
  </Icon>
);

/** The large padlock over a blocked card. */
export const PadlockIcon = () => (
  <svg width="42" height="42" viewBox="0 0 42 42" fill="none" aria-hidden="true">
    <path d="M13 19v-6a8 8 0 0 1 16 0v6" stroke="currentColor" strokeWidth="3.6" strokeLinecap="round" />
    <path
      fillRule="evenodd"
      d="M13 17.500h16a5 5 0 0 1 5 5V32a5 5 0 0 1-5 5H13a5 5 0 0 1-5-5v-9.500a5 5 0 0 1 5-5Zm8 5.500a2.8 2.8 0 0 0-1.400 5.200V31a1.400 1.400 0 0 0 2.8 0v-2.800A2.8 2.8 0 0 0 21 23Z"
      fill="currentColor"
    />
  </svg>
);

export const PinIcon = () => (
  <Icon size={15} strokeWidth={2.2}>
    <circle cx="6" cy="12" r="1.6" />
    <circle cx="12" cy="12" r="1.6" />
    <circle cx="18" cy="12" r="1.6" />
  </Icon>
);

export const ChevronIcon = ({ className }: { className?: string }) => (
  <svg
    className={className}
    width="16"
    height="16"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.4"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
  >
    <path d="M6 9l6 6 6-6" />
  </svg>
);

export const CopyIcon = () => (
  <Icon size={17.5} strokeWidth={2}>
    <rect x="9" y="9" width="11" height="11" rx="2.5" />
    <path d="M5 15V6a2 2 0 0 1 2-2h9" />
  </Icon>
);

export const EyeIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
    <circle cx="12" cy="12" r="2.8" />
  </Icon>
);

export const DownloadIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M12 4v11M7.5 11l4.5 4.5 4.5-4.5M5 20h14" />
  </Icon>
);

/** A paper receipt with its torn edge. */
export const ReceiptPaperIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M6 3h12v18l-2-1.6-2 1.6-2-1.6-2 1.6-2-1.6L6 21zM9.5 8h5M9.5 12h5" />
  </Icon>
);

export const JarIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M7 3h10M8 3v3.5C6 7.5 5 9 5 11v7a3 3 0 0 0 3 3h8a3 3 0 0 0 3-3v-7c0-2-1-3.5-3-4.5V3M5 13h14" />
  </Icon>
);

export const CheckIcon = ({ size = 16 }: IconProps) => (
  <Icon size={size} strokeWidth={2.6}>
    <path d="M5 12.5l4.5 4.5L19 7.5" />
  </Icon>
);

export const CalendarIcon = () => (
  <Icon size={19} strokeWidth={2}>
    <rect x="4" y="5" width="16" height="16" rx="3" />
    <path d="M4 10h16M8.500 3v4M15.500 3v4" />
  </Icon>
);

export const CrossIcon = ({ size = 16 }: IconProps) => (
  <Icon size={size} strokeWidth={2.6}>
    <path d="M6 6l12 12M18 6L6 18" />
  </Icon>
);

export const ClockIcon = ({ size = 16 }: IconProps) => (
  <Icon size={size} strokeWidth={2.2}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Icon>
);

/* What a bill pays for. */

export const BoltIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M13 3L5 14h6l-1 7 8-11h-6z" />
  </Icon>
);

export const DropIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M12 3c4 5 6 7.6 6 11a6 6 0 0 1-12 0c0-3.4 2-6 6-11z" />
  </Icon>
);

export const FlameIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-2 1-3.5 2-4.5 0 1.5 1 2.5 2 2.5 1.5-2 1-5 2-9z" />
  </Icon>
);

/** A radiator on its feet with the warmth rising from it; a little larger, it has more lines than the others. */
export const HeatingIcon = () => (
  <Icon size={22} strokeWidth={2}>
    <path d="M7 7.5c-1.6-1.5 1.6-2.7 0-5.5M12 7.5c-1.6-1.5 1.6-2.7 0-5.5M17 7.5c-1.6-1.5 1.6-2.7 0-5.5" />
    <rect x="3" y="11" width="18" height="9" rx="2.5" />
    <path d="M7.5 11v9M12 11v9M16.5 11v9M6 20v2M18 20v2" />
  </Icon>
);

export const TvIcon = () => (
  <Icon strokeWidth={2}>
    <rect x="3" y="7" width="18" height="12" rx="2.5" />
    <path d="m8 3 4 4 4-4M8 22h8" />
  </Icon>
);

export const WasteIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13M10 11v5M14 11v5" />
  </Icon>
);

export const MeterIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M4 18a9 9 0 1 1 16 0M12 14l4-5M8 21h8" />
    <circle cx="12" cy="14" r="1" />
  </Icon>
);

/** Any other service of a home. */
export const HomeServiceIcon = () => (
  <Icon strokeWidth={2}>
    <path d="m3 11 9-7 9 7M5.5 9.5V20h13V9.5M12 12v5M9.5 14.5h5" />
  </Icon>
);

export const WifiIcon = () => (
  <Icon strokeWidth={2}>
    <path d="M3 9.5a13 13 0 0 1 18 0M6.5 13a8 8 0 0 1 11 0M9.5 16.5a3.5 3.5 0 0 1 5 0M12 20h.01" />
  </Icon>
);

export const PhoneIcon = () => (
  <Icon strokeWidth={2}>
    <rect x="7" y="3" width="10" height="18" rx="2.5" />
    <path d="M11 17.5h2" />
  </Icon>
);
