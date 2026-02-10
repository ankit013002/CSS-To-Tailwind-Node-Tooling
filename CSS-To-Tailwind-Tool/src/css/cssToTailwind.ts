import type { Rule, Declaration, Root } from 'postcss';
import postcss from 'postcss';
import type { TailwindConversion, CSSProcessResult } from '../shared/types';
import { parseCSS, extractAllRules, extractClassName, serializeCSS } from './parseCss';
import { classifyRules, partitionClassifications } from './classifyRule';
import { convertDeclarationToTailwind, MEDIA_QUERY_BREAKPOINTS } from '../shared/tailwindMap';

/**
 * Convert a single CSS rule to Tailwind classes
 * 
 * @param rule - PostCSS Rule node (must be pre-validated as convertible)
 * @param mediaQuery - Optional media query string
 * @returns TailwindConversion object with selector and Tailwind classes
 */
function convertRuleToTailwind(rule: Rule, mediaQuery?: string): TailwindConversion {
  const selector = rule.selector;
  const className = extractClassName(selector);
  const tailwindClasses: string[] = [];
  
  // Convert each declaration to Tailwind classes
  rule.walkDecls((decl: Declaration) => {
    const classes = convertDeclarationToTailwind(decl.prop, decl.value);
    if (classes) {
      tailwindClasses.push(...classes);
    }
  });
  
  // If inside a media query, add responsive prefix
  if (mediaQuery) {
    const prefix = getMediaQueryPrefix(mediaQuery);
    if (prefix) {
      // Apply prefix to all classes
      const responsiveClasses = tailwindClasses.map(cls => `${prefix}:${cls}`);
      return {
        selector,
        tailwindClasses: responsiveClasses,
        originalRule: rule,
      };
    }
  }
  
  return {
    selector,
    tailwindClasses,
    originalRule: rule,
  };
}

/**
 * Get Tailwind responsive prefix from media query
 * 
 * @param mediaQuery - Media query string (e.g., 'min-width: 768px')
 * @returns Tailwind prefix (e.g., 'md') or null if not mappable
 */
function getMediaQueryPrefix(mediaQuery: string): string | null {
  // Extract min-width value from media query
  const match = mediaQuery.match(/min-width:\s*(\d+)px/);
  if (!match) {
    return null;
  }
  
  const minWidth = parseInt(match[1], 10);
  
  // Find matching Tailwind breakpoint
  for (const breakpoint of MEDIA_QUERY_BREAKPOINTS) {
    if (breakpoint.minWidth === minWidth) {
      return breakpoint.prefix;
    }
  }
  
  return null;
}

/**
 * Process CSS file and convert convertible rules to Tailwind
 * 
 * This is the main entry point for CSS processing:
 * 1. Parse CSS with PostCSS
 * 2. Extract all rules
 * 3. Classify each rule (convertible vs non-convertible)
 * 4. Convert convertible rules to Tailwind
 * 5. Generate remaining CSS from non-convertible rules
 * 
 * @param cssContent - Raw CSS string
 * @returns CSSProcessResult with conversions and remaining CSS
 */
export function processCSSFile(cssContent: string): CSSProcessResult {
  // Parse CSS
  const root = parseCSS(cssContent);
  
  // Extract all rules (including those in media queries)
  const allRules = extractAllRules(root);
  
  // Classify rules
  const classifications = classifyRules(allRules);
  const { convertible, nonConvertible } = partitionClassifications(classifications);
  
  // Convert convertible rules to Tailwind
  const convertedRules: TailwindConversion[] = convertible.map(classification => {
    const ruleContext = allRules.find(r => r.rule === classification.rule);
    return convertRuleToTailwind(classification.rule, ruleContext?.mediaQuery);
  });
  
  // Build remaining CSS from non-convertible rules
  const remainingRoot = postcss.root();
  const remainingRules = nonConvertible.map(c => c.rule);
  
  // We need to preserve the structure (media queries, etc.)
  // Clone the original root and remove convertible rules
  const clonedRoot = root.clone();
  
  // Remove convertible rules from the cloned AST
  clonedRoot.walkRules((rule) => {
    const isConvertible = convertible.some(c => c.rule.selector === rule.selector);
    if (isConvertible) {
      // Check if this rule's parent is a media query that would be empty after removal
      const parent = rule.parent;
      rule.remove();
      
      // If parent is an at-rule (like @media) and now empty, remove it
      if (parent && parent.type === 'atrule' && parent.nodes && parent.nodes.length === 0) {
        parent.remove();
      }
    }
  });
  
  const remainingCSS = serializeCSS(clonedRoot);
  
  return {
    convertedRules,
    remainingRules,
    originalCSS: cssContent,
    remainingCSS: remainingCSS.trim(),
  };
}

/**
 * Build a mapping of class names to Tailwind classes
 * Useful for JSX transformation
 * 
 * @param convertedRules - Array of TailwindConversion objects
 * @returns Map of class name to Tailwind classes
 */
export function buildClassNameToTailwindMap(
  convertedRules: TailwindConversion[]
): Map<string, string[]> {
  const map = new Map<string, string[]>();
  
  for (const conversion of convertedRules) {
    const className = extractClassName(conversion.selector);
    
    // If class already exists, merge the classes (for media queries)
    if (map.has(className)) {
      const existing = map.get(className)!;
      map.set(className, [...existing, ...conversion.tailwindClasses]);
    } else {
      map.set(className, conversion.tailwindClasses);
    }
  }
  
  return map;
}
