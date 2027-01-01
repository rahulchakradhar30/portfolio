"use client";

import React from "react";
import { motion } from "framer-motion";

interface MermaidIllustrationProps {
  size?: number;
  swimming?: boolean;
  facingLeft?: boolean;
  className?: string;
}

/**
 * Custom Screenprint Pop Art Mermaid ("Pearl") matching Theme 03 Ocean UI.
 * Crisp #101010 ink outlines, #2457FF cobalt hair, #12B886 teal tail,
 * #FFD83D gold accents, and smooth GPU-composited tail fin sway.
 */
export default function MermaidIllustration({
  size = 92,
  swimming = false,
  facingLeft = false,
  className = "",
}: MermaidIllustrationProps) {
  return (
    <motion.div
      animate={
        swimming
          ? { y: [0, -7, 0, 5, 0], rotate: [-4, 4, -3, 3, -4] }
          : { y: [0, -5, 0], rotate: [-1.5, 1.5, -1.5] }
      }
      transition={{
        duration: swimming ? 1.8 : 4.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      style={{
        width: size,
        height: size,
        transform: facingLeft ? "scaleX(-1)" : undefined,
      }}
      className={`relative select-none will-change-transform ${className}`}
    >
      {/* Rising tiny ink bubbles */}
      <motion.span
        aria-hidden="true"
        animate={{ y: [0, -18], opacity: [0, 0.9, 0], scale: [0.6, 1.1] }}
        transition={{ duration: 2.2, repeat: Infinity, ease: "easeOut" }}
        className="absolute -top-1 right-2 h-2.5 w-2.5 rounded-full border-[1.5px] border-[#101010] bg-white"
      />
      <motion.span
        aria-hidden="true"
        animate={{ y: [0, -14], opacity: [0, 0.85, 0], scale: [0.5, 1] }}
        transition={{ duration: 2.6, delay: 0.9, repeat: Infinity, ease: "easeOut" }}
        className="absolute top-2 right-0 h-1.5 w-1.5 rounded-full border border-[#2457FF] bg-[#FFD83D]"
      />

      <svg
        viewBox="0 0 120 120"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="h-full w-full drop-shadow-[3px_3px_0px_#101010]"
        aria-hidden="true"
      >
        {/* Flowing Cobalt Back Hair */}
        <path
          d="M42 38C28 42 18 54 22 68C25 76 34 78 38 72C42 66 44 54 50 48Z"
          fill="#2457FF"
          stroke="#101010"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Animated Tail + Fin */}
        <motion.g
          animate={{ rotate: swimming ? [-9, 10, -9] : [-4, 5, -4] }}
          transition={{ duration: swimming ? 0.75 : 2.1, repeat: Infinity, ease: "easeInOut" }}
          style={{ originX: "58px", originY: "78px" }}
        >
          {/* Tail body curving gracefully */}
          <path
            d="M52 68C58 80 72 90 90 88C94 87 96 82 92 79C78 79 68 72 64 62Z"
            fill="#12B886"
            stroke="#101010"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Fin fan */}
          <path
            d="M90 85C100 76 112 74 114 82C110 85 104 88 96 89C104 92 110 98 106 105C97 104 90 96 88 88Z"
            fill="#FFD83D"
            stroke="#101010"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          {/* Pop art scales */}
          <path d="M62 74C65 77 69 75 70 72" stroke="#101010" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M72 81C75 84 79 82 80 79" stroke="#101010" strokeWidth="1.8" strokeLinecap="round" />
        </motion.g>

        {/* Torso & Shell Top */}
        <path
          d="M49 52C47 58 48 64 52 68H64C67 63 67 57 64 52Z"
          fill="#FFE0BD"
          stroke="#101010"
          strokeWidth="3"
          strokeLinejoin="round"
        />
        {/* Shell top */}
        <path
          d="M49 56C51 53 55 53 57 57C59 53 63 53 65 56C65 60 62 63 57 62C52 63 49 60 49 56Z"
          fill="#FF3535"
          stroke="#101010"
          strokeWidth="2.5"
          strokeLinejoin="round"
        />

        {/* Friendly Waving Arm */}
        <path
          d="M64 54C71 50 78 44 82 38"
          stroke="#101010"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M64 54C71 50 78 44 82 38"
          stroke="#FFE0BD"
          strokeWidth="3.5"
          strokeLinecap="round"
        />

        {/* Left Arm */}
        <path
          d="M49 55C43 59 40 65 42 69"
          stroke="#101010"
          strokeWidth="6.5"
          strokeLinecap="round"
        />
        <path
          d="M49 55C43 59 40 65 42 69"
          stroke="#FFE0BD"
          strokeWidth="3"
          strokeLinecap="round"
        />

        {/* Head */}
        <circle
          cx="56"
          cy="36"
          r="16"
          fill="#FFE0BD"
          stroke="#101010"
          strokeWidth="3"
        />

        {/* Front Hair Bangs */}
        <path
          d="M40 34C40 21 50 15 62 18C70 20 74 28 72 36C66 28 57 25 48 29C45 31 42 33 40 34Z"
          fill="#2457FF"
          stroke="#101010"
          strokeWidth="3"
          strokeLinejoin="round"
        />

        {/* Gold Star Crown Pin */}
        <path
          d="M48 20L50 15L52 20L57 20L53 23L54 28L50 25L46 28L47 23L43 20Z"
          fill="#FFD83D"
          stroke="#101010"
          strokeWidth="2"
          strokeLinejoin="round"
        />

        {/* Expressive Eyes & Warm Smile */}
        <circle cx="52" cy="36" r="2.2" fill="#101010" />
        <circle cx="62" cy="36" r="2.2" fill="#101010" />
        <circle cx="51.3" cy="35.3" r="0.7" fill="#FFFFFF" />
        <circle cx="61.3" cy="35.3" r="0.7" fill="#FFFFFF" />
        <circle cx="48" cy="40" r="2" fill="#FF7A7A" opacity="0.6" />
        <circle cx="66" cy="40" r="2" fill="#FF7A7A" opacity="0.6" />
        <path
          d="M53 42C55 44.5 59 44.5 61 42"
          stroke="#101010"
          strokeWidth="2.2"
          strokeLinecap="round"
        />

        {/* Pearl Necklace Dot */}
        <circle cx="53" cy="52" r="2" fill="#FFFFFF" stroke="#101010" strokeWidth="1.4" />
        <circle cx="57" cy="53" r="2" fill="#FFFFFF" stroke="#101010" strokeWidth="1.4" />
        <circle cx="61" cy="52" r="2" fill="#FFFFFF" stroke="#101010" strokeWidth="1.4" />
      </svg>
    </motion.div>
  );
}
