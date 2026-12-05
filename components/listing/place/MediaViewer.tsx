"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Image from "next/image";
import * as Dialog from "@radix-ui/react-dialog";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import type { PlacePhoto } from "@/lib/listings/place-page";

const ROUND =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-muted text-foreground outline-none transition-colors duration-fast hover:bg-border focus-visible:ring-2 focus-visible:ring-primary disabled:opacity-40";

/**
 * Photos or menu pages one at a time on a white full-screen layer: arrows,
 * the keyboard's arrow keys and a sideways swipe move between them.
 */
export function MediaViewer({
  title,
  items,
  index,
  onClose,
}: {
  title: string;
  items: PlacePhoto[];
  /** The item to open on; null keeps the viewer closed. */
  index: number | null;
  onClose: () => void;
}) {
  const [current, setCurrent] = useState(index ?? 0);
  const touch = useRef<number | null>(null);

  useEffect(() => {
    if (index !== null) setCurrent(index);
  }, [index]);

  const go = useCallback(
    (step: number) => setCurrent((i) => Math.min(items.length - 1, Math.max(0, i + step))),
    [items.length],
  );

  const item = items[current];
  return (
    <Dialog.Root open={index !== null} onOpenChange={(open) => !open && onClose()}>
      <Dialog.Portal>
        <Dialog.Content
          className="fixed inset-0 z-50 flex flex-col bg-background text-foreground outline-none duration-base data-[state=open]:animate-in data-[state=open]:fade-in-0"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") go(1);
            if (e.key === "ArrowLeft") go(-1);
          }}
        >
          <div className="flex h-16 shrink-0 items-center gap-3 px-4 lg:px-6">
            <Dialog.Title className="min-w-0 truncate text-[15px] font-bold leading-5">{title}</Dialog.Title>
            <Dialog.Description className="shrink-0 text-small font-semibold text-muted-foreground">
              {current + 1} / {items.length}
            </Dialog.Description>
            <Dialog.Close aria-label="Close" className={`${ROUND} ml-auto`}>
              <X className="h-[18px] w-[18px]" aria-hidden="true" />
            </Dialog.Close>
          </div>
          <div
            className="relative min-h-0 flex-1"
            onTouchStart={(e) => (touch.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touch.current === null) return;
              const dx = e.changedTouches[0].clientX - touch.current;
              touch.current = null;
              if (Math.abs(dx) > 50) go(dx < 0 ? 1 : -1);
            }}
          >
            {item && (
              <Image
                key={item.url}
                src={item.url}
                alt={item.alt}
                fill
                sizes="100vw"
                className="object-contain"
                priority
              />
            )}
          </div>
          <div className="flex h-20 shrink-0 items-center justify-center gap-4">
            <button type="button" aria-label="Previous" onClick={() => go(-1)} disabled={current === 0} className={ROUND}>
              <ChevronLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              aria-label="Next"
              onClick={() => go(1)}
              disabled={current >= items.length - 1}
              className={ROUND}
            >
              <ChevronRight className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
