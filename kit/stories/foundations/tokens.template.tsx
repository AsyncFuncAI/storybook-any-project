import type { Meta, StoryObj } from "@storybook/react-vite";
import all from "../../generated/foundations.json";
import { about } from "../../lib/about";
import { Bars, Curve, Group, Moves, Sheet, uses, useTokens } from "./parts";

const f = all["__APP__"];
const meta = {
  title: "Foundations/__SAYS__/Tokens",
  parameters: { ...about({
    purpose: "The colours, type, spacing, corners, shadows and motion this app is drawn with, counted from its own source.",
    surfaces: ["__SURFACE__"],
    covers: [],
    look: { bare: true, width: 1100 },
    notes: ["Sizes written as plain numbers are counted by how often they are used. Name the important ones by hand: what each is for matters more than its value."],
  }), controls: { disable: true } },
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
function Colours() {
  const v = useTokens(f.names), drawn = f.names.filter((n) => v[n] && CSS.supports("color", v[n]));
  return <Sheet><Group title={`${drawn.length} colours`} says="Each token as it is in the look the toolbar has on."><div className="fnd-swatches">{drawn.map((n) => <div key={n}><i style={{ background: v[n] }} /><b>{n}</b><code>{v[n]}</code></div>)}</div></Group></Sheet>;
}
export const Colour: Story = { render: () => <Colours /> };
export const Type: Story = { render: () => <Sheet><Group title="Sizes in use"><Bars list={f.type} draw={(v) => <span style={{ fontSize: v, lineHeight: 1.2 }}>Friday at 7</span>} /></Group></Sheet> };
export const Spacing: Story = { render: () => <Sheet><Group title="Spacing" says="Paddings, margins and gaps, the sizes used most."><Bars list={f.spacing} draw={(v) => <i className="fnd-gap" style={{ width: v }} />} /></Group></Sheet> };
export const Corners: Story = { render: () => <Sheet><Group title="Corners"><Bars list={f.radius} draw={(v) => <i className="fnd-corner" style={{ borderRadius: v }} />} /></Group></Sheet> };
export const Shadow: Story = { render: () => <Sheet><Group title="Shadows"><div className="fnd-shadows">{f.shadows.map((s) => <div key={s.value}><i style={{ boxShadow: s.value }} /><code>{s.value.replace(/\s+/g, " ")}</code><span>{uses(s.uses)}</span></div>)}</div></Group></Sheet> };
export const Motion: Story = { render: () => <Sheet>
  <Group title="Curves"><div className="fnd-curves">{f.curves.map((c) => <div key={c.value}><Curve curve={c.value} /><code>{c.value}</code><span>{uses(c.uses)}</span></div>)}</div></Group>
  <Group title="Durations"><Bars list={f.motion} unit="ms" draw={(v) => <Moves ms={v} curve="ease-out" />} /></Group>
</Sheet> };
