"use client";

import {
  Download,
  Eraser,
  FilePlus2,
  Palette,
  PenLine,
  RotateCcw,
  Trash2,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type Tool = "pen" | "eraser";
type PenColor = (typeof penColors)[number]["value"];

type Point = {
  x: number;
  y: number;
};

type Stroke = {
  id: string;
  color: string;
  size: number;
  tool: Tool;
  points: Point[];
};

type DrawingPage = {
  id: string;
  strokes: Stroke[];
};

const pageWidth = 900;
const pageHeight = 1180;

const penColors = [
  { name: "Black", value: "#201b16" },
  { name: "Blue", value: "#1f4f8f" },
  { name: "Green", value: "#276749" },
  { name: "Red", value: "#b42318" },
  { name: "Purple", value: "#6d3fb8" },
  { name: "Orange", value: "#bf5b16" },
] as const;

const penSizes = [
  { label: "S", value: 3 },
  { label: "M", value: 6 },
  { label: "L", value: 10 },
] as const;

function createPage(): DrawingPage {
  return {
    id: crypto.randomUUID(),
    strokes: [],
  };
}

function createStroke(color: string, size: number, tool: Tool, point: Point): Stroke {
  return {
    id: crypto.randomUUID(),
    color,
    size,
    tool,
    points: [point],
  };
}

function drawPaper(ctx: CanvasRenderingContext2D, width: number, height: number) {
  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "#fffdf7";
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(126, 167, 210, 0.24)";
  ctx.lineWidth = 1;
  for (let y = 84; y < height; y += 34) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(width, y);
    ctx.stroke();
  }

  ctx.strokeStyle = "rgba(171, 80, 66, 0.26)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(80, 0);
  ctx.lineTo(80, height);
  ctx.stroke();
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: Stroke, width: number, height: number) {
  if (stroke.points.length === 0) return;

  ctx.save();
  ctx.globalCompositeOperation =
    stroke.tool === "eraser" ? "destination-out" : "source-over";
  ctx.strokeStyle = stroke.color;
  ctx.lineWidth = stroke.size;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const [firstPoint, ...restPoints] = stroke.points;
  ctx.beginPath();
  ctx.moveTo(firstPoint.x * width, firstPoint.y * height);

  if (restPoints.length === 0) {
    ctx.lineTo(firstPoint.x * width + 0.1, firstPoint.y * height + 0.1);
  } else {
    for (const point of restPoints) {
      ctx.lineTo(point.x * width, point.y * height);
    }
  }

  ctx.stroke();
  ctx.restore();
}

function drawPage(canvas: HTMLCanvasElement, page: DrawingPage) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const ratio = window.devicePixelRatio || 1;
  const rect = canvas.getBoundingClientRect();
  const width = Math.max(1, Math.round(rect.width * ratio));
  const height = Math.max(1, Math.round(rect.height * ratio));

  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }

  drawPaper(ctx, width, height);
  page.strokes.forEach((stroke) => drawStroke(ctx, stroke, width, height));
}

function eventPoint(event: ReactPointerEvent<HTMLCanvasElement>): Point {
  const rect = event.currentTarget.getBoundingClientRect();
  return {
    x: Math.min(1, Math.max(0, (event.clientX - rect.left) / rect.width)),
    y: Math.min(1, Math.max(0, (event.clientY - rect.top) / rect.height)),
  };
}

