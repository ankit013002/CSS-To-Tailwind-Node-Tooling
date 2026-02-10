import postcss, { Root, Rule, AtRule } from 'postcss';
import safeParser from 'postcss-safe-parser';

/**
 * Parse CSS content into a PostCSS AST
 * Uses safe parser to handle malformed CSS gracefully
 * 
 * @param cssContent - Raw CSS string
 * @returns PostCSS Root node
 */
export function parseCSS(cssContent: string): Root {
  try {
    return safeParser(cssContent);
  } catch (error) {
    throw new Error(`Failed to parse CSS: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Serialize PostCSS AST back to CSS string
 * 
 * @param root - PostCSS Root node
 * @returns CSS string
 */
export function serializeCSS(root: Root): string {
  return root.toString();
}

/**
 * Extract all rules from a PostCSS Root
 * This includes rules inside media queries and other at-rules
 * 
 * @param root - PostCSS Root node
 * @returns Array of Rule nodes with their context
 */
export function extractAllRules(root: Root): Array<{ rule: Rule; mediaQuery?: string }> {
  const rules: Array<{ rule: Rule; mediaQuery?: string }> = [];
  
  root.walkRules((rule) => {
    // Check if this rule is inside a media query
    let mediaQuery: string | undefined;
    
    if (rule.parent && rule.parent.type === 'atrule') {
      const atRule = rule.parent as AtRule;
      if (atRule.name === 'media') {
        mediaQuery = atRule.params;
      }
    }
    
    rules.push({ rule, mediaQuery });
  });
  
  return rules;
}

/**
 * Check if a selector is simple (only class selector, no combinators or pseudo-selectors)
 * Simple selectors are candidates for conversion
 * 
 * Examples of simple selectors:
 *   .card          ✓
 *   .card-header   ✓
 * 
 * Examples of complex selectors (NOT convertible):
 *   .card:hover    ✗ (pseudo-class)
 *   .card::before  ✗ (pseudo-element)
 *   .card > div    ✗ (combinator)
 *   .card .title   ✗ (descendant)
 *   [type="text"]  ✗ (attribute)
 * 
 * @param selector - CSS selector string
 * @returns true if selector is simple and convertible
 */
export function isSimpleSelector(selector: string): boolean {
  const trimmed = selector.trim();
  
  // Must start with a dot (class selector)
  if (!trimmed.startsWith('.')) {
    return false;
  }
  
  // Check for pseudo-classes and pseudo-elements
  if (trimmed.includes(':')) {
    return false;
  }
  
  // Check for combinators (>, +, ~, space)
  // Allow hyphens and underscores in class names
  if (/[>\+~\s]/.test(trimmed.slice(1))) {
    return false;
  }
  
  // Check for attribute selectors
  if (trimmed.includes('[') || trimmed.includes(']')) {
    return false;
  }
  
  // Should be a simple .class-name pattern
  // Allow alphanumeric, hyphens, underscores
  if (!/^\.[\w-]+$/.test(trimmed)) {
    return false;
  }
  
  return true;
}

/**
 * Extract the class name from a simple selector
 * 
 * @param selector - CSS selector (e.g., '.card')
 * @returns Class name without the dot (e.g., 'card')
 */
export function extractClassName(selector: string): string {
  return selector.trim().replace(/^\./, '');
}
