# Expected Output Examples

This file shows the expected behavior of the codemod tool with concrete examples.

---

## Example 1: Simple Conversion

### Input

**Card.css**
```css
.card {
  display: flex;
  padding: 16px;
  background-color: white;
}
```

**Card.jsx**
```jsx
<div className="card">Content</div>
```

### Output

**Card.css**
```css
/* Empty or removed */
```

**Card.jsx**
```jsx
<div className="flex p-4 bg-white">Content</div>
```

### Explanation
All declarations in `.card` are convertible, so:
- The entire rule is removed from CSS
- Tailwind classes are added to JSX
- The original `card` class is removed (no remaining CSS)

---

## Example 2: Partial Convertibility (Pseudo-class)

### Input

**Button.css**
```css
.button {
  padding: 8px 16px;
  background-color: black;
}

.button:hover {
  background-color: #333;
}
```

**Button.jsx**
```jsx
<button className="button">Click</button>
```

### Output

**Button.css**
```css
.button {
  padding: 8px 16px;
  background-color: black;
}

.button:hover {
  background-color: #333;
}
```

**Button.jsx**
```jsx
<button className="button">Click</button>
```

### Explanation
**CRITICAL**: Despite `.button` base rule being convertible, it is NOT converted because:
- The selector `.button` is also used in `.button:hover`
- If we converted the base rule, we'd lose the connection to the `:hover` rule
- The tool keeps ALL rules for `.button` selector to maintain relationship

---

## Example 3: Complex Selector

### Input

**Card.css**
```css
.card {
  padding: 16px;
}

.card > .title {
  font-size: 24px;
}
```

**Card.jsx**
```jsx
<div className="card">
  <h2 className="title">Hello</h2>
</div>
```

### Output

**Card.css**
```css
.card {
  padding: 16px;
}

.card > .title {
  font-size: 24px;
}
```

**Card.jsx**
```jsx
<div className="card">
  <h2 className="title">Hello</h2>
</div>
```

### Explanation
- `.card` is NOT converted because it might be referenced by the complex selector `.card > .title`
- `.card > .title` cannot be converted (complex selector)
- Both rules stay unchanged to maintain relationships

---

## Example 4: Media Query

### Input

**Responsive.css**
```css
.container {
  padding: 16px;
}

@media (min-width: 768px) {
  .container {
    padding: 24px;
  }
}
```

**Responsive.jsx**
```jsx
<div className="container">Content</div>
```

### Output

**Responsive.css**
```css
/* Empty */
```

**Responsive.jsx**
```jsx
<div className="p-4 md:p-6">Content</div>
```

### Explanation
- Base `.container` converts to `p-4`
- Media query at 768px (Tailwind's `md` breakpoint) converts to `md:p-6`
- Both rules are removed from CSS

---

## Example 5: Template Literal className

### Input

**Dynamic.css**
```css
.card {
  padding: 16px;
}

.active {
  background-color: white;
}
```

**Dynamic.jsx**
```jsx
<div className={`card ${isActive ? 'active' : ''}`}>
  Content
</div>
```

### Output

**Dynamic.css**
```css
/* Empty */
```

**Dynamic.jsx**
```jsx
<div className={`p-4 ${isActive ? 'bg-white active' : ''}`}>
  Content
</div>
```

### Explanation
- `card` class is removed from static part
- `p-4` is added to static part
- Dynamic expression remains unchanged
- Issue: `active` class name is duplicated in both places (this is a known limitation)

**Note**: The tool modifies static portions only. The dynamic `'active'` remains because we cannot analyze runtime logic.

---

## Example 6: Non-convertible Value

### Input

**Custom.css**
```css
.card {
  padding: 15px;  /* Not in Tailwind spacing scale */
}
```

**Custom.jsx**
```jsx
<div className="card">Content</div>
```

### Output

**Custom.css**
```css
.card {
  padding: 15px;
}
```

**Custom.jsx**
```jsx
<div className="card">Content</div>
```

### Explanation
- `15px` doesn't match any Tailwind spacing value
- The entire rule stays in CSS (all-or-nothing principle)
- No changes to JSX

---

## Example 7: Multiple Classes

### Input

**Multi.css**
```css
.card {
  padding: 16px;
}

.title {
  font-size: 24px;
  font-weight: 700;
}
```

**Multi.jsx**
```jsx
<div className="card">
  <h2 className="title">Hello</h2>
</div>
```

### Output

**Multi.css**
```css
/* Empty */
```

**Multi.jsx**
```jsx
<div className="p-4">
  <h2 className="text-2xl font-bold">Hello</h2>
</div>
```

### Explanation
- Both rules are independently convertible
- Both are removed from CSS
- Each element gets its Tailwind classes
- Original class names are removed

---

## Example 8: Mixed Existing Tailwind

### Input

**Mixed.css**
```css
.card {
  padding: 16px;
}
```

**Mixed.jsx**
```jsx
<div className="card flex gap-2">Content</div>
```

### Output

**Mixed.css**
```css
/* Empty */
```

**Mixed.jsx**
```jsx
<div className="flex gap-2 p-4">Content</div>
```

### Explanation
- Existing Tailwind classes (`flex`, `gap-2`) are preserved
- `card` class is removed
- `p-4` is added
- Order: existing classes first, then new conversions

---

## Example 9: Attribute Selector (Non-convertible)

### Input

**Form.css**
```css
input[type="text"] {
  padding: 8px;
  border-radius: 4px;
}
```

**Form.jsx**
```jsx
<input type="text" />
```

### Output

**Form.css**
```css
input[type="text"] {
  padding: 8px;
  border-radius: 4px;
}
```

**Form.jsx**
```jsx
<input type="text" />
```

### Explanation
- Attribute selectors cannot be converted (not class-based)
- CSS remains unchanged
- JSX remains unchanged

---

## Example 10: Animation (Non-convertible)

### Input

**Animated.css**
```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.fade {
  animation: fadeIn 0.3s;
}
```

**Animated.jsx**
```jsx
<div className="fade">Content</div>
```

### Output

**Animated.css**
```css
@keyframes fadeIn {
  from { opacity: 0; }
  to { opacity: 1; }
}

.fade {
  animation: fadeIn 0.3s;
}
```

**Animated.jsx**
```jsx
<div className="fade">Content</div>
```

### Explanation
- Animation properties cannot be converted
- Keyframes are preserved
- No changes to either file

---

## CLI Output Example

Running the tool:

```bash
$ css2tw --css examples/Card.css --jsx examples/Card.jsx --verbose
```

Expected output:

```
============================================================
Processing: Card.jsx
============================================================

📦 CSS Processing:
   Converted rules: 2
   Remaining rules: 1

   Converted classes:
     .card → flex p-4 bg-white
     .title → text-2xl font-bold text-black

⚛️  JSX Processing:
   ✓ Modified
   Updated classes: card, title

📄 Remaining CSS:
   3 lines (use --verbose to see)

============================================================
Summary:
  ✓ Successful: 1

✅ Files have been updated
============================================================
```

---

## Summary

These examples demonstrate:

1. **Full Conversion**: When all CSS is convertible
2. **No Conversion**: When selectors or properties aren't supported
3. **Preservation**: When pseudo-classes/elements exist
4. **Media Queries**: Responsive class generation
5. **Template Literals**: Static vs. dynamic handling
6. **Mixed Content**: Preserving existing Tailwind classes

The key principle: **When in doubt, preserve in CSS**.
