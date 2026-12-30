# Floral Crafts

A mobile-first, Pinterest & Reels-inspired community marketplace PWA for handmade crafts, floral bouquets, and creative services. Built with React 19, TypeScript, Vite, Firebase, and Cloudinary—and runs out-of-the-box in a **zero-config interactive demo mode** backed by `localStorage`.

**[Try the Live Interactive Demo →](https://itslester22.github.io/floral-crafts/)** *(100% client-side in your browser — no Firebase, no Cloudinary, no account required)*

---

## Screenshots

### Desktop Masonry Feed
![Floral Crafts Desktop Home Feed](screenshots/home_desktop.png)

### Product Detail & Seller Storefront
![Floral Crafts Pin Detail](screenshots/pin_detail_desktop.png)

### Mobile-First PWA Feed
<img src="screenshots/mobile_feed.png" alt="Floral Crafts Mobile Feed" width="300" />

---

## Features

- **Masonry Feed & Saved Boards:** Browse handmade products and services in a responsive Pinterest-style grid, filter by category or search, like items, and organize favorites into custom boards.
- **Watch / Reels Feed:** TikTok-style vertical scrolling feed supporting both videos and photo pins, with pinned filters across desktop and mobile.
- **Seller Storefronts & Listing Management:** Create a store profile, publish photo or video listings, reuse existing photos, edit prices and sale options, and delete owned listings.
- **Cart, Service Bookings & GCash Checkout:** Multi-item shopping cart, date/time slot selection for creative services, seller GCash number & QR code checkout flow, and Shopee-style order status tracking.
- **Buyer–Seller Direct Messaging:** Real-time chat threads for order inquiries and custom requests, plus post-purchase reviews and star ratings.
- **Zero-Config Interactive Demo Mode:** Automatically signs visitors into a sample account (`Maya Santos` / `@mayacrafts`) with pre-seeded stores, listings, and a saved board backed by `localStorage`, plus Base64/object-URL upload fallbacks when Firebase/Cloudinary env vars are omitted.
- **Installable PWA:** Configured with `vite-plugin-pwa`, offline caching rules, and responsive mobile/desktop layouts.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router 7, Lucide Icons
- **PWA:** `vite-plugin-pwa` (Workbox runtime caching)
- **Backend (Optional):** Firebase Authentication & Cloud Firestore (`firestore.rules` & `firestore.indexes.json` included)
- **Media (Optional):** Cloudinary unsigned uploads (automatic Base64/local preview fallback)
- **Linting:** Oxlint

## Getting Started

```bash
git clone https://github.com/itslester22/floral-crafts.git
cd floral-crafts
npm install
npm run dev
```

No API keys are required to run the app locally—it launches straight into interactive demo mode with sample listings and local persistence.

### Optional: Connect Firebase & Cloudinary

Copy the example environment file and fill in your own credentials:

```bash
cp .env.example .env
```

See [`.env.example`](./.env.example) for the required `VITE_FIREBASE_*` and `VITE_CLOUDINARY_*` variables.

### Scripts

- `npm run dev` — Start the Vite development server
- `npm run build` — Type-check with `tsc -b` and build for production into `dist/`
- `npm run lint` — Run Oxlint
- `npm run preview` — Preview the production build locally

## License

This project is licensed under the [MIT License](./LICENSE).
