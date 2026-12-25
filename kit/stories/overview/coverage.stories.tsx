import type { Meta, StoryObj } from "@storybook/react-vite";
import { Every } from "./pages";

const meta = { title: "Overview/Coverage", tags: ["!autodocs"], parameters: { controls: { disable: true } } } satisfies Meta;
export default meta;
export const EveryComponent: StoryObj = { name: "Every component", render: () => <Every /> };
