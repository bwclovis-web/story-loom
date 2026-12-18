import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { RecordFlexRow, RecordTableRow } from "@/components/ui/RecordRow";
import { SAMPLE_LONG_LABEL, SAMPLE_PROJECT_ID, SAMPLE_RECORD_ID, SAMPLE_RECORD_TITLE } from "@/storybook/fixtures";

const meta = {
  title: "UI/RecordRow",
  component: RecordTableRow,
  tags: ["autodocs"],
  args: {
    projectId: SAMPLE_PROJECT_ID,
    recordId: SAMPLE_RECORD_ID,
    title: SAMPLE_RECORD_TITLE,
    authorityStatus: "draft",
    currentRevision: 1,
    contentClass: "reference",
    isProtected: false,
  },
} satisfies Meta<typeof RecordTableRow>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {
  render: () => (
    <table>
      <tbody>
        <RecordTableRow
          projectId={SAMPLE_PROJECT_ID}
          recordId={SAMPLE_RECORD_ID}
          title={SAMPLE_RECORD_TITLE}
          authorityStatus="draft"
          currentRevision={1}
          contentClass="reference"
          isProtected={false}
          wordCount={12}
        />
      </tbody>
    </table>
  ),
};

export const Protected: Story = {
  render: () => (
    <table>
      <tbody>
        <RecordTableRow
          projectId={SAMPLE_PROJECT_ID}
          recordId={SAMPLE_RECORD_ID}
          title={SAMPLE_RECORD_TITLE}
          authorityStatus="approved"
          currentRevision={2}
          contentClass="manuscript"
          isProtected
        />
      </tbody>
    </table>
  ),
};

export const FlexRow: Story = {
  render: () => (
    <RecordFlexRow
      title={SAMPLE_LONG_LABEL}
      titleHref="#sample-record"
      meta={<span className="muted small">Invented meta</span>}
    />
  ),
  parameters: {
    viewport: { defaultViewport: "mobile1" },
  },
};
