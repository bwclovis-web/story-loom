export type ScrollContainer = HTMLElement | Window;

export type HeadingOffset = {
  id: string;
  top: number;
};

const SCROLL_PARENT_OVERFLOW = new Set(["auto", "scroll", "overlay"]);

export function findScrollContainer(from: HTMLElement | null): ScrollContainer {
  let node = from?.parentElement ?? null;
  while (node) {
    const overflowY = getComputedStyle(node).overflowY;
    if (SCROLL_PARENT_OVERFLOW.has(overflowY)) return node;
    node = node.parentElement;
  }
  return window;
}

export function isWindowContainer(container: ScrollContainer): container is Window {
  return container === window;
}

export function containerScrollTop(container: ScrollContainer): number {
  return isWindowContainer(container) ? container.scrollY : container.scrollTop;
}

export function containerClientHeight(container: ScrollContainer): number {
  return isWindowContainer(container) ? container.innerHeight : container.clientHeight;
}

export function containerScrollHeight(container: ScrollContainer): number {
  return isWindowContainer(container)
    ? Math.max(document.documentElement.scrollHeight, document.body.scrollHeight)
    : container.scrollHeight;
}

export function isContainerAtBottom(container: ScrollContainer, slack = 4): boolean {
  return containerScrollTop(container) + containerClientHeight(container) >= containerScrollHeight(container) - slack;
}

export function headingOffsetInContainer(heading: HTMLElement, container: ScrollContainer): number {
  if (isWindowContainer(container)) {
    return heading.getBoundingClientRect().top + container.scrollY;
  }
  return heading.getBoundingClientRect().top - container.getBoundingClientRect().top + container.scrollTop;
}

export function resolveActiveHeadingId(
  headings: readonly HeadingOffset[],
  scrollTop: number,
  clientHeight: number,
  scrollHeight: number,
  markerOffset = 28,
): string | null {
  if (!headings.length) return null;
  if (scrollTop + clientHeight >= scrollHeight - 4) {
    return headings[headings.length - 1]?.id ?? null;
  }
  const marker = scrollTop + markerOffset;
  let active = headings[0]?.id ?? null;
  for (const heading of headings) {
    if (heading.top <= marker) active = heading.id;
    else break;
  }
  return active;
}

export function readActiveHeadingId(
  headingIds: readonly string[],
  container: ScrollContainer,
): string | null {
  const headings = headingIds
    .map((id) => {
      const element = document.getElementById(id);
      return element ? { id, top: headingOffsetInContainer(element, container) } : null;
    })
    .filter((item): item is HeadingOffset => Boolean(item));
  return resolveActiveHeadingId(
    headings,
    containerScrollTop(container),
    containerClientHeight(container),
    containerScrollHeight(container),
  );
}

export function scrollHeadingIntoContainer(
  heading: HTMLElement,
  container: ScrollContainer,
  reduceMotion: boolean,
): void {
  const top = Math.max(0, headingOffsetInContainer(heading, container) - 8);
  const behavior: ScrollBehavior = reduceMotion ? "auto" : "smooth";
  if (isWindowContainer(container)) {
    container.scrollTo({ top, behavior });
    return;
  }
  container.scrollTo({ top, behavior });
}
