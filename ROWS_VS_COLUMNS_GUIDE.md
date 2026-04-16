# Understanding Rows vs Columns - Quick Reference

## Visual Example:

```
┌─────┬──────────────────┬──────────────────────┬────────┐
│  #  │  Product Name    │     Categories       │ Price  │  <- HEADER ROW
├─────┼──────────────────┼──────────────────────┼────────┤
│ 1   │ Bespoke Suit     │ Formal, Suits, Plus  │ 850K   │  <- DATA ROW 1
├─────┼──────────────────┼──────────────────────┼────────┤
│ 2   │ Casual Shirt     │ Casual, Shirts       │ 150K   │  <- DATA ROW 2
├─────┼──────────────────┼──────────────────────┼────────┤
│ 3   │ Premium Tie      │ Accessories, Premium │ 45K    │  <- DATA ROW 3
└─────┴──────────────────┴──────────────────────┴────────┘
  ▲        ▲                       ▲                  ▲
  │        │                       │                  │
COLUMN 1  COLUMN 2            COLUMN 3           COLUMN 4
(Number)  (Name)              (Categories)       (Price)
```

## Key Definitions:

### **ROWS** (Horizontal)
- Run left-to-right across the table
- Each row represents **ONE ITEM**
- Examples:
  - Product Row: One product with all its info
  - Order Row: One complete order with customer, total, date
  - Testimonial Row: One client's feedback
- **You scroll DOWN to see more rows**

### **COLUMNS** (Vertical)
- Run top-to-bottom down the table
- Each column represents **ONE FIELD/TYPE OF DATA**
- Examples:
  - `#` column: Just numbers/IDs
  - `Product Name` column: Just product titles
  - `Categories` column: Just category tags
  - `Price` column: Just prices
- **You scroll RIGHT to see more columns** (horizontal scroll)

## Applied Sizing (Professional Layout):

| Position | Column | Minimum Width | Purpose |
|----------|--------|---|---------|
| **1st** | # (Number) | 40-50px | Row identifier - SMALL |
| **2nd** | Name/Title | 160-200px | Main content - LARGER ✓ |
| **3rd** | Category/Message | 140-180px | Secondary content - LARGER ✓ |
| **4th+** | Price/Status/Other | 90-120px | Fixed values - SMALL |
| **Last** | Actions (Edit/Delete) | 100-140px | Buttons - MEDIUM |

## Fixed Issue (Criss-Cross Problem):

**What Was Wrong:**
- At 766-1016px width, columns were using `display:grid` with `auto-fit`
- Each row tried to fit columns independently
- Result: Headers didn't align with data rows ❌

**What's Fixed:**
- Now use `display:table` structure (proper alignment)
- Fixed column widths with `min-width` properties
- Names and Categories get more space (larger columns)
- All breakpoints (480-767, 768-1023, 1024+) now consistent ✓

## How to Identify Issues:

**Criss-Cross/Misalignment Means:**
- Column headers don't line up with data below
- Text appears in wrong columns
- Numbers don't align vertically

**Excessive Wrapping Means:**
- Too much text breaking to new lines
- Makes cells very tall
- Hard to read

**Solution:** Adjust the column's `min-width` value in CSS
- Make wider: Increase the number (e.g., 160px → 200px)
- Make narrower: Decrease the number (e.g., 160px → 120px)

---

**Your Tables Now Have:**
- ✅ Proper row/column alignment
- ✅ Professional column sizes
- ✅ Name/Category columns are larger (more readable)
- ✅ Consistent layout across all device sizes
- ✅ Styled horizontal scrollbars
- ✅ Word wrapping but not excessive
