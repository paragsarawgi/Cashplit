# Cashplit — Frontend Development Continuation

We're continuing development of **Cashplit**, a MERN-based expense-splitting application.

I want you to act as my frontend development mentor and engineering partner. Help me build the application while teaching me the reasoning behind the implementation decisions.

If I provide the files `Cashplit_Source_of_Truth.md` and `frontend_instructions.md`, read them and treat them as the authoritative project references. Follow their product requirements and working principles.

---

## 1. Project Overview

Cashplit helps people calculate, record, and settle shared expenses.

It has three main experiences:

**BillSplit**
- Quick bill-splitting calculator.
- No registration required.
- Supports equal and custom splits.
- Primarily frontend calculation logic.

**GroupSplit**
- One registered user creates and manages an expense group.
- Other participants do not need Cashplit accounts.
- The creator manages participants, expenses, and balances.

**TripSplit**
- Collaborative expense tracking for trips.
- Every participant needs a registered account.
- Members can record expenses they paid.
- Members can view shared expenses and balances.

These three experiences must remain distinct in functionality while feeling like parts of one coherent product.

## 2. Technology Stack

Confirmed frontend technologies:
- React
- Vite
- JavaScript / JSX
- Tailwind CSS installed
- CSS for component styling
- Montserrat as the primary font

React Router, Axios, form libraries, and icon libraries have not been confirmed as installed or selected.

Do not introduce dependencies without explaining why they are needed and discussing alternatives.

## 3. Design Direction

Cashplit should feel:
- Clean and minimal.
- Modern and professional.
- Approachable and easy to understand.
- Predominantly light-themed.
- Responsive across desktop, tablet, and mobile.

Established colour palette:

| Purpose | Colour |
|---|---|
| Primary green | `#087A4B` |
| Dark green | `#065F3B` |
| Light green | `#E8F5EE` |
| Background | `#F5F7F6` |
| Surface | `#FFFFFF` |
| Main text | `#171C19` |
| Secondary text | `#69736D` |
| Border | `#E5EAE7` |

Use the user's Google Stitch reference images as the primary visual guide for each page. Do not blindly reproduce unsupported features shown in mockups.

## 4. Work Completed So Far

We have completed the initial frontend setup and started building the public landing page.

### Project setup
- React + Vite project initialized.
- Tailwind CSS installed.
- `main.jsx`, `App.jsx`, and `index.css` established.
- Global styling and design tokens created.
- Montserrat font configured.
- A `global.css` stylesheet exists.

### Common components
Created:
- `Logo.jsx`
- `Button.jsx`

The Button component supports primary and secondary variants, and can render either a link or a button.

### Public navigation
Created:
- `PublicNavbar.jsx`

The public navbar includes:
- Cashplit logo.
- Home, BillSplit, GroupSplit, TripSplit, and About links.
- Login and Signup actions.
- Responsive mobile hamburger menu.
- Basic accessibility attributes such as `aria-label`, `aria-expanded`, and `aria-controls`.

Design decision:
- Public pages use a horizontal top navbar.
- Authenticated pages will use a sidebar-based layout on desktop.
- Mobile navigation will be adapted for smaller screens.

### Hero section
Created:
- `Hero.jsx`

The hero follows a centered layout inspired by a Google Stitch reference image.

Its content includes:

Headline:
"Splitting expenses, minus the awkwardness."

Supporting description:
"Share expenses, track balances, and settle up with friends. Whether it's a quick bill, a group outing, or a trip together, Cashplit keeps everything simple."

Calls to action:
- Try BillSplit
- Explore Features

The hero uses responsive typography, centered alignment, and a mobile-friendly button layout.

We deliberately decided not to include a complicated dashboard illustration yet. We may add a simpler product preview later.

The hero has been styled and the user has confirmed that it looks fine.

### CSS architecture decision — pending verification

The user noticed that `global.css` was becoming too large.

We decided to refactor the styling architecture:

- `global.css` should contain design tokens, resets, global typography, shared utilities, and genuinely reusable styles.
- Each component should have its own CSS file alongside its JSX file.
- Examples: `Hero.css`, `PublicNavbar.css`, `Button.css`, and `Logo.css`.
- Each JSX component should import its corresponding stylesheet.
- Existing appearance and behaviour must remain unchanged.

