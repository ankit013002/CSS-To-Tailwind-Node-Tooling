import { parse, ParserOptions } from '@babel/parser';
import traverse, { NodePath } from '@babel/traverse';
import generate from '@babel/generator';
import * as t from '@babel/types';

/**
 * Parse JSX/TSX content into a Babel AST
 * 
 * @param code - JSX/TSX source code
 * @param isTypeScript - Whether the code is TypeScript
 * @returns Babel AST
 */
export function parseJSX(code: string, isTypeScript = false): t.File {
  const parserOptions: ParserOptions = {
    sourceType: 'module',
    plugins: [
      'jsx',
      ...(isTypeScript ? ['typescript' as const] : []),
    ],
  };
  
  try {
    return parse(code, parserOptions);
  } catch (error) {
    throw new Error(`Failed to parse JSX: ${error instanceof Error ? error.message : String(error)}`);
  }
}

/**
 * Serialize Babel AST back to code
 * 
 * @param ast - Babel AST
 * @returns Generated code string
 */
export function serializeJSX(ast: t.File): string {
  const output = generate(ast, {
    retainLines: false,
    compact: false,
  });
  
  return output.code;
}

/**
 * Extract class names from a className attribute value
 * Handles:
 * - String literals: className="card active"
 * - Template literals: className={`card ${isActive ? 'active' : ''}`}
 * - Expression: className={classes}
 * 
 * @param value - JSXAttribute value node
 * @returns Array of static class names (dynamic parts are ignored)
 */
export function extractClassNamesFromAttribute(
  value: t.JSXAttribute['value']
): string[] {
  if (!value) {
    return [];
  }
  
  // String literal: className="card active"
  if (t.isStringLiteral(value)) {
    return value.value.split(/\s+/).filter(Boolean);
  }
  
  // JSX expression container: className={...}
  if (t.isJSXExpressionContainer(value)) {
    const expression = value.expression;
    
    // String literal in expression: className={'card'}
    if (t.isStringLiteral(expression)) {
      return expression.value.split(/\s+/).filter(Boolean);
    }
    
    // Template literal: className={`card ${dynamic}`}
    if (t.isTemplateLiteral(expression)) {
      return extractStaticClassNamesFromTemplateLiteral(expression);
    }
  }
  
  return [];
}

/**
 * Extract static class names from a template literal
 * Ignores dynamic expressions
 * 
 * Example: `card ${isActive ? 'active' : ''} flex`
 * Returns: ['card', 'flex']
 * 
 * @param template - TemplateLiteral node
 * @returns Array of static class names
 */
function extractStaticClassNamesFromTemplateLiteral(
  template: t.TemplateLiteral
): string[] {
  const classNames: string[] = [];
  
  for (const quasi of template.quasis) {
    const staticText = quasi.value.cooked || quasi.value.raw;
    const classes = staticText.split(/\s+/).filter(Boolean);
    classNames.push(...classes);
  }
  
  return classNames;
}

/**
 * Check if a className value is complex (contains dynamic logic)
 * Complex expressions should be handled carefully
 * 
 * @param value - JSXAttribute value node
 * @returns true if the value contains dynamic logic
 */
export function isComplexClassName(value: t.JSXAttribute['value']): boolean {
  if (!value) {
    return false;
  }
  
  // String literal is simple
  if (t.isStringLiteral(value)) {
    return false;
  }
  
  // JSX expression container
  if (t.isJSXExpressionContainer(value)) {
    const expression = value.expression;
    
    // String literal in expression is simple
    if (t.isStringLiteral(expression)) {
      return false;
    }
    
    // Template literal is complex if it has expressions
    if (t.isTemplateLiteral(expression)) {
      return expression.expressions.length > 0;
    }
    
    // Any other expression is complex
    return true;
  }
  
  return false;
}

/**
 * Find all JSX elements with className attributes
 * 
 * @param ast - Babel AST
 * @returns Array of NodePaths to JSXAttribute nodes
 */
export function findClassNameAttributes(ast: t.File): NodePath<t.JSXAttribute>[] {
  const classNamePaths: NodePath<t.JSXAttribute>[] = [];
  
  traverse(ast, {
    JSXAttribute(path) {
      const name = path.node.name;
      if (t.isJSXIdentifier(name) && name.name === 'className') {
        classNamePaths.push(path);
      }
    },
  });
  
  return classNamePaths;
}
