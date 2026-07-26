"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";

export function PublicPageShell({ children }: { children: React.ReactNode }) {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const timeout = setTimeout(() => {
      setIsLoading(false);
    });

    return () => clearTimeout(timeout);
  }, []);

  return (
    <>
      <motion.div
        initial={{
          opacity: 0,
          scale: 0.985,
          y: 18,
        }}
        animate={
          isLoading
            ? {
                opacity: 0,
                scale: 0.985,
                y: 18,
              }
            : {
                opacity: 1,
                scale: 1,
                y: 0,
              }
        }
        transition={{
          duration: 0.9,
          ease: [0.22, 1, 0.36, 1],
        }}
      >
        {children}
      </motion.div>
    </>
  );
}
