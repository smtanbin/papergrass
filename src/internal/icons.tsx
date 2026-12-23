import * as React from 'react';

const make = (d: string) =>
  function Icon(props: React.SVGProps<SVGSVGElement>) {
    return (
      <svg width="1em" height="1em" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6"
        strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false" {...props}>
        <path d={d} />
      </svg>
    );
  };

export const CloseIcon = make('M4 4l8 8M12 4l-8 8');
export const CheckIcon = make('M3 8.5l3.2 3L13 4.5');
export const MinusIcon = make('M3.5 8h9');
export const PlusIcon = make('M8 3v10M3 8h10');
export const ChevronDown = make('M4 6l4 4 4-4');
export const ChevronUp = make('M4 10l4-4 4 4');
export const ChevronRight = make('M6 4l4 4-4 4');
export const ChevronLeft = make('M10 4L6 8l4 4');
export const ChevronsLeft = make('M8 4L4 8l4 4M12 4L8 8l4 4');
export const ChevronsRight = make('M4 4l4 4-4 4M8 4l4 4-4 4');
export const ArrowUp = make('M8 13V3M4 7l4-4 4 4');
export const ArrowDown = make('M8 3v10M4 9l4 4 4-4');
export const SearchIcon = make('M7 12a5 5 0 100-10 5 5 0 000 10zM11 11l3 3');
export const CalendarIcon = make('M3 4h10v9H3zM3 7h10M6 2v3M10 2v3');
export const ClockIcon = make('M8 14A6 6 0 108 2a6 6 0 000 12zM8 5v3l2 1.5');
export const MenuIcon = make('M2 4h12M2 8h12M2 12h12');
export const ExternalIcon = make('M9 3h4v4M13 3L7 9M11 9v4H3V5h4');
export const EyeIcon = make('M1.5 8S4 3.5 8 3.5 14.5 8 14.5 8 12 12.5 8 12.5 1.5 8 1.5 8zM8 10a2 2 0 100-4 2 2 0 000 4z');
export const EyeOffIcon = make('M2 2l12 12M6 4a7 7 0 012-.5c4 0 6.5 4.5 6.5 4.5a11 11 0 01-2 2.500M9.500 12.300a7 7 0 01-1.500.2C4 12.500 1.5 8 1.5 8a11 11 0 012.500-3');
export const InfoIcon = make('M8 14A6 6 0 108 2a6 6 0 000 12zM8 7.500V11M8 5v.01');
export const WarningIcon = make('M8 2l6.500 11.500h-13zM8 6.500V9M8 11.500v.01');
export const SuccessIcon = make('M8 14A6 6 0 108 2a6 6 0 000 12zM5.500 8l2 2 3-3.500');
export const ErrorIcon = make('M8 14A6 6 0 108 2a6 6 0 000 12zM6 6l4 4M10 6l-4 4');
export const StarIcon = make('M8 2l1.800 3.800 4.200.5-3.100 2.900.8 4.100L8 11.300 4.300 13.300l.8-4.100L2 6.300l4.200-.5z');
export const UploadIcon = make('M8 11V3M5 6l3-3 3 3M3 11v2h10v-2');
export const FileIcon = make('M4 2h5l3 3v9H4zM9 2v3h3');
export const InboxIcon = make('M2 9l2-6h8l2 6v4H2zM2 9h4l1 2h2l1-2h4');
export const UserIcon = make('M8 8a3 3 0 100-6 3 3 0 000 6zM2.500 14a5.500 5.500 0 0111 0');
export const DotsIcon = make('M3 8h.01M8 8h.01M13 8h.01');
