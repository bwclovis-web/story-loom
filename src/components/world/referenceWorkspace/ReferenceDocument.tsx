import type { ReactNode } from "react";
import type { DocumentHeading } from "@/components/world/DocumentSectionNav";
import { SectionNavigator } from "./SectionNavigator";
import "./referenceWorkspace.css";

export type ReferenceDocumentSection = {
  id: string;
  heading: string;
  level: number;
  paragraphs: readonly string[];
};

export function ReferenceDocument({
  title,
  sections,
  navigatorTitle,
  narrow = false,
  compactNav = false,
  showTitle = true,
  artworkSrc,
  artworkAlt,
  children,
}: {
  title: string;
  sections: readonly ReferenceDocumentSection[];
  navigatorTitle?: string;
  narrow?: boolean;
  compactNav?: boolean;
  showTitle?: boolean;
  artworkSrc?: string | null;
  artworkAlt?: string;
  children?: ReactNode;
}) {
  const headings: DocumentHeading[] = sections.map((section) => ({
    id: section.id,
    level: section.level,
    text: section.heading,
  }));

  return (
    <div
      className={`rw-root rw-document-layout${narrow ? " rw-narrow" : ""}${compactNav ? " rw-document-compact" : ""}`}
    >
      <SectionNavigator headings={headings} title={navigatorTitle} narrow={narrow} compact={compactNav} />
      <article className="rw-document">
        {artworkSrc ? (
          <img className="rw-document-art" src={artworkSrc} alt={artworkAlt || title} width={88} height={88} />
        ) : null}
        {showTitle ? <h2 className="rw-record-title">{title}</h2> : null}
        <div className="rw-document-body">
          {sections.map((section) => {
            const HeadingTag = section.level <= 2 ? "h2" : "h3";
            return (
              <section key={section.id}>
                <HeadingTag id={section.id} tabIndex={-1}>
                  {section.heading}
                </HeadingTag>
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </section>
            );
          })}
          {children}
        </div>
      </article>
    </div>
  );
}
