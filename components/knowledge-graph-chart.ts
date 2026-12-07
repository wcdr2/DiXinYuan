import { init, use } from "echarts/core";
import { GraphChart } from "echarts/charts";
import { AriaComponent, TooltipComponent } from "echarts/components";
import { SVGRenderer } from "echarts/renderers";

use([GraphChart, TooltipComponent, AriaComponent, SVGRenderer]);

export function initGraph(container: HTMLDivElement) {
  return init(container, undefined, { renderer: "svg" });
}
