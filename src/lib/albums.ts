import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import type { PartnerId } from "@/lib/couple";

export interface Album {
  id: string;
  title: string;
  author: PartnerId;
  created_at: string;
}

export function useAlbums() {
  return useQuery({
    queryKey: ["albums"],
    queryFn: async (): Promise<Album[]> => {
      const albums: Album[] = [];
      for (;;) {
        const { data, error } = await supabase.from("albums").select("*")
          .order("created_at", { ascending: false }).order("id")
          .range(albums.length, albums.length + 99);
        if (error) throw error;
        if (!data?.length) return albums;
        albums.push(...data as Album[]);
      }
    },
  });
}