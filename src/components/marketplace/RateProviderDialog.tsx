import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Star, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { cn } from "@/lib/utils";

interface RateProviderDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  providerIdentifier: string;
  providerName: string;
  existingRating?: { rating: number; review_text: string | null };
  onRated: () => void;
}

const RateProviderDialog = ({
  open, onOpenChange, providerIdentifier, providerName, existingRating, onRated,
}: RateProviderDialogProps) => {
  const { toast } = useToast();
  const [rating, setRating] = useState(existingRating?.rating || 0);
  const [hovered, setHovered] = useState(0);
  const [reviewText, setReviewText] = useState(existingRating?.review_text || "");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (rating === 0) {
      toast({ title: "Please select a rating", variant: "destructive" });
      return;
    }
    setSubmitting(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        toast({ title: "Please sign in to rate providers", variant: "destructive" });
        return;
      }

      const { error } = await supabase
        .from("provider_ratings" as any)
        .upsert({
          provider_identifier: providerIdentifier,
          user_id: user.id,
          rating,
          review_text: reviewText || null,
          updated_at: new Date().toISOString(),
        }, { onConflict: "provider_identifier,user_id" });

      if (error) throw error;

      toast({ title: "Rating submitted!", description: `You rated ${providerName} ${rating}/5 stars.` });
      onRated();
      onOpenChange(false);
    } catch (err: any) {
      toast({ title: "Failed to submit rating", description: err.message, variant: "destructive" });
    } finally {
      setSubmitting(false);
    }
  };

  const displayRating = hovered || rating;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Rate {providerName}</DialogTitle>
          <DialogDescription>Share your experience to help others find quality care.</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 pt-2">
          <div className="flex justify-center gap-2">
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                className="p-1 hover:scale-125 transition-transform"
                onMouseEnter={() => setHovered(star)}
                onMouseLeave={() => setHovered(0)}
                onClick={() => setRating(star)}
              >
                <Star
                  className={cn(
                    "w-8 h-8",
                    star <= displayRating
                      ? "text-yellow-500 fill-yellow-500"
                      : "text-muted-foreground/30"
                  )}
                />
              </button>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">
            {displayRating === 0 && "Tap a star to rate"}
            {displayRating === 1 && "Poor"}
            {displayRating === 2 && "Fair"}
            {displayRating === 3 && "Good"}
            {displayRating === 4 && "Very Good"}
            {displayRating === 5 && "Excellent"}
          </p>
          <Textarea
            placeholder="Write a review (optional)..."
            value={reviewText}
            onChange={(e) => setReviewText(e.target.value)}
            rows={3}
          />
          <Button onClick={handleSubmit} disabled={submitting || rating === 0} className="w-full">
            {submitting ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : null}
            {existingRating ? "Update Rating" : "Submit Rating"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default RateProviderDialog;
