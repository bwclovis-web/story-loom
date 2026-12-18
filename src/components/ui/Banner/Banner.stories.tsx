import type { Meta, StoryObj } from "@storybook/nextjs-vite";
import { Banner } from "@/components/ui/Banner";
import { SAMPLE_BANNER_BODY, SAMPLE_BANNER_TITLE } from "@/storybook/fixtures";

const meta = {
  title: "UI/Banner",
  component: Banner,
  tags: ["autodocs"],
  args: {
    title: SAMPLE_BANNER_TITLE,
    children: SAMPLE_BANNER_BODY,
  },
} satisfies Meta<typeof Banner>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Info: Story = {};

export const Ok: Story = {
  args: { tone: "ok" },
};

export const Warn: Story = {
  args: { tone: "warn" },
};

export const Error: Story = {
  args: { tone: "error", role: "alert" },
};