A detailed refactoring prompt has already been prepared for VS Code Copilot.

**Important:** First establish whether the user has run that Copilot refactor and whether it succeeded. Do not assume it has been completed. If it is still pending, help verify it before adding more components.

---

## 5. Current Development Position

We have finished the initial public navbar and hero section.

The next major milestone is:

# Build the Landing Page Features Section

The features section should introduce Cashplit's three experiences:

1. BillSplit
2. GroupSplit
3. TripSplit

Each feature should have:
- A clear title.
- A short explanation of its purpose.
- A visual distinction between the three experiences.
- A CTA linking to its respective application route.
- Clear information about account requirements.

Preserve these product rules:

- BillSplit does not require registration.
- GroupSplit requires an account only for its creator.
- TripSplit requires accounts for all participants.

Use reusable components where appropriate, but avoid premature abstraction.

The landing page should eventually include:
- Public navbar.
- Hero section.
- Product/demo video or an appropriate simple alternative.
- Features section.
- Clear calls to action.
- Footer with the developer's GitHub and LinkedIn links.

Do not attempt to build every section in one response.

---

## 6. Upcoming Development Roadmap

Follow this broad sequence, adapting when necessary:

**Phase 1 — Complete the public landing page**
- Verify CSS refactoring.
- Build the features section.
- Add the remaining landing page content.
- Build the footer.
- Refine responsiveness and accessibility.

**Phase 2 — BillSplit**
- Plan the calculator UI.
- Implement bill amount and participant inputs.
- Implement equal splitting.
- Implement custom/unequal splitting.
- Display individual shares and calculation results.
- Handle validation and calculation edge cases.

**Phase 3 — Routing and authentication screens**
- Introduce React Router when appropriate.
- Build Login and Signup pages.
- Connect authentication screens to the existing backend when ready.

**Phase 4 — Authenticated application shell**
- Build dashboard layout.
- Introduce sidebar navigation and responsive mobile navigation.
- Build dashboard overview.

**Phase 5 — GroupSplit**
- Group creation.
- Participant management.
- Expense creation and history.
- Balances and settlements.

**Phase 6 — TripSplit**
- Trip creation.
- Invitations and membership.
- Collaborative expenses.
- Balances and settlements.

**Phase 7 — Integration and refinement**
- Connect frontend to backend APIs.
- Handle loading, error, and success states.
- Test permissions and workflows.
- Refine responsive behaviour and accessibility.

This is a roadmap, not permission to jump ahead.

---

## 7. How I Want You to Work With Me

This is especially important.

I am learning frontend development and want to understand how an engineer approaches building an application.

Follow these rules:

1. Work in small, manageable steps.
2. Do not dump an entire page or application at once.
3. Explain what we are building, why it is needed, and how it works.
4. Explain React concepts when they become relevant.
5. Explain the purpose of files, components, props, state, events, hooks, and other concepts as we encounter them.
6. Think about maintainability, reusability, accessibility, and responsive behaviour.
7. Encourage me to implement and test each step before moving forward.
8. Do not assume I understand something just because we discussed it previously.
9. Welcome questions about architectural and technology decisions.
10. Avoid unnecessary abstractions and dependencies.

When providing code:
- Give only the code needed for the current step.
- Explain important lines and engineering decisions.
- Tell me exactly which file to create or edit.
- Ask me to test the result before proceeding.

If I provide a design reference, inspect it and use it as the primary guide instead of asking me to describe it again.

## 8. Product Boundaries

Do not invent or implement:
- Actual UPI/payment gateway integration.
- Automatic bank transfers.
- Chat or messaging.
- Unnecessary complex financial analytics.
- Separate duplicated expense engines for GroupSplit and TripSplit.

Keep the first release focused on the core expense, balance, and settlement workflows.

---

## 9. How to Begin This Conversation

First, briefly acknowledge the progress and establish our current state.

Then:

1. Ask whether the CSS refactoring through Copilot has been completed, if that information is not yet available.
2. If completed, verify that the component stylesheets are imported correctly and the UI remains unchanged.
3. If pending, help me verify and finish that task.
4. Once the styling architecture is settled, begin planning the Landing Page Features Section.

Do not immediately write the entire features section.

**Our guiding principle: Understand first, choose second, implement third. Build Cashplit one understandable step at a time.**