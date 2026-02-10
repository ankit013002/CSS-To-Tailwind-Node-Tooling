import * as fs from 'fs';
import * as path from 'path';
import type { CodemodConfig, TransformResult } from './shared/types';
import { processCSSFile, buildClassNameToTailwindMap } from './css/cssToTailwind';
import { rewriteClassNames, isTypeScriptFile } from './jsx/rewriteClassNames';

/**
 * Main transformation function
 * 
 * This is the core entry point for the codemod tool.
 * It orchestrates the entire transformation:
 * 1. Read CSS and JSX files
 * 2. Process CSS to identify convertible rules
 * 3. Rewrite JSX className attributes
 * 4. Write updated files (or return results in dry-run mode)
 * 
 * @param config - Codemod configuration
 * @returns TransformResult with CSS and JSX results
 */
export async function transform(config: CodemodConfig): Promise<TransformResult> {
  const errors: string[] = [];
  
  try {
    // Validate input files exist
    if (!fs.existsSync(config.cssPath)) {
      errors.push(`CSS file not found: ${config.cssPath}`);
    }
    
    if (!fs.existsSync(config.jsxPath)) {
      errors.push(`JSX/TSX file not found: ${config.jsxPath}`);
    }
    
    if (errors.length > 0) {
      return {
        css: {
          convertedRules: [],
          remainingRules: [],
          originalCSS: '',
          remainingCSS: '',
        },
        jsx: {
          code: '',
          modified: false,
          updatedClasses: [],
        },
        success: false,
        errors,
      };
    }
    
    // Read files
    const cssContent = fs.readFileSync(config.cssPath, 'utf-8');
    const jsxContent = fs.readFileSync(config.jsxPath, 'utf-8');
    
    // Process CSS
    const cssResult = processCSSFile(cssContent);
    
    // Build class name to Tailwind map
    const classNameToTailwind = buildClassNameToTailwindMap(cssResult.convertedRules);
    
    // Detect if TypeScript
    const isTypeScript = isTypeScriptFile(config.jsxPath, jsxContent);
    
    // Rewrite JSX className attributes
    const jsxResult = rewriteClassNames(jsxContent, classNameToTailwind, isTypeScript);
    
    // Write files if not dry-run
    if (!config.dryRun) {
      // Write updated JSX
      fs.writeFileSync(config.jsxPath, jsxResult.code, 'utf-8');
      
      // Write remaining CSS (or delete if empty)
      if (cssResult.remainingCSS.trim()) {
        fs.writeFileSync(config.cssPath, cssResult.remainingCSS, 'utf-8');
      } else {
        // No remaining CSS - optionally delete the file or leave it empty
        fs.writeFileSync(config.cssPath, '', 'utf-8');
      }
    }
    
    return {
      css: cssResult,
      jsx: jsxResult,
      success: true,
      errors: [],
    };
  } catch (error) {
    errors.push(error instanceof Error ? error.message : String(error));
    
    return {
      css: {
        convertedRules: [],
        remainingRules: [],
        originalCSS: '',
        remainingCSS: '',
      },
      jsx: {
        code: '',
        modified: false,
        updatedClasses: [],
      },
      success: false,
      errors,
    };
  }
}

/**
 * Transform multiple file pairs
 * 
 * @param configs - Array of codemod configurations
 * @returns Array of TransformResults
 */
export async function transformBatch(configs: CodemodConfig[]): Promise<TransformResult[]> {
  const results: TransformResult[] = [];
  
  for (const config of configs) {
    const result = await transform(config);
    results.push(result);
  }
  
  return results;
}

/**
 * Utility: Find JSX/TSX files that import a given CSS file
 * 
 * @param cssPath - Path to CSS file
 * @param searchDir - Directory to search for JSX/TSX files
 * @returns Array of JSX/TSX file paths that import the CSS file
 */
export function findJSXFilesImportingCSS(cssPath: string, searchDir: string): string[] {
  const cssFileName = path.basename(cssPath);
  const jsxFiles: string[] = [];
  
  function searchDirectory(dir: string): void {
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      
      if (entry.isDirectory()) {
        // Skip node_modules and other common directories
        if (!['node_modules', '.git', 'dist', 'build'].includes(entry.name)) {
          searchDirectory(fullPath);
        }
      } else if (entry.isFile() && /\.(jsx|tsx)$/.test(entry.name)) {
        // Check if file imports the CSS
        const content = fs.readFileSync(fullPath, 'utf-8');
        if (content.includes(cssFileName)) {
          jsxFiles.push(fullPath);
        }
      }
    }
  }
  
  searchDirectory(searchDir);
  return jsxFiles;
}

// Export main types and functions
export type { CodemodConfig, TransformResult } from './shared/types';
export { processCSSFile } from './css/cssToTailwind';
export { rewriteClassNames } from './jsx/rewriteClassNames';
