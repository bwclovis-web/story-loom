import type { Preview } from "@storybook/nextjs-vite";
import { AppearancePreview } from "./appearanceDecorator";
import "../src/app/globals.css";
import "./palettes.css";
import "./semantic-corrections.css";
import "./appearance-system.css";
import {
  ATMOSPHERES,
  DENSITIES,
  THEME_FAMILIES,
  UNSET_APPEARANCE,
} from "../src/ui/appearanceContract";
import { THEMES } from "../src/ui/theme";

const preview: Preview = {
  parameters: {
    nextjs: {
      appDirectory: true,
    },
    controls: {
      matchers: {
        color: /(background|color)$/i,
        date: /Date$/i,
      },
    },
    a11y: {
      test: "todo",
    },
    docs: {
      toc: true,
    },
  },
  globalTypes: {
    appearance: {
      description: "Light, dark, or system appearance for the Storybook canvas",
      toolbar: {
        title: "Appearance",
        icon: "circlehollow",
        items: [...THEMES],
        dynamicTitle: true,
      },
    },
    family: {
      description: "UI-02 theme family. Unset keeps the current live appearance.",
      toolbar: {
        title: "Family",
        icon: "paintbrush",
        items: [UNSET_APPEARANCE, ...THEME_FAMILIES],
        dynamicTitle: true,
      },
    },
    density: {
      description: "UI-02 density. Compact, Comfortable, or Spacious spacing.",
      toolbar: {
        title: "Density",
        icon: "component",
        items: [UNSET_APPEARANCE, ...DENSITIES],
        dynamicTitle: true,
      },
    },
    atmosphere: {
      description: "UI-02 atmosphere. Ornament only. Theme colours stay unchanged.",
      toolbar: {
        title: "Atmosphere",
        icon: "photo",
        items: [UNSET_APPEARANCE, ...ATMOSPHERES],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: {
    appearance: "light",
    family: UNSET_APPEARANCE,
    density: UNSET_APPEARANCE,
    atmosphere: UNSET_APPEARANCE,
  },
  decorators: [
    (Story, context) => (
      <AppearancePreview
        appearance={context.globals.appearance}
        family={context.globals.family}
        density={context.globals.density}
        atmosphere={context.globals.atmosphere}
      >
        <Story />
      </AppearancePreview>
    ),
  ],
};

export default preview;
