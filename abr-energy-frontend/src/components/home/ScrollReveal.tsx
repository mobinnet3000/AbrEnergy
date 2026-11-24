'use client';
import { motion, useReducedMotion } from 'framer-motion';

type RevealVariant = 'fade' | 'slide-up' | 'slide-left' | 'slide-right' | 'scale' | 'blur' | 'clip' | 'cinematic';

interface ScrollRevealProps {
  children: React.ReactNode;
  className?: string;
  delay?: number;
  variant?: RevealVariant;
  stagger?: boolean;
  staggerDelay?: number;
}

/**
 * Progressive-enhancement reveal wrapper.
 * Content is NEVER hidden at `opacity: 0` on initial render or when JS/observer
 * fails to fire — SSR and first paint always render at full visibility (`opacity: 1`).
 * Subtle entrance motion is strictly opt-in via `whileInView` transform only when
 * `prefers-reduced-motion` is not enabled.
 */
export function ScrollReveal({
  children,
  className = '',
  delay = 0,
  stagger = false,
  staggerDelay = 0.06,
}: ScrollRevealProps) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return <div className={className}>{children}</div>;
  }

  if (stagger && Array.isArray(children)) {
    return (
      <div className={className}>
        {children.map((child, i) => (
          <motion.div
            key={i}
            initial={false}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.35, delay: delay + i * staggerDelay, ease: [0.25, 0.4, 0.25, 1] }}
          >
            {child}
          </motion.div>
        ))}
      </div>
    );
  }

  return (
    <motion.div
      initial={false}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: 0.35, delay, ease: [0.25, 0.4, 0.25, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

/**
 * Heading text reveal without word-splitting flex layout.
 * Preserves natural Unicode bidi ordering (`dir="auto"`) so mixed Persian/English
 * headings never reverse word order in LTR or RTL contexts, and stays readable
 * if JS or animations fail.
 */
export function TextReveal({
  text,
  className = '',
  delay = 0,
}: {
  text: string;
  className?: string;
  delay?: number;
}) {
  const prefersReduced = useReducedMotion();

  if (prefersReduced) {
    return (
      <span dir="auto" className={className}>
        {text}
      </span>
    );
  }

  return (
    <motion.span
      dir="auto"
      initial={false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay, ease: [0.25, 0.4, 0.25, 1] }}
      className={`inline-block ${className}`}
    >
      {text}
    </motion.span>
  );
}
