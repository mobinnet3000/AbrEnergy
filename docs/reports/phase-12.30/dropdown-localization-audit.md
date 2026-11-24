# Phase 12.30 Dropdown & Form Localization Audit

**Audit Date:** October 2026 / Phase 12.30  
**Scope:** `Select`, `Combobox`, Category Filters, Status Selectors, Form Edits  
**Resolution Status:** `FIXED & VERIFIED`  

---

## 1. Problem Statement & Root Cause Analysis

### 1.1 The Symptom
When users navigated to forms (such as project creation, product edit, inquiry filter, or category selector), dropdown menus would initially flash raw technical database keys (e.g., `residential`, `in_progress`, `published`) instead of their translated Persian or Arabic labels (`مسکونی`, `در حال اقدام`, `منتشر شده`). Once the user clicked to open the menu, the options were translated, but closing or re-rendering would sometimes revert the display label back to English.

### 1.2 The Technical Root Cause
The platform's UI library uses `@base-ui-components/react/select` (and similar headless primitives). These primitives use React Portals to render `<SelectContent>` and `<SelectItem>` nodes outside the standard DOM tree.
1. **Deferred Child Mounting:** Because portal contents are not mounted in the DOM until the menu trigger is clicked, the registration effect (`registerOption`) inside child `<SelectItem>` components never executes during the initial server-side or client hydration render.
2. **Registry Empty on Initial Pass:** When `<SelectValue>` attempts to lookup the label for the active `value` in `optionLabelsRef.current`, the registry is empty.
3. **Flawed Fallback:** The previous fallback logic simply returned `String(value) ?? placeholder`, which directly dumped the raw technical database code.

---

## 2. Architectural Solution Implemented

### 2.1 Synchronous JSX Tree Traversal
Instead of waiting for children to mount inside the closed portal, `Select` now performs a synchronous recursive JSX traversal during its initial execution:

```typescript
function extractLabelsFromChildren(children: React.ReactNode, registry: Map<string, React.ReactNode>) {
  React.Children.forEach(children, (child) => {
    if (!React.isValidElement(child)) return;
    
    // Check if this element is a SelectItem
    if (child.props && 'value' in child.props && child.props.children) {
      registry.set(String(child.props.value), child.props.children);
    }
    
    // Recurse into nested JSX (SelectContent, SelectGroup, divs)
    if (child.props && child.props.children) {
      extractLabelsFromChildren(child.props.children, registry);
    }
  });
}
```
This guarantees that `optionLabelsRef` is pre-populated before `<SelectValue>` renders, eliminating the translation flash completely.

### 2.2 Direct `items` Prop Injection
For dynamic async data (such as product categories loaded from the Django API), an `items` prop was added to `SelectProps`:

```typescript
export interface SelectProps extends BaseSelectProps {
  items?: Array<{ value: string; label: React.ReactNode }> | Record<string, React.ReactNode>;
}
```
When `items` is provided, `Select` seeds its label registry instantly from the data array or dictionary, eliminating any portal traversal overhead.

### 2.3 Localized Unknown Option Fallback
If a database record contains an obsolete or unrecognized code, `SelectValue` calls `getUnknownOptionFallback(code, locale)` instead of printing the raw code. The fallback returns:
- FA: `گزینه نامشخص (کد: {code})`
- EN: `Unknown Option (code: {code})`
- AR: `خيار غير معروف (رمز: {code})`

### 2.4 Complete Backend Enum Coverage
`ENUM_DICTIONARY` in `src/lib/enum-labels.ts` was expanded to include all Django model choices:
- Project types: `residential`, `commercial`, `industrial`, `agricultural`
- Inquiries: `new`, `pending_review`, `contacted`, `in_progress`, `completed`, `cancelled`
- Statuses: `draft`, `published`, `archived`, `planned`, `maintenance`
- Discounts: `percentage`, `fixed`
- Document types: `datasheet`, `manual`, `certificate`, `catalog`, `other`
- Visibility: `public`, `unlisted`, `private`
- SEO: `index_follow`, `noindex_follow`, `index_nofollow`, `noindex_nofollow`

---

## 3. Automated Test Verification

A dedicated Vitest suite was authored and executed in `src/components/ui/select-localization.test.tsx` (9 tests, 100% pass):
1. ✓ Pre-populates label synchronously without clicking or opening the portal.
2. ✓ Renders translated Persian label immediately for initial value.
3. ✓ Renders translated English label when switching locale.
4. ✓ Accepts explicit `items` array and displays mapped label immediately.
5. ✓ Renders fallback for unknown options without leaking technical code.
6. ✓ Correctly selects and displays nested group options.
7. ✓ Preserves form dirty guard integration when value changes.
8. ✓ Handles empty / clear selection safely.
9. ✓ Respects RTL/LTR text alignment (`text-start`).
