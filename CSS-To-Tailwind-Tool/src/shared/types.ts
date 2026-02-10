import type { Rule, Declaration, AtRule } from 'postcss';

/**
 * Represents the result of CSS rule classification
 */
export interface RuleClassification {
  /** Whether the rule can be fully converted to Tailwind */
  isConvertible: boolean;
  /** Reason why the rule cannot be converted (if applicable) */
  reason?: string;
  /** The original CSS rule */
  rule: Rule;
}

/**
 * Represents a CSS-to-Tailwind conversion mapping
 */
export interface TailwindConversion {
  /** The original CSS selector (e.g., '.card') */
  selector: string;
  /** The Tailwind utility classes that replace the CSS */
  tailwindClasses: string[];
  /** The original CSS rule (for reference) */
  originalRule: Rule;
}

/**
 * Result of processing a CSS file
 */
export interface CSSProcessResult {
  /** Rules that were successfully converted to Tailwind */
  convertedRules: TailwindConversion[];
  /** Rules that must remain in CSS */
  remainingRules: Rule[];
  /** Original CSS content */
  originalCSS: string;
  /** Remaining CSS content (non-convertible rules) */
  remainingCSS: string;
}

/**
 * Result of processing a JSX/TSX file
 */
export interface JSXProcessResult {
  /** Updated JSX/TSX code */
  code: string;
  /** Whether any changes were made */
  modified: boolean;
  /** Class names that were updated */
  updatedClasses: string[];
}

/**
 * Configuration for the codemod tool
 */
export interface CodemodConfig {
  /** Path to CSS file */
  cssPath: string;
  /** Path to JSX/TSX file */
  jsxPath: string;
  /** Whether to write files or just return results */
  dryRun?: boolean;
  /** Whether to preserve comments in output */
  preserveComments?: boolean;
}

/**
 * Complete result of the codemod transformation
 */
export interface TransformResult {
  /** CSS processing result */
  css: CSSProcessResult;
  /** JSX processing result */
  jsx: JSXProcessResult;
  /** Whether the transformation was successful */
  success: boolean;
  /** Any errors encountered */
  errors: string[];
}

/**
 * Represents a media query breakpoint
 */
export interface MediaQueryBreakpoint {
  /** Tailwind prefix (e.g., 'sm', 'md', 'lg') */
  prefix: string;
  /** Min-width in pixels */
  minWidth: number;
}

/**
 * Represents a CSS declaration with its property and value
 */
export interface CSSDeclaration {
  property: string;
  value: string;
}

/**
 * Mapping function type for CSS to Tailwind conversion
 */
export type CSSToTailwindMapper = (value: string) => string[] | null;
