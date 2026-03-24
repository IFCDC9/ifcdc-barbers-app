# IFCDC Barbers - Design Guidelines

## Design Approach: Reference-Based

**Primary References**: Booksy, Squire, modern barbershop booking platforms
**Secondary Inspiration**: Airbnb (trust-building), Linear (clean typography), Stripe (payment clarity)

**Core Principles**:
- Masculine yet approachable aesthetic
- Build trust through social proof and professional imagery
- Streamlined booking flow with minimal friction
- Community atmosphere through barber profiles and customer testimonials

## Typography

**Font Stack**: 
- Primary: 'Inter' (headings, UI elements) - weights 500, 600, 700
- Secondary: 'Inter' (body text) - weights 400, 500

**Hierarchy**:
- Hero Headlines: text-5xl to text-7xl, font-bold, tight leading
- Section Headers: text-3xl to text-4xl, font-semibold
- Card Titles: text-xl, font-semibold
- Body Text: text-base to text-lg
- UI Labels: text-sm, font-medium, uppercase tracking for section labels
- Metadata/Captions: text-sm, medium opacity

## Layout System

**Spacing Primitives**: Use Tailwind units of 3, 4, 6, 8, 12, 16, 20
- Component padding: p-6, p-8
- Section spacing: py-16, py-20, py-24
- Grid gaps: gap-4, gap-6, gap-8
- Card spacing: space-y-4, space-y-6

**Container Strategy**:
- Max-width: max-w-7xl for main content
- Service grids: max-w-6xl
- Booking flow: max-w-4xl (focused, distraction-free)
- Full-bleed: Hero sections and image galleries

**Grid Patterns**:
- Services: 3-column grid (lg:grid-cols-3, md:grid-cols-2, grid-cols-1)
- Barber profiles: 4-column grid (lg:grid-cols-4)
- Time slots: 4-5 columns for desktop, 3 for mobile
- Testimonials: 2-column layout

## Component Library

### Navigation
- Sticky header with logo left, navigation center, "Book Now" CTA right
- Mobile: Hamburger menu with slide-out drawer
- Include: Services, Our Barbers, Gallery, Contact, Login/Dashboard

### Hero Section (Home Page)
- Full-viewport hero (min-h-screen) with background image
- Centered content: Large headline + subheadline + dual CTAs
- Primary CTA: "Book Appointment" (prominent, blurred background)
- Secondary CTA: "View Services" (outlined style)
- Floating trust indicators: "500+ Happy Clients" badge

### Service Selection Cards
- Grid layout with service cards
- Each card: Service name, duration, price, brief description, "Select" button
- Hover state: Subtle lift (shadow increase)
- Badge system: "Popular", "New", "Premium" labels

### Booking Flow Interface
- Step indicator: Visual progress bar (1. Service → 2. Barber → 3. Date/Time → 4. Payment)
- Calendar component: Month view with available dates highlighted
- Time slot grid: Pills showing available times, disabled states for booked slots
- Selected state: Solid background with checkmark
- Barber selection: Cards with photo, name, specialty, rating stars

### Payment Section
- Clean checkout layout: Left side (booking summary card), Right side (payment form)
- PayPal integration area with clear payment option toggles
- Deposit vs. Full payment: Radio button selection with price breakdown
- Summary card: Itemized list with service, barber, date/time, pricing
- Trust badges: "Secure Payment", PayPal logo

### User Dashboard
- Sidebar navigation: Upcoming, Past, Profile, Settings
- Booking cards: Large cards with barber photo, service details, date/time, action buttons (Cancel, Reschedule)
- Empty state: Friendly illustration with "No upcoming appointments" + CTA

### Social Proof Components
- Testimonial cards: 2-column layout with customer photo (circular), quote, name, rating
- Review section: Star ratings with service breakdown
- Before/after gallery: Grid showcasing haircut transformations

### Footer
- 4-column layout: About, Services, Contact Info, Newsletter
- Social media icons
- Newsletter signup: Email input + subscribe button
- Trust elements: "Licensed Barbers", "10+ Years Experience"

## Images

**Required Images**:

1. **Hero Image**: Full-width, high-quality barbershop interior or styled barber working - warm, inviting atmosphere with professional equipment visible

2. **Barber Profile Photos**: Professional headshots of each barber - consistent lighting and background for cohesion

3. **Service Category Images**: Representative images for different services (fade cuts, beard trims, etc.) - can be actual work from the shop

4. **Before/After Gallery**: 6-8 transformation photos showcasing haircut quality

5. **Atmosphere Shots**: 2-3 images of shop interior, waiting area, styling stations for "About Us" or "Our Shop" section

6. **Testimonial Photos**: Customer headshots (circular crop, 80-100px diameter)

**Image Treatment**: 
- Hero: Subtle dark overlay (40% opacity) to ensure text readability
- Cards: Rounded corners (rounded-lg to rounded-xl)
- Barber profiles: Circular crops for headshots, rectangular for full body shots
- Gallery: Aspect ratio 4:3 or 1:1 for consistency

**Performance**: Use WebP format, implement lazy loading for gallery images