# Development Guide

## Setup

1. Install dependencies:
```bash
npm install
```

2. Build the project:
```bash
npm run build
```

3. Run the CLI:
```bash
node dist/cli.js --help
```

## Development Workflow

### Watch Mode

For active development, run TypeScript in watch mode:

```bash
npm run dev
```

This will automatically recompile when you make changes.

### Testing Your Changes

1. Make changes to the source code in `src/`
2. Build: `npm run build`
3. Test on examples: `node dist/cli.js --css examples/Example.css --jsx examples/Example.jsx --dry-run --verbose`

### Code Quality

Run linting:
```bash
npm run lint
```

Format code:
```bash
npm run format
```

## Project Structure

```
src/
├── css/                  # CSS processing
│   ├── parseCss.ts       # PostCSS parsing, selector validation
│   ├── classifyRule.ts   # Determine if rules are convertible
│   └── cssToTailwind.ts  # Convert CSS to Tailwind
├── jsx/                  # JSX/TSX processing
│   ├── parseJsx.ts       # Babel parsing, className extraction
│   └── rewriteClassNames.ts  # Update className attributes
├── shared/               # Shared utilities
│   ├── types.ts          # TypeScript type definitions
│   └── tailwindMap.ts    # CSS → Tailwind mappings
├── index.ts              # Main API
└── cli.ts                # Command-line interface
```

## Adding New CSS Property Support

To add support for a new CSS property:

1. **Add the mapper function** in `src/shared/tailwindMap.ts`:

```typescript
const myPropertyMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'value1': 'tw-class-1',
    'value2': 'tw-class-2',
  };
  return map[value] ? [map[value]] : null;
};
```

2. **Register it** in `CSS_TO_TAILWIND_MAP`:

```typescript
export const CSS_TO_TAILWIND_MAP: Record<string, CSSToTailwindMapper> = {
  // ... existing
  'my-property': myPropertyMapper,
};
```

3. **Test it** with example CSS and JSX files

4. **Document it** in README.md under "What Gets Converted"

## Key Principles to Remember

### 1. All-or-Nothing Conversion

A CSS rule is only converted if **ALL** declarations can be mapped:

```css
/* This rule stays in CSS because box-shadow isn't supported */
.card {
  padding: 16px;           /* Could convert */
  box-shadow: 0 2px 4px;   /* Cannot convert */
}
```

### 2. No Guessing

If a value doesn't have an exact Tailwind mapping, return `null`:

```typescript
// ❌ Bad: Guessing
if (value.endsWith('px')) {
  return [`w-[${value}]`]; // Arbitrary value - don't do this
}

// ✅ Good: Explicit mapping only
const map: Record<string, string> = {
  '16px': 'w-4',
  '32px': 'w-8',
};
return map[value] || null;
```

### 3. Deterministic Output

Same input must always produce the same output:

- No timestamps
- No randomness
- No environment-dependent behavior
- Consistent ordering

### 4. Never Break Visuals

When in doubt, leave it in CSS:

```typescript
// If we can't safely convert, return null
if (isTooComplex || isAmbiguous) {
  return null; // Rule stays in CSS
}
```

## Testing Scenarios

### Simple Conversion
```css
.simple { padding: 16px; }
```
→ Should convert to `p-4`

### Complex Selector
```css
.parent > .child { padding: 16px; }
```
→ Should NOT convert (stays in CSS)

### Pseudo-class
```css
.button:hover { background: blue; }
```
→ Should NOT convert (stays in CSS)

### Media Query
```css
@media (min-width: 768px) {
  .card { padding: 24px; }
}
```
→ Should convert to `md:p-6`

### Mixed Convertible/Non-convertible
```css
.card {
  padding: 16px;
  transition: all 0.3s;
}
```
→ Should NOT convert (entire rule stays because of transition)

## Common Issues

### "Cannot read property of undefined"

Make sure you're checking for null/undefined before accessing properties:

```typescript
// ❌ Bad
const tailwind = mapper(value);
return tailwind[0];

// ✅ Good
const tailwind = mapper(value);
return tailwind ? tailwind[0] : null;
```

### "Unexpected token in JSX"

Ensure the Babel parser has the correct plugins:

```typescript
const parserOptions: ParserOptions = {
  sourceType: 'module',
  plugins: ['jsx', 'typescript'],
};
```

### "CSS not being removed"

Check that you're removing rules from the cloned AST, not the original:

```typescript
const clonedRoot = root.clone();
clonedRoot.walkRules(rule => {
  if (shouldRemove) {
    rule.remove();
  }
});
```

## Debugging Tips

1. **Use --verbose flag** to see detailed conversion info
2. **Use --dry-run** to test without modifying files
3. **Add console.log** in mapper functions to see what values are being processed
4. **Check the AST** using online tools:
   - CSS: [AST Explorer](https://astexplorer.net/) with PostCSS
   - JSX: [AST Explorer](https://astexplorer.net/) with @babel/parser

## Release Checklist

Before releasing a new version:

- [ ] All lint errors resolved
- [ ] Code formatted with Prettier
- [ ] README updated with new features
- [ ] Examples demonstrate new features
- [ ] Version bumped in package.json
- [ ] Git tag created
- [ ] npm publish (if publishing to npm)

## Questions?

This tool is designed to be:
- **Safe**: Never breaks working code
- **Predictable**: Same input → same output
- **Maintainable**: Clear, modular architecture
- **Extensible**: Easy to add new mappings

When in doubt, err on the side of caution!