export function DrawingBoard() {
  const [pages, setPages] = useState<DrawingPage[]>(() => [createPage()]);
  const [activeColor, setActiveColor] = useState<PenColor>(penColors[0].value);
  const [activeSize, setActiveSize] = useState(6);
  const [tool, setTool] = useState<Tool>("pen");
  const canvasRefs = useRef<Record<string, HTMLCanvasElement | null>>({});
  const activeStrokeRef = useRef<{ pageId: string; strokeId: string } | null>(null);

  const redrawPage = useCallback(
    (page: DrawingPage) => {
      const canvas = canvasRefs.current[page.id];
      if (canvas) drawPage(canvas, page);
    },
    [],
  );

  useEffect(() => {
    pages.forEach(redrawPage);
  }, [pages, redrawPage]);

  useEffect(() => {
    const observer = new ResizeObserver(() => {
      pages.forEach(redrawPage);
    });

    Object.values(canvasRefs.current).forEach((canvas) => {
      if (canvas) observer.observe(canvas);
    });

    return () => observer.disconnect();
  }, [pages, redrawPage]);

  function setCanvasRef(pageId: string, canvas: HTMLCanvasElement | null) {
    canvasRefs.current[pageId] = canvas;
    const page = pages.find((item) => item.id === pageId);
    if (canvas && page) requestAnimationFrame(() => drawPage(canvas, page));
  }

  function beginStroke(pageId: string, event: ReactPointerEvent<HTMLCanvasElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);
    const point = eventPoint(event);
    const stroke = createStroke(
      activeColor,
      tool === "eraser" ? activeSize * 3 : activeSize,
      tool,
      point,
    );
    activeStrokeRef.current = { pageId, strokeId: stroke.id };

    setPages((currentPages) =>
      currentPages.map((page) =>
        page.id === pageId
          ? { ...page, strokes: [...page.strokes, stroke] }
          : page,
      ),
    );
  }

  function continueStroke(pageId: string, event: ReactPointerEvent<HTMLCanvasElement>) {
    const activeStroke = activeStrokeRef.current;
    if (!activeStroke || activeStroke.pageId !== pageId) return;

    const point = eventPoint(event);
    setPages((currentPages) =>
      currentPages.map((page) =>
        page.id === pageId
          ? {
              ...page,
              strokes: page.strokes.map((stroke) =>
                stroke.id === activeStroke.strokeId
                  ? { ...stroke, points: [...stroke.points, point] }
                  : stroke,
              ),
            }
          : page,
      ),
    );
  }

  function endStroke() {
    activeStrokeRef.current = null;
  }

  function addPage() {
    setPages((currentPages) => [...currentPages, createPage()]);
  }

  function undoPage(pageId: string) {
    setPages((currentPages) =>
      currentPages.map((page) =>
        page.id === pageId
          ? { ...page, strokes: page.strokes.slice(0, -1) }
          : page,
      ),
    );
  }

  function clearPage(pageId: string) {
    setPages((currentPages) =>
      currentPages.map((page) =>
        page.id === pageId ? { ...page, strokes: [] } : page,
      ),
    );
  }

  function downloadNotes() {
    const exportCanvas = document.createElement("canvas");
    const exportGap = 42;
    exportCanvas.width = pageWidth;
    exportCanvas.height = pages.length * pageHeight + (pages.length - 1) * exportGap;

    const ctx = exportCanvas.getContext("2d");
    if (!ctx) return;

    ctx.fillStyle = "#eee8dc";
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    pages.forEach((page, index) => {
      const offsetY = index * (pageHeight + exportGap);
      ctx.save();
      ctx.translate(0, offsetY);
      drawPaper(ctx, pageWidth, pageHeight);
      page.strokes.forEach((stroke) =>
        drawStroke(ctx, stroke, pageWidth, pageHeight),
      );
      ctx.restore();
    });

    const link = document.createElement("a");
    link.href = exportCanvas.toDataURL("image/png");
    link.download = `diary-drawing-notes-${new Date().toISOString().slice(0, 10)}.png`;
    link.click();
  }

  return (
    <div className="space-y-5">
      <div className="sticky top-0 z-10 rounded-lg border bg-card/95 p-3 shadow-sm backdrop-blur">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Palette className="h-4 w-4" aria-hidden="true" />
              <div className="flex gap-1" role="group" aria-label="Pen color">
                {penColors.map((color) => (
                  <Tooltip key={color.name}>
                    <TooltipTrigger asChild>
                      <button
                        type="button"
                        aria-label={color.name}
                        aria-pressed={activeColor === color.value && tool === "pen"}
                        onClick={() => {
                          setActiveColor(color.value);
                          setTool("pen");
                        }}
                        className={cn(
                          "h-9 w-9 rounded-full border shadow-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                          activeColor === color.value && tool === "pen"
                            ? "scale-105 border-foreground"
                            : "border-border",
                        )}
                        style={{ backgroundColor: color.value }}
                      />
                    </TooltipTrigger>
                    <TooltipContent>{color.name}</TooltipContent>
                  </Tooltip>
                ))}
              </div>
            </div>

            <div
              className="flex overflow-hidden rounded-md border bg-background"
              role="group"
              aria-label="Pen size"
            >
              {penSizes.map((size) => (
                <button
                  key={size.label}
                  type="button"
                  aria-pressed={activeSize === size.value}
                  onClick={() => setActiveSize(size.value)}
                  className={cn(
                    "h-9 min-w-10 px-3 text-sm font-medium transition",
                    activeSize === size.value
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-muted",
                  )}
                >
                  {size.label}
                </button>
              ))}
            </div>

            <Button
              type="button"
              variant={tool === "eraser" ? "default" : "outline"}
              onClick={() => setTool((currentTool) => (currentTool === "eraser" ? "pen" : "eraser"))}
            >
              <Eraser className="h-4 w-4" />
              Eraser
            </Button>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button type="button" variant="outline" onClick={addPage}>
              <FilePlus2 className="h-4 w-4" />
              New page
            </Button>
            <Button type="button" onClick={downloadNotes}>
              <Download className="h-4 w-4" />
              Download
            </Button>
          </div>
        </div>
      </div>

      <div className="space-y-7">
        {pages.map((page, index) => (
          <section
            key={page.id}
            aria-label={`Drawing page ${index + 1}`}
            className="mx-auto max-w-[900px] space-y-3"
          >
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-medium text-muted-foreground">
                Page {index + 1}
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => undoPage(page.id)}
                  disabled={page.strokes.length === 0}
                >
                  <RotateCcw className="h-4 w-4" />
                  Undo
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => clearPage(page.id)}
                  disabled={page.strokes.length === 0}
                >
                  <Trash2 className="h-4 w-4" />
                  Clear
                </Button>
              </div>
            </div>
            <div className="paper-surface overflow-hidden rounded-lg border">
              <canvas
                ref={(canvas) => setCanvasRef(page.id, canvas)}
                className="block aspect-[900/1180] w-full touch-none cursor-crosshair"
                aria-label={`Draw notes on page ${index + 1}`}
                onPointerDown={(event) => beginStroke(page.id, event)}
                onPointerMove={(event) => continueStroke(page.id, event)}
                onPointerUp={endStroke}
                onPointerCancel={endStroke}
                onPointerLeave={endStroke}
              />
            </div>
          </section>
        ))}
      </div>

      <div className="flex justify-center">
        <Button type="button" variant="outline" onClick={addPage}>
          <FilePlus2 className="h-4 w-4" />
          Add another page
        </Button>
      </div>

      <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
        <PenLine className="h-4 w-4" aria-hidden="true" />
        Scroll down to keep adding pages, then download your notes as one image.
      </p>
    </div>
  );
}
