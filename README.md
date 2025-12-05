# LogisticQR - Warehouse Inventory Scanner

A mobile-responsive inventory management system with real QR code scanning capabilities, built with Next.js 14.

![Dashboard Preview](https://via.placeholder.com/800x400?text=LogisticQR+Dashboard)

## Features

- 📱 **Mobile QR Scanner** - Real-time camera scanning with html5-qrcode
- 📊 **Dashboard** - Stats cards, low stock alerts, activity feed, category charts
- 📦 **Item Management** - Full CRUD with auto QR code generation
- 📝 **Transaction Log** - Filterable history with CSV export
- 🔐 **Authentication** - JWT-based sessions with httpOnly cookies

## Tech Stack

- **Framework**: Next.js 14 (App Router) + TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: SQLite (better-sqlite3)
- **Auth**: JWT with jose
- **QR**: html5-qrcode + qrcode libraries
- **Charts**: Recharts

## Quick Start

```bash
# Install dependencies
npm install

# Run development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

## Demo Accounts

| Role  | Email                | Password    |
|-------|---------------------|-------------|
| Admin | admin@warehouse.com | password123 |
| Staff | staff@warehouse.com | password123 |

## Using the Scanner

1. Login and go to **Items** page
2. Click any QR code thumbnail to preview/download
3. Navigate to `/scan` on your mobile device
4. Click **Start Scanning** and grant camera access
5. Point camera at QR code
6. Use quick buttons to add/remove stock

## Project Structure

```
src/
├── app/
│   ├── api/           # API routes
│   ├── dashboard/     # Dashboard pages
│   ├── login/         # Login page
│   └── scan/          # QR Scanner page
├── components/
│   └── ui/            # shadcn/ui components
└── lib/
    ├── auth.ts        # JWT session management
    ├── db.ts          # SQLite database
    └── qr.ts          # QR code utilities
```

## License

MIT
