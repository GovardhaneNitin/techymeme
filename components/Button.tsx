/**
 * @fileoverview Reusable Button Component
 *
 * A styled button component with multiple variants (primary, secondary, danger)
 * and support for loading states. Follows the application's dark theme with
 * terminal/developer aesthetic.
 *
 * @module components/Button
 */

import React from "react";

/**
 * Button Component Props Interface
 * Extends native HTML button attributes with custom styling options.
 */
interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Visual style variant - affects colors and hover states */
  variant?: "primary" | "secondary" | "danger";

  /** Shows loading state with animated cursor */
  isLoading?: boolean;

  /** Allows rendering as a different element type (e.g., 'span' for label compatibility) */
  as?: React.ElementType;
}

/**
 * Reusable Button Component
 *
 * A polymorphic button component styled with a developer/terminal aesthetic.
 * Supports three visual variants and a loading state with animated cursor.
 *
 * @param props - Button properties including variant, loading state, and standard button attrs
 * @returns Rendered button or custom element
 *
 * @example
 * // Primary button (default)
 * <Button onClick={handleClick}>Click me</Button>
 *
 * @example
 * // Danger variant with loading state
 * <Button variant="danger" isLoading={true}>Deleting...</Button>
 */
const Button: React.FC<ButtonProps> = ({
  children,
  variant = "primary",
  isLoading,
  className = "",
  disabled,
  as: Component = "button",
  ...props
}) => {
  /** Base styles applied to all button variants */
  const baseStyles =
    "font-mono font-bold py-2 px-4 rounded border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-[#0d1117] flex items-center justify-center gap-2";

  /**
   * Variant-specific styles
   * - primary: Green (success/action) - used for main CTAs
   * - secondary: Gray (neutral) - used for alternate actions
   * - danger: Red (destructive) - used for delete/reset actions
   */
  const variants = {
    primary:
      "bg-[#238636] border-[#2ea043] text-white hover:bg-[#2ea043] focus:ring-[#2ea043] shadow-[0_0_10px_rgba(46,160,67,0.2)]",
    secondary:
      "bg-[#21262d] border-[#30363d] text-[#c9d1d9] hover:bg-[#30363d] hover:border-[#8b949e] focus:ring-[#8b949e]",
    danger:
      "bg-[#da3633] border-[#f85149] text-white hover:bg-[#b62324] focus:ring-[#da3633]",
  };

  /** Animated blinking cursor element shown during loading state */
  const loadingCursor = (
    <span className="inline-block w-2 h-4 bg-current animate-cursor-blink ml-1 align-middle"></span>
  );

  return (
    <Component
      className={`${baseStyles} ${variants[variant]} ${
        disabled || isLoading ? "opacity-50 cursor-not-allowed grayscale" : ""
      } ${className}`}
      disabled={Component === "button" ? disabled || isLoading : undefined}
      {...(props as any)}
    >
      {isLoading ? (
        <>
          <span>PROCESSING</span>
          {loadingCursor}
        </>
      ) : (
        children
      )}
    </Component>
  );
};

export default Button;
