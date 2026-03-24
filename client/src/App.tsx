import { Switch, Route, Link, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LoginPage from "@/pages/login";
import RegisterPage from "@/pages/register";
import Dashboard from "@/pages/dashboard";
import HomePage from "@/pages/home";
import ProfilePage from "@/pages/profile";
import ServicesPage from "@/pages/services";
import LocationsPage from "@/pages/locations";
import AvailabilityPage from "@/pages/availability";
import AppointmentsPage from "@/pages/appointments";
import GalleryPage from "@/pages/gallery";
import BookingPage from "@/pages/book";
import AboutPage from "@/pages/about";
import AboutEditPage from "@/pages/about-edit";
import { AuthGuard } from "@/components/auth-guard";
import { useUser } from "@/hooks/use-auth";
import { Button } from "@/components/ui/button";
import { BookingAlerts } from "@/components/BookingAlerts";
import { UserCircle, LogOut, Menu, X } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";
import { QuickAccessSidebar } from "@/components/quick-access-sidebar";
import { Chatbot } from "@/components/Chatbot";

// Navigation Wrapper to provide consistent header
function Layout({ children }: { children: React.ReactNode }) {
  const { data: user, logout } = useUser();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [location] = useLocation();

  const navLinks = [
    { href: "/about", label: "About" },
    { href: "/services", label: "Services" },
    { href: "/gallery", label: "Gallery" },
    { href: "/book", label: "Book Now" },
    ...(user ? [
      { href: "/appointments", label: "Appointments" },
      { href: "/dashboard", label: "Dashboard" },
    ] : []),
  ];

  return (
    <div className="min-h-screen bg-background font-body flex flex-col">
      {/* Navigation Bar */}
      <header className="sticky top-0 z-50 w-full border-b border-border/40 bg-background/80 backdrop-blur-md supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex h-16 items-center justify-between px-4 sm:px-6 lg:px-8">
          
          <div className="flex items-center gap-8">
            <Link href="/" className="flex items-center space-x-2 group">
              <span className="font-display font-bold text-xl sm:text-2xl bg-clip-text text-transparent bg-gradient-to-r from-primary to-primary/60 group-hover:to-primary transition-all duration-300">
                IFCDC Barbers
              </span>
            </Link>

            {/* Desktop Nav */}
            <nav className="hidden md:flex items-center gap-6">
              {navLinks.map((link) => (
                <Link 
                  key={link.href} 
                  href={link.href} 
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-primary relative py-1",
                    location === link.href ? "text-primary" : "text-muted-foreground"
                  )}
                >
                  {link.label}
                  {location === link.href && (
                    <span className="absolute bottom-0 left-0 w-full h-0.5 bg-primary rounded-full" />
                  )}
                </Link>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            {user ? (
              <div className="flex items-center gap-2 sm:gap-4">
                <Link href="/owner/profile">
                  <Button variant="ghost" size="icon" className="rounded-full hover:bg-primary/10 hover:text-primary transition-colors">
                    <UserCircle className="h-5 w-5" />
                    <span className="sr-only">Profile</span>
                  </Button>
                </Link>
                <Button 
                  variant="ghost" 
                  size="sm" 
                  onClick={() => logout()}
                  className="hidden sm:flex text-muted-foreground hover:text-destructive hover:bg-destructive/10 transition-all"
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              </div>
            ) : (
              <div className="hidden sm:block">
                <Link href="/login">
                  <Button size="sm" className="px-6 rounded-full shadow-md shadow-primary/20 hover:shadow-lg hover:shadow-primary/30 transition-all">
                    Login
                  </Button>
                </Link>
              </div>
            )}

            {/* Mobile Menu Toggle */}
            <Button 
              variant="ghost" 
              size="icon" 
              className="md:hidden"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </Button>
          </div>
        </div>

        {/* Mobile Menu */}
        {mobileMenuOpen && (
          <div className="md:hidden border-b border-border/40 bg-background/95 backdrop-blur-xl absolute w-full">
            <nav className="flex flex-col p-4 space-y-4">
              {navLinks.map((link) => (
                <Link 
                  key={link.href} 
                  href={link.href} 
                  onClick={() => setMobileMenuOpen(false)}
                  className={cn(
                    "text-base font-medium transition-colors hover:text-primary p-2 rounded-lg hover:bg-muted",
                    location === link.href ? "text-primary bg-primary/5" : "text-foreground"
                  )}
                >
                  {link.label}
                </Link>
              ))}
              {!user && (
                <Link href="/login" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full mt-4">Login</Button>
                </Link>
              )}
              {user && (
                <Button 
                  variant="destructive" 
                  className="w-full mt-4 justify-start"
                  onClick={() => {
                    logout();
                    setMobileMenuOpen(false);
                  }}
                >
                  <LogOut className="h-4 w-4 mr-2" />
                  Logout
                </Button>
              )}
            </nav>
          </div>
        )}
      </header>
      <main className="flex-1">
        {children}
      </main>

      {/* Quick Access Sidebar */}
      <QuickAccessSidebar />
      
      {/* Simple Footer */}
      <footer className="border-t border-border/40 py-8 bg-muted/20">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; {new Date().getFullYear()} IFCDC Barbers. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}

function Router() {
  return (
    <Layout>
      <Switch>
        <Route path="/login" component={LoginPage} />
        <Route path="/register" component={RegisterPage} />
        
        {/* Public Routes */}
        <Route path="/" component={HomePage} />
        <Route path="/about" component={AboutPage} />
        <Route path="/services" component={ServicesPage} />
        <Route path="/gallery" component={GalleryPage} />
        <Route path="/book" component={BookingPage} />
        <Route path="/locations" component={LocationsPage} />
        <Route path="/availability" component={AvailabilityPage} />
        
        {/* Protected Routes */}
        <Route path="/dashboard">
          <AuthGuard>
            <Dashboard />
          </AuthGuard>
        </Route>
        
        <Route path="/owner/profile">
          <AuthGuard>
            <ProfilePage />
          </AuthGuard>
        </Route>
        
        <Route path="/appointments">
          <AuthGuard>
            <AppointmentsPage />
          </AuthGuard>
        </Route>
        
        <Route path="/admin/about">
          <AuthGuard>
            <AboutEditPage />
          </AuthGuard>
        </Route>
        
        {/* Fallback to 404 */}
        <Route component={NotFound} />
      </Switch>
    </Layout>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <BookingAlerts />
        <Router />
        <Chatbot />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
