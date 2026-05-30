/**
 * Page.jsx
 * Framer Motion wrapper applying the standard page enter transition.
 */

import { motion } from 'framer-motion';

export default function Page({ children, className = '' }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 6 }}
      transition={{ duration: 0.12, ease: 'easeOut' }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
