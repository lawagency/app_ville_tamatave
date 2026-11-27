# Fix Portail Root Route Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Make the real public portal (`app/(portail)/page.tsx`) serve at the root URL `/` instead of the placeholder page.

**Architecture:** Next.js App Router route groups don't change URLs. Having `app/page.tsx` at root shadows `app/(portail)/page.tsx`. Removing the root placeholder lets the route group serve `/` directly.

**Tech Stack:** Next.js 15 App Router, React 19

**Spec:** This plan implements the fix discussed in conversation — remove `app/page.tsx` to unblock the `(portail)` route group.

## Global Constraints

- Use only existing code patterns — no new dependencies or styles
- Follow the existing project structure and naming conventions
- Single commit for this atomic fix

## Review Focus

1. Root URL `/` serves the portal page with search, QR scanner, and steps — not the placeholder
2. Portal layout (header, footer, Toaster) renders correctly via `PortailLayoutClient`
3. Navigation links in portal header work (Accueil, Recherche)
4. Auth state integration works (login link, "Mon espace" when connected)

---

### Task 1: Remove root placeholder page

**Files:**
- Delete: `app/page.tsx`
- Test: Manual verification at `http://localhost:3000/`

- [ ] **Step 1: Verify current behavior**

Run: Start dev server (`npm run dev`), visit `http://localhost:3000/`
Expected: Shows "Portail public — en construction" placeholder

- [ ] **Step 2: Delete `app/page.tsx`**

Delete the file `app/page.tsx`

- [ ] **Step 3: Verify fix**

Run: Refresh `http://localhost:3000/`
Expected: Shows full portal page with search form, QR scanner button, 3-step cards, header/footer

- [ ] **Step 4: Verify sub-routes still work**

Run: Visit `http://localhost:3000/recherche` and `http://localhost:3000/login`
Expected: Both work, still using portal layout

- [ ] **Step 5: Commit**

```bash
git add -u app/page.tsx
git commit -m "fix: remove root placeholder page to unblock portail route group"
```