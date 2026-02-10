# CSS to Tailwind Codemod Tool

A **deterministic**, **production-ready** codemod tool that safely converts React components from external CSS files to Tailwind utility classes.

## 🎯 Core Principles

This is NOT a "best effort" tool. It follows strict rules:

- **Deterministic**: Same input → same output, always
- **Safe**: Never breaks visuals or functionality
- **No Guessing**: If something is ambiguous, it stays in CSS
- **All or Nothing**: A CSS rule is only converted if ALL declarations can be safely mapped
- **No Partial Conversions**: If even one declaration can't be mapped, the entire rule stays in CSS
- **No Regex**: Uses proper parsers (PostCSS for CSS, Babel for JSX/TSX)

## 📦 Installation

```bash
npm install
npm run build
```

Or install globally:

```bash
npm install -g .
```

## 🚀 Usage

### CLI

```bash
# Basic usage
css2tw --css src/Card.css --jsx src/Card.jsx

# Dry run (preview changes)
css2tw --css src/Card.css --jsx src/Card.jsx --dry-run

# Auto-detect JSX files that import the CSS
css2tw --css src/styles.css --auto-detect

# Verbose output
css2tw --css src/Card.css --jsx src/Card.jsx --verbose
```

### Programmatic API

```typescript
import { transform } from 'css-to-tailwind-codemod';

const result = await transform({
  cssPath: './src/Card.css',
  jsxPath: './src/Card.jsx',
  dryRun: false,
});

if (result.success) {
  console.log('Converted classes:', result.css.convertedRules);
  console.log('JSX modified:', result.jsx.modified);
}
```

## ✅ What Gets Converted

### Fully Convertible CSS

These CSS properties are safely converted to Tailwind:

**Layout**
- `display: flex | grid | block | inline | ...`
- `justify-content`, `align-items`, `flex-direction`, `flex-wrap`
- `gap`

**Spacing**
- `margin`, `margin-*` (including `auto`)
- `padding`, `padding-*`

**Sizing**
- `width`, `height` (px, %, specific values)

**Typography**
- `font-size`, `font-weight`
- `text-align`

**Colors**
- `color`, `background-color` (basic colors only)

**Borders**
- `border-radius`

**Positioning**
- `position: relative | absolute | fixed | sticky`
- `top`, `right`, `bottom`, `left`

**Media Queries**
- `@media (min-width: ...)` → `sm:`, `md:`, `lg:`, `xl:`, `2xl:`

## ❌ What Stays in CSS

These CSS features are **NEVER** converted (they remain in the CSS file):

**Pseudo-classes & Pseudo-elements**
- `:hover`, `:focus`, `:active`, `:has`, etc.
- `::before`, `::after`, `::placeholder`, etc.

**Animations**
- `@keyframes`
- `animation` property

**Complex Selectors**
- Attribute selectors: `[type="text"]`
- Combinators: `>`, `+`, `~`, descendant selectors
- Multiple selectors: `.card, .box`

**Advanced Features**
- CSS custom properties / variables
- Vendor prefixes (`-webkit-`, `-moz-`, etc.)
- `calc()` expressions
- Non-standard values

## 📖 Example Transformation

### Before

**Card.css:**
```css
.card {
  display: flex;
  padding: 16px;
  gap: 8px;
  background-color: white;
}

.card:hover {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.card::before {
  content: '';
  position: absolute;
}

.title {
  font-size: 24px;
  font-weight: 700;
  color: black;
}
```

**Card.jsx:**
```jsx
import './Card.css';

function Card() {
  return (
    <div className="card">
      <h2 className="title">Hello</h2>
    </div>
  );
}
```

### After

**Card.css:**
```css
.card:hover {
  box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

.card::before {
  content: '';
  position: absolute;
}
```

**Card.jsx:**
```jsx
import './Card.css';

function Card() {
  return (
    <div className="card flex p-4 gap-2 bg-white">
      <h2 className="text-2xl font-bold text-black">Hello</h2>
    </div>
  );
}
```

### Explanation

- `.card` base styles → converted to Tailwind (`flex p-4 gap-2 bg-white`)
- `.card:hover` → **stays in CSS** (pseudo-class)
- `.card::before` → **stays in CSS** (pseudo-element)
- `.title` → fully converted (`text-2xl font-bold text-black`)

