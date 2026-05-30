/**
 * Spinner.jsx
 * Minimal sonar-cyan loading spinner.
 */

export default function Spinner({ size = 20 }) {
  return (
    <span
      className="inline-block animate-spin rounded-full border-2 border-sonar-cyan/30 border-t-sonar-cyan"
      style={{ width: size, height: size }}
      role="status"
      aria-label="Loading"
    />
  );
}
