import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SiGoogle } from "react-icons/si";
import { useUser } from "@/hooks/use-auth";
import { useLocation, Link } from "wouter";
import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useMutation } from "@tanstack/react-query";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Mail, Lock } from "lucide-react";
import logoUrl from "@assets/IMG_1674_1767312530658.jpg";
import { theme } from "@/theme";

export default function LoginPage() {
  const { data: user, isLoading } = useUser();
  const [, setLocation] = useLocation();
  const { toast } = useToast();
  
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");

  useEffect(() => {
    if (!isLoading && user) {
      setLocation("/");
    }
  }, [user, isLoading, setLocation]);

  const loginMutation = useMutation({
    mutationFn: async (data: { email: string; password: string }) => {
      const res = await apiRequest("POST", "/auth/login", data);
      return res.json();
    },
    onSuccess: (data) => {
      if (data.token) {
        localStorage.setItem("token", data.token);
      }
      queryClient.invalidateQueries({ queryKey: ["/auth/me"] });
      setLocation("/");
    },
    onError: (error: any) => {
      toast({
        title: "Login failed",
        description: error.message || "Invalid email or password",
        variant: "destructive",
      });
    },
  });

  const handleGoogleLogin = () => {
    window.location.href = "/auth/google";
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email || !password) {
      toast({
        title: "Missing fields",
        description: "Please enter both email and password",
        variant: "destructive",
      });
      return;
    }
    loginMutation.mutate({ email, password });
  };

  if (isLoading) return null;

  return (
    <div className="min-h-screen w-full flex items-center justify-center relative overflow-hidden" style={{ backgroundColor: theme.colors.bgPrimary }}>
      
      <div className="absolute top-0 left-0 w-full h-full overflow-hidden pointer-events-none">
        <div className="absolute -top-[20%] -left-[10%] w-[50%] h-[50%] rounded-full blur-[100px]" style={{ backgroundColor: `${theme.colors.gold}10` }} />
        <div className="absolute top-[20%] right-[10%] w-[30%] h-[30%] rounded-full blur-[100px]" style={{ backgroundColor: `${theme.colors.gold}08` }} />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="w-full max-w-md px-4 relative z-10"
      >
        <Card className="border-0" style={{ backgroundColor: theme.colors.bgSecondary }}>
          <CardHeader className="text-center space-y-4 pt-10 pb-6">
            <img 
              src={logoUrl} 
              alt="IFCDC Barbers Logo" 
              className="mx-auto w-20 h-20 rounded-full object-cover"
              data-testid="img-login-logo"
            />
            <div>
              <CardTitle 
                className="text-3xl font-display tracking-tight mb-2"
                style={{ color: theme.colors.gold }}
              >
                IFCDC Barbers App
              </CardTitle>
              <CardDescription className="text-base text-zinc-400">
                Sign in to IFCDC Barbers
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="pb-8 px-8">
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email" className="text-zinc-300">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-500"
                    data-testid="input-email"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-zinc-300">Password</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-zinc-500" />
                  <Input
                    id="password"
                    type="password"
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 bg-white/5 border-white/10 text-white placeholder:text-zinc-500"
                    data-testid="input-password"
                  />
                </div>
              </div>

              <Button 
                type="submit"
                size="lg" 
                className="w-full"
                style={{
                  backgroundColor: theme.colors.gold,
                  color: theme.colors.bgPrimary,
                  borderRadius: 8
                }}
                disabled={loginMutation.isPending}
                data-testid="button-login"
              >
                {loginMutation.isPending ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>

            <div className="relative my-6">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-white/10" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="px-2 text-zinc-500" style={{ backgroundColor: theme.colors.bgSecondary }}>
                  Or continue with
                </span>
              </div>
            </div>

            <Button 
              variant="outline" 
              size="lg" 
              className="w-full relative overflow-hidden group bg-white/5 hover:bg-white/10 hover:border-white/20 border-white/10 text-white transition-all duration-300"
              onClick={handleGoogleLogin}
              data-testid="button-google-login"
            >
              <div className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
              <SiGoogle className="mr-3 h-5 w-5" />
              Continue with Google
            </Button>

            <p className="text-sm text-center text-zinc-400 mt-6">
              Don't have an account?{" "}
              <Link 
                href="/register" 
                className="hover:underline" 
                style={{ color: theme.colors.gold }}
                data-testid="link-register"
              >
                Create one
              </Link>
            </p>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
