import { useState, useEffect } from "react";
import { theme } from "../theme";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import Editor from "react-simple-wysiwyg";

interface AboutData {
  id: number;
  title: string;
  short_bio: string;
  long_bio: string;
  image_url: string;
}

export default function AboutEditPage() {
  const [title, setTitle] = useState("");
  const [shortBio, setShortBio] = useState("");
  const [longBio, setLongBio] = useState("");
  const [imageUrl, setImageUrl] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetch("/api/about")
      .then((res) => res.json())
      .then((data: AboutData) => {
        setTitle(data.title || "");
        setShortBio(data.short_bio || "");
        setLongBio(data.long_bio || "");
        setImageUrl(data.image_url || "");
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, []);

  const updateAbout = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/about/update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({
          title,
          short_bio: shortBio,
          long_bio: longBio,
          image_url: imageUrl,
        }),
      });
      if (res.ok) {
        toast({ title: "About section updated successfully" });
      } else {
        toast({ title: "Failed to update", variant: "destructive" });
      }
    } catch {
      toast({ title: "Error saving changes", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div
        style={{
          backgroundColor: theme.colors.bgPrimary,
          minHeight: "100vh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <p style={{ color: theme.colors.textSecondary }}>Loading...</p>
      </div>
    );
  }

  return (
    <div
      style={{
        backgroundColor: theme.colors.bgPrimary,
        minHeight: "100vh",
        padding: 24,
      }}
    >
      <div style={{ maxWidth: 600, margin: "0 auto" }}>
        <h1
          style={{
            color: theme.colors.gold,
            fontSize: theme.typography.title.fontSize,
            fontWeight: theme.typography.title.fontWeight,
            marginBottom: 24,
          }}
        >
          Edit About Section
        </h1>

        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.label.fontSize,
              display: "block",
              marginBottom: 8,
            }}
          >
            Title
          </label>
          <Input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Enter title"
            data-testid="input-title"
            style={{
              backgroundColor: theme.colors.bgSecondary,
              color: theme.colors.textPrimary,
              borderColor: theme.colors.muted,
            }}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.label.fontSize,
              display: "block",
              marginBottom: 8,
            }}
          >
            Short Bio
          </label>
          <Input
            value={shortBio}
            onChange={(e) => setShortBio(e.target.value)}
            placeholder="Enter short bio"
            data-testid="input-short-bio"
            style={{
              backgroundColor: theme.colors.bgSecondary,
              color: theme.colors.textPrimary,
              borderColor: theme.colors.muted,
            }}
          />
        </div>

        <div style={{ marginBottom: 16 }}>
          <label
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.label.fontSize,
              display: "block",
              marginBottom: 8,
            }}
          >
            Long Bio
          </label>
          <div
            data-testid="input-long-bio"
            style={{
              backgroundColor: theme.colors.bgSecondary,
              color: theme.colors.textPrimary,
              borderRadius: 6,
              border: `1px solid ${theme.colors.muted}`,
            }}
          >
            <Editor
              value={longBio}
              onChange={(e) => setLongBio(e.target.value)}
              containerProps={{
                style: {
                  minHeight: 200,
                  backgroundColor: theme.colors.bgSecondary,
                  color: theme.colors.textPrimary,
                },
              }}
            />
          </div>
        </div>

        <div style={{ marginBottom: 24 }}>
          <label
            style={{
              color: theme.colors.textSecondary,
              fontSize: theme.typography.label.fontSize,
              display: "block",
              marginBottom: 8,
            }}
          >
            Image URL
          </label>
          <Input
            value={imageUrl}
            onChange={(e) => setImageUrl(e.target.value)}
            placeholder="Enter image URL"
            data-testid="input-image-url"
            style={{
              backgroundColor: theme.colors.bgSecondary,
              color: theme.colors.textPrimary,
              borderColor: theme.colors.muted,
            }}
          />
        </div>

        <Button
          onClick={updateAbout}
          disabled={saving}
          data-testid="button-save-about"
          style={{
            backgroundColor: theme.colors.gold,
            color: theme.colors.bgPrimary,
            fontWeight: 600,
            width: "100%",
          }}
        >
          {saving ? "Saving..." : "Save Changes"}
        </Button>
      </div>
    </div>
  );
}
