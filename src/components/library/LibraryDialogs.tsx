"use client";

import { useId, useRef, useState, type KeyboardEvent } from "react";
import { BookOpen, Globe2, ListTree } from "lucide-react";
import { Button } from "@/components/ui/Atoms/Button";
import { RadioGroup } from "@/components/ui/RadioGroup";
import { TextField } from "@/components/ui/TextField";
import { PROJECT_START_IDS, type ProjectStartId } from "@/domain/projectStarts";
import { PROJECT_TEMPLATE_IDS, type ProjectTemplateId } from "@/domain/projectTemplates";
import { HOME } from "@/ui/labels";
import { createProjectAction, createWorkspaceAction } from "@/app/(site)/actions";

const START_OPTIONS: {
  value: ProjectStartId;
  label: string;
  hint: string;
  mark: typeof Globe2;
}[] = [
  { value: "world", label: HOME.startWorld, hint: HOME.startWorldHint, mark: Globe2 },
  { value: "plan", label: HOME.startPlan, hint: HOME.startPlanHint, mark: ListTree },
  { value: "manuscript", label: HOME.startManuscript, hint: HOME.startManuscriptHint, mark: BookOpen },
];

const TEMPLATE_OPTIONS: { value: ProjectTemplateId; label: string; hint: string }[] = [
  { value: "novel", label: HOME.templateNovel, hint: HOME.templateNovelHint },
  { value: "series", label: HOME.templateSeries, hint: HOME.templateSeriesHint },
  { value: "fantasy", label: HOME.templateFantasy, hint: HOME.templateFantasyHint },
  { value: "science_fiction", label: HOME.templateScienceFiction, hint: HOME.templateScienceFictionHint },
  { value: "mystery", label: HOME.templateMystery, hint: HOME.templateMysteryHint },
  { value: "romance", label: HOME.templateRomance, hint: HOME.templateRomanceHint },
  { value: "screenplay", label: HOME.templateScreenplay, hint: HOME.templateScreenplayHint },
];

export function NewWorkspaceButton() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  function open() {
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
  }

  async function submit(formData: FormData) {
    await createWorkspaceAction(formData);
    dialogRef.current?.close();
  }

  return (
    <>
      <Button type="button" variant="outline" className="library-new-workspace" onClick={open}>
        {HOME.newWorkspaceHeading}
      </Button>
      <dialog ref={dialogRef} className="library-dialog" aria-labelledby={titleId}>
        <form action={submit}>
          <h2 id={titleId}>{HOME.newWorkspaceHeading}</h2>
          <label>
            {HOME.workspaceNamePlaceholder}
            <input name="name" type="text" required autoComplete="off" placeholder={HOME.workspaceNamePlaceholder} />
          </label>
          <div className="row">
            <Button type="submit">{HOME.createWorkspace}</Button>
            <Button type="button" variant="secondary" onClick={close}>
              {HOME.cancel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}

export function NewManuscriptButton({ workspaceId }: { workspaceId: string }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const submittingRef = useRef(false);
  const titleId = useId();
  const [start, setStart] = useState<ProjectStartId>("manuscript");
  const [template, setTemplate] = useState<ProjectTemplateId>("novel");
  const [pending, setPending] = useState(false);
  const selectedTemplate = TEMPLATE_OPTIONS.find((option) => option.value === template) ?? TEMPLATE_OPTIONS[0]!;
  const manuscriptStart = start === "manuscript";
  const titleLabel = manuscriptStart ? HOME.projectTitlePlaceholder : HOME.projectTitle;
  const submitLabel = start === "world" ? HOME.createWorld : start === "plan" ? HOME.createPlan : HOME.addProject;

  function show() {
    setStart("manuscript");
    setTemplate("novel");
    submittingRef.current = false;
    setPending(false);
    dialogRef.current?.showModal();
  }

  function close() {
    if (submittingRef.current) return;
    dialogRef.current?.close();
  }

  function restoreFocus() {
    triggerRef.current?.focus();
  }

  function containTab(event: KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab" || !dialogRef.current) return;
    const nodes = [
      ...dialogRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled])',
      ),
    ];
    if (nodes.length === 0) return;
    const first = nodes[0]!;
    const last = nodes[nodes.length - 1]!;
    const active = document.activeElement;
    const outside = !(active instanceof Node) || !dialogRef.current.contains(active);
    if (event.shiftKey && (active === first || outside)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && (active === last || outside)) {
      event.preventDefault();
      first.focus();
    }
  }

  async function submit(formData: FormData) {
    if (submittingRef.current) return;
    submittingRef.current = true;
    setPending(true);
    try {
      await createProjectAction(formData);
    } catch (error) {
      submittingRef.current = false;
      setPending(false);
      throw error;
    }
  }

  return (
    <>
      <Button ref={triggerRef} type="button" variant="ghost" className="library-add" onClick={show}>
        + {HOME.newProject}
      </Button>
      <dialog
        ref={dialogRef}
        className="library-dialog library-dialog-starts"
        aria-labelledby={titleId}
        onClose={restoreFocus}
        onKeyDown={containTab}
        onCancel={(event) => {
          if (submittingRef.current) event.preventDefault();
        }}
      >
        <form
          action={submit}
          aria-busy={pending}
          onSubmit={(event) => {
            if (submittingRef.current) event.preventDefault();
          }}
        >
          <div className="library-dialog-body">
            <h2 id={titleId}>{HOME.newProject}</h2>
            <input type="hidden" name="workspaceId" value={workspaceId} />
            <RadioGroup
              legend={HOME.startLegend}
              name="start"
              layout="cards"
              value={start}
              selectedLabel={HOME.startSelected}
              onValueChange={(value) => {
                if ((PROJECT_START_IDS as readonly string[]).includes(value)) {
                  setStart(value as ProjectStartId);
                }
              }}
              hint={HOME.startHint}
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
              label={titleLabel}
              name="title"
              type="text"
              required
              autoComplete="off"
              placeholder={titleLabel}
            />
            {manuscriptStart ? (
              <>
                <RadioGroup
                  legend={HOME.templateLegend}
                  name="template"
                  layout="grid"
                  value={template}
                  onValueChange={(value) => {
                    if ((PROJECT_TEMPLATE_IDS as readonly string[]).includes(value)) {
                      setTemplate(value as ProjectTemplateId);
                    }
                  }}
                  hint={selectedTemplate.hint}
                  options={TEMPLATE_OPTIONS.map((option) => ({
                    value: option.value,
                    label: option.label,
                  }))}
                />
                <p className="small muted">{HOME.templateHint}</p>
              </>
            ) : null}
          </div>
          <div className="row library-dialog-actions">
            <Button type="submit" disabled={pending}>
              {submitLabel}
            </Button>
            <Button type="button" variant="secondary" onClick={close} disabled={pending}>
              {HOME.cancel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
