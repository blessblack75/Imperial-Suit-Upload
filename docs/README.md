# Mabief Imperial Suits — Complete Codebase Documentation

This folder contains a deep, file-by-file explanation of the entire Imperial Suits repository.
Read these in order for full understanding.

---

## Document Index

| File | What It Covers |
|------|----------------|
| [01_PROJECT_OVERVIEW.md](01_PROJECT_OVERVIEW.md) | What this app is, who it's for, the business model |
| [02_ARCHITECTURE.md](02_ARCHITECTURE.md) | System design: how frontend, database, and server connect |
| [03_FILE_STRUCTURE.md](03_FILE_STRUCTURE.md) | Every single file in the repo explained |
| [04_FRONTEND_DEEP_DIVE.md](04_FRONTEND_DEEP_DIVE.md) | index.html, CSS, and all JavaScript modules in detail |
| [05_DATABASE_AND_API.md](05_DATABASE_AND_API.md) | Supabase schema, server REST API, SQL files |
| [06_FEATURES_AND_FLOWS.md](06_FEATURES_AND_FLOWS.md) | Every user-facing feature and how it works end-to-end |
| [07_ADMIN_PANEL.md](07_ADMIN_PANEL.md) | The admin dashboard — login, sections, CRUD operations |
| [08_SECURITY_AND_KNOWN_ISSUES.md](08_SECURITY_AND_KNOWN_ISSUES.md) | Security vulnerabilities documented in the repo |
| [09_DEPLOYMENT.md](09_DEPLOYMENT.md) | How to run locally, deploy to Netlify, and run the server |

---

## Quick Summary

**Mabief Imperial Suits** is a luxury bespoke tailoring e-commerce website for a business based in Yaounde, Cameroon.
It is a **single-page application (SPA)** — one HTML file that serves both the customer storefront and the admin dashboard.
Orders are placed via **WhatsApp** (no payment gateway).
Data is stored in **Supabase** (cloud PostgreSQL), with `localStorage` as an offline fallback.
