# 06 — Features and User Flows

## Feature Map

### Customer Features
1. Browse product catalog (filter by category, search by name)
2. Quick view product details (image gallery, sizes, description, price)
3. Add/remove from cart
4. Add/remove from wishlist
5. 3-step checkout → WhatsApp order
6. Order via WhatsApp directly from Quick View
7. Book a fitting appointment → WhatsApp
8. View order receipt (HTML/PDF/image download)
9. View store locations on interactive map
10. Read client testimonials (auto-sliding)
11. Read FAQ
12. Start a WhatsApp consultation directly

### Admin Features
1. Login with username + password
2. Dashboard with event log and financial summary
3. CRUD products (with image upload, drag reorder)
4. CRUD categories (with icon picker)
5. View orders log
6. CRUD testimonials (with drag reorder)
7. Configure store settings
8. Manage delivery fees per city
9. Manage store locations (with map picker)
10. Manage social media links
11. Add/remove admin users

---

## Detailed User Flows

### Flow 1: Customer Browses and Orders

```
1. Page loads
   ↓ Intro splash (MABIEF / IMPERIAL SUITS) — 1.5 seconds
   ↓ Hero section with animated headline appears

2. Customer clicks "EXPLORE COLLECTION"
   ↓ Smooth-scrolls to product grid

3. Customer clicks category button (e.g. "Suits")
   ↓ Products re-filter to show only Suits
   ↓ Count shows next to category name

4. Customer clicks "QUICK VIEW" on a product card
   ↓ Modal opens with:
      - Image carousel (left/right arrows if multiple images)
      - Category label, product name, price
      - Star rating
      - Description
      - Size selector (radio buttons)
      - Custom measurements text input (optional)
      - Quantity control (- / + buttons)
      - "X people viewing this item" (randomly 2-7, updates every 30s)
      - ADD TO CART, ORDER VIA WHATSAPP, SAVE TO WISHLIST buttons
      - Trust badges (Nationwide Delivery, Bespoke Tailoring, Premium Quality, 24/7 Support)

5. Customer clicks "ADD TO CART"
   ↓ Product added to S.c with key = "productId_size"
   ↓ Cart button count badge updates
   ↓ Cart button shakes animation
   ↓ Cart icon "pops" (scale animation)
   ↓ Subtle "add" sound plays (if enabled with M key)

6. Customer clicks cart icon
   ↓ Cart drawer slides in from right
   ↓ Shows all items with thumbnails, names, sizes, prices
   ↓ Subtotal shown (delivery says "Calculated at checkout")
   ↓ Customer can adjust quantities or remove items

7. Customer clicks "PROCEED TO ORDER"
   ↓ 3-step order modal appears

8. Step 1 — Customer fills in:
   - Full name
   - Phone (+237 pre-filled)
   - Order method: Delivery or Collect
   - City/Region (dropdown)
   - Delivery address (required if Delivery selected; hidden if Collect)
   - Special instructions (optional)
   ↓ Clicks Continue

9. Step 2 — Review page:
   - All cart items shown with thumbnails
   - Subtotal, delivery fee, total
   - Customer must click "View Receipt" first (opens a preview)
   - Then clicks "CONFIRM ORDER ON WHATSAPP"

10. Step 3 — WhatsApp redirect:
    ↓ WhatsApp opens (or web.whatsapp.com on desktop) with pre-filled message
    ↓ Message format:
       ⭐ NEW ORDER – MABIEF IMPERIAL SUITS ⭐
       👤 Customer: [name]
       📞 Phone: [phone]
       📦 Fulfillment: Delivery
       📍 Location: Douala – [address]

       🛍 ORDER DETAILS:
       🤵 [Product] | 📏 L | 🔢 Qty 1 | 💳 XAF 165,000

       💰 Subtotal: XAF 165,000
       🚚 Delivery: XAF 3,000
       💎 TOTAL: XAF 168,000

       📝 Special Notes: [notes]
       Order placed via Mabief Imperial Suits website.

    ↓ Cart is cleared
    ↓ "Order Sent Successfully" confirmation shows in modal
    ↓ Receipt download button appears
```

### Flow 2: Customer Books a Fitting

```
1. Customer clicks "BOOK A FITTING" button (in hero or nav)
   ↓ Fitting modal opens

2. Fills in:
   - Full Name, Phone
   - Preferred Date (calendar picker, min = today)
   - Preferred Time
   - City (autocomplete from delivery fees list)
   - Meeting Type (In-Store / Virtual / Home Visit)
   - Consultation Type (Wedding / Corporate / Event / Gift / General)
   - Event urgency date
   - Budget range (XAF)
   - Preferred communication (WhatsApp Chat/Call / In-Store)
   - Body measurements (Chest, Waist, Shoulder, Inseam) — optional
   - Notes

3. Submits form
   ↓ WhatsApp opens with formatted fitting request message
   ↓ Modal closes
   ↓ Form data saved to localStorage (PROFILE_KEY) for next time
```

