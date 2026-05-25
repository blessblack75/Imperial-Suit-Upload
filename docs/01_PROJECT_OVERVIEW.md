# 01 — Project Overview

## What Is This?

**Mabief Imperial Suits** is a luxury bespoke tailoring e-commerce website.
The business is located in **Yaounde, Cameroon**, and offers:

- Custom-made suits (male and female)
- Shirts, ties, shoes, cufflinks, belts
- Curated packages (Silver, Gold, Diamond)
- Nationwide delivery across Cameroon

Live URL: `https://mabief-imperial-suit.netlify.app/`
WhatsApp contact: `+237 675 785 003`

---

## Business Model

There is **no payment gateway**. The entire checkout is WhatsApp-based:

1. Customer browses the product catalog
2. Adds items to cart
3. Fills in name, phone, city, delivery address
4. Clicks "Confirm Order on WhatsApp"
5. A pre-formatted WhatsApp message opens — customer sends it
6. The Mabief team receives it and follows up to arrange payment and delivery

Fitting appointments also go through WhatsApp.

---

## What the App Does

### Customer Side
- Browse products filtered by category or search
- "Quick View" a product with image gallery, sizes, and description
- Add to cart or wishlist
- 3-step checkout → WhatsApp
- Book a fitting appointment → WhatsApp
- View store locations on an interactive map (Leaflet.js)
- Read client testimonials
- View FAQs

### Admin Side (password-protected, same page)
- Dashboard with recent events
- Manage products (add, edit, delete, reorder, images)
- Manage categories
- View orders log
- Manage testimonials
- Configure settings (store name, WhatsApp number, delivery fees, store locations, social media links)
- Add/remove admin users

---

## Technology Stack

| Layer | Technology |
|-------|-----------|
| Frontend | Vanilla HTML, CSS, JavaScript (no framework) |
| Database | Supabase (hosted PostgreSQL) |
| Fallback storage | Browser localStorage |
| Deployment | Netlify (static) |
| Backend server | Node.js + Express (optional, in `/server`) |
| Maps | Leaflet.js + OpenStreetMap |
| Animations | Anime.js |
| Icons | Font Awesome 6 |
| Fonts | Google Fonts (Cormorant Garamond, Lato, Playfair Display) |
| Image hosting | Cloudinary (via server upload endpoint) |
| Encryption | CryptoJS (AES + SHA256) |
| Drag-and-drop sorting | SortableJS |
| Receipt generation | html2canvas + jsPDF |

---

## Languages

The site is in English with French-language SEO tags (`hreflang="fr-CM"`).
The FAQ answers are bilingual (English + French).
The UI itself is English only.

---

## Currency

All prices are in **XAF (Central African Franc)**.

Price range of products:
- Ties: XAF 4,000
- Shirts: XAF 15,000 – 20,000
- Shoes: XAF 55,000
- Suits: XAF 45,000 – 165,000
- Packages: XAF 25,000 – 245,000

---

## Product Categories

1. Suits
2. Women Suits
3. Shirts
4. Ties
5. Shoes
6. Packages
7. Accessories (Cufflinks, Belts)

There is also a virtual "New Arrivals" category (products with badge = 'NEW').

---

## Key People / Identifiers

- Business name: **Mabief Imperial Suits**
- Super admin username: `handler75` (hardcoded in `core.js`)
- Default admin: `Mabief` (password: `MabiefAdmin2025`, stored as SHA256 hash)
- Supabase project ID: `qlrqhkmwduidqomkmswi`
