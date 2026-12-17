import { useState } from "react";
import { Check, Crown, Feather, Loader2, Plus, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { PartnerId, PartnerInfo } from "@/lib/couple";
import { usePartnerTasks, useTableWrite, type PartnerTask } from "@/lib/together";
import { TASK_NOTE_MAX, TASK_TITLE_MAX, cleanTask, taskActions, taskPatch, taskStatusLabel, type TaskAction, type TaskUnlock } from "@/lib/task-rules";
import { audio } from "@/lib/sound";

const FIELD = "w-full rounded-xl border border-input bg-background/35 px-4 text-base outline-none focus:ring-2 focus:ring-ring";

/** Hidden corner unlocked by the Dominant (assign) and Submissive (receive) colour schemes. */
export function PartnerTasks({ me, partners, mode }: { me: PartnerId; partners: Record<PartnerId, PartnerInfo>; mode: TaskUnlock }) {
  const query = usePartnerTasks();
  const { insert, update, remove } = useTableWrite("partner_tasks");
  const [title, setTitle] = useState("");
  const [note, setNote] = useState("");
  const [due, setDue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const other: PartnerId = me === "frantisek" ? "michaela" : "frantisek";
  const tasks = (query.data ?? []).filter((task) => (mode === "assign" ? task.author === me : task.author !== me));
  const cleaned = cleanTask(title, note);

  const add = () => {
    if (!cleaned || insert.isPending) return;
    setError(null);
    insert.mutate(
      { ...cleaned, due_date: due || null, author: me, notice: { me, title: `🗝️ ${partners[me].name} ti zadal/a úkol`, body: cleaned.title, tag: "task" } },
      {
        onSuccess: (result) => { audio.haptic("success"); if (result.queued) setError("Úkol je uložený v telefonu a odešle se po připojení."); setTitle(""); setNote(""); setDue(""); },
        onError: () => setError("Úkol se nepodařilo uložit. Zadávat jde jen z vlastního přihlášení."),
      },
    );
  };

  const act = (task: PartnerTask, action: TaskAction) => {
    const patch = taskPatch(task, me, action);
    if (!patch) return;
    if (action === "decline" && task.status === "accepted" && !window.confirm("Opravdu chceš přijatý úkol odmítnout?")) return;
    setError(null);
    audio.haptic(action === "complete" ? "success" : "selection");
    const noticeTitle = action === "accept" ? `✅ ${partners[me].name} přijal/a úkol` : action === "decline" ? `${partners[me].name} úkol odmítl/a` : `🎉 ${partners[me].name} splnil/a úkol`;
    update.mutate(
      { id: task.id, patch, notice: { me, title: noticeTitle, body: task.title, tag: "task" } },
      { onError: () => setError("Odpověď se nepodařilo uložit. Odpovídat jde jen z vlastního přihlášení.") },
    );
  };

  const Icon = mode === "assign" ? Crown : Feather;
  return (
    <section className="space-y-3 pt-4" aria-labelledby="tasks-title">
      <div>
        <p className="editorial-label flex items-center gap-1.5"><Icon className="h-3.5 w-3.5 text-primary" aria-hidden />Odemčeno schématem {mode === "assign" ? "Dominant" : "Submissive"}</p>
        <h2 id="tasks-title" className="mt-1 font-serif text-2xl">{mode === "assign" ? `Úkoly pro ${partners[other].name}` : `Úkoly od ${partners[other].name}`}</h2>
        <p className="mt-1 text-xs text-muted-foreground">
          {mode === "assign" ? `${partners[other].name} může každý úkol přijmout, nebo odmítnout.` : "Každý úkol můžeš přijmout, nebo odmítnout – i dodatečně."}
        </p>
      </div>

      {mode === "assign" && (
        <div className="card-soft space-y-3 rounded-2xl p-4">
          <label htmlFor="task-title" className="text-xs font-medium text-muted-foreground">Nový úkol</label>
          <input id="task-title" value={title} maxLength={TASK_TITLE_MAX} onChange={(e) => setTitle(e.target.value)} placeholder="Třeba naplánuj nám sobotní výlet" className={`h-12 ${FIELD}`} />
          <label htmlFor="task-note" className="sr-only">Podrobnosti k úkolu (nepovinné)</label>
          <textarea id="task-note" value={note} maxLength={TASK_NOTE_MAX} rows={2} onChange={(e) => setNote(e.target.value)} placeholder="Podrobnosti (nepovinné)" className={`py-3 ${FIELD}`} />
          <label className="block text-xs text-muted-foreground">Do kdy (nepovinné)
            <input type="date" value={due} onChange={(e) => setDue(e.target.value)} className={`mt-1 h-12 px-3 text-foreground ${FIELD}`} />
          </label>
          <Button type="button" onClick={add} disabled={insert.isPending || !cleaned} className="h-12 w-full rounded-xl">
            {insert.isPending ? <Loader2 className="animate-spin" /> : <Plus />} Zadat úkol
          </Button>
        </div>
      )}
      {error && <p role="alert" className="text-xs text-destructive">{error}</p>}
      {query.isError && <p className="text-xs text-destructive">Úkoly se nepodařilo načíst.</p>}

      {tasks.length === 0 && !query.isLoading ? (
        <p className="card-soft rounded-2xl p-5 text-center text-xs text-muted-foreground">
          <Icon className="mx-auto mb-2 h-6 w-6 text-primary" aria-hidden />
          {mode === "assign" ? "Zatím jsi nezadal/a žádný úkol." : "Zatím tu není žádný úkol."}
        </p>
      ) : (
        <div className="space-y-2">
          {tasks.map((task) => {
            const actions = taskActions(task, me);
            const closed = task.status === "done" || task.status === "declined";
            return (
              <article key={task.id} className={`glass rounded-2xl p-3 ${closed ? "opacity-70" : ""}`}>
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <div className="min-w-0">
                    <p className={`break-words text-sm font-medium ${task.status === "declined" ? "line-through" : ""}`}>{task.title}</p>
                    {task.note && <p className="mt-1 break-words text-xs text-muted-foreground">{task.note}</p>}
                    <p className="mt-1 text-[11px] text-muted-foreground">
                      <span className="font-medium text-foreground">{taskStatusLabel(task.status)}</span>
                      {task.due_date ? ` · do ${new Date(task.due_date).toLocaleDateString("cs-CZ")}` : ""}
                    </p>
                  </div>
                  {task.author === me && (
                    <Button variant="ghost" size="icon" aria-label="Smazat úkol" className="h-11 w-11 shrink-0 text-muted-foreground" disabled={remove.isPending}
                      onClick={() => { if (window.confirm("Opravdu smazat tento úkol?")) remove.mutate(task.id, { onError: () => setError("Úkol se nepodařilo smazat.") }); }}>
                      <Trash2 />
                    </Button>
                  )}
                </div>
                {actions.length > 0 && !task.id.startsWith("temp-") && (
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    {actions.includes("accept") && <Button className="h-11" disabled={update.isPending} onClick={() => act(task, "accept")}><Check />Přijmout</Button>}
                    {actions.includes("complete") && <Button className="h-11" disabled={update.isPending} onClick={() => act(task, "complete")}><Check />Splněno</Button>}
                    <Button variant="outline" className="h-11" disabled={update.isPending} onClick={() => act(task, "decline")}><X />Odmítnout</Button>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
