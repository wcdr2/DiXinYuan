"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { withLocale } from "@/lib/site";
import type { Locale } from "@/lib/types";
import { roles, steps } from "./content";
import { AboutDialog } from "./dialog";
import { AboutIcon } from "./icon";

export function AboutAudience({ locale }: { locale: Locale }) {
  const [selected, setSelected] = useState<number | null>(null);
  const role = selected === null ? null : roles[selected];
  return <div className="aud-grid">
    {roles.map((r, i) => <button type="button" key={r.path} className="aud" onClick={() => setSelected(i)} aria-haspopup="dialog">
      <AboutIcon name={r.icon} /><strong>{r.title[locale]}</strong><small>{r.summary[locale]}</small>
    </button>)}
    {role && <AboutDialog locale={locale} kicker="WHO IT SERVES" title={role.title[locale]} onClose={() => setSelected(null)}>
      <p>{role.detail[locale]}</p><a className="dialog-link" href={withLocale(locale, role.path)}>{role.action[locale]} ↗</a>
    </AboutDialog>}
  </div>;
}

export function AboutProcess({ locale }: { locale: Locale }) {
  const number = Number(useSearchParams().get("step"));
  const index = Number.isInteger(number) && number >= 1 && number <= steps.length ? number - 1 : 0;
  function choose(i: number) {
    const url = new URL(window.location.href);
    url.searchParams.set("step", String(i + 1));
    window.history.replaceState(null, "", url);
  }
  return <>
    <div className="timeline" role="group" aria-label={locale === "zh" ? "数据处理步骤" : "Data processing steps"}>
      {steps.map((step, i) => <button type="button" className="step" key={step.title.en} onClick={() => choose(i)}
        aria-pressed={i === index} aria-controls="step-detail"><b>0{i + 1}</b><span>{step.title[locale]}</span></button>)}
    </div>
    <div className="stepdetail" id="step-detail"><div aria-live="polite">
      <strong>0{index + 1} / {steps[index].title[locale]}</strong><p>{steps[index].detail[locale]}</p>
    </div><a className="btn ghost" href={withLocale(locale, "/sources")}>{locale === "zh" ? "查看来源与更新说明" : "Sources & updates"} ↗</a></div>
  </>;
}
