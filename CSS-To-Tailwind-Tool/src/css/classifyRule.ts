import type { Rule, Declaration } from 'postcss';
import type { RuleClassification } from '../shared/types';
import { isSimpleSelector } from './parseCss';
import { isConvertibleProperty } from '../shared/tailwindMap';

/**
 * Check if a CSS declaration can be converted to Tailwind
 * 
 * A declaration is convertible if:
 * 1. Its property is in the convertible properties map
 * 2. It's not a vendor-prefixed property (-webkit-, -moz-, etc.)
 * 3. It doesn't use CSS variables (var(--*))
 * 
 * @param decl - PostCSS Declaration node
 * @returns true if the declaration can be converted
 */
function isConvertibleDeclaration(decl: Declaration): boolean {
  const { prop, value } = decl;
  
  // Reject vendor-prefixed properties
  if (prop.startsWith('-webkit-') || 
      prop.startsWith('-moz-') || 
      prop.startsWith('-ms-') || 
      prop.startsWith('-o-')) {
    return false;
  }
  
  // Reject CSS variables
  if (value.includes('var(')) {
    return false;
  }
  
  // Check if property is in our conversion map
  if (!isConvertibleProperty(prop)) {
    return false;
  }
  
  return true;
}

/**
 * Classify a CSS rule to determine if it can be converted to Tailwind
 * 
 * A rule is convertible if:
 * 1. It has a simple selector (single class, no pseudo-classes/elements, no combinators)
 * 2. ALL declarations in the rule are convertible
 * 3. The rule is not inside a complex at-rule (except @media)
 * 
 * If even ONE declaration cannot be converted, the ENTIRE rule stays in CSS.
 * This is a core principle: no partial conversions.
 * 
 * @param rule - PostCSS Rule node
 * @param mediaQuery - Optional media query string if rule is inside @media
 * @returns Classification result
 */
export function classifyRule(rule: Rule, mediaQuery?: string): RuleClassification {
  const selector = rule.selector;
  
  // Check 1: Must have a simple selector
  if (!isSimpleSelector(selector)) {
    return {
      isConvertible: false,
      reason: `Complex selector: ${selector}`,
      rule,
    };
  }
  
  // Check 2: Get all declarations
  const declarations: Declaration[] = [];
  rule.walkDecls((decl) => {
    declarations.push(decl);
  });
  
  // Empty rule - not convertible
  if (declarations.length === 0) {
    return {
      isConvertible: false,
      reason: 'Empty rule',
      rule,
    };
  }
  
  // Check 3: ALL declarations must be convertible
  for (const decl of declarations) {
    if (!isConvertibleDeclaration(decl)) {
      return {
        isConvertible: false,
        reason: `Non-convertible declaration: ${decl.prop}: ${decl.value}`,
        rule,
      };
    }
  }
  
  // Check 4: If inside at-rule, only @media is allowed
  if (rule.parent && rule.parent.type === 'atrule') {
    const atRule = rule.parent;
    if (atRule.type === 'atrule' && (atRule as any).name !== 'media') {
      return {
        isConvertible: false,
        reason: `Inside non-media at-rule: @${(atRule as any).name}`,
        rule,
      };
    }
  }
  
  // All checks passed - this rule can be fully converted
  return {
    isConvertible: true,
    rule,
  };
}

/**
 * Classify all rules in a list
 * 
 * @param rules - Array of rules with optional media query context
 * @returns Array of classifications
 */
export function classifyRules(
  rules: Array<{ rule: Rule; mediaQuery?: string }>
): RuleClassification[] {
  return rules.map(({ rule, mediaQuery }) => classifyRule(rule, mediaQuery));
}

/**
 * Filter classifications into convertible and non-convertible groups
 * 
 * @param classifications - Array of rule classifications
 * @returns Object with convertible and nonConvertible arrays
 */
export function partitionClassifications(classifications: RuleClassification[]): {
  convertible: RuleClassification[];
  nonConvertible: RuleClassification[];
} {
  const convertible: RuleClassification[] = [];
  const nonConvertible: RuleClassification[] = [];
  
  for (const classification of classifications) {
    if (classification.isConvertible) {
      convertible.push(classification);
    } else {
      nonConvertible.push(classification);
    }
  }
  
  return { convertible, nonConvertible };
}
