import React from "react";

import type { StartIconProps } from "@/types/ui";
export type { StartIconProps };


const StartIcon = ({ size = 27, className = "" }: StartIconProps) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 26.9 25.65"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
    >
      <path
        d="M14.1 0.43L17.54 8.48L26.26 9.26C26.65 9.29 26.93 9.63 26.9 10.02C26.88 10.21 26.8 10.37 26.66 10.49L20.06 16.25L22.01 24.79C22.1 25.17 21.86 25.54 21.48 25.63C21.29 25.67 21.09 25.63 20.94 25.53L13.44 21.05L5.92 25.55C5.59 25.75 5.16 25.64 4.96 25.31C4.86 25.15 4.84 24.96 4.88 24.79L6.83 16.25L0.23 10.49C-0.06 10.24 -0.09 9.79 0.16 9.5C0.3 9.35 0.48 9.28 0.66 9.27L9.36 8.49L12.8 0.43C12.95 0.07 13.36 -0.09 13.72 0.06C13.9 0.13 14.03 0.27 14.1 0.43Z"
        fill="#FFD401"
      />
    </svg>
  );
};

export default StartIcon;