### Flow 3: Quick WhatsApp Order (from Quick View)

```
1. Customer opens Quick View
2. Selects size and quantity
3. Clicks "ORDER VIA WHATSAPP"
   ↓ Opens WhatsApp directly with:
      Hello Mabief Imperial Suits,
      🤵 Interested in: [Product Name]
      📏 Size: L
      🔢 Quantity: 2
      💳 Price: XAF 165,000
```

### Flow 4: Admin Login

```
1. Admin navigates to /#admin or /#login
   ↓ Login modal appears

2. Admin enters username and password
   ↓ SHA256 hash computed of entered password
   ↓ Compared against:
      a. Super admin: handler75 / SHA256('BlackImp75')
      b. Any admin in S.set.admins[] array

3. On success:
   ↓ localStorage.setItem('mabief_admin_session', '1')
   ↓ Login timestamp recorded
   ↓ Storefront hides, admin panel shows
   ↓ Products re-fetched with includeHidden=true (to show hidden products)
   ↓ 2-hour auto-lock timer started

4. On failure:
   ↓ "Incorrect name or password." message shown in red
```

### Flow 5: Admin Adds a Product

```
1. Admin navigates to Products panel
2. Fills the product form:
   - Product Name (required)
   - Categories (multi-select checkboxes)
   - Price in XAF (required)
   - Discount % (0-95)
   - Sale Ends date/time (optional — if set, countdown timer shows)
   - Sort Order (auto-calculated from top if left blank)
   - Star Rating (1-5)
   - Badge (NEW / BESTSELLER / LIMITED / None)
   - Images (file upload → goes to server → Cloudinary)
   - Description (textarea)
   - Sizes Available (checkboxes: XS-XXXL)
   - Checkboxes: Custom Size Accepted, Featured, Sold Out, Active/Visible, Hide Price, Hide from Storefront

3. Submits form
   ↓ If images uploaded: POST to /api/upload (Node.js server with Cloudinary)
   ↓ Product payload built with buildProductPayload()
   ↓ Sent to Supabase (createProductApi) or localStorage (if offline)
   ↓ Products table re-renders
   ↓ If Sort Order was specified: existing products shift up to make room
```

---

## Sale Countdown Timer System

This is one of the more complex features:

1. Admin sets `Discount %` and `Sale Ends` date on a product
2. On storefront, each product card and Quick View shows a countdown timer
3. Timer format: `DD:HH:MM:SS` (days:hours:minutes:seconds)
4. A `setInterval` runs every 1 second updating all timers
5. **Red Alert Phase**: When ≤20% of the sale duration remains, the timer turns red and blinks, and the discount badge also turns red
   - Example: If a sale runs for 24 hours, red alert triggers at 4h48m remaining
6. **Expiry**: When the timer hits 0:
   - Timer shows "Expired"
   - Discount badge hides
   - Price resets to original
   - `syncCartDiscounts()` updates prices in cart
   - Full re-render triggered

---

## Wishlist

The wishlist (`S.w`) is just an array of product IDs stored in localStorage.

- There is no "move to cart" from wishlist — there's a "Move to Cart" button that calls `ac(id, 1, 'Standard')`
- Wishlist does not sync to Supabase — it's permanently localStorage only
- Maximum size: unlimited (no cap)

---

## Profile Memory

The app saves user-entered form data to localStorage under `mabief_profile`:
- Order form: name, phone, address, notes, city, method
- Fitting form: all measurement and preference fields

These are pre-filled the next time the form opens — a simple convenience feature.

---

## Featured Product Rotation

The "Signature Collection" section (`#feat`) has a smart rotation:
1. Top 9 products by `sortOrder` are selected
2. The hero product ("The Specter") is always pinned to the large left slot
3. The right side has 2 slots that rotate through the remaining top 9 products
4. Rotation happens every 10 seconds, skips currently displayed products
5. Hovering/touching the section triggers immediate rotation
6. Rotation stops if `document.hidden` (tab not visible)

---

## Events Log

The `te()` function tracks user interactions:

Events logged:
- `wishlist_toggle` — with productId and on/off state
- `cart_add` / `cart_remove` — with productId, qty, size
- `quick_view` — with productId
- `quick_whatsapp` — with productId, size, qty
- `checkout_start` — number of items
- `order_sent` — with city, total, item count
- `fitting_submit` — with city, meeting type, consultation type
- `consultation_start` — source
- `admin_login_success` — with username

Events are stored in `S.e` (max 400, newest first).
The admin Dashboard shows recent events in a table.
Events are also visible in the admin Dashboard's "Recent Events" section.

Events persist in localStorage and (if in DB mode) are synced as part of `save()`.
