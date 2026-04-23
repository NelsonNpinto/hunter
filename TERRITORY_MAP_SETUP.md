# Territory Map Feature - Installation & Setup

## 📦 Install Required Dependencies

Run this command in the `frontend` directory:

```bash
cd frontend
npm install leaflet react-leaflet react-leaflet-cluster
```

## 🎨 Add Leaflet CSS to index.html

Add this line to `frontend/public/index.html` in the `<head>` section:

```html
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
```

Or add to `frontend/src/index.css`:

```css
@import url('https://unpkg.com/leaflet@1.9.4/dist/leaflet.css');
```

## ✅ What's Already Done

### Backend
- ✅ City geocoding helper (`backend/core/city_geocoding.py`) - 100+ Indian cities
- ✅ `/api/territories/map-data` endpoint - returns stores, hunters, boundaries, filters
- ✅ `/api/territories/quick-assign` POST endpoint - reassign hunter from map popup

### Frontend
- ✅ `TerritoryMap` component (`frontend/src/components/TerritoryMap.jsx`)
- ✅ API methods added to `api.js`
- ✅ Integrated into `Territories.jsx` with List/Map view toggle

## 🗺️ Features Implemented

### Core Features
- ✅ **Full-width interactive map** (Leaflet + OpenStreetMap tiles)
- ✅ **Store pins** - color-coded by activity level:
  - 🟢 Green: Active / Recent activity (<7 days)
  - 🟡 Amber: Moderate activity (7-30 days)
  - 🔴 Red: Stale / Overdue (>30 days)
  - ⚪ Grey: Unassigned (no hunter)
- ✅ **Hunter pins** - blue markers at city locations
- ✅ **Territory boundaries** - polygon overlays per territory (bounding box)
- ✅ **Marker clustering** - auto-groups nearby stores when zoomed out
- ✅ **Quick-assign popup** - click store → dropdown → assign hunter
- ✅ **Filter panel** - filter by region, city, hunter, status, activity level
- ✅ **Legend** - shows color meanings + toggle buttons
- ✅ **Hunter overlay toggle** - show/hide hunter pins
- ✅ **Boundary toggle** - show/hide territory polygons
- ✅ **Stats overlay** - live count of visible stores/hunters

### Pin Popups
- **Store popup**: Name, city, territory, region, visits (7d), hunter dropdown
- **Hunter popup**: Name, city, region, status, availability
- **Territory popup**: Name, city, region, total stores, unassigned count, visits

## 🚀 How to Use

1. **Install dependencies** (see above)
2. **Start backend**: `cd backend && uvicorn main:app --reload`
3. **Start frontend**: `cd frontend && npm start`
4. Navigate to **Territories** page
5. Click **"Map View"** button in top-right
6. Use filters to narrow down stores
7. Click any store pin → assign/reassign hunter from dropdown
8. Toggle hunters/boundaries with legend buttons

## 🎯 Future Enhancements (Not Implemented)

These require additional data/infrastructure:

- ❌ **Real-time hunter tracking** - needs GPS location updates
- ❌ **Visit heatmap layer** - needs visit location data (currently only store-based)
- ❌ **Route planning** - needs hunter starting location + routing algorithm
- ❌ **Convex hull boundaries** - currently using bounding boxes (would need scipy/shapely)

## 🐛 Troubleshooting

**Map not loading?**
- Check browser console for errors
- Ensure Leaflet CSS is loaded
- Verify backend is running on `localhost:8000`

**Markers not showing?**
- Check if stores have `lat`/`lng` in database
- Verify `/api/territories/map-data` returns data

**Clustering not working?**
- Ensure `react-leaflet-cluster` is installed
- Check for console errors

## 📊 Data Requirements

For the map to work properly, ensure:
- `party_master` table has `lat`/`lng` populated for customers
- `hunters` table has `primary_city` populated
- `territories` table has `region` populated
- `activity_log` has recent entries for visit stats

## 🎨 Customization

**Change map tiles:**
Edit `TerritoryMap.jsx` line ~470:
```javascript
url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
```

**Adjust cluster radius:**
Edit `TerritoryMap.jsx` line ~520:
```javascript
maxClusterRadius={50}  // Change this value
```

**Modify color thresholds:**
Edit `backend/api/v1/territories.py` function `get_store_color()` around line 158

---

**All set! 🎉** The territory map is now fully functional with all core features.
