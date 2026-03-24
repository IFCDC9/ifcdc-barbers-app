import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { theme } from "@/theme";
import { useUser } from "@/hooks/use-auth";
import { Link } from "wouter";
import { Edit, Instagram, Facebook } from "lucide-react";
import { SiTiktok } from "react-icons/si";

interface AboutData {
  id: number;
  title: string;
  short_bio: string;
  long_bio: string;
  image_url: string;
  updated_at: string;
}

interface SocialLink {
  id: number;
  platform: string;
  url: string;
}

const platformIcons: Record<string, typeof Instagram> = {
  instagram: Instagram,
  tiktok: SiTiktok as any,
  facebook: Facebook,
};

export default function AboutPage() {
  const [about, setAbout] = useState<AboutData | null>(null);
  const [socialLinks, setSocialLinks] = useState<SocialLink[]>([]);
  const [loading, setLoading] = useState(true);
  const { data: user } = useUser();
  const isAdmin = user?.role === "super_admin" || user?.role === "admin" || user?.role === "barber";

  useEffect(() => {
    Promise.all([
      fetch('/api/about').then(res => res.json()),
      fetch('/api/owner/profile').then(res => res.ok ? res.json() : null)
    ])
      .then(async ([aboutData, ownerData]) => {
        setAbout(aboutData);
        if (ownerData?.id) {
          const linksRes = await fetch(`/api/users/${ownerData.id}/social-links`);
          if (linksRes.ok) {
            setSocialLinks(await linksRes.json());
          }
        }
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="container mx-auto px-4 py-8">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-muted rounded w-1/3"></div>
          <div className="h-4 bg-muted rounded w-2/3"></div>
          <div className="h-32 bg-muted rounded"></div>
        </div>
      </div>
    );
  }

  if (!about) {
    return (
      <div className="container mx-auto px-4 py-8">
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-muted-foreground">About information not available.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8">
      {isAdmin && (
        <div className="flex justify-end mb-4">
          <Link href="/admin/about">
            <Button 
              data-testid="button-edit-about"
              style={{
                backgroundColor: theme.colors.gold,
                color: theme.colors.bgPrimary,
              }}
            >
              <Edit className="w-4 h-4 mr-2" />
              Edit About
            </Button>
          </Link>
        </div>
      )}
      <div 
        style={{
          backgroundColor: theme.colors.bgSecondary,
          padding: 24,
          borderRadius: 12,
          marginBottom: 24
        }}
      >
        {about.image_url && (
          <img
            src={about.image_url}
            alt={about.title}
            data-testid="img-about"
            style={{
              width: "100%",
              maxHeight: 300,
              objectFit: "cover",
              borderRadius: 8,
              marginBottom: 20,
            }}
          />
        )}
        
        <h1 
          style={{
            color: theme.colors.gold,
            fontSize: theme.typography.title.fontSize,
            fontWeight: theme.typography.title.fontWeight,
            marginBottom: 16
          }}
          data-testid="text-about-title"
        >
          {about.title}
        </h1>
        
        {about.short_bio && (
          <p 
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.header.fontSize,
              marginBottom: 24
            }}
            data-testid="text-about-short-bio"
          >
            {about.short_bio}
          </p>
        )}

        {socialLinks.length > 0 && (
          <div className="social-icons flex gap-4 mb-6" data-testid="social-links-container">
            {socialLinks.map(link => {
              const IconComponent = platformIcons[link.platform];
              if (!IconComponent) return null;
              return (
                <a 
                  key={link.id}
                  href={link.url} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className={`icon-${link.platform} p-3 rounded-full transition-all hover:scale-110`}
                  style={{ backgroundColor: `${theme.colors.gold}20` }}
                  data-testid={`link-${link.platform}`}
                >
                  <IconComponent className="w-6 h-6" style={{ color: theme.colors.gold }} />
                </a>
              );
            })}
          </div>
        )}
        
        {about.long_bio && (
          <div 
            style={{
              color: theme.colors.textPrimary,
              fontSize: theme.typography.body.fontSize,
              lineHeight: 1.7,
            }}
            data-testid="text-about-long-bio"
            dangerouslySetInnerHTML={{ __html: about.long_bio }}
          />
        )}
      </div>
    </div>
  );
}
