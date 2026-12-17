import { ImageOff, Loader2, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export function PhotoLoadState({ busy, onRetry }: { busy: boolean; onRetry: () => void }) {
  return <div className="flex min-h-32 flex-col items-center justify-center gap-2 p-4 text-center text-sm">
    {busy ? <><Loader2 className="size-5 animate-spin" /><p role="status">Načítám fotku…</p></> : <>
      <ImageOff className="size-5" />
      <p>Fotku se nepodařilo načíst.</p>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}><RefreshCw className="size-4" />Zkusit načíst fotku znovu</Button>
    </>}
  </div>;
}