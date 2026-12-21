
# PixelMart — Backend API

PixelMart is a multi-vendor digital product marketplace backend built with Express.js, TypeScript, and MongoDB.

The backend provides REST APIs for authentication, product management, seller applications, orders, payments, reviews, and role-based dashboards.

## API URL

- **Production API:** [Live](https://pixelmart-server-10.vercel.app/)
- **Local API:** http://localhost:8000/api/v1
- **Frontend:** [FRONTEND_LIVE_URL](https://pixelmart-client-seven.vercel.app/)

## Features

### Authentication and Authorization
- Better Auth JWT verification.
- JWKS-based token verification using jose.
- Reusable authentication middleware.
- Role-based access control.
- Buyer, Seller, and Admin roles.
- Account status verification.
- Protected API routes.
- Resource ownership validation.

### Product Management
- Create digital products.
- Get Seller's own products.
- Update and delete Seller's own products.
- Product approval and rejection.
- Public approved product listing.
- Product details.
- Search, filtering, sorting, and pagination.
- Featured products.
- Trending products.
- Featured creators.
- Private digital product file storage.

### User Management
- View users.
- Change user roles.
- Block and unblock users.
- Prevent removal or demotion of the only active Admin.

### Seller Applications
- Submit Seller applications.
- View application status.
- Admin approval and rejection.
- Automatic role update after approval.

### Order and Payment Management
- Order creation and management.
- Payment processing and validation.
- Payment status tracking.
- Order details.
- Seller sales reports.
- Seller earnings calculation.

### Review Management
- Create reviews for purchased products.
- Update and delete own reviews.
- Public product reviews.
- Seller reviews.
- Admin review moderation.

### Dashboard
- Admin dashboard statistics.
- Seller dashboard statistics.
- Buyer dashboard information.
- MongoDB aggregation-based reports.

## Tech Stack

- Node.js
- Express.js
- TypeScript
- MongoDB
- Better Auth
- jose
- Multer
- Supabase Storage
- Stripe 
- CORS
- Vercel

## Installation

```bash
git clone https://github.com/suhitajahan-Easha/pixelmart-server
cd pixelmart-server
npm install
```

## Environment Variables

Create a `.env` file in the backend root directory.

```env
PORT=8000

CORS_ORIGIN=http://localhost:3000
CLIENT_URL=http://localhost:3000

MONGODB_URI=your_mongodb_connection_string
DB_NAME=your_database_name

SUPABASE_URL=
SUPABASE_SERVICE_ROLE_KEY=
SUPABASE_BUCKET_NAME=

STRIPE_SECRET_KEY=
STRIPE_WEBHOOK_SECRET=

AI_API_KEY=
```

Add the variables required by your actual implementation.

Never commit your `.env` file or expose database credentials, storage keys, payment keys, or AI API keys.

## Run Locally

```bash
npm run dev
```

The backend runs at:

http://localhost:8000

API base URL:

http://localhost:8000/api/v1

## Build

```bash
npm run build
npm run start
```

## API Route Groups

| Route | Description |
|---|---|
| `/api/v1/admin/users` | Admin user management |
| `/api/v1/seller/products` | Seller product management |
| `/api/v1/admin/products` | Admin product management |
| `/api/v1/seller-applications` | Seller applications |
| `/api/v1/products` | Public product APIs |
| `/api/v1/admin/dashboard` | Admin dashboard |
| `/api/v1/sellers` | Public seller profiles |
| `/api/v1/orders` | Order management |
| `/api/v1/payments` | Payment operations |
| `/api/v1/reviews` | Review management |
| `/api/v1/chat` | Chat APIs |

## Project Structure

```text
src/
├── config/
├── middlewares/
├── modules/
│   ├── user/
│   ├── product/
│   ├── sellerApplication/
│   ├── order/
│   ├── payment/
│   ├── review/
│   ├── adminDashboard/
│   └── chat/
├── routes/
│   └── index.ts
├── app.ts
└── server.ts
```

## JWT Authentication Flow

1. Better Auth generates a JWT for the authenticated user.
2. Frontend sends the token using the Authorization header.
3. Backend verifies the JWT using the Better Auth JWKS endpoint.
4. Backend checks the user's current account status and role in MongoDB.
5. Authentication and role middleware protect private API routes.
6. Resource ownership checks prevent unauthorized access.

Example:

```http
Authorization: Bearer <token>
```

## Repositories

- **Backend:** [Live](https://pixelmart-server-10.vercel.app/)
- **Frontend:** [Live](https://pixelmart-client-seven.vercel.app/)

## PixelMart

PixelMart — Digital Product Marketplace.
