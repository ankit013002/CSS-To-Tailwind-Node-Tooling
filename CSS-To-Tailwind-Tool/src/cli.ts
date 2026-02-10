#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import { transform, findJSXFilesImportingCSS } from './index';
import type { CodemodConfig } from './shared/types';

/**
 * CLI for CSS to Tailwind codemod tool
 */

interface CLIOptions {
  cssPath?: string;
  jsxPath?: string;
  dryRun: boolean;
  verbose: boolean;
  autoDetect: boolean;
}

function printUsage(): void {
  console.log(`
CSS to Tailwind Codemod Tool

Usage:
  css2tw --css <css-file> --jsx <jsx-file> [options]
  css2tw --css <css-file> --auto-detect [options]

Options:
  --css <path>       Path to CSS file (required)
  --jsx <path>       Path to JSX/TSX file
  --auto-detect      Automatically find JSX files that import the CSS
  --dry-run          Show what would be changed without writing files
  --verbose          Show detailed output
  --help             Show this help message

Examples:
  css2tw --css src/Card.css --jsx src/Card.jsx
  css2tw --css src/styles.css --jsx src/App.tsx --dry-run
  css2tw --css src/Card.css --auto-detect --verbose
  `);
}

function parseArgs(): CLIOptions | null {
  const args = process.argv.slice(2);
  
  if (args.length === 0 || args.includes('--help')) {
    printUsage();
    return null;
  }
  
  const options: CLIOptions = {
    dryRun: false,
    verbose: false,
    autoDetect: false,
  };
  
  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    
    switch (arg) {
      case '--css':
        options.cssPath = args[++i];
        break;
      case '--jsx':
        options.jsxPath = args[++i];
        break;
      case '--dry-run':
        options.dryRun = true;
        break;
      case '--verbose':
        options.verbose = true;
        break;
      case '--auto-detect':
        options.autoDetect = true;
        break;
      default:
        console.error(`Unknown option: ${arg}`);
        printUsage();
        return null;
    }
  }
  
  // Validate required options
  if (!options.cssPath) {
    console.error('Error: --css is required');
    printUsage();
    return null;
  }
  
  if (!options.autoDetect && !options.jsxPath) {
    console.error('Error: Either --jsx or --auto-detect is required');
    printUsage();
    return null;
  }
  
  return options;
}

function printResult(
  config: CodemodConfig,
  result: any,
  verbose: boolean
): void {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`Processing: ${path.basename(config.jsxPath)}`);
  console.log(`${'='.repeat(60)}`);
  
  if (!result.success) {
    console.error('❌ Transformation failed:');
    result.errors.forEach((error: string) => {
      console.error(`   ${error}`);
    });
    return;
  }
  
  // CSS summary
  console.log('\n📦 CSS Processing:');
  console.log(`   Converted rules: ${result.css.convertedRules.length}`);
  console.log(`   Remaining rules: ${result.css.remainingRules.length}`);
  
  if (verbose && result.css.convertedRules.length > 0) {
    console.log('\n   Converted classes:');
    result.css.convertedRules.forEach((conversion: any) => {
      const className = conversion.selector.replace('.', '');
      console.log(`     .${className} → ${conversion.tailwindClasses.join(' ')}`);
    });
  }
  
  // JSX summary
  console.log('\n⚛️  JSX Processing:');
  if (result.jsx.modified) {
    console.log(`   ✓ Modified`);
    console.log(`   Updated classes: ${result.jsx.updatedClasses.join(', ')}`);
  } else {
    console.log(`   No changes needed`);
  }
  
  // Remaining CSS
  if (result.css.remainingCSS.trim()) {
    console.log('\n📄 Remaining CSS:');
    if (verbose) {
      console.log(result.css.remainingCSS);
    } else {
      const lines = result.css.remainingCSS.split('\n');
      console.log(`   ${lines.length} lines (use --verbose to see)`);
    }
  } else {
    console.log('\n✨ All CSS converted! No remaining CSS.');
  }
}

async function main(): Promise<void> {
  const options = parseArgs();
  
  if (!options) {
    process.exit(1);
  }
  
  const cssPath = path.resolve(options.cssPath!);
  
  // Validate CSS file exists
  if (!fs.existsSync(cssPath)) {
    console.error(`Error: CSS file not found: ${cssPath}`);
    process.exit(1);
  }
  
  // Determine JSX files to process
  let jsxPaths: string[] = [];
  
  if (options.autoDetect) {
    const searchDir = path.dirname(cssPath);
    console.log(`🔍 Searching for JSX/TSX files that import ${path.basename(cssPath)}...`);
    jsxPaths = findJSXFilesImportingCSS(cssPath, searchDir);
    
    if (jsxPaths.length === 0) {
      console.warn('⚠️  No JSX/TSX files found that import this CSS file');
      process.exit(0);
    }
    
    console.log(`Found ${jsxPaths.length} file(s):`);
    jsxPaths.forEach(p => console.log(`  - ${p}`));
  } else {
    jsxPaths = [path.resolve(options.jsxPath!)];
  }
  
  // Process each JSX file
  let successCount = 0;
  let failureCount = 0;
  
  for (const jsxPath of jsxPaths) {
    const config: CodemodConfig = {
      cssPath,
      jsxPath,
      dryRun: options.dryRun,
    };
    
    const result = await transform(config);
    
    if (result.success) {
      successCount++;
    } else {
      failureCount++;
    }
    
    printResult(config, result, options.verbose);
  }
  
  // Final summary
  console.log(`\n${'='.repeat(60)}`);
  console.log('Summary:');
  console.log(`  ✓ Successful: ${successCount}`);
  if (failureCount > 0) {
    console.log(`  ✗ Failed: ${failureCount}`);
  }
  
  if (options.dryRun) {
    console.log('\n⚠️  DRY RUN: No files were modified');
  } else {
    console.log('\n✅ Files have been updated');
  }
  
  console.log(`${'='.repeat(60)}\n`);
  
  process.exit(failureCount > 0 ? 1 : 0);
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
