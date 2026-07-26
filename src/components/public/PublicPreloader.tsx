"use client";

import { motion } from "framer-motion";
import { BrandLogo } from "@/components/ui/BrandLogo";
import { MapPin, RadioTower, Route, ScanLine, Sparkles } from "lucide-react";

const orbitItems = [
  {
    icon: <RadioTower className="h-4 w-4" />,
    label: "Digital",
    delay: 0,
  },
  {
    icon: <MapPin className="h-4 w-4" />,
    label: "Locations",
    delay: 0.25,
  },
  {
    icon: <Route className="h-4 w-4" />,
    label: "Routes",
    delay: 0.5,
  },
];

function MiniStep({ number, title }: { number: string; title: string }) {
  return (
    <motion.div
      animate={{
        x: [0, 4, 0],
      }}
      transition={{
        duration: 2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="flex items-center gap-3 rounded-[1.15rem] border border-white/10 bg-white/10 px-4 py-3"
    >
      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F5A623] text-xs font-black text-[#071527]">
        {number}
      </span>

      <span className="text-sm font-black text-white/85">{title}</span>
    </motion.div>
  );
}

function LoadingCounter() {
  return (
    <motion.p
      animate={{
        opacity: [0.65, 1, 0.65],
      }}
      transition={{
        duration: 1.2,
        repeat: Infinity,
        ease: "easeInOut",
      }}
      className="mt-1 text-2xl font-black tracking-tight text-[#071527]"
    >
      98%
    </motion.p>
  );
}

function getOrbitClass(index: number) {
  const base =
    "absolute z-20 flex items-center gap-2 rounded-full border border-white/12 bg-white/10 px-3 py-2 shadow-xl shadow-black/20 backdrop-blur-xl";

  if (index === 0) {
    return `${base} left-0 top-[26%]`;
  }

  if (index === 1) {
    return `${base} right-0 top-[16%]`;
  }

  return `${base} bottom-[18%] left-1/2 -translate-x-1/2`;
}
