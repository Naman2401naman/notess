import { DrawingBoard } from "@/components/forms/drawing-board";

export default function DrawPage() {
  return (
    <section className="space-y-5">
      <div>
        <p className="text-sm text-muted-foreground">Handwritten notes</p>
        <h1 className="text-2xl font-semibold tracking-tight">Drawing board</h1>
      </div>
      <DrawingBoard />
    </section>
  );
}
