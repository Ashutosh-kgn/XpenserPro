"use client";

import * as React from "react";
import { motion, useReducedMotion } from "framer-motion";

export interface FadeInProps {
  children: React.ReactNode;
  delay?: number;
  className?: string;
}

const emptySubscribe = () => () => {};

/**
 * Restrained entrance animation that is hydration-safe and respects
 * prefers-reduced-motion.
 */
export function FadeIn({ children, delay = 0, className }: FadeInProps) {
  const mounted = React.useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );
  const shouldReduceMotion = useReducedMotion();

  if (!mounted || shouldReduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: "some" }}
      transition={{ duration: 0.45, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
