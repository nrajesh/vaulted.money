import { useEffect, useLayoutEffect, useRef } from "react";
import type React from "react";
import { lightHaptic } from "@/utils/haptics";

/*
 * Dragging a card by its handle to another place in its own group.
 *
 * The card lifts and follows the finger while the others slide aside, so the
 * gap always shows where it would land. All of it is done with styles on the
 * elements themselves: redrawing the list on every movement would not keep up
 * with a finger on a long list. The cards then stay where they were dropped
 * until the saved order arrives, so nothing jumps back in between.
 */

const CARD = "[data-reorder-id]";
/** Holding a card this close to the edge of the page scrolls it. */
const SCROLL_EDGE = 72;
const SCROLL_STEP = 10;
/** Puts the cards back when no new order arrives (the save failed). */
const GIVE_UP_MS = 2000;

interface Drag {
  pointerId: number;
  card: HTMLElement;
  cards: HTMLElement[];
  /** Where each card sits when nothing is dragged, from the page's top. */
  slots: { x: number; y: number; width: number; height: number }[];
  from: number;
  to: number;
  start: { x: number; y: number };
  pointer: { x: number; y: number };
  scroller: HTMLElement;
  startScroll: number;
  frame: number;
}

const scrollerOf = (element: HTMLElement) => {
  for (let at = element.parentElement; at; at = at.parentElement) {
    if (
      /auto|scroll/.test(getComputedStyle(at).overflowY) &&
      at.scrollHeight > at.clientHeight
    )
      return at;
  }
  return (document.scrollingElement ?? document.documentElement) as HTMLElement;
};

const move = (element: HTMLElement, x: number, y: number) => {
  element.style.transform = x || y ? `translate(${x}px, ${y}px)` : "";
};

export function useCardReorder(
  onReorder: ((id: string, targetId: string) => void) | undefined,
  /** The ids in the order shown; a change means the new order has arrived. */
  order: string,
) {
  const drag = useRef<Drag | null>(null);
  const reset = useRef<(() => void) | null>(null);

  const restore = (cards: HTMLElement[]) => {
    for (const card of cards) {
      card.style.transform = "";
      card.removeAttribute("data-reorder-state");
    }
  };

  useLayoutEffect(() => reset.current?.(), [order]);
  useEffect(
    () => () => {
      if (drag.current) cancelAnimationFrame(drag.current.frame);
      reset.current?.();
    },
    [],
  );

  const place = (current: Drag) => {
    const { slots, from, start, pointer, scroller, startScroll } = current;
    const scrolled = scroller.scrollTop - startScroll;
    const x = pointer.x - start.x;
    const y = pointer.y - start.y + scrolled;
    move(current.card, x, y);

    // The place whose middle is nearest to the middle of the lifted card.
    const middle = { x: slots[from].x + x, y: slots[from].y + y };
    let nearest = from;
    slots.forEach((slot, index) => {
      const distance = (to: number) =>
        Math.hypot(slots[to].x - middle.x, slots[to].y - middle.y);
      if (slot && distance(index) < distance(nearest)) nearest = index;
    });
    if (nearest === current.to) return;
    current.to = nearest;
    current.cards.forEach((card, index) => {
      if (index === from) return;
      const shifted =
        index > from && index <= nearest
          ? index - 1
          : index < from && index >= nearest
            ? index + 1
            : index;
      move(
        card,
        slots[shifted].x - slots[index].x,
        slots[shifted].y - slots[index].y,
      );
    });
  };

  const scrollAtEdge = () => {
    const current = drag.current;
    if (!current) return;
    const { scroller, pointer } = current;
    const page = scroller === document.scrollingElement;
    const box = scroller.getBoundingClientRect();
    const top = page ? 0 : box.top;
    const bottom = page ? window.innerHeight : box.bottom;
    const step =
      pointer.y < top + SCROLL_EDGE
        ? -SCROLL_STEP
        : pointer.y > bottom - SCROLL_EDGE
          ? SCROLL_STEP
          : 0;
    if (step) {
      scroller.scrollTop += step;
      place(current);
    }
    current.frame = requestAnimationFrame(scrollAtEdge);
  };

  const onPointerDown = (event: React.PointerEvent<HTMLElement>) => {
    if (event.button !== 0 || drag.current) return;
    const card = event.currentTarget.closest<HTMLElement>(CARD);
    if (!card?.parentElement) return;
    // Still settling from the last drop: finish that first.
    reset.current?.();
    event.currentTarget.setPointerCapture?.(event.pointerId);
    const cards = Array.from(card.parentElement.children).filter(
      (child): child is HTMLElement => child.matches(CARD),
    );
    const scroller = scrollerOf(card);
    const from = cards.indexOf(card);
    const start = { x: event.clientX, y: event.clientY };
    drag.current = {
      pointerId: event.pointerId,
      card,
      cards,
      slots: cards.map((each) => each.getBoundingClientRect()),
      from,
      to: from,
      start,
      pointer: start,
      scroller,
      startScroll: scroller.scrollTop,
      frame: requestAnimationFrame(scrollAtEdge),
    };
    for (const each of cards)
      each.dataset.reorderState = each === card ? "lifted" : "aside";
    void lightHaptic();
  };

  const onPointerMove = (event: React.PointerEvent<HTMLElement>) => {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    current.pointer = { x: event.clientX, y: event.clientY };
    place(current);
  };

  const finish = (event: React.PointerEvent<HTMLElement>, drop: boolean) => {
    const current = drag.current;
    if (current?.pointerId !== event.pointerId) return;
    drag.current = null;
    cancelAnimationFrame(current.frame);
    const { card, cards, slots, from } = current;
    const to = drop ? current.to : from;
    if (to === from) {
      restore(cards);
      return;
    }
    // Glide into the gap and wait there for the saved order.
    card.dataset.reorderState = "dropped";
    move(card, slots[to].x - slots[from].x, slots[to].y - slots[from].y);
    const timer = window.setTimeout(() => reset.current?.(), GIVE_UP_MS);
    reset.current = () => {
      window.clearTimeout(timer);
      reset.current = null;
      restore(cards);
    };
    onReorder?.(card.dataset.reorderId!, cards[to].dataset.reorderId!);
  };

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp: (event: React.PointerEvent<HTMLElement>) =>
      finish(event, true),
    onPointerCancel: (event: React.PointerEvent<HTMLElement>) =>
      finish(event, false),
  };
}
