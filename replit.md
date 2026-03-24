# IFCDC Barbers - Appointment Management System

## Overview

A full-stack appointment booking and management application for a barbershop/service business. The system provides Google OAuth authentication, service and location management, availability scheduling, appointment booking, and Google Calendar integration. It features a React frontend with a modern UI component library and an Express.js backend with PostgreSQL database.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight alternative to React Router)
- **State Management**: TanStack Query (React Query) for server state, React Hook Form for form state
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with CSS variables for theming, Framer Motion for animations
- **Build Tool**: Vite with custom plugins for Replit integration

The frontend follows a page-based architecture with reusable components. Pages are located in `client/src/pages/`, custom hooks in `client/src/hooks/`, and UI components in `client/src/components/ui/`. The app uses a centralized API route definition in `shared/routes.ts` with Zod schemas for type-safe API contracts.

### Backend Architecture
- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM with PostgreSQL
- **Authentication**: Passport.js with Google OAuth 2.0 strategy
- **Session Management**: express-session with connect-pg-simple for PostgreSQL session storage
- **Validation**: Zod schemas shared between frontend and backend

The backend is structured with clear separation of concerns:
- `server/routes.ts` - API route handlers and authentication setup
- `server/storage.ts` - Database operations abstraction layer
- `server/db.ts` - Database connection pool
- `shared/schema.ts` - Drizzle table definitions and Zod insert schemas

There's also a standalone backend in the `backend/` folder with its own Express app structure, designed for potential separate deployment or mobile API consumption.

### Data Storage
- **Database**: PostgreSQL
- **Schema**: Five main tables - users, services, locations, availability, appointments
- **Migrations**: Drizzle Kit for schema migrations (`drizzle-kit push`)
- **ID Generation**: UUID strings for all primary keys

### Authentication Flow
1. Web: Google OAuth redirect flow via Passport.js
2. Mobile: Google ID token verification endpoint (`/auth/google/mobile`)
3. Sessions stored in PostgreSQL with 30-day expiration
4. Google Calendar tokens stored on user record for calendar integration

### API Design
RESTful API endpoints organized by resource:
- `/auth/*` - Authentication endpoints
- `/services` - CRUD for services
- `/locations` - CRUD for locations
- `/availability` - Read-only availability slots
- `/appointments` - CRUD for appointments with calendar sync

Protected routes use `requireAuth` middleware. Role-based access control available via `requireRole` middleware.

## External Dependencies

### Third-Party Services
- **Google OAuth 2.0**: User authentication and identity
- **Google Calendar API**: Appointment sync to user calendars (requires user consent for calendar scope)
- **PayPal Checkout SDK**: Payment processing for deposits and full payments (uses @paypal/checkout-server-sdk)
- **Nodemailer (Gmail)**: Email confirmations for appointments (requires EMAIL_USER and EMAIL_PASS secrets)
- **Twilio**: SMS notifications to admin at 7327435048 (requires TWILIO_SID, TWILIO_AUTH, TWILIO_PHONE secrets)
- **Email Notifications**: Admin notifications sent to service@ifcdc.org, client confirmations sent to booking email

### Database
- **PostgreSQL**: Primary data store (provisioned via Replit or external provider)
- **Environment Variable**: `DATABASE_URL` connection string required

### Key NPM Packages
- `drizzle-orm` / `drizzle-kit` - Database ORM and migrations
- `passport` / `passport-google-oauth20` - Authentication
- `googleapis` - Google Calendar integration
- `@tanstack/react-query` - Data fetching and caching
- `@radix-ui/*` - Accessible UI primitives
- `zod` - Schema validation (shared between client/server)
- `react-hook-form` - Form handling
- `framer-motion` - Animations