# Quick Start Guide

Get up and running with the CSS to Tailwind codemod tool in 5 minutes.

---

## Prerequisites

- Node.js 16+ installed
- A React project with CSS files

---

## Installation

```bash
# Clone or navigate to the project
cd CSSToTailwindTool

# Install dependencies
npm install

# Build the tool
npm run build
```

---

## Your First Transformation

### Step 1: Prepare Your Files

Create a simple example:

**test.css**
```css
.card {
  display: flex;
  padding: 16px;
  gap: 8px;
}
```

**test.jsx**
```jsx
import './test.css';

function Card() {
  return <div className="card">Hello</div>;
}
```

### Step 2: Run the Tool (Dry Run)

First, preview what will change without modifying files:

```bash
node dist/cli.js --css test.css --jsx test.jsx --dry-run --verbose
```

You'll see:

```
============================================================
Processing: test.jsx
============================================================

📦 CSS Processing:
   Converted rules: 1
   Remaining rules: 0

   Converted classes:
     .card → flex p-4 gap-2

⚛️  JSX Processing:
   ✓ Modified
   Updated classes: card

✨ All CSS converted! No remaining CSS.

⚠️  DRY RUN: No files were modified
============================================================
```

### Step 3: Apply the Changes

Run without `--dry-run` to modify files:

```bash
node dist/cli.js --css test.css --jsx test.jsx
```

### Step 4: Verify the Output

**test.css** (now empty or removed declarations)
```css
/* Empty or removed */
```

**test.jsx** (updated with Tailwind classes)
```jsx
import './test.css';

function Card() {
  return <div className="flex p-4 gap-2">Hello</div>;
}
```

---

## Common Use Cases

### Convert a Single Component

```bash
node dist/cli.js --css src/components/Button.css --jsx src/components/Button.jsx
```

### Auto-detect JSX Files

If multiple components import the same CSS:

```bash
node dist/cli.js --css src/styles/shared.css --auto-detect
```

This finds all JSX/TSX files that import `shared.css`.

### Preview Without Changing Files

Always safe to run:

```bash
node dist/cli.js --css your-file.css --jsx your-file.jsx --dry-run
```

---

## What Gets Converted?

✅ **These CSS properties convert to Tailwind:**

- Layout: `display`, `flex`, `grid`, `justify-content`, `align-items`, etc.
- Spacing: `margin`, `padding` (if they match Tailwind's scale)
- Sizing: `width`, `height`
- Typography: `font-size`, `font-weight`, `text-align`
- Colors: `black`, `white`, `transparent`
- Borders: `border-radius`
- Positioning: `position`, `top`, `left`, etc.

❌ **These stay in CSS:**

- Pseudo-classes: `:hover`, `:focus`, `:active`
- Pseudo-elements: `::before`, `::after`
- Animations: `@keyframes`, `animation`
- Complex selectors: `.parent > .child`, `.card .title`
- Attribute selectors: `[type="text"]`
- Custom values that don't match Tailwind's scale

---

## Next Steps

### 1. Review the Changes

Use version control to see exactly what changed:

```bash
git diff
```

### 2. Test Your Application

Ensure the visual output is identical:

1. Take before/after screenshots
2. Run visual regression tests
3. Manually verify critical pages

### 3. Handle Remaining CSS

If CSS remains after conversion:

- **Pseudo-classes** → Consider Tailwind's `hover:`, `focus:` variants
- **Animations** → Keep in CSS or use Tailwind's animation utilities
- **Complex selectors** → Refactor to simpler component structure

### 4. Clean Up

If a CSS file is now empty:

```bash
# Remove the file
rm src/components/Button.css

# Remove the import from JSX
# Edit Button.jsx and remove: import './Button.css';
```

---

## Troubleshooting

### "No changes made"

**Cause**: The CSS might not be convertible.

**Solution**: Run with `--verbose` to see why:

```bash
node dist/cli.js --css file.css --jsx file.jsx --dry-run --verbose
```

Look for "Remaining CSS" section to see what couldn't convert.

### "CSS still has content"

**Cause**: Some rules couldn't be converted (e.g., pseudo-classes).

**Solution**: This is expected! The tool preserves non-convertible CSS to avoid breaking your app.

### "JSX looks wrong"

**Cause**: Complex className expressions might not be handled properly.

**Solution**: 
- Check if you're using `clsx()` or `classnames()` (not fully supported)
- Simplify to template literals or plain strings
- Manually adjust edge cases

---

## Example: Real-World Component

### Before

**Card.css**
```css
.card {
  display: flex;
  flex-direction: column;
  padding: 24px;
  gap: 16px;
  background-color: white;
  border-radius: 8px;
}

.card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.card-title {
  font-size: 24px;
  font-weight: 700;
  color: black;
}

.card-body {
  font-size: 16px;
  color: #666;
}
```

**Card.jsx**
```jsx
import './Card.css';

export function Card({ title, children }) {
  return (
    <div className="card">
      <h2 className="card-title">{title}</h2>
      <div className="card-body">{children}</div>
    </div>
  );
}
```

### Run the Tool

```bash
node dist/cli.js --css src/Card.css --jsx src/Card.jsx --verbose
```

### After

**Card.css**
```css
.card:hover {
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
}

.card-body {
  font-size: 16px;
  color: #666;
}
```

**Card.jsx**
```jsx
import './Card.css';

export function Card({ title, children }) {
  return (
    <div className="card flex flex-col p-6 gap-4 bg-white rounded-lg">
      <h2 className="text-2xl font-bold text-black">{title}</h2>
      <div className="card-body">{children}</div>
    </div>
  );
}
```

### Analysis

- ✅ `.card` base styles → Converted to Tailwind
- ❌ `.card:hover` → Stayed in CSS (pseudo-class)
- ✅ `.card-title` → Fully converted (no remaining CSS)
- ❌ `.card-body` → Stayed in CSS (`#666` is a custom color)

**Next steps**:
1. Manually convert `.card:hover` to `hover:shadow-lg` in JSX
2. Define `#666` in tailwind.config.js or keep in CSS
3. Remove `.card-title` from CSS file (fully converted)

---

## Tips for Best Results

1. **Start Small**: Test on one component first
2. **Use Dry Run**: Always preview before applying
3. **Version Control**: Commit before running the tool
4. **Visual Testing**: Verify changes with screenshots
5. **Iterate**: Run multiple times as you refactor

---

## Getting Help

- **README.md**: Full documentation
- **DEVELOPMENT.md**: Contributing guide
- **DESIGN_DECISIONS.md**: Why things work this way
- **EXPECTED_OUTPUT.md**: See example transformations

---

## Summary

```bash
# Install and build
npm install && npm run build

# Preview changes
node dist/cli.js --css your.css --jsx your.jsx --dry-run --verbose

# Apply changes
node dist/cli.js --css your.css --jsx your.jsx

# Check the diff
git diff
```

That's it! You're ready to modernize your React components with Tailwind CSS.
