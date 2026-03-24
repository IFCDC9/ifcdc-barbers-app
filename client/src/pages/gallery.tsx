import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import { useUpload } from "@/hooks/use-upload";
import { useUser } from "@/hooks/use-auth";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Image, Video, Trash2, X, Upload, Loader2 } from "lucide-react";
import type { MediaAsset } from "@shared/schema";

export default function GalleryPage() {
  const { data: user } = useUser();
  const { toast } = useToast();
  const [selectedAsset, setSelectedAsset] = useState<MediaAsset | null>(null);
  const [showUploadDialog, setShowUploadDialog] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");

  const { data: assets = [], isLoading } = useQuery<MediaAsset[]>({
    queryKey: ["/api/media"],
  });

  const { uploadFile: performUpload, isUploading, progress } = useUpload({
    onSuccess: async (response) => {
      const mediaType = uploadFile?.type.startsWith("video/") ? "video" : "image";
      
      await apiRequest("POST", "/api/media", {
        title: title || uploadFile?.name,
        description,
        mediaType,
        mimeType: uploadFile?.type,
        fileSizeBytes: uploadFile?.size,
        objectPath: response.objectPath,
        category: "gallery",
      });
      
      queryClient.invalidateQueries({ queryKey: ["/api/media"] });
      toast({ title: "Upload complete", description: "Your media has been added to the gallery" });
      resetUploadForm();
    },
    onError: (error) => {
      toast({ title: "Upload failed", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      await apiRequest("DELETE", `/api/media/${id}`);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/media"] });
      toast({ title: "Deleted", description: "Media removed from gallery" });
      setSelectedAsset(null);
    },
    onError: () => {
      toast({ title: "Error", description: "Failed to delete media", variant: "destructive" });
    },
  });

  const resetUploadForm = () => {
    setShowUploadDialog(false);
    setUploadFile(null);
    setTitle("");
    setDescription("");
  };

  const handleUpload = async () => {
    if (!uploadFile) return;
    await performUpload(uploadFile);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const isImage = file.type.startsWith("image/");
      const isVideo = file.type.startsWith("video/");
      
      if (!isImage && !isVideo) {
        toast({ title: "Invalid file", description: "Please select an image or video file", variant: "destructive" });
        return;
      }
      
      const maxSize = isVideo ? 100 * 1024 * 1024 : 5 * 1024 * 1024;
      if (file.size > maxSize) {
        toast({ 
          title: "File too large", 
          description: `Maximum size is ${isVideo ? "100MB" : "5MB"}`,
          variant: "destructive" 
        });
        return;
      }
      
      setUploadFile(file);
      if (!title) setTitle(file.name.split(".")[0]);
    }
  };

  const images = assets.filter(a => a.mediaType === "image");
  const videos = assets.filter(a => a.mediaType === "video");

  return (
    <div className="container mx-auto px-4 py-8">
      <div className="flex items-center justify-between gap-4 mb-8 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold" data-testid="text-gallery-title">Gallery</h1>
          <p className="text-muted-foreground">Photos and videos of our work</p>
        </div>
        {user && (
          <Button onClick={() => setShowUploadDialog(true)} data-testid="button-upload-media">
            <Plus className="w-4 h-4 mr-2" />
            Add Media
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
        </div>
      ) : assets.length === 0 ? (
        <Card>
          <CardContent className="flex flex-col items-center justify-center py-16">
            <Image className="w-16 h-16 text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No media yet</h3>
            <p className="text-muted-foreground mb-4">Upload photos and videos to showcase your work</p>
            {user && (
              <Button onClick={() => setShowUploadDialog(true)} data-testid="button-add-media-empty">
                <Plus className="w-4 h-4 mr-2" />
                Add Media
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-8">
          {images.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Image className="w-5 h-5" />
                Photos ({images.length})
              </h2>
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
                {images.map((asset) => (
                  <Card 
                    key={asset.id} 
                    className="cursor-pointer hover-elevate overflow-visible"
                    onClick={() => setSelectedAsset(asset)}
                    data-testid={`card-media-${asset.id}`}
                  >
                    <CardContent className="p-0">
                      <div className="aspect-square relative">
                        <img
                          src={asset.objectPath}
                          alt={asset.title || "Gallery image"}
                          className="w-full h-full object-cover rounded-md"
                          loading="lazy"
                        />
                      </div>
                      {asset.title && (
                        <p className="p-2 text-sm truncate">{asset.title}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}

          {videos.length > 0 && (
            <section>
              <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
                <Video className="w-5 h-5" />
                Videos ({videos.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {videos.map((asset) => (
                  <Card 
                    key={asset.id} 
                    className="cursor-pointer hover-elevate overflow-visible"
                    onClick={() => setSelectedAsset(asset)}
                    data-testid={`card-media-${asset.id}`}
                  >
                    <CardContent className="p-0">
                      <div className="aspect-video relative">
                        <video
                          src={asset.objectPath}
                          className="w-full h-full object-cover rounded-md"
                          muted
                        />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/30 rounded-md">
                          <Video className="w-12 h-12 text-white" />
                        </div>
                      </div>
                      {asset.title && (
                        <p className="p-2 text-sm truncate">{asset.title}</p>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </section>
          )}
        </div>
      )}

      <Dialog open={!!selectedAsset} onOpenChange={() => setSelectedAsset(null)}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>{selectedAsset?.title || "Media"}</DialogTitle>
          </DialogHeader>
          {selectedAsset && (
            <div className="space-y-4">
              {selectedAsset.mediaType === "image" ? (
                <img
                  src={selectedAsset.objectPath}
                  alt={selectedAsset.title || "Gallery image"}
                  className="w-full max-h-[70vh] object-contain rounded-md"
                />
              ) : (
                <video
                  src={selectedAsset.objectPath}
                  controls
                  className="w-full max-h-[70vh] rounded-md"
                />
              )}
              {selectedAsset.description && (
                <p className="text-muted-foreground">{selectedAsset.description}</p>
              )}
              {user && (
                <div className="flex justify-end">
                  <Button
                    variant="destructive"
                    onClick={() => deleteMutation.mutate(selectedAsset.id)}
                    disabled={deleteMutation.isPending}
                    data-testid="button-delete-media"
                  >
                    {deleteMutation.isPending ? (
                      <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    ) : (
                      <Trash2 className="w-4 h-4 mr-2" />
                    )}
                    Delete
                  </Button>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={showUploadDialog} onOpenChange={setShowUploadDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Upload Media</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {!uploadFile ? (
              <label className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed rounded-md cursor-pointer hover:border-primary transition-colors">
                <Upload className="w-10 h-10 text-muted-foreground mb-2" />
                <span className="text-muted-foreground">Click to select a file</span>
                <span className="text-xs text-muted-foreground mt-1">Images (5MB max) or Videos (100MB max)</span>
                <input
                  type="file"
                  accept="image/*,video/*"
                  onChange={handleFileSelect}
                  className="hidden"
                  data-testid="input-file-upload"
                />
              </label>
            ) : (
              <div className="flex items-center gap-3 p-3 bg-muted rounded-md">
                {uploadFile.type.startsWith("video/") ? (
                  <Video className="w-8 h-8 text-muted-foreground" />
                ) : (
                  <Image className="w-8 h-8 text-muted-foreground" />
                )}
                <div className="flex-1 min-w-0">
                  <p className="font-medium truncate">{uploadFile.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {(uploadFile.size / 1024 / 1024).toFixed(2)} MB
                  </p>
                </div>
                <Button size="icon" variant="ghost" onClick={() => setUploadFile(null)} data-testid="button-clear-file">
                  <X className="w-4 h-4" />
                </Button>
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="title">Title (optional)</Label>
              <Input
                id="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter a title"
                data-testid="input-media-title"
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="description">Description (optional)</Label>
              <Textarea
                id="description"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Add a description"
                rows={3}
                data-testid="input-media-description"
              />
            </div>

            <div className="flex gap-2 justify-end">
              <Button variant="outline" onClick={resetUploadForm} data-testid="button-cancel-upload">
                Cancel
              </Button>
              <Button
                onClick={handleUpload}
                disabled={!uploadFile || isUploading}
                data-testid="button-confirm-upload"
              >
                {isUploading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin mr-2" />
                    Uploading... {progress}%
                  </>
                ) : (
                  <>
                    <Upload className="w-4 h-4 mr-2" />
                    Upload
                  </>
                )}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
