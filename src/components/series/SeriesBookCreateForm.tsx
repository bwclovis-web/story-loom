"use client";

import { useState } from "react";
import { BookOpen, Globe2, ListTree } from "lucide-react";
import { Button } from "@/components/ui/Atoms/Button";
import { HelpPopover } from "@/components/ui/HelpPopover";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { TextField } from "@/components/ui/TextField";
import { PROJECT_START_IDS, type ProjectStartId } from "@/domain/projectStarts";
import { SERIES_BOOK_TEMPLATE_IDS, type SeriesBookTemplateId } from "@/domain/seriesBookCreate";
import { SERIES_BOOK_CREATE } from "@/ui/labels";

const START_OPTIONS: {
  value: ProjectStartId;
  label: string;
  hint: string;
  mark: typeof Globe2;
}[] = [
  { value: "world", label: SERIES_BOOK_CREATE.startWorld, hint: SERIES_BOOK_CREATE.startWorldHint, mark: Globe2 },
  { value: "plan", label: SERIES_BOOK_CREATE.startPlan, hint: SERIES_BOOK_CREATE.startPlanHint, mark: ListTree },
  {
    value: "manuscript",
    label: SERIES_BOOK_CREATE.startManuscript,
    hint: SERIES_BOOK_CREATE.startManuscriptHint,
    mark: BookOpen,
  },
];

const TEMPLATE_OPTIONS: { value: SeriesBookTemplateId; label: string }[] = [
  { value: "novel", label: SERIES_BOOK_CREATE.templateNovel },
  { value: "fantasy", label: SERIES_BOOK_CREATE.templateFantasy },
  { value: "science_fiction", label: SERIES_BOOK_CREATE.templateScienceFiction },
  { value: "mystery", label: SERIES_BOOK_CREATE.templateMystery },
  { value: "romance", label: SERIES_BOOK_CREATE.templateRomance },
  { value: "screenplay", label: SERIES_BOOK_CREATE.templateScreenplay },
];

export function SeriesBookCreateForm({
  actionPath,
  seriesName,
  requestId,
  defaults,
}: {
  actionPath: string;
  seriesName: string;
  requestId: string;
  defaults?: {
    title?: string;
    bookName?: string;
    start?: string;
    template?: string;
  };
}) {
  const [start, setStart] = useState<ProjectStartId>(
    defaults?.start && (PROJECT_START_IDS as readonly string[]).includes(defaults.start)
      ? (defaults.start as ProjectStartId)
      : "manuscript",
  );
  const [template, setTemplate] = useState<SeriesBookTemplateId>(
    defaults?.template && (SERIES_BOOK_TEMPLATE_IDS as readonly string[]).includes(defaults.template)
      ? (defaults.template as SeriesBookTemplateId)
      : "novel",
  );
  const manuscriptStart = start === "manuscript";

  return (
    <form action={actionPath} method="get" className="series-book-create">
      <p>
        {SERIES_BOOK_CREATE.seriesLabel}: <strong>{seriesName}</strong>{" "}
        <HelpPopover label="About series book creation">{SERIES_BOOK_CREATE.help}</HelpPopover>
      </p>
      <input type="hidden" name="requestId" value={requestId} />
      <RadioGroup
        legend={SERIES_BOOK_CREATE.startLegend}
        name="start"
        layout="cards"
        value={start}
        selectedLabel={SERIES_BOOK_CREATE.startSelected}
        onValueChange={(value) => {
          if ((PROJECT_START_IDS as readonly string[]).includes(value)) {
            setStart(value as ProjectStartId);
          }
        }}
        hint={SERIES_BOOK_CREATE.startHint}
        options={START_OPTIONS.map((option) => {
          const Mark = option.mark;
          return {
            value: option.value,
            label: option.label,
            description: option.hint,
            mark: <Mark />,
          };
        })}
      />
      <TextField
        label={SERIES_BOOK_CREATE.titleLabel}
        name="title"
        type="text"
        required
        autoComplete="off"
        defaultValue={defaults?.title ?? ""}
        placeholder={SERIES_BOOK_CREATE.titleLabel}
      />
      <TextField
        label={SERIES_BOOK_CREATE.designationLabel}
        name="bookName"
        type="text"
        autoComplete="off"
        defaultValue={defaults?.bookName ?? ""}
        placeholder={SERIES_BOOK_CREATE.designationLabel}
      />
      <p className="small muted">{SERIES_BOOK_CREATE.designationHint}</p>
      {manuscriptStart ? (
        <>
          <RadioGroup
            legend={SERIES_BOOK_CREATE.templateLegend}
            name="template"
            layout="grid"
            value={template}
            onValueChange={(value) => {
              if ((SERIES_BOOK_TEMPLATE_IDS as readonly string[]).includes(value)) {
                setTemplate(value as SeriesBookTemplateId);
              }
            }}
            hint={SERIES_BOOK_CREATE.templateHint}
            options={TEMPLATE_OPTIONS}
          />
        </>
      ) : null}
      <p className="row">
        <Button type="submit">{SERIES_BOOK_CREATE.preview}</Button>
      </p>
    </form>
  );
}
