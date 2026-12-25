# Floral Crafts

A mobile-first, Pinterest & Reels-inspired community marketplace PWA for handmade crafts, floral bouquets, and creative services. Built with React 19, TypeScript, Vite, Firebase, and Cloudinary—and runs out-of-the-box in a zero-config offline demo mode backed by `localStorage`.

## Features

- **Masonry Feed & Saved Boards:** Browse handmade products and services in a responsive Pinterest-style grid, filter by category or search, like items, and organize favorites into custom boards.
- **Watch / Reels Feed:** TikTok-style vertical scrolling feed supporting both videos and photo pins, with pinned filters across desktop and mobile.
- **Seller Storefronts & Listing Management:** Create a store profile, publish photo or video listings, reuse existing photos, edit prices and sale options, and delete owned listings.
- **Cart, Service Bookings & GCash Checkout:** Multi-item shopping cart, date/time slot selection for creative services, seller GCash number & QR code checkout flow, and Shopee-style order status tracking.
- **Buyer–Seller Direct Messaging:** Real-time chat threads for order inquiries and custom requests, plus post-purchase reviews and star ratings.
- **Zero-Config Demo Mode:** Automatically falls back to an offline `localStorage` mock database and Base64 image uploads when Firebase/Cloudinary environment variables are omitted.
- **Installable PWA:** Configured with `vite-plugin-pwa`, offline caching rules, and responsive mobile/desktop layouts.

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, React Router 7, Lucide Icons
- **PWA:** `vite-plugin-pwa` (Workbox runtime caching)
- **Backend (Optional):** Firebase Authentication & Cloud Firestore (`firestore.rules` & `firestore.indexes.json` included)
- **Media (Optional):** Cloudinary unsigned uploads (automatic Base64 fallback)
- **Linting:** Oxlint

## Getting Started

```bash
git clone https://github.com/itslester22/floral-crafts.git
cd floral-crafts
npm install
npm run dev
```

No API keys are required to run the app locally—it starts directly in offline demo mode with sample listings and local persistence.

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
