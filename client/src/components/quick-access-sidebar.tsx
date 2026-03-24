import { useState } from "react";
import { Link, useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { 
  CalendarPlus, 
  User, 
  Image, 
  Clock, 
  LayoutDashboard,
  ChevronLeft,
  ChevronRight,
  Scissors,
  Home
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { cn } from "@/lib/utils";
import { useUser } from "@/hooks/use-auth";
import { theme } from "@/theme";

interface QuickLink {
  href: string;
  label: string;
  icon: React.ElementType;
  description: string;
  requiresAuth?: boolean;
  publicOnly?: boolean;
}

const quickLinks: QuickLink[] = [
  { 
    href: "/", 
    label: "Home", 
    icon: Home, 
    description: "Back to home page" 
  },
  { 
    href: "/book", 
    label: "Book Appointment", 
    icon: CalendarPlus, 
    description: "Schedule your next visit" 
  },
  { 
    href: "/services", 
    label: "Services", 
    icon: Scissors, 
    description: "View our services" 
  },
  { 
    href: "/gallery", 
    label: "Gallery", 
    icon: Image, 
    description: "See our work" 
  },
  { 
    href: "/owner/profile", 
    label: "My Profile", 
    icon: User, 
    description: "View your profile",
    requiresAuth: true
  },
  { 
    href: "/appointments", 
    label: "Appointments", 
    icon: Clock, 
    description: "Manage appointments",
    requiresAuth: true
  },
  { 
    href: "/dashboard", 
    label: "Dashboard", 
    icon: LayoutDashboard, 
    description: "Admin dashboard",
    requiresAuth: true
  },
];

export function QuickAccessSidebar() {
  const [isExpanded, setIsExpanded] = useState(false);
  const [location] = useLocation();
  const { data: user } = useUser();

  const visibleLinks = quickLinks.filter(link => {
    if (link.requiresAuth && !user) return false;
    if (link.publicOnly && user) return false;
    return true;
  });

  return (
    <div className="fixed right-0 top-1/2 -translate-y-1/2 z-40 hidden md:block">
      <AnimatePresence mode="wait">
        <motion.div
          initial={false}
          animate={{ 
            width: isExpanded ? 200 : 48,
          }}
          transition={{ duration: 0.2, ease: "easeInOut" }}
          className="bg-card border border-border rounded-l-lg shadow-lg overflow-hidden"
        >
          <div className="flex flex-col">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsExpanded(!isExpanded)}
              className="w-full justify-start rounded-none border-b border-border h-10"
              data-testid="button-toggle-quick-sidebar"
            >
              {isExpanded ? (
                <>
                  <ChevronRight className="h-4 w-4 mr-2 shrink-0" />
                  <span className="text-xs font-medium">Quick Access</span>
                </>
              ) : (
                <ChevronLeft className="h-4 w-4 mx-auto" />
              )}
            </Button>

            <nav className="flex flex-col py-2">
              {visibleLinks.map((link) => {
                const isActive = location === link.href;
                const Icon = link.icon;
                const isBookAppointment = link.href === "/book";

                if (isExpanded) {
                  return (
                    <Link key={link.href} href={link.href}>
                      <Button
                        variant="ghost"
                        size="sm"
                        className={cn(
                          "w-full justify-start rounded-none h-10 px-3",
                          isActive && "bg-primary/10 text-primary"
                        )}
                        style={isBookAppointment ? {
                          backgroundColor: theme.colors.gold,
                          color: theme.colors.bgPrimary,
                          borderRadius: 10,
                          margin: "4px 8px",
                          width: "calc(100% - 16px)"
                        } : undefined}
                        data-testid={`quick-link-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                      >
                        <Icon className="h-4 w-4 mr-3 shrink-0" />
                        <span className="text-xs truncate font-semibold">{link.label}</span>
                      </Button>
                    </Link>
                  );
                }

                return (
                  <Tooltip key={link.href} delayDuration={100}>
                    <TooltipTrigger asChild>
                      <Link href={link.href}>
                        <Button
                          variant="ghost"
                          size="icon"
                          className={cn(
                            "w-full rounded-none h-10",
                            isActive && "bg-primary/10 text-primary"
                          )}
                          data-testid={`quick-link-${link.label.toLowerCase().replace(/\s+/g, '-')}`}
                        >
                          <Icon className="h-4 w-4" />
                        </Button>
                      </Link>
                    </TooltipTrigger>
                    <TooltipContent side="left" className="flex flex-col gap-0.5">
                      <span className="font-medium">{link.label}</span>
                      <span className="text-xs text-muted-foreground">{link.description}</span>
                    </TooltipContent>
                  </Tooltip>
                );
              })}
            </nav>
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}
