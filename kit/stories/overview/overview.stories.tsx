import type { Meta, StoryObj } from "@storybook/react-vite";
import { Start } from "./pages";

const meta = { title: "Overview/Start here", tags: ["!autodocs"], parameters: { controls: { disable: true } } } satisfies Meta;
export default meta;
export const StartHere: StoryObj = { name: "Start here", render: () => <Start /> };
