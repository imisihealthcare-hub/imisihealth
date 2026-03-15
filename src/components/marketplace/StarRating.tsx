import { Star } from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

interface StarRatingProps {
  rating: number;
  reviewCount: number;
  size?: "sm" | "md";
  interactive?: boolean;
  onRate?: (rating: number) => void;
}

const StarRating = ({ rating, reviewCount, size = "sm", interactive = false, onRate }: StarRatingProps) => {
  const [hovered, setHovered] = useState(0);
  const starSize = size === "sm" ? "w-3.5 h-3.5" : "w-4 h-4";
  const displayRating = hovered || rating;

  return (
    <div className="flex items-center gap-1">
      <div className="flex items-center gap-0.5">
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            className={cn(
              "p-0 border-0 bg-transparent",
              interactive ? "cursor-pointer hover:scale-110 transition-transform" : "cursor-default"
            )}
            onMouseEnter={() => interactive && setHovered(star)}
            onMouseLeave={() => interactive && setHovered(0)}
            onClick={() => interactive && onRate?.(star)}
          >
            <Star
              className={cn(
                starSize,
                star <= displayRating
                  ? "text-yellow-500 fill-yellow-500"
                  : "text-muted-foreground/30"
              )}
            />
          </button>
        ))}
      </div>
      <span className={cn("font-semibold text-foreground", size === "sm" ? "text-sm" : "text-base")}>
        {rating > 0 ? rating.toFixed(1) : "0.0"}
      </span>
      <span className={cn("text-muted-foreground", size === "sm" ? "text-xs" : "text-sm")}>
        ({reviewCount} {reviewCount === 1 ? "review" : "reviews"})
      </span>
    </div>
  );
};

export default StarRating;
