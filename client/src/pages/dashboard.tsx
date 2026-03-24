import { Navbar } from "@/components/layout/Navbar";
import { useUser } from "@/hooks/use-auth";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { ArrowRight, Sparkles, Zap, Shield, MapPin, Mail, FileText } from "lucide-react";
import { Link } from "wouter";
import { motion } from "framer-motion";
import { theme } from "@/theme";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";

export default function Dashboard() {
  const { data: user } = useUser();
  const { toast } = useToast();
  const [testEmail, setTestEmail] = useState("");

  const { data: mapPin } = useQuery<{ lat: number; lng: number }>({
    queryKey: ["/api/admin/map-pin"],
  });

  const testEmailMutation = useMutation({
    mutationFn: async (email: string) => {
      const res = await apiRequest("POST", "/api/admin/test-email", { email });
      return res.json();
    },
    onSuccess: (data) => {
      toast({
        title: "Test Email Sent",
        description: `Email sent to ${testEmail}`,
      });
      setTestEmail("");
    },
    onError: (error: Error) => {
      toast({
        title: "Failed to Send",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  const handleSendMapLocation = () => {
    if (mapPin) {
      const mapLink = `https://www.google.com/maps?q=${mapPin.lat},${mapPin.lng}`;
      window.open(mapLink, "_blank");
    }
  };

  const handleTestEmail = () => {
    if (testEmail) {
      testEmailMutation.mutate(testEmail);
    }
  };

  const container = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const item = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0 }
  };

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      
      <main className="container py-10">
        <motion.div 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12 rounded-lg p-6"
          style={{ backgroundColor: theme.colors.bgSecondary }}
        >
          <h1 
            className="text-2xl font-display font-semibold mb-1"
            style={{ color: theme.colors.textPrimary }}
          >
            Welcome Back
          </h1>
          <p style={{ color: theme.colors.textSecondary }}>
            Manage bookings and services
          </p>
        </motion.div>

        <motion.div 
          variants={container}
          initial="hidden"
          animate="show"
          className="grid gap-6 md:grid-cols-2 lg:grid-cols-3 mb-12"
        >
          <motion.div variants={item}>
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10 bg-gradient-to-br from-white to-violet-50/50 dark:from-zinc-900 dark:to-zinc-900/50">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-primary/10 flex items-center justify-center mb-4 text-primary">
                  <Sparkles className="w-6 h-6" />
                </div>
                <CardTitle>Profile Settings</CardTitle>
                <CardDescription>
                  Update your personal information and bio.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/owner/profile">
                  <Button 
                    className="w-full group"
                    style={{
                      backgroundColor: theme.colors.gold,
                      color: theme.colors.bgPrimary,
                      borderRadius: 8
                    }}
                  >
                    Edit Profile 
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-blue-500/10 flex items-center justify-center mb-4 text-blue-500">
                  <Zap className="w-6 h-6" />
                </div>
                <CardTitle>Appointments</CardTitle>
                <CardDescription>
                  View and manage all bookings and appointments.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/appointments">
                  <Button variant="outline" className="w-full group" data-testid="button-view-appointments">
                    View Appointments
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-green-500/10 flex items-center justify-center mb-4 text-green-500">
                  <Shield className="w-6 h-6" />
                </div>
                <CardTitle>Services</CardTitle>
                <CardDescription>
                  Manage your services and pricing options.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/services">
                  <Button variant="outline" className="w-full group" data-testid="button-manage-services">
                    Manage Services
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10 bg-gradient-to-br from-white to-purple-50/50 dark:from-zinc-900 dark:to-zinc-900/50">
              <CardHeader>
                <div className="w-12 h-12 rounded-lg bg-purple-500/10 flex items-center justify-center mb-4 text-purple-500">
                  <FileText className="w-6 h-6" />
                </div>
                <CardTitle>Edit About</CardTitle>
                <CardDescription>
                  Customize your about page content and bio.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Link href="/admin/about">
                  <Button variant="outline" className="w-full group" data-testid="button-edit-about">
                    Edit About Section
                    <ArrowRight className="w-4 h-4 ml-2 group-hover:translate-x-1 transition-transform" />
                  </Button>
                </Link>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10 bg-gradient-to-br from-white to-amber-50/50 dark:from-zinc-900 dark:to-zinc-900/50">
              <CardHeader>
                <div 
                  className="w-12 h-12 rounded-lg flex items-center justify-center mb-4"
                  style={{ backgroundColor: `${theme.colors.gold}20` }}
                >
                  <MapPin className="w-6 h-6" style={{ color: theme.colors.gold }} />
                </div>
                <CardTitle>Meeting Location</CardTitle>
                <CardDescription>
                  Open the shop location in Google Maps.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Button 
                  className="w-full group"
                  onClick={handleSendMapLocation}
                  disabled={!mapPin}
                  data-testid="button-send-map-location"
                  style={{
                    backgroundColor: theme.colors.gold,
                    color: theme.colors.bgPrimary,
                    borderRadius: 8
                  }}
                >
                  <MapPin className="w-4 h-4 mr-2" />
                  Send Map Location
                </Button>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={item}>
            <Card className="h-full hover:shadow-lg transition-all duration-300 border-primary/10 bg-gradient-to-br from-white to-blue-50/50 dark:from-zinc-900 dark:to-zinc-900/50">
              <CardHeader>
                <div 
                  className="w-12 h-12 rounded-lg flex items-center justify-center mb-4 bg-blue-500/10"
                >
                  <Mail className="w-6 h-6 text-blue-500" />
                </div>
                <CardTitle>Test Email</CardTitle>
                <CardDescription>
                  Send a test booking confirmation email.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <Input
                  type="email"
                  placeholder="Enter email address"
                  value={testEmail}
                  onChange={(e) => setTestEmail(e.target.value)}
                  data-testid="input-test-email"
                />
                <Button 
                  className="w-full group"
                  onClick={handleTestEmail}
                  disabled={!testEmail || testEmailMutation.isPending}
                  data-testid="button-send-test-email"
                  style={{
                    backgroundColor: theme.colors.gold,
                    color: theme.colors.bgPrimary,
                    borderRadius: 8
                  }}
                >
                  <Mail className="w-4 h-4 mr-2" />
                  {testEmailMutation.isPending ? "Sending..." : "Send Test Email"}
                </Button>
              </CardContent>
            </Card>
          </motion.div>
        </motion.div>

        {/* Quick Actions Section */}
        <div className="rounded-2xl bg-black dark:bg-zinc-900 text-white p-8 md:p-12 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-[300px] h-[300px] bg-primary/20 blur-[100px] rounded-full translate-x-1/3 -translate-y-1/3 pointer-events-none" />
          <div className="relative z-10 max-w-2xl">
            <h2 className="text-3xl font-display font-bold mb-4">Ready to Book?</h2>
            <p className="text-zinc-400 mb-8 text-lg">
              Schedule your next appointment with our expert barbers and experience premium grooming services.
            </p>
            <Link href="/book">
              <Button size="lg" className="bg-white text-black hover:bg-zinc-200 border-0" data-testid="button-book-now">
                Book Appointment
              </Button>
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}
