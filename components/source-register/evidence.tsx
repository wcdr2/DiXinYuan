import { useState } from "react";
import type { Locale } from "@/lib/types";
import { shortDate,statusCode,type Overview } from "@/lib/source-register";
import { Icon,type IconName } from "./icon";
import { stateLabel,translate,type OpenFile } from "./shared";

export function Evidence({data,lang,open}:{data:Overview;lang:Locale;open:OpenFile}) {
  const [active,setActive]=useState<number|null>(null),t=translate(lang);
  const steps:[IconName,string,string,string][]=[
    ["file",t("白名单准入","Admission"),t("限定来源与采集入口","Register eligible sources"),t("采集配置记录启用来源、绑定实体和允许使用的入口。","Each active source is bound to a whitelist entity and an entry point.")],
    ["link",t("发现链接","Discovery"),t("记录发现的链接或订阅条目","Find links and feed entries"),t("发现数统计检查过的链接或订阅条目，其中可能包含重复链接。","Discovery counts inspected links and feed entries, including repeats.")],
    ["layers",t("形成候选","Candidates"),t("筛选与主题相关的内容","Identify relevant content"),t("采集器从页面提取候选内容，再交给规则审核。","The collector extracts candidate articles for review.")],
    ["database",t("审核入库","Review"),t("通过审核后写入当前版本库","Store accepted versions"),t("通过、拒绝、重复和本轮新增版本分别计数。","Accepted, rejected, duplicate and newly stored versions are counted separately.")],
    ["doc",t("保留依据","Evidence"),t("关联原文、来源说明与日志","Link originals and logs"),t("来源档案提供报道原文、站内详情和该机构本轮日志。","Each source file links articles, originals and its collection record.")]
  ];
  const codes=["fetchedCount","candidateCount","acceptedCount","rejectedCount","publishedCount"] as const;
  const cols=[t("来源","Source"),t("状态","Status"),t("发现链接","Discovered"),t("候选","Candidates"),t("通过","Accepted"),t("拒绝","Rejected"),t("本轮入库","Stored"),t("完成日期","Finished")];
  return <section className="reg-evidence" id="evidence"><div className="reg-work"><div className="reg-kicker">02 / TRACEABLE WORKFLOW</div>
    <h2>{t("从原始来源，到可追溯内容","From source to traceable content")}</h2>
    <div className="reg-steps">{steps.map(([icon,title,note],i)=><button key={icon} aria-pressed={i===active} onClick={()=>setActive(i)}><span className="reg-step-icon"><Icon name={icon}/></span><span className="reg-step-label"><b>0{i+1}</b><strong>{title}</strong><small>{note}</small></span></button>)}</div>
    <div className="reg-note" aria-live="polite"><Icon name="info"/>{active===null?t("发现的链接会经过候选筛选和审核，最终写入当前新闻库的数量见“本轮入库”。","Discovered links go through screening and review. Stored counts newly written versions."):steps[active][3]}</div>
  </div><div className="reg-log" id="logs"><div className="reg-kicker">03 / UPDATE LOG</div><h2>{t("最近一次更新日志","Latest collection log")}</h2>
    <div className="reg-log-actions"><button onClick={()=>open("legend")}>{shortDate(data.run?.finishedAt || data.run?.startedAt || data.checkedAt)}</button><button onClick={()=>open("logs")}>{t("查看完整日志","All records")} <Icon name="arrowUp"/></button></div>
    <div className="reg-log-box"><div className="reg-log-cap"><strong>{t("日志摘录","Run excerpt")}</strong><span>{data.origin==="snapshot"?t("站内快照","Site snapshot"):stateLabel(data.run?.status || "",t).replace("—","")} · {t(`本轮 ${data.logCount} 条`,`${data.logCount} records`)}</span></div>
      <div className="reg-table-scroll"><table><thead><tr>{cols.map(label=><th scope="col" key={label}>{label}</th>)}</tr></thead><tbody>{data.logs.map(l=><tr key={l.sourceId}>
        <td><button onClick={()=>open("log",l.sourceId)}>{l.sourceName}</button></td><td><span className="reg-status" data-code={statusCode(l)}>{stateLabel(statusCode(l),t)}</span></td>{codes.map(k=><td key={k}>{l[k]??"—"}</td>)}<td>{shortDate(l.finishedAt)}</td>
      </tr>)}{!data.logs.length&&<tr><td colSpan={8}>{t("本轮暂无记录。","No records for this run yet.")}</td></tr>}</tbody></table></div>
      <div className="reg-log-note"><Icon name="info"/>{t("点选来源可查看本轮诊断。0 表示记录值为零，— 表示未记录。","Select a source for diagnostics. Zero is a recorded value. A dash means unavailable.")}</div>
    </div></div></section>;
}
