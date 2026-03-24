import { Navbar } from "@/components/layout/Navbar";
import { useOwnerProfile, useUpdateProfile } from "@/hooks/use-owner";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { insertUserSchema } from "@shared/schema";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { useToast } from "@/hooks/use-toast";
import { Loader2, Save, User, Mail, FileText, Camera, Instagram, Facebook, Globe, Link2 } from "lucide-react";
import { SiTiktok } from "react-icons/si";
import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

// Schema for the profile form - making fields optional as per Partial<InsertUser>
const profileFormSchema = insertUserSchema.pick({
  username: true,
  displayName: true,
  bio: true
}).extend({
  displayName: z.string().min(2, "Name must be at least 2 characters").optional(),
  bio: z.string().max(500, "Bio must not exceed 500 characters").optional(),
  instagramUrl: z.string().url().optional().or(z.literal("")),
  facebookUrl: z.string().url().optional().or(z.literal("")),
  tiktokUrl: z.string().url().optional().or(z.literal("")),
  websiteUrl: z.string().url().optional().or(z.literal("")),
});

type ProfileFormValues = z.infer<typeof profileFormSchema>;

export default function ProfilePage() {
  const { data: profile, isLoading } = useOwnerProfile();
  const updateProfile = useUpdateProfile();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [profileImage, setProfileImage] = useState<string>("/default-avatar.png");

  const [isUploading, setIsUploading] = useState(false);

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("photo", file);

    try {
      const response = await fetch("/api/profile/photo", {
        method: "POST",
        body: formData,
      });

      if (!response.ok) {
        throw new Error("Upload failed");
      }

      const data = await response.json();
      setProfileImage(data.photo);
      toast({
        title: "Photo updated",
        description: "Your profile photo has been uploaded successfully.",
      });
    } catch (error) {
      toast({
        title: "Upload failed",
        description: "Failed to upload profile photo. Please try again.",
        variant: "destructive",
      });
    } finally {
      setIsUploading(false);
    }
  };

  const form = useForm<ProfileFormValues>({
    resolver: zodResolver(profileFormSchema),
    defaultValues: {
      username: "",
      displayName: "",
      bio: "",
      instagramUrl: "",
      facebookUrl: "",
      tiktokUrl: "",
      websiteUrl: "",
    },
  });

  // Reset form when profile data loads
  useEffect(() => {
    if (profile) {
      form.reset({
        username: profile.username || "",
        displayName: profile.displayName || "",
        bio: profile.bio || "",
        instagramUrl: profile.instagramUrl || "",
        facebookUrl: profile.facebookUrl || "",
        tiktokUrl: profile.tiktokUrl || "",
        websiteUrl: profile.websiteUrl || "",
      });
      if (profile.profilePhoto) {
        setProfileImage(profile.profilePhoto);
      }
    }
  }, [profile, form]);

  // Auto-save social link on blur
  const saveSocialLink = async (platform: string, url: string) => {
    if (!url) return;
    try {
      const response = await fetch('/api/social-links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ platform, url })
      });
      if (response.ok) {
        toast({
          title: "Saved",
          description: `${platform.charAt(0).toUpperCase() + platform.slice(1)} link saved.`,
        });
      }
    } catch (error) {
      console.error('Failed to save social link:', error);
    }
  };

  const onSubmit = (data: ProfileFormValues) => {
    updateProfile.mutate(data, {
      onSuccess: () => {
        toast({
          title: "Profile updated",
          description: "Your profile has been successfully updated.",
        });
      },
      onError: (error) => {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive",
        });
      },
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-muted/30">
        <Navbar />
        <div className="flex h-[calc(100vh-64px)] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-primary" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <Navbar />
      
      <main className="container py-10 max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
        >
          <div className="mb-8">
            <h1 className="text-3xl font-display font-bold tracking-tight">Profile Settings</h1>
            <p className="text-muted-foreground mt-2">
              Manage your public profile and personal information.
            </p>
          </div>

          <div className="grid gap-8">
            <Card className="border-primary/5 shadow-lg shadow-primary/5">
              <CardHeader>
                <CardTitle>Profile Photo</CardTitle>
                <CardDescription>
                  Upload a photo to personalize your profile.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-6">
                  <div className="profile-pic-wrapper relative">
                    <Avatar className="h-[120px] w-[120px]">
                      <AvatarImage src={profileImage} alt="Profile" />
                      <AvatarFallback>
                        <User className="h-12 w-12" />
                      </AvatarFallback>
                    </Avatar>
                    <input
                      type="file"
                      ref={fileInputRef}
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                      data-testid="input-photo-upload"
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    data-testid="button-edit-photo"
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Camera className="w-4 h-4 mr-2" />
                    )}
                    {isUploading ? "Uploading..." : "Edit Photo"}
                  </Button>
                </div>
              </CardContent>
            </Card>

            <Card className="border-primary/5 shadow-lg shadow-primary/5">
              <CardHeader>
                <CardTitle>Personal Information</CardTitle>
                <CardDescription>
                  Update your basic profile details visible to other users.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
                    <div className="grid gap-6 md:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="displayName"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel className="flex items-center gap-2">
                              <User className="w-4 h-4 text-primary" />
                              Display Name
                            </FormLabel>
                            <FormControl>
                              <Input placeholder="Your full name" {...field} className="h-11 bg-muted/20" />
                            </FormControl>
                            <FormDescription>
                              This is your public display name.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      
                      <FormField
                        control={form.control}
                        name="username"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Username</FormLabel>
                            <FormControl>
                              <Input placeholder="username" {...field} className="h-11 bg-muted/20" />
                            </FormControl>
                            <FormDescription>
                              Unique identifier for your profile.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 flex items-center gap-2">
                        <Mail className="w-4 h-4 text-muted-foreground" />
                        Email Address
                      </label>
                      <Input 
                        value={profile?.email || ""} 
                        disabled 
                        className="h-11 bg-muted/50 text-muted-foreground" 
                      />
                      <p className="text-[0.8rem] text-muted-foreground">
                        Your email address is managed via your Google account.
                      </p>
                    </div>

                    <FormField
                      control={form.control}
                      name="bio"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <FileText className="w-4 h-4 text-primary" />
                            Bio
                          </FormLabel>
                          <FormControl>
                            <Textarea 
                              placeholder="Tell us a little bit about yourself" 
                              className="min-h-[120px] resize-none bg-muted/20" 
                              {...field} 
                            />
                          </FormControl>
                          <FormDescription>
                            Write a short bio about yourself (max 500 characters).
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="flex justify-end pt-4">
                      <Button 
                        type="submit" 
                        disabled={updateProfile.isPending || !form.formState.isDirty}
                        size="lg"
                        className="min-w-[140px]"
                      >
                        {updateProfile.isPending ? (
                          <>
                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                            Saving...
                          </>
                        ) : (
                          <>
                            <Save className="mr-2 h-4 w-4" />
                            Save Changes
                          </>
                        )}
                      </Button>
                    </div>
                  </form>
                </Form>
              </CardContent>
            </Card>

            <Card className="border-primary/5 shadow-lg shadow-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Link2 className="w-5 h-5 text-primary" />
                  Social Presence
                </CardTitle>
                <CardDescription>
                  Add your social media profiles to connect with clients.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Form {...form}>
                  <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
                    <FormField
                      control={form.control}
                      name="instagramUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Instagram className="w-4 h-4 text-pink-500" />
                            Instagram
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="url"
                              placeholder="https://instagram.com/yourusername" 
                              {...field} 
                              onBlur={(e) => {
                                field.onBlur();
                                saveSocialLink('instagram', e.target.value);
                              }}
                              className="h-11 bg-muted/20"
                              data-testid="input-instagram-url"
                              data-platform="instagram"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="tiktokUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <SiTiktok className="w-4 h-4" />
                            TikTok
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="url"
                              placeholder="https://tiktok.com/@yourusername" 
                              {...field} 
                              onBlur={(e) => {
                                field.onBlur();
                                saveSocialLink('tiktok', e.target.value);
                              }}
                              className="h-11 bg-muted/20"
                              data-testid="input-tiktok-url"
                              data-platform="tiktok"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="facebookUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel className="flex items-center gap-2">
                            <Facebook className="w-4 h-4 text-blue-600" />
                            Facebook
                          </FormLabel>
                          <FormControl>
                            <Input 
                              type="url"
                              placeholder="https://facebook.com/yourpage" 
                              {...field} 
                              onBlur={(e) => {
                                field.onBlur();
                                saveSocialLink('facebook', e.target.value);
                              }}
                              className="h-11 bg-muted/20"
                              data-testid="input-facebook-url"
                              data-platform="facebook"
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </form>
                </Form>
              </CardContent>
            </Card>
          </div>
        </motion.div>
      </main>
    </div>
  );
}
