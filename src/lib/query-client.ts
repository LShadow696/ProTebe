import { QueryClient } from "@tanstack/react-query";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";
import { OFFLINE_MUTATION_NETWORK_MODE } from "@/lib/offline-rules";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 5, // 5 seconds
      gcTime: 1000 * 60 * 60 * 24, // 24 hours (keep in cache for offline use)
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
      retry: 2,
    },
    mutations: {
      // Let saveOrQueue persist writes while offline instead of pausing before mutationFn.
      networkMode: OFFLINE_MUTATION_NETWORK_MODE,
      retry: 2,
    },
  },
});

export const createPersister = () => {
  if (typeof window === "undefined") return undefined;
  try {
    return createSyncStoragePersister({
      storage: window.localStorage,
      key: "protebe-cache",
      throttleTime: 1000,
    });
  } catch {
    return undefined;
  }
};
