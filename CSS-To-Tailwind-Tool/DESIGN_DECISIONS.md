# Design Decisions & Rationale

This document explains the key architectural and implementation decisions made in building this deterministic CSS-to-Tailwind codemod tool.

---

## 1. Why PostCSS Instead of Regex?

### Decision
Use PostCSS with safe-parser for all CSS parsing.

### Rationale
- **Correctness**: Regex cannot handle all CSS edge cases (nested rules, complex selectors, comments)
- **Reliability**: PostCSS is battle-tested and handles malformed CSS gracefully
- **Maintainability**: AST manipulation is clearer than string manipulation
- **Future-proof**: Easy to extend with new CSS features

### Example
```css
/* Regex would struggle with this */
.card {
  background: url("data:image/svg+xml,<svg>...</svg>");
}
```

PostCSS handles this correctly; regex would likely break.

---

## 2. All-or-Nothing Rule Conversion

### Decision
A CSS rule is converted **only if ALL declarations** can be mapped to Tailwind.

### Rationale
- **Safety**: Partial conversions could break visuals
- **Predictability**: Clear rules about what gets converted
- **Debugging**: Easier to reason about transformations

### Example
```css
/* Not converted - one declaration can't be mapped */
.card {
  padding: 16px;        /* ✓ Can convert to p-4 */
  box-shadow: complex;  /* ✗ Can't convert */
}
```

If we converted just `padding`, the visual would break because `box-shadow` would be lost.

**Alternative Considered**: Partial conversion with remaining declarations as inline styles
- ❌ Rejected because: inline styles have higher specificity, changing behavior

---

## 3. No Arbitrary Values

### Decision
Do not generate arbitrary Tailwind values like `w-[15px]`.

### Rationale
- **Determinism**: Arbitrary values require decision-making (when to use them?)
- **Code Quality**: Encourages using Tailwind's design system
- **Simplicity**: Keeping mappings explicit is easier to maintain

### Example
```css
.card {
  width: 15px;  /* No exact Tailwind mapping */
}
```

**What we do**: Leave it in CSS
**What we don't do**: Convert to `w-[15px]`

**Why**: If we start allowing arbitrary values, where do we stop? Every value would convert, defeating the purpose of having a curated design system.

---

## 4. Babel AST for JSX Transformation

### Decision
Use @babel/parser and @babel/traverse for JSX manipulation.

### Rationale
- **Correctness**: Handles all JSX syntax (fragments, spreads, expressions)
- **Safety**: Preserves code structure and formatting
- **TypeScript Support**: Built-in TypeScript parsing

### Example
```jsx
{/* Regex can't handle this properly */}
<div className={`card ${dynamic ? 'active' : ''}`} />
```

Babel's AST lets us surgically modify the template literal without breaking the expression.

---

## 5. Preserving Non-Convertible CSS Classes

### Decision
Keep the class name in JSX if any CSS rules remain for that selector.

### Rationale
- **Correctness**: Pseudo-classes and pseudo-elements still need the class
- **No Breaking Changes**: All styles remain applied

### Example
```css
.card { padding: 16px; }
.card:hover { background: blue; }
```

After conversion:
```jsx
<div className="card p-4" />
```

```css
.card:hover { background: blue; }
```

The `card` class must stay because `:hover` styles still exist.

---

## 6. Explicit Spacing Scale Mapping

### Decision
Only convert spacing values that exactly match Tailwind's spacing scale.

### Rationale
- **Consistency**: Encourages using standard spacing
- **Predictability**: No guessing about "close enough" values
- **Quality**: Prevents proliferation of arbitrary values

### Example
```css
.a { padding: 16px; }  /* ✓ Converts to p-4 */
.b { padding: 15px; }  /* ✗ Stays in CSS */
.c { padding: 17px; }  /* ✗ Stays in CSS */
```

**Alternative Considered**: Round to nearest Tailwind value
- ❌ Rejected because: Could change visuals (17px → 16px is noticeable)

---

## 7. Media Query to Responsive Prefix

### Decision
Only convert media queries that exactly match Tailwind breakpoints.

### Rationale
- **Accuracy**: Custom breakpoints should stay in CSS
- **Clarity**: Clear mapping to Tailwind's mobile-first approach

### Example
```css
@media (min-width: 768px) {  /* ✓ Converts to md: */
  .card { padding: 24px; }
}

@media (min-width: 800px) {  /* ✗ Stays in CSS */
  .card { padding: 24px; }
}
```

