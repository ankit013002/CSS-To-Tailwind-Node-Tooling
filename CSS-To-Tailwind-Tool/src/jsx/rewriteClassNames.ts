import type { NodePath } from '@babel/traverse';
import * as t from '@babel/types';
import type { JSXProcessResult } from '../shared/types';
import {
  parseJSX,
  serializeJSX,
  findClassNameAttributes,
  extractClassNamesFromAttribute,
  isComplexClassName,
} from './parseJsx';

/**
 * Rewrite className attributes in JSX/TSX code
 * 
 * This function:
 * 1. Finds all className attributes
 * 2. Checks if any class names match converted CSS classes
 * 3. Removes matched class names and appends Tailwind equivalents
 * 4. Preserves dynamic expressions and existing Tailwind classes
 * 
 * @param code - JSX/TSX source code
 * @param classNameToTailwind - Map of CSS class names to Tailwind classes
 * @param isTypeScript - Whether the code is TypeScript
 * @returns JSXProcessResult with updated code
 */
export function rewriteClassNames(
  code: string,
  classNameToTailwind: Map<string, string[]>,
  isTypeScript = false
): JSXProcessResult {
  // Parse JSX/TSX
  const ast = parseJSX(code, isTypeScript);
  
  // Track modifications
  let modified = false;
  const updatedClasses: string[] = [];
  
  // Find all className attributes
  const classNamePaths = findClassNameAttributes(ast);
  
  for (const path of classNamePaths) {
    const attribute = path.node;
    const value = attribute.value;
    
    if (!value) {
      continue;
    }
    
    // Extract static class names from the attribute
    const staticClassNames = extractClassNamesFromAttribute(value);
    
    // Find which class names have Tailwind equivalents
    const classesToConvert = staticClassNames.filter(className =>
      classNameToTailwind.has(className)
    );
    
    if (classesToConvert.length === 0) {
      // No convertible classes, skip
      continue;
    }
    
    // We need to update this attribute
    modified = true;
    updatedClasses.push(...classesToConvert);
    
    // Handle different attribute value types
    if (t.isStringLiteral(value)) {
      // Simple string: className="card active"
      const newValue = rewriteStringLiteralClassName(
        value.value,
        classesToConvert,
        classNameToTailwind
      );
      attribute.value = t.stringLiteral(newValue);
    } else if (t.isJSXExpressionContainer(value)) {
      const expression = value.expression;
      
      if (t.isStringLiteral(expression)) {
        // className={'card'}
        const newValue = rewriteStringLiteralClassName(
          expression.value,
          classesToConvert,
          classNameToTailwind
        );
        expression.value = newValue;
      } else if (t.isTemplateLiteral(expression)) {
        // className={`card ${dynamic}`}
        rewriteTemplateLiteralClassName(
          expression,
          classesToConvert,
          classNameToTailwind
        );
      } else {
        // Complex expression: className={clsx('card', dynamicClass)}
        // We cannot safely transform this, so we skip it
        // In a production tool, you might want to handle clsx/classnames
        continue;
      }
    }
  }
  
  // Generate updated code
  const updatedCode = serializeJSX(ast);
  
  return {
    code: updatedCode,
    modified,
    updatedClasses,
  };
}

/**
 * Rewrite a string literal className value
 * 
 * Example:
 *   Input: "card active", classesToConvert: ['card']
 *   Output: "active p-4 flex" (where card -> p-4 flex)
 * 
 * @param classNameValue - Original className string
 * @param classesToConvert - Class names to convert
 * @param classNameToTailwind - Conversion map
 * @returns Updated className string
 */
function rewriteStringLiteralClassName(
  classNameValue: string,
  classesToConvert: string[],
  classNameToTailwind: Map<string, string[]>
): string {
  // Split into individual class names
  const classes = classNameValue.split(/\s+/).filter(Boolean);
  
  // Remove convertible classes and collect Tailwind replacements
  const tailwindClasses: string[] = [];
  const remainingClasses = classes.filter(className => {
    if (classesToConvert.includes(className)) {
      const tailwind = classNameToTailwind.get(className);
      if (tailwind) {
        tailwindClasses.push(...tailwind);
      }
      return false; // Remove this class
    }
    return true; // Keep this class
  });
  
  // Combine remaining classes with Tailwind classes
  const finalClasses = [...remainingClasses, ...tailwindClasses];
  
  return finalClasses.join(' ');
}

/**
 * Rewrite a template literal className value
 * 
 * Example:
 *   Input: `card ${isActive ? 'active' : ''}`
 *   Output: `p-4 flex ${isActive ? 'active' : ''}` (where card -> p-4 flex)
 * 
 * We only modify the static string parts, not the expressions
 * 
 * @param template - TemplateLiteral node
 * @param classesToConvert - Class names to convert
 * @param classNameToTailwind - Conversion map
 */
function rewriteTemplateLiteralClassName(
  template: t.TemplateLiteral,
  classesToConvert: string[],
  classNameToTailwind: Map<string, string[]>
): void {
  // Collect all Tailwind classes from conversions
  const tailwindClasses: string[] = [];
  for (const className of classesToConvert) {
    const tailwind = classNameToTailwind.get(className);
    if (tailwind) {
      tailwindClasses.push(...tailwind);
    }
  }
  
  // Process each quasi (static string part)
  for (let i = 0; i < template.quasis.length; i++) {
    const quasi = template.quasis[i];
    const staticText = quasi.value.cooked || quasi.value.raw;
    
    // Split into classes
    const classes = staticText.split(/\s+/).filter(Boolean);
    
    // Remove convertible classes
    const remainingClasses = classes.filter(
      className => !classesToConvert.includes(className)
    );
    
    // For the first quasi, append Tailwind classes
    let newText: string;
    if (i === 0) {
      // Add Tailwind classes to the first segment
      const finalClasses = [...remainingClasses, ...tailwindClasses];
      newText = finalClasses.join(' ');
      
      // Preserve trailing space if original had it
      if (staticText.endsWith(' ') && newText && !newText.endsWith(' ')) {
        newText += ' ';
      }
    } else {
      newText = remainingClasses.join(' ');
      
      // Preserve leading/trailing space
      if (staticText.startsWith(' ') && newText && !newText.startsWith(' ')) {
        newText = ' ' + newText;
      }
      if (staticText.endsWith(' ') && newText && !newText.endsWith(' ')) {
        newText += ' ';
      }
    }
    
    // Update the quasi
    quasi.value.raw = newText;
    quasi.value.cooked = newText;
  }
}

/**
 * Detect if the code is TypeScript based on file extension or content
 * 
 * @param filePath - Path to the file
 * @param code - File content
 * @returns true if the file is TypeScript
 */
export function isTypeScriptFile(filePath: string, code: string): boolean {
  // Check file extension
  if (filePath.endsWith('.tsx') || filePath.endsWith('.ts')) {
    return true;
  }
  
  // Check for TypeScript syntax
  if (code.includes(':') && (code.includes('interface ') || code.includes('type '))) {
    return true;
  }
  
  return false;
}
