import { useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, FolderPlus, Heart, ImagePlus, Loader2, MapPin, Pencil, Trash2, Wand2, X } from "lucide-react";
import { getRouteApi } from "@tanstack/react-router";
import { useAlbums, type Album } from "@/lib/albums";
import { albumTitle, photosInAlbum } from "@/lib/album-rules";
import { useTableWrite } from "@/lib/together";
import { Button } from "@/components/ui/button";
import { PhotoLoadState } from "./PhotoLoadState";
import { useServerFn } from "@tanstack/react-start";
import { useQueryClient } from "@tanstack/react-query";
import { saveOrQueue } from "@/lib/offline-queue";
import { compressImage, urlToSmallDataUrl } from "@/lib/image";
import { photoDetails } from "@/lib/ai.functions";
import { audio } from "@/lib/sound";

import {
  formatRelative,
  useSignedUrls,
  type Moment,
  type PartnerId,
  type PartnerInfo,
} from "@/lib/couple";

export function Moments({
  me,
  partners,
  moments,
  onChanged,
}: {
  me: PartnerId;
  partners: Record<PartnerId, PartnerInfo>;
  moments: Moment[];
  onChanged: () => void;
}) {
  const queryClient = useQueryClient();
  const galleryInput = useRef<HTMLInputElement>(null);
  const cameraInput = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Moment | null>(null);
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const albumsQuery = useAlbums();
  const albums = albumsQuery.data ?? [];
  const route = getRouteApi("/");
  const { album = "" } = route.useSearch();
  const navigate = route.useNavigate();
  const selectAlbum = (value: string) => { void navigate({ search: (previous) => {
    const { album: _album, ...rest } = previous;
    return value ? { ...rest, album: value } : rest;
  }, replace: true, resetScroll: false }); };

  const visible = photosInAlbum(moments, album, onlyFavorites);
  const activeMoment = open ? moments.find((moment) => moment.id === open.id) ?? open : null;
  const photoQuery = useSignedUrls(moments.map((m) => m.storage_path));
  const urls = photoQuery.data;

  const upload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setError(null);
    setUploading(files.length);
    audio.playShutter();
    audio.haptic(30);

    let uploaded = 0;
    for (const file of Array.from(files)) {
      try {
        const { blob, ext } = await compressImage(file);
        const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
        const id = crypto.randomUUID();
        const result = await saveOrQueue({
          table: "moments",
          action: "insert",
          row: { id, storage_path: path, author: me, album_id: albums.some(a => a.id === album) ? album : null },
          upload: { path, blob, contentType: blob.type },
          notice: {
            me,
            title: `Nová fotka od ${partners[me].name} 📸`,
            body: "Přidal(a) nový moment do společných fotek",
            tag: "moment",
          },
        });
        queryClient.setQueryData<Moment[]>(["moments"], (old = []) => [{
          id: result.queued ? `temp-${id}` : id,
          storage_path: path,
          caption: null,
          location: null,
          author: me,
          favorite: false,
          album_id: albums.some(a => a.id === album) ? album : null,
          created_at: new Date().toISOString(),
        }, ...old]);
        uploaded += 1;
      } catch (e) {
        setError(e instanceof Error ? e.message : "Fotku se nepodařilo nahrát.");
      } finally {
        setUploading((n) => Math.max(0, n - 1));
      }
    }
    if (uploaded > 0 && !navigator.onLine) {
      setError("Fotky jsou uložené v telefonu a nahrají se po obnovení připojení.");
    }
    onChanged();
  };


  const updateMoment = async (moment: Moment, patch: Partial<Moment>, failure: string) => {
    if (moment.id.startsWith("temp-")) {
      setError("Tato fotka ještě čeká na nahrání. Úpravu bude možné uložit po připojení.");
      return;
    }
    const previous = queryClient.getQueryData<Moment[]>(["moments"]);
    queryClient.setQueryData<Moment[]>(["moments"], (old = []) => old.map((item) => item.id === moment.id ? { ...item, ...patch } : item));
    try {
      const result = await saveOrQueue({ table: "moments", action: "update", row: patch, match: { id: moment.id } });
      if (result.queued) setError("Změna je uložená v telefonu a odešle se po připojení.");
      else onChanged();
    } catch {
      queryClient.setQueryData(["moments"], previous);
      setError(failure);
    }
  };

  const toggleFavorite = async (moment: Moment) => {
    audio.haptic(25);
    setError(null);
    await updateMoment(moment, { favorite: !moment.favorite }, "Oblíbenou fotku se nepodařilo uložit.");
  };

  const remove = async (moment: Moment) => {
    audio.haptic(60);
    setError(null);
    if (moment.id.startsWith("temp-")) {
      setError("Fotka čeká na nahrání. Smazat ji bude možné po připojení.");
      return;
    }
    const previous = queryClient.getQueryData<Moment[]>(["moments"]);
    queryClient.setQueryData<Moment[]>(["moments"], (old = []) => old.filter((item) => item.id !== moment.id));
    try {
      await saveOrQueue({ table: "moments", action: "delete", match: { id: moment.id }, removeStorage: moment.storage_path });
      setOpen(null);
      onChanged();
    } catch {
      queryClient.setQueryData(["moments"], previous);
      setError("Fotku se nepodařilo smazat.");
    }
  };

  const saveCaption = async (moment: Moment, caption: string) => {
    setError(null);
    await updateMoment(moment, { caption }, "Popisek se nepodařilo uložit.");
  };

  const saveDetails = async (moment: Moment, caption: string, location: string) => {
    setError(null);
    await updateMoment(moment, { caption, location }, "Popisek a místo se nepodařilo uložit.");
  };

  return (
    <section className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <button
          type="button"
          onClick={() => cameraInput.current?.click()}
          className="flex items-center justify-center gap-2 rounded-xl bg-primary py-4 text-sm font-semibold text-primary-foreground active:scale-95"
        >
          <Camera className="h-4 w-4" /> Vyfotit
        </button>
        <button
          type="button"
          onClick={() => galleryInput.current?.click()}
          className="card-soft flex items-center justify-center gap-2 rounded-xl py-4 text-sm active:scale-95"
        >
          <ImagePlus className="h-4 w-4 text-gold" /> Ze zařízení
        </button>
      </div>

      <input
        ref={cameraInput}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={(e) => upload(e.target.files)}
      />
      <input
        ref={galleryInput}
        type="file"
        accept="image/*"
        multiple
        hidden
        onChange={(e) => upload(e.target.files)}
      />

      {uploading > 0 && (
        <p className="flex items-center justify-center gap-2 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" /> nahrávám {uploading}{" "}
          {uploading === 1 ? "fotku" : "fotky"}…
        </p>
      )}
      {error && <p className="text-center text-xs text-destructive">{error}</p>}

      <PhotoAlbums me={me} albums={albums} moments={moments} selected={album} onSelect={selectAlbum} />
      {albumsQuery.isError && <div role="alert" className="text-sm text-destructive">Alba se nepodařilo načíst. <button type="button" className="underline" onClick={() => void albumsQuery.refetch()}>Zkusit znovu</button></div>}

      <div className="flex items-center justify-between px-1">
        <p className="text-xs text-muted-foreground">
          {moments.length} {moments.length === 1 ? "moment" : "momentů"}
        </p>
        <button
          type="button"
          onClick={() => setOnlyFavorites((v) => !v)}
          className={`flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${
            onlyFavorites
              ? "border-primary/60 bg-primary/15 text-primary"
              : "border-border text-muted-foreground"
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${onlyFavorites ? "fill-primary" : ""}`} /> oblíbené
        </button>
      </div>

      {visible.length === 0 ? (
        <div className="card-soft rounded-2xl p-8 text-center">
          <ImagePlus className="mx-auto h-8 w-8 text-muted-foreground" />
          <p className="mt-3 font-serif text-lg">{album || onlyFavorites ? "Tady zatím žádné fotky nejsou" : "Zatím žádné fotky"}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {album || onlyFavorites ? "Fotky najdeš ve Všech momentech. Do alba je zařadíš po otevření fotky." : "Přidejte první společný moment — druhý telefon ho uvidí hned."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          {visible.map((moment) => (
            <motion.button
              key={moment.id}
              type="button"
              layout
              aria-label={`${moment.caption || "Náš moment"} ${partners[moment.author].name} · ${formatRelative(moment.created_at)}`}
              onClick={() => setOpen(moment)}
               className="relative aspect-square overflow-hidden rounded-xl border border-border bg-secondary/50"
            >
              {urls?.[moment.storage_path] ? (
                <img
                  src={urls[moment.storage_path]}
                  alt={moment.caption ?? "Náš moment"}
                  loading="lazy"
                  className="h-full w-full object-cover"
                />
              ) : (
                <span className="flex h-full items-center justify-center">
                  {photoQuery.isFetching ? <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" /> : <span className="px-4 text-xs text-muted-foreground">Otevřít fotku a zkusit načtení znovu</span>}
                </span>
              )}
              {moment.favorite && (
                <Heart className="absolute right-2 top-2 h-4 w-4 fill-primary text-primary drop-shadow" />
              )}
              <span className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-background/90 to-transparent px-2 py-1.5 text-left text-[10px] text-muted-foreground">
                {partners[moment.author].name} · {formatRelative(moment.created_at)}
              </span>
            </motion.button>
          ))}
        </div>
      )}

      <AnimatePresence>
        {activeMoment && (
          <Fullscreen
            moment={activeMoment}
            url={urls?.[activeMoment.storage_path]}
            author={partners[activeMoment.author].name}
            onClose={() => setOpen(null)}
            onToggleFavorite={() => toggleFavorite(activeMoment)}
            canDelete={activeMoment.author === me}
            albums={albums}
            photoBusy={photoQuery.isFetching}
            onRetryPhoto={() => void photoQuery.refetch()}
            onSetAlbum={(albumId) => updateMoment(activeMoment, { album_id: albumId }, "Zařazení do alba se nepodařilo uložit.")}
            onDelete={() => remove(activeMoment)}
             onSaveCaption={(caption) => saveCaption(activeMoment, caption)}
             onSaveDetails={(caption, location) => saveDetails(activeMoment, caption, location)}
          />
        )}
      </AnimatePresence>
    </section>
  );
}

function PhotoAlbums({ me, albums, moments, selected, onSelect }: {
  me: PartnerId;
  albums: Album[];
  moments: Moment[];
  selected: string;
  onSelect: (id: string) => void;
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const { insert, update } = useTableWrite("albums");
  const current = albums.find(a => a.id === selected);
  const saving = insert.isPending || update.isPending;
  return <div className="card-soft space-y-3 rounded-2xl p-4">
    <div className="flex items-center justify-between gap-2">
      <h2 className="text-sm font-semibold">Naše alba</h2>
      <Button type="button" size="sm" variant="ghost" onClick={() => { setEditing("new"); setName(""); setMessage(null); }}><FolderPlus className="size-4" />Nové album</Button>
    </div>
    <div className="flex items-center gap-2">
      <label className="min-w-0 flex-1 text-xs text-muted-foreground">Zobrazit album
        <select value={selected} onChange={e => onSelect(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-base text-foreground">
          <option value="">Všechny momenty ({moments.length})</option>
          <option value="unfiled">Bez alba ({photosInAlbum(moments, "unfiled").length})</option>
          {albums.map(a => <option key={a.id} value={a.id}>{a.title} ({photosInAlbum(moments, a.id).length})</option>)}
          {selected && selected !== "unfiled" && !current && <option value={selected}>Album není dostupné</option>}
        </select>
      </label>
      {current && <Button type="button" size="icon" variant="ghost" aria-label="Přejmenovat album" onClick={() => { setEditing(current.id); setName(current.title); setMessage(null); }}><Pencil className="size-4" /></Button>}
    </div>
    {editing && <form className="space-y-2" onSubmit={async e => {
      e.preventDefault();
      setMessage(null);
      try {
        const title = albumTitle(name);
        const id = editing === "new" ? crypto.randomUUID() : editing;
        const result = editing === "new" ? await insert.mutateAsync({ id, title, author: me }) : await update.mutateAsync({ id, patch: { title } });
        setEditing(null);
        onSelect(id);
        setMessage(result.queued ? "Album je uložené v telefonu a odešle se po připojení." : "Album je uložené pro vás oba.");
        audio.haptic(25);
      } catch (error) {
        setMessage(typeof error === "object" && error && "code" in error && error.code === "23505" ? "Album s tímto názvem už existuje." : error instanceof Error ? error.message : "Album se nepodařilo uložit.");
      }
    }}>
      <label className="text-xs text-muted-foreground">Název alba<input autoFocus value={name} maxLength={60} onChange={e => setName(e.target.value)} className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-base text-foreground" /></label>
      <div className="flex gap-2"><Button type="submit" disabled={saving}>{saving ? "Ukládám…" : "Uložit album"}</Button><Button type="button" variant="ghost" disabled={saving} onClick={() => setEditing(null)}>Zrušit</Button></div>
    </form>}
    {message && <p role="status" className="text-xs text-muted-foreground">{message}</p>}
  </div>;
}

function Fullscreen({
  moment,
  url,
  author,
  onClose,
  onToggleFavorite,
  canDelete,
  albums,
  photoBusy,
  onRetryPhoto,
  onSetAlbum,
  onDelete,
  onSaveCaption,
  onSaveDetails,
}: {
  moment: Moment;
  url?: string | undefined;
  author: string;
  onClose: () => void;
  onToggleFavorite: () => void;
  canDelete: boolean;
  albums: Album[];
  photoBusy: boolean;
  onRetryPhoto: () => void;
  onSetAlbum: (id: string | null) => Promise<void>;
  onDelete: () => void;
  onSaveCaption: (caption: string) => void;
  onSaveDetails: (caption: string, location: string) => void;
}) {
  const [caption, setCaption] = useState(moment.caption ?? "");
  const [location, setLocation] = useState(moment.location ?? "");
  const [confirm, setConfirm] = useState(false);
  const [aiBusy, setAiBusy] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [albumBusy, setAlbumBusy] = useState(false);
  const askDetails = useServerFn(photoDetails);

  const suggestCaption = async () => {
    if (!url) return;
    setAiBusy(true);
    setAiError(null);
    audio.haptic(20);
    try {
      const small = await urlToSmallDataUrl(url);
      const result = await askDetails({ data: { imageUrl: small } });
      setCaption(result.caption);
      setLocation(result.location === "Neznámé místo" ? "" : result.location);
      onSaveDetails(
        result.caption,
        result.location === "Neznámé místo" ? "" : result.location,
      );
    } catch (e) {
      setAiError(e instanceof Error ? e.message : "Popisek se nepodařilo vymyslet.");
    } finally {
      setAiBusy(false);
    }
  };

  return (
    <motion.div
      role="dialog"
      aria-label="Detail fotky"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-50 flex min-h-0 flex-col overflow-y-auto bg-background/97 backdrop-blur-xl"
    >
      <div className="flex shrink-0 items-center justify-between px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))]">
        <p className="text-xs text-muted-foreground">
          {author} · {new Date(moment.created_at).toLocaleString("cs-CZ")}
        </p>
        <button type="button" onClick={onClose} aria-label="Zavřít" className="flex h-11 w-11 items-center justify-center rounded-xl">
          <X className="h-5 w-5" />
        </button>
      </div>

      <motion.div
        drag="y"
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={0.4}
        onDragEnd={(_, info) => {
          if (Math.abs(info.offset.y) > 120) onClose();
        }}
        className="flex min-h-48 flex-1 items-center justify-center px-3"
      >
        {url ? (
          <img
            src={url}
            alt={moment.caption ?? "Náš moment"}
            className="max-h-full max-w-full rounded-xl object-contain"
          />
        ) : <PhotoLoadState busy={photoBusy} onRetry={onRetryPhoto} />}
      </motion.div>

      <div className="safe-bottom shrink-0 space-y-3 p-4">
        <label className="block text-xs text-muted-foreground">Zařazení fotky do alba
          <select value={moment.album_id ?? ""} disabled={albumBusy || moment.id.startsWith("temp-")} onChange={async e => {
            setAlbumBusy(true);
            try { await onSetAlbum(e.target.value || null); } finally { setAlbumBusy(false); }
          }} className="mt-1 min-h-11 w-full rounded-xl border border-input bg-background px-3 text-base text-foreground">
            <option value="">Bez alba</option>
            {albums.map(a => <option key={a.id} value={a.id}>{a.title}</option>)}
          </select>
        </label>
        <div className="flex gap-2">
          <input
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            onBlur={() => caption !== (moment.caption ?? "") && onSaveCaption(caption)}
            placeholder="Přidat popisek…"
            className="glass flex-1 rounded-xl px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-ring"
          />
          <button
            type="button"
            onClick={suggestCaption}
            disabled={aiBusy || !url}
            aria-label="Navrhnout popisek a místo"
            title="Navrhnout popisek a místo podle fotky"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground active:scale-95 disabled:opacity-60"
          >
            {aiBusy ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Wand2 className="h-4 w-4" />
            )}
          </button>
        </div>
        <div className="flex items-center gap-2 rounded-xl border border-input bg-secondary/35 px-4 py-3">
          <MapPin className="h-4 w-4 shrink-0 text-gold" />
          <input
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            onBlur={() => location !== (moment.location ?? "") && onSaveDetails(caption, location)}
            placeholder="Přidat místo…"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
          />
        </div>
        {aiError && <p className="text-xs text-destructive">{aiError}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            onClick={onToggleFavorite}
            className="card-soft flex flex-1 items-center justify-center gap-2 rounded-2xl py-3 text-sm active:scale-95"
          >
            <Heart className={`h-4 w-4 ${moment.favorite ? "fill-primary text-primary" : ""}`} />
            {moment.favorite ? "Oblíbená" : "Do oblíbených"}
          </button>
          {canDelete && <button
            type="button"
            onClick={() => (confirm ? onDelete() : setConfirm(true))}
            className="flex items-center justify-center gap-2 rounded-2xl border border-destructive/50 px-4 py-3 text-sm text-destructive active:scale-95"
          >
            <Trash2 className="h-4 w-4" />
            {confirm ? "Opravdu smazat?" : "Smazat"}
          </button>}
        </div>
      </div>
    </motion.div>
  );
}
