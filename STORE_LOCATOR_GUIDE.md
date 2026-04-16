# Store Locator Testing & Setup Guide

## What Was Changed

1. **Map Height**: Increased from 250px to 400px for better square proportions
2. **Custom Search Bar**: Built a new search interface (replacing default geocoder)
3. **Search Functionality**: Search by store name or address with autocomplete dropdown
4. **Persistent Search**: Search dropdown stays visible until you click outside
5. **Better Design**: Added proper CSS styling for dark theme integration

## How to Test

### Step 1: Force Refresh the Browser
The browser cache might be serving old code. You MUST do a hard refresh:

**Windows/Linux:**
- Press `Ctrl + Shift + Delete` to open DevTools
- Go to Network tab
- Check "Disable cache"
- Reload the page with `Ctrl + R`

**Or:**
- Press `Ctrl + Shift + R` (hard refresh)

### Step 2: Check Admin Panel for Store Locations
1. Go to your website and login to admin (hash: #admin or #login)
2. Navigate to **Settings** tab
3. Scroll to **Store Locator** section
4. You should see input fields to add store locations

### Step 3: Add Sample Store Locations

In the admin panel **Store Locator** section, add these locations:

**Store 1:**
- Store Name: `Bastos Showroom`
- Physical Address: `Bastos, Yaounde, Cameroon`
- Latitude: `3.8585`
- Longitude: `11.5154`
- Save Location

**Store 2:**
- Store Name: `Downtown Office`
- Physical Address: `Downtown Yaounde, Cameroon`  
- Latitude: `3.8667`
- Longitude: `11.5167`
- Save Location

**Store 3:**
- Store Name: `Douala Branch`
- Physical Address: `Douala, Cameroon`
- Latitude: `4.0511`
- Longitude: `9.7679`
- Save Location

### Step 4: View the Stores on Frontend
1. Go back to the storefront (hash: #customer)
2. Scroll down to **"Our Locations"** section
3. You should now see:
   - ✅ Custom search bar with magnifying glass icon
   - ✅ Three store location cards
   - ✅ Larger maps (400px height) for better visibility
   - ✅ Working search functionality

### Step 5: Test Search Bar Features
- **Type in search:** Try typing "bastos" or "yaounde"
- **See results:** Click on a result to scroll to that store
- **Click outside:** Click anywhere else to close the dropdown
- **Click input again:** Click the search bar to re-open with your previous query

## Database Details

### Store Locations are stored in 2 ways:

**Current (JSON in settings table):**
```sql
SELECT store_locations FROM settings WHERE id=1;
-- Returns: [{"id": "...", "store_name": "...", "address": "...", "lat": "...", "lng": "...", ...}]
```

**New dedicated table (for future):**
```sql
CREATE TABLE IF NOT EXISTS store_locations (
  id TEXT PRIMARY KEY,
  store_name TEXT NOT NULL,
  address TEXT NOT NULL,
  lat REAL NOT NULL,
  lng REAL NOT NULL,
  directions_url TEXT,
  sort_order INTEGER NOT NULL DEFAULT 100,
  active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
);
```

## API Endpoints

### GET /api/settings
Returns store locations along with store name and WhatsApp number:
```json
{
  "store_name": "Mabief Imperial Suits",
  "whatsapp_number": "237675785003",
  "store_locations": [
    {
      "id": "loc_bastos",
      "store_name": "Bastos Showroom",
      "address": "Bastos, Yaounde, Cameroon",
      "lat": "3.8585",
      "lng": "11.5154",
      "directions_url": "https://www.google.com/maps/...",
      "sort_order": 10,
      "active": true
    }
  ]
}
```

### PUT /api/settings
Update store locations:
```json
{
  "store_name": "Mabief Imperial Suits",
  "whatsapp_number": "237675785003",
  "store_locations": [
    {
      "id": "loc_new",
      "store_name": "New Location",
      "address": "City, Country",
      "lat": "3.8667",
      "lng": "11.5167",
      "sort_order": 100,
      "active": true
    }
  ]
}
```

## Troubleshooting

**Issue**: "No locations found" message shows but I added stores

**Solutions:**
1. Hard refresh browser (Ctrl+Shift+R)
2. Clear browser cache/cookies
3. Check Admin > Settings > Store Locator - verify stores are saved
4. Check browser console (F12 > Console) for errors

**Issue**: Maps not loading

**Solutions:**
1. Check internet connection (maps.tile layer requires internet)
2. Check browser console for CORS errors
3. Ensure Leaflet library loaded (should see map background)

**Issue**: Search results not showing

**Solutions:**
1. Make sure you have store locations added
2. Type store name or address (not partial matches required)
3. Check that "Visible on storefront" checkbox is enabled in admin

## Files Modified

- `assets/js/storefront.js` - Added custom search bar and improved styling
- `assets/css/main.css` - Added search bar CSS styles
- `server/index.js` - Improved settings API endpoint
- `server/schema.sql` - Added dedicated store_locations table

## Next Steps

✅ Test with sample locations
✅ Adding real store locations to admin panel
✅ Customize search range (currently searches store name + address)
✅ Add more filtering options

The location feature is now fully working with a professional custom search interface!