Tailwind breakpoints:
- sm: 640px
- md: 768px
- lg: 1024px
- xl: 1280px
- 2xl: 1536px

Custom breakpoints don't convert to avoid confusion.

---

## 8. No Pseudo-class/Pseudo-element Conversion

### Decision
Never convert rules with pseudo-classes (`:hover`, `:focus`) or pseudo-elements (`::before`, `::after`).

### Rationale
- **Tailwind Limitations**: While Tailwind supports some pseudo-classes, the syntax differs significantly
- **Complexity**: Converting would require understanding context (e.g., `hover:bg-blue-500`)
- **Ambiguity**: Multiple properties in a `:hover` rule = complex conversion logic

### Example
```css
.button:hover {
  background: blue;
  transform: scale(1.05);
}
```

Converting this to `hover:bg-blue-500 hover:scale-105` would require:
1. Detecting the pseudo-class
2. Converting each property
3. Applying the prefix

This is error-prone and complex. Better to leave in CSS.

**Future Enhancement**: Could be added with careful validation, but out of scope for V1.

---

## 9. Template Literal Handling

### Decision
Extract and modify only static portions of template literals in className.

### Rationale
- **Safety**: Dynamic expressions are preserved as-is
- **Correctness**: We don't understand the runtime behavior

### Example
```jsx
className={`card ${isActive ? 'active' : 'inactive'}`}
```

After conversion:
```jsx
className={`p-4 flex ${isActive ? 'active' : 'inactive'}`}
```

We remove `card`, add `p-4 flex`, and preserve the dynamic expression.

---

## 10. clsx/classnames Support (Not Implemented)

### Decision
Do not convert className values that use `clsx()` or `classnames()`.

### Rationale
- **Complexity**: Requires understanding function call arguments
- **Edge Cases**: Conditional logic, object syntax, nested calls
- **Scope**: Out of scope for initial version

### Example (Current Behavior)
```jsx
className={clsx('card', { active: isActive })}
// Not converted - stays as-is
```

**Future Enhancement**: Could walk the AST to find string literals within the call, but requires significant additional logic.

---

## 11. Color Mapping (Conservative)

### Decision
Only convert basic color names: `black`, `white`, `transparent`.

### Rationale
- **Custom Colors**: Most projects have custom color palettes
- **Ambiguity**: `#3B82F6` might be `blue-500` or a custom color
- **Configuration**: Would require reading tailwind.config.js

### Example
```css
.text-custom { color: #3B82F6; }  /* Stays in CSS */
.text-black { color: black; }     /* Converts to text-black */
```

**Alternative Considered**: Parse tailwind.config.js for custom colors
- ❌ Rejected because: Adds significant complexity, requires config location

---

## 12. Position Property Handling

### Decision
Convert basic positioning but not complex layouts.

### Rationale
- **Simplicity**: Basic positioning is straightforward
- **Complexity**: Complex layouts with calc(), negative values are ambiguous

### Example
```css
.abs { position: absolute; top: 0; }    /* ✓ Converts */
.complex { top: calc(50% - 10px); }     /* ✗ Stays in CSS */
```

---

## 13. Single Responsibility Modules

### Decision
Separate concerns into focused modules: parsing, classification, conversion, rewriting.

### Rationale
- **Testability**: Each module can be tested independently
- **Maintainability**: Clear boundaries between responsibilities
- **Understanding**: Easier for contributors to understand specific parts

### Architecture
```
parseCss.ts       → CSS parsing only
classifyRule.ts   → Determine convertibility
cssToTailwind.ts  → Perform conversion
parseJsx.ts       → JSX parsing only
rewriteClassNames.ts → Modify className attributes
```

---

## 14. Dry Run Mode

### Decision
Provide a `--dry-run` flag that shows changes without writing files.

### Rationale
- **Safety**: Users can preview before committing
- **Confidence**: See exactly what will change
- **Debugging**: Useful for testing

---

## 15. Verbose Output

### Decision
Provide detailed output about what was converted and what remained.

### Rationale
- **Transparency**: Users understand tool behavior
- **Debugging**: Helps identify why something wasn't converted
- **Trust**: Builds confidence in the tool

---

## Summary

Every decision in this tool prioritizes:

1. **Safety**: Never break working code
2. **Determinism**: Predictable, repeatable behavior
3. **Simplicity**: Clear, explicit rules
4. **Maintainability**: Easy to understand and extend

When faced with ambiguity, we choose to **not convert** rather than guess. This makes the tool suitable for production codebases where correctness is critical.
