import { Link } from "wouter";
import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Scissors, Clock, Users, Phone, MessageCircle } from "lucide-react";
import logoUrl from "@assets/IMG_1674_1767312530658.jpg";
import { theme } from "@/theme";

export default function HomePage() {
  const [businessPhone, setBusinessPhone] = useState<string>("");
  const [businessName, setBusinessName] = useState<string>("");

  useEffect(() => {
    fetch("/api/business/contact")
      .then(res => res.json())
      .then(data => {
        setBusinessPhone(data.phone);
        setBusinessName(data.businessName);
      });
  }, []);
  return (
    <div className="flex flex-col">
      <section className="relative min-h-[80vh] flex items-center justify-center bg-gradient-to-br from-background via-muted/50 to-background">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
        
        <div className="container mx-auto px-4 text-center relative z-10">
          <img 
            src={logoUrl} 
            alt="IFCDC Barbers Logo" 
            className="w-32 h-32 mx-auto mb-6 rounded-full object-cover"
            data-testid="img-logo"
          />
          <h1 
            className="text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold tracking-tight mb-6"
            data-testid="text-hero-title"
          >
            IFCDC Barbers App
          </h1>
          <p 
            className="text-lg sm:text-xl md:text-2xl text-muted-foreground max-w-2xl mx-auto mb-10"
            data-testid="text-hero-subtitle"
          >
            Professional Grooming &bull; Seamless Booking &bull; Community Driven
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Link href="/book">
              <Button 
                size="lg" 
                className="px-8"
                style={{
                  backgroundColor: theme.colors.gold,
                  color: theme.colors.bgPrimary,
                  borderRadius: 8
                }}
                data-testid="button-book-appointment"
              >
                Book Appointment
              </Button>
            </Link>
            <Link href="/services">
              <Button size="lg" variant="outline" className="px-8 rounded-lg" data-testid="button-view-services">
                View Services
              </Button>
            </Link>
          </div>
        </div>
      </section>

      <section className="py-20 bg-muted/30">
        <div className="container mx-auto px-4">
          <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
            <div className="text-center p-6">
              <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Scissors className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2" data-testid="text-feature-1">Expert Barbers</h3>
              <p className="text-muted-foreground">Skilled professionals dedicated to your perfect look</p>
            </div>
            
            <div className="text-center p-6">
              <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2" data-testid="text-feature-2">Easy Booking</h3>
              <p className="text-muted-foreground">Book your appointment online in minutes</p>
            </div>
            
            <div className="text-center p-6">
              <div className="w-14 h-14 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                <Users className="w-7 h-7 text-primary" />
              </div>
              <h3 className="text-xl font-semibold mb-2" data-testid="text-feature-3">Community First</h3>
              <p className="text-muted-foreground">Serving our community with pride since day one</p>
            </div>
          </div>
        </div>
      </section>

      {businessPhone && (
        <section className="py-16 bg-background">
          <div className="container mx-auto px-4 text-center">
            <h2 className="text-2xl font-bold mb-6" data-testid="text-contact-title">Get In Touch</h2>
            <p className="text-muted-foreground mb-8">Have questions? We're here to help!</p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <a href={`tel:${businessPhone}`} data-testid="link-call-us">
                <Button size="lg" variant="outline" className="px-8 gap-2">
                  <Phone className="w-5 h-5" />
                  Call Us
                </Button>
              </a>
              <a href={`sms:${businessPhone}`} data-testid="link-text-us">
                <Button 
                  size="lg" 
                  className="px-8 gap-2"
                  style={{
                    backgroundColor: theme.colors.gold,
                    color: theme.colors.bgPrimary,
                  }}
                >
                  <MessageCircle className="w-5 h-5" />
                  Text Us
                </Button>
              </a>
            </div>
            <p className="text-muted-foreground mt-6 text-sm" data-testid="text-phone-display">
              {businessPhone}
            </p>
          </div>
        </section>
      )}
    </div>
  );
}
