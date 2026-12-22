"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp } from "lucide-react";
import { Button } from "@/components/ui/Atoms/Button";
import {
  containerClientHeight,
  containerScrollHeight,
  containerScrollTop,
  findScrollContainer,
  isWindowContainer,
  type ScrollContainer,
} from "./sectionScroll";

const SHOW_AFTER_PX = 320;
const MIN_EXTRA_PX = 640;

function pageIsLong(container: ScrollContainer): boolean {
  return containerScrollHeight(container) > containerClientHeight(container) + MIN_EXTRA_PX;
}

/**
 * Returns to the top of a long profile. Hidden until the page is long and
 * the reader has scrolled. Focus moves to the profile panel so the control
 * can leave the tab order.
 */
export function BackToTop({ label }: { label: string }) {
  const anchorRef = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const container = findScrollContainer(anchorRef.current);
    const update = () => {
      setVisible(containerScrollTop(container) > SHOW_AFTER_PX && pageIsLong(container));
    };
    update();
    const observed = isWindowContainer(container) ? document.documentElement : container;
    const resize = new ResizeObserver(update);
    resize.observe(observed);
    container.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      resize.disconnect();
      container.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, []);

  const goToTop = () => {
    const anchor = anchorRef.current;
    const container = findScrollContainer(anchor);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const panel = anchor?.closest(".character-profile-panel, .world-profile-panel");
    if (panel instanceof HTMLElement) panel.focus({ preventScroll: true });
    container.scrollTo({ top: 0, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <span ref={anchorRef} hidden />
      {visible ? (
        <div className="rw-back-to-top">
          <Button type="button" variant="secondary" size="sm" icon={<ArrowUp strokeWidth={1.75} />} onClick={goToTop}>
            {label}
          </Button>
        </div>
      ) : null}
    </>
  );
}
