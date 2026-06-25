"use client";

import {
  useActionState,
  useEffect,
  useRef,
  useState,
  useTransition,
  type CSSProperties,
} from "react";
import { EntryMood } from "@prisma/client";
import { Check, Droplet, Highlighter, Loader2, Save, Sparkles } from "lucide-react";
import {
  createEntryAction,
  saveDraftAction,
  type JournalActionState,
} from "@/lib/actions/journal-actions";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

const initialState: JournalActionState = {};

const penColors = [
  { name: "Black", value: "#201b16" },
  { name: "Blue", value: "#1f4f8f" },
  { name: "Sepia", value: "#70482a" },
  { name: "Dark green", value: "#244b3a" },
  { name: "Graphite", value: "#4c4a45" },
] as const;

const markerColors = [
  { name: "Linen", value: "rgba(236, 206, 117, 0.32)" },
  { name: "Sage", value: "rgba(142, 175, 140, 0.28)" },
  { name: "Sky", value: "rgba(126, 167, 210, 0.24)" },
  { name: "Clay", value: "rgba(202, 143, 101, 0.24)" },
] as const;

export function JournalEditor() {
  const [state, action, pending] = useActionState(
    createEntryAction,
    initialState,
  );
  const [draftId, setDraftId] = useState("");
  const [penColor, setPenColor] = useState<(typeof penColors)[number]>(
    penColors[0],
  );
  const [markerColor, setMarkerColor] = useState<(typeof markerColors)[number]>(
    markerColors[0],
  );
  const [saveState, setSaveState] = useState<
    "idle" | "dirty" | "saving" | "saved" | "error"
  >("idle");
  const [savedAt, setSavedAt] = useState<string | null>(null);
  const [isAutosaving, startAutosave] = useTransition();
  const formRef = useRef<HTMLFormElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const contentInputRef = useRef<HTMLInputElement>(null);
  const autosaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (state.ok) {
      formRef.current?.reset();
      if (editorRef.current) editorRef.current.innerHTML = "";
      if (contentInputRef.current) contentInputRef.current.value = "";
      queueMicrotask(() => {
        setDraftId("");
        setSaveState("saved");
        setSavedAt(new Date().toLocaleTimeString([], { timeStyle: "short" }));
      });
    }
  }, [state.ok]);

  useEffect(() => {
    return () => {
      if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    };
  }, []);

  function getEditorContent() {
    const html = editorRef.current?.innerHTML.trim() ?? "";
    return html && html !== "<br>" ? html : "";
  }

  function syncEditorContent() {
    if (contentInputRef.current) {
      contentInputRef.current.value = getEditorContent();
    }
  }

  function scheduleAutosave() {
    syncEditorContent();
    setSaveState("dirty");
    if (autosaveTimer.current) clearTimeout(autosaveTimer.current);
    autosaveTimer.current = setTimeout(() => {
      const form = formRef.current;
      if (!form) return;

      const formData = new FormData(form);
      formData.set("draftId", draftId);

      setSaveState("saving");
      startAutosave(async () => {
        const result = await saveDraftAction(formData);
        if (result.ok && result.draftId && result.savedAt) {
          setDraftId(result.draftId);
          setSaveState("saved");
          setSavedAt(
            new Date(result.savedAt).toLocaleTimeString([], {
              timeStyle: "short",
            }),
          );
        } else {
          setSaveState(result.error === "Nothing to save yet." ? "idle" : "error");
        }
      });
    }, 1100);
  }

  function focusEditor() {
    editorRef.current?.focus();
  }

  function selectionIsInsideEditor(selection: Selection) {
    const editor = editorRef.current;
    if (!editor || selection.rangeCount === 0) return false;

    const range = selection.getRangeAt(0);
    return (
      editor.contains(range.commonAncestorContainer) ||
      editor === range.commonAncestorContainer
    );
  }

  function insertStyledText(text: string) {
    const selection = window.getSelection();
    if (!selection || !selectionIsInsideEditor(selection)) return;

    const range = selection.getRangeAt(0);
    range.deleteContents();

    const span = document.createElement("span");
    span.style.color = penColor.value;
    span.textContent = text;
    range.insertNode(span);

    range.setStartAfter(span);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
    syncEditorContent();
    scheduleAutosave();
  }

  function handleBeforeInput(event: InputEvent) {
    if (event.inputType === "insertText" && event.data) {
      event.preventDefault();
      insertStyledText(event.data);
      return;
    }

    if (
      event.inputType === "insertParagraph" ||
      event.inputType === "insertLineBreak"
    ) {
      event.preventDefault();
      insertStyledText("\n");
    }
  }

  function handlePaste(event: React.ClipboardEvent<HTMLDivElement>) {
    event.preventDefault();
    insertStyledText(event.clipboardData.getData("text/plain"));
  }

  function applyInlineStyle(command: "foreColor" | "hiliteColor", value: string) {
    focusEditor();
    document.execCommand("styleWithCSS", false, "true");
    document.execCommand(command, false, value);
    syncEditorContent();
    scheduleAutosave();
  }

  function updatePenColor(color: (typeof penColors)[number]) {
    setPenColor(color);
    applyInlineStyle("foreColor", color.value);
  }

  function updateMarkerColor(color: (typeof markerColors)[number]) {
    setMarkerColor(color);
    applyInlineStyle("hiliteColor", color.value);
  }

  const saveLabel =
    saveState === "saving" || isAutosaving
      ? "Ink drying..."
      : saveState === "saved"
        ? savedAt
          ? `Saved ${savedAt}`
          : "Saved"
        : saveState === "error"
          ? "Autosave paused"
          : "Ready";

  return (
    <form
      ref={formRef}
      id="journal-form"
      action={action}
      onChange={scheduleAutosave}
      onSubmit={syncEditorContent}
      className="space-y-5"
      style={
        {
          "--ink-color": penColor.value,
          "--marker-color": markerColor.value,
        } as CSSProperties
      }
    >
      <input type="hidden" name="draftId" value={draftId} />
      <input ref={contentInputRef} type="hidden" name="content" />
      <div className="rounded-lg border bg-card/75 p-3 shadow-sm">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Droplet className="h-4 w-4" aria-hidden="true" />
            <span>Pen</span>
            <div className="flex gap-1" role="group" aria-label="Pen color">
              {penColors.map((color) => (
                <SwatchButton
                  key={color.name}
                  label={color.name}
                  value={color.value}
                  active={penColor.name === color.name}
                  onClick={() => updatePenColor(color)}
                />
              ))}
            </div>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Highlighter className="h-4 w-4" aria-hidden="true" />
            <span>Marker</span>
            <div className="flex gap-1" role="group" aria-label="Marker color">
              {markerColors.map((color) => (
                <SwatchButton
                  key={color.name}
                  label={color.name}
                  value={color.value}
                  active={markerColor.name === color.name}
                  onClick={() => updateMarkerColor(color)}
                />
              ))}
            </div>
          </div>
          <p
            className="flex min-h-9 items-center gap-2 rounded-md border bg-background/70 px-3 text-sm text-muted-foreground"
            aria-live="polite"
          >
            {saveState === "saving" || isAutosaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : saveState === "saved" ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Save className="h-4 w-4" aria-hidden="true" />
            )}
            {saveLabel}
          </p>
        </div>
      </div>

      <section className="paper-surface overflow-hidden rounded-lg border">
        <div className="grid gap-4 border-b bg-[oklch(0.99_0.006_88_/_78%)] p-4 pl-16 md:grid-cols-[1fr_180px]">
          <div className="space-y-2">
            <Label htmlFor="title">Title</Label>
            <Input
              id="title"
              name="title"
              className="border-transparent bg-transparent px-0 text-xl font-semibold shadow-none focus-visible:ring-0 md:text-2xl"
              placeholder="What should this day be called?"
            />
            <FieldError errors={state.fieldErrors?.title} />
          </div>
          <div className="space-y-2">
            <Label htmlFor="entryDate">Date</Label>
            <Input
              id="entryDate"
              name="entryDate"
              type="date"
              className="bg-background/70"
              defaultValue={new Date().toISOString().slice(0, 10)}
            />
            <FieldError errors={state.fieldErrors?.entryDate} />
          </div>
        </div>

        <div className="pl-12 md:pl-16">
          <Label htmlFor="content" className="sr-only">
            Entry
          </Label>
          <div
            ref={editorRef}
            id="content"
            role="textbox"
            aria-multiline="true"
            aria-label="Entry"
            contentEditable
            suppressContentEditableWarning
            data-placeholder="Begin with one honest sentence."
            className="paper-textarea min-h-[430px] overflow-auto px-4 py-5 text-base text-[var(--ink-color)] outline-none md:px-8"
            onBeforeInput={(event) => handleBeforeInput(event.nativeEvent)}
            onInput={scheduleAutosave}
            onPaste={handlePaste}
            onFocus={() => {
              document.execCommand("styleWithCSS", false, "true");
              document.execCommand("foreColor", false, penColor.value);
            }}
            style={{ caretColor: penColor.value }}
          />
          <FieldError errors={state.fieldErrors?.content} />
        </div>
        <div
          className="ink-caret-line mx-16 mb-5 h-px text-[var(--ink-color)] motion-safe:animate-pulse"
          aria-hidden="true"
        />
      </section>

      <div className="grid gap-4 md:grid-cols-[220px_1fr]">
        <div className="space-y-2">
          <Label>Mood</Label>
          <Select name="mood" defaultValue={EntryMood.CALM}>
            <SelectTrigger className="bg-card/80">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {Object.values(EntryMood).map((mood) => (
                <SelectItem key={mood} value={mood}>
                  {mood.toLowerCase()}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-2">
          <Label htmlFor="tags">Mood tags</Label>
          <Input
            id="tags"
            name="tags"
            className="bg-card/80"
            placeholder="work, family, health"
          />
        </div>
      </div>
      <div
        className="rounded-md border px-3 py-2 text-sm"
        style={{ backgroundColor: markerColor.value }}
      >
        Select words in the entry and choose a marker color to highlight them.
      </div>
      {state.ok ? (
        <p className="rounded-md border border-emerald-700/25 bg-emerald-700/10 px-3 py-2 text-sm text-emerald-900">
          Entry saved and queued for summary.
        </p>
      ) : null}
      {state.error ? (
        <p className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {state.error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="min-h-11">
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : (
          <Sparkles className="h-4 w-4" />
        )}
        Save entry
      </Button>
    </form>
  );
}

function SwatchButton({
  label,
  value,
  active,
  onClick,
}: {
  label: string;
  value: string;
  active: boolean;
  onClick: () => void;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button
          type="button"
          aria-label={label}
          aria-pressed={active}
          onMouseDown={(event) => event.preventDefault()}
          onClick={onClick}
          className={cn(
            "h-9 w-9 rounded-full border shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
            active ? "scale-105 border-foreground" : "border-border",
          )}
          style={{ backgroundColor: value }}
        />
      </TooltipTrigger>
      <TooltipContent>{label}</TooltipContent>
    </Tooltip>
  );
}

function FieldError({ errors }: { errors?: string[] }) {
  if (!errors?.length) return null;
  return <p className="text-sm text-destructive">{errors[0]}</p>;
}
