# Bảo Hành TV - Workspace

## Overview

pnpm workspace monorepo with a TV warranty management mobile app (Expo React Native) that connects to the user's Supabase database.

## Stack

- **Monorepo tool**: pnpm workspaces
- **Node.js version**: 24
- **Package manager**: pnpm
- **TypeScript version**: 5.9
- **API framework**: Express 5
- **Database**: PostgreSQL + Drizzle ORM (local), Supabase (mobile app)
- **Validation**: Zod
- **API codegen**: Orval (from OpenAPI spec)
- **Mobile**: Expo (React Native) with Expo Router

## Mobile App Configuration

The mobile app (`artifacts/mobile`) connects to Supabase directly. Set these environment variables:

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

These go in `artifacts/mobile/.env` or in Replit Secrets.

## Supabase Data Structure

The app reads from the `customers` table with these fields:
- `id`, `ticketId`, `name`, `phone`, `serial`, `model`, `branch`
- `address`, `issue`, `status`, `warehouse`
- `lkItems`, `replacedPart`, `price`
- `doneDate`, `createdAt`, `media`

## Mobile App Features

1. **Danh Sách** - List all repair cases with status filters
2. **Tìm Kiếm** - Search by name, phone, serial, ticket ID, model
3. **Thống Kê** - Dashboard with case statistics by status and branch
4. **Chi Tiết Ca** - Full case detail with status update capability
5. **Tạo Ca Mới** - Create new warranty/repair case

## Structure

```text
artifacts/
  api-server/       # Express API server (warranties, claims endpoints)
  mobile/           # Expo React Native app
    app/
      (tabs)/       # Tab screens (index, search, stats)
      case/         # Case detail and new case screens
    components/     # CaseCard, ConfigBanner, ErrorBoundary
    lib/
      supabase.ts   # Supabase client + types
      api.ts        # API functions (fetchAllCases, searchCases, etc.)
    constants/
      colors.ts     # Blue primary color theme
lib/
  api-spec/         # OpenAPI spec (warranties, claims)
  api-client-react/ # Generated React Query hooks
  api-zod/          # Generated Zod schemas
  db/               # Drizzle ORM (warranties, claims tables)
```