Note that `.card` class is kept in the JSX because it still has remaining CSS rules (`:hover` and `::before`).

## 🏗️ Architecture

```
src/
├── css/
│   ├── parseCss.ts          # PostCSS parsing and selector analysis
│   ├── classifyRule.ts      # Rule classification (convertible vs not)
│   └── cssToTailwind.ts     # CSS to Tailwind conversion logic
├── jsx/
│   ├── parseJsx.ts          # Babel JSX/TSX parsing
│   └── rewriteClassNames.ts # className attribute rewriting
├── shared/
│   ├── types.ts             # TypeScript type definitions
│   └── tailwindMap.ts       # CSS property → Tailwind mapping
├── index.ts                 # Main transformation orchestration
└── cli.ts                   # Command-line interface
```

### Key Design Decisions

1. **PostCSS** for CSS parsing (not regex)
   - Handles all valid CSS
   - Provides proper AST traversal
   - Preserves structure for non-convertible rules

2. **Babel** for JSX/TSX parsing (not regex)
   - Handles all valid JSX/TSX syntax
   - Safe AST manipulation
   - Preserves formatting and comments

3. **Explicit Mapping** for conversions
   - Every conversion is explicitly defined
   - No guessing or AI inference
   - Easy to audit and extend

4. **All-or-Nothing** rule conversion
   - A rule is only converted if ALL declarations can be mapped
   - Prevents partial/broken conversions
   - Ensures visual consistency

## 🧪 Testing Strategy

To test this tool:

1. **Unit Tests**: Test individual functions
   - `classifyRule()` with various selectors
   - `convertDeclarationToTailwind()` with edge cases
   - `rewriteClassNames()` with complex JSX

2. **Integration Tests**: Test full transformations
   - Input CSS + JSX → Expected output
   - Ensure no unwanted conversions
   - Verify complex cases (template literals, dynamic classes)

3. **Visual Regression Tests**: Compare rendered output
   - Render before/after HTML
   - Screenshot comparison
   - Ensure pixel-perfect equivalence

## 🔧 Extending the Tool

### Adding New CSS Property Mappings

Edit [src/shared/tailwindMap.ts](src/shared/tailwindMap.ts):

```typescript
// Add new mapper function
const newPropertyMapper: CSSToTailwindMapper = (value: string) => {
  const map: Record<string, string> = {
    'value1': 'tailwind-class-1',
    'value2': 'tailwind-class-2',
  };
  return map[value] ? [map[value]] : null;
};

// Add to master map
export const CSS_TO_TAILWIND_MAP: Record<string, CSSToTailwindMapper> = {
  // ... existing mappings
  'new-property': newPropertyMapper,
};
```

### Adding Support for clsx/classnames

The tool currently handles static class names and template literals. To support libraries like `clsx` or `classnames`, you would need to:

1. Detect these function calls in the JSX AST
2. Parse their arguments
3. Update class names within the function call
4. Preserve the function structure

This requires additional AST traversal logic in `rewriteClassNames.ts`.

## 🚫 Known Limitations

1. **Custom Colors**: Only converts basic colors (`black`, `white`, `transparent`)
   - Custom hex/rgb colors are not converted
   - Requires manual Tailwind config or stays in CSS

2. **Complex Positioning**: Only converts simple positioning
   - `calc()` expressions stay in CSS
   - Negative values may not convert

3. **Dynamic className**: Limited support for complex expressions
   - Simple template literals: ✓
   - `clsx`/`classnames` calls: ✗ (stays unchanged)

4. **Non-Tailwind Spacing**: Only converts values that match Tailwind's spacing scale
   - `15px` (not in scale) → stays in CSS
   - `16px` (in scale) → converts to `4`

## 📝 License

MIT

## 🤝 Contributing

This is a deterministic tool. All contributions must:

- Not introduce guessing or heuristics
- Include explicit mappings only
- Pass all existing tests
- Maintain the "all or nothing" principle

---

**Remember**: This tool is built for safety. If in doubt, it leaves the CSS unchanged. It's better to manually handle edge cases than to break production styling.
