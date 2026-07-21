# Project Plan: Shoppable Pinterest Clone (Arts & Crafts Marketplace)

Build a mobile-first web app clone of the Pinterest mobile app operating as a community marketplace. 

## 🛠️ Tech Stack
- **Frontend:** React + TypeScript (TSX) + Vite (latest)
- **Backend:** Firebase (Auth, Firestore, Storage, Functions, Hosting) via Firebase CLI
- **Image Hosting:** Cloudinary (use for all media uploads and CDN delivery, no mock/stock photos)

## 👥 User Roles & Core Features

### 🎨 Sellers (Creators & Photographers)
- **Profile & Storefront:** Showcase posted pins.
- **Product/Service Posting:** Create "pins" representing handmade goods (crochet, flowers, bouquets, plushies, candles) or photography services.
- **Order Management:** Track customer orders, service bookings, and custom order requests.

### 🛍️ Buyers
- **Masonry Feed:** Infinite scroll, Pinterest-style layout.
- **Pin Interactions:** Like, comment, share, and save pins to custom boards.
- **Direct Actions:** "Buy Now" for products / "Book Now" for services directly from pins.
- **Shopping Cart & Checkout:** Multi-item checkout and date/time slot booking.
- **Order Tracking:** Access order history and status.
- **Reviews & Ratings:** Leave feedback post-purchase.

### 💬 Shared Features
- **Categories:** Filter by Flowers, Crochet, Plush/Teddy Bears, Candles/Craft, and Photography.
- **Messaging System:** Direct chat for custom order negotiations, booking details, and inquiries.
- **Notifications:** Real-time alerts for likes, comments, follows, messages, and order updates.

## 📱 Pinterest-Parity UI/UX Requirements
- **1:1 Visual Match:** Replicate the mobile app layout (bottom navigation bar, search tab, profile view, save-to-board flows).
- **Aesthetic Quality:** Smooth transitions, responsive masonry grid, and premium styling matching reference screenshots.

## 🔄 Build & QA Process
- **Visual QA:** Continuous verification using Playwright MCP against provided Pinterest screenshots.
- **Agent Collaboration:** Split development across 3-4 parallel subagents.
- **Progress Tracking:** Maintain and update progress in `TASKS.md` dynamically.
