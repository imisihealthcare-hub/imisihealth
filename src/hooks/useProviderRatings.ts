import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";

interface RatingAggregation {
  [providerIdentifier: string]: { avgRating: number; reviewCount: number };
}

export function useProviderRatings() {
  const [ratings, setRatings] = useState<RatingAggregation>({});
  const [loading, setLoading] = useState(true);

  const fetchRatings = useCallback(async () => {
    try {
      const { data, error } = await supabase
        .from("provider_ratings" as any)
        .select("provider_identifier, rating");

      if (error) throw error;

      const agg: Record<string, { total: number; count: number }> = {};
      (data || []).forEach((r: any) => {
        if (!agg[r.provider_identifier]) agg[r.provider_identifier] = { total: 0, count: 0 };
        agg[r.provider_identifier].total += r.rating;
        agg[r.provider_identifier].count += 1;
      });

      const result: RatingAggregation = {};
      for (const [key, val] of Object.entries(agg)) {
        result[key] = {
          avgRating: Math.round((val.total / val.count) * 10) / 10,
          reviewCount: val.count,
        };
      }
      setRatings(result);
    } catch (err) {
      console.error("Error fetching ratings:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchRatings(); }, [fetchRatings]);

  const getRating = useCallback((identifier: string) => {
    return ratings[identifier] || { avgRating: 0, reviewCount: 0 };
  }, [ratings]);

  return { ratings, getRating, loading, refetch: fetchRatings };
}
