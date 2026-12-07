import { Icon } from "./icon";
import { WebLink,translate,type OpenFile } from "./shared";
import { sourceTypeLabels } from "@/lib/site";
import type { Locale } from "@/lib/types";
import { sourceDomain,sourceTypes,type DirectoryFilters,type Overview } from "@/lib/source-register";

const descriptions:Record<string,[string,string]>={
  "gx-dnr":["广西自然资源管理与测绘地理信息动态。","Natural resources and geospatial policy in Guangxi."],
  cagis:["地理信息产业观察、行业政策与协会发布。","Industry policy, research and association news."],
  aircas:["空天信息研究与遥感技术进展。","Aerospace information and remote sensing research."],
  whu:["测绘科研、教学与学术动态。","Research and education in surveying and mapping."],
  supermap:["地理信息软件与空间智能应用。","GIS software and spatial intelligence applications."],
  ogc:["开放地理空间标准与行业动态。","Open geospatial standards and industry news."]
};
export function Directory({lang,data,filters,change,open,busy,error}:{lang:Locale;data:Overview;filters:DirectoryFilters;
  change:(change:Partial<DirectoryFilters>)=>void;open:OpenFile;busy:boolean;error:boolean}) {
  const t=translate(lang), list=data.sources;
  const pages=[...new Set([1,list.page-1,list.page,list.page+1,...(list.page===1?[3]:[]),list.pages])].filter(n=>n>=1&&n<=list.pages).sort((a,b)=>a-b);
  const regions=[["all",t("全部地域","All regions")],["cn",t("登记中国","China")],["other",t("其他登记","Other")]];
  if(data.counts.sourcesMissing) regions.push(["unknown",t("未标明","Unspecified")]);
  return <section className="reg-directory" id="directory" aria-labelledby="directory-heading">
    <div className="reg-section-head"><div className="reg-kicker">01 / SOURCE DIRECTORY</div>
      <h2 id="directory-heading">{t("探索信息的源头","Explore the sources")}</h2>
      <p>{t("按机构类型与登记地域检索，查看采集入口与最近内容。","Search by institution and registered region, then trace recent coverage.")}</p>
      <label className="reg-search"><Icon name="search"/><input id="register-search" type="search" value={filters.q} onChange={e=>change({q:e.target.value})}
        aria-label={t("搜索机构名称、别名或域名","Search institutions, aliases or domains")} placeholder={t("搜索机构名称或域名","Search a name or domain")}/></label>
    </div>
    <div className="reg-filters"><div role="group" aria-label={t("机构类型","Institution type")}>
      {["all",...sourceTypes].map(k=><button key={k} aria-pressed={filters.type===k} onClick={()=>change({type:k})}>{k==="all"?t("全部","All"):sourceTypeLabels[lang][k as keyof typeof sourceTypeLabels.zh]}</button>)}
    </div><div className="reg-region-filter" role="group" aria-label={t("登记地域","Registered region")}>
      {regions.map(([k,label])=><button key={k} aria-pressed={filters.region===k} onClick={()=>change({region:k})}>{label}</button>)}</div></div>
    <div className="reg-cards" aria-busy={busy}>
      {list.items.map(s=><article className="reg-card" key={s.id}><div className="reg-card-meta"><Icon name={s.type}/><span>{sourceTypeLabels[lang][s.type]}</span><b title={t("本站来源配置等级","Source configuration level")}>{s.trustLevel.toUpperCase()}</b></div>
        <h3 title={s.name}><button onClick={()=>open("source",s.id)}>{s.name}</button></h3>
        <p>{descriptions[s.id]?t(...descriptions[s.id]):t("查看机构发布、站内报道与采集记录。","Explore publications, coverage and collection records.")}</p>
        <WebLink className="reg-domain" url={s.siteUrl}><Icon name="link"/>{sourceDomain(s.siteUrl)}</WebLink>
        <div className="reg-card-actions">{s.entry?<WebLink url={s.entry}>{t("采集入口","Collection entry")} <Icon name="arrowUp"/></WebLink>:<span>{t("入口未标明","Entry unavailable")}</span>}
          <button onClick={()=>open("source",s.id)}>{t("最近内容","Recent coverage")} <Icon name="arrow"/></button></div>
      </article>)}
      {!list.items.length&&<div className="reg-empty">{t("没有符合当前条件的来源。","No matching sources.")} <button onClick={()=>change({q:"",type:"all",region:"all"})}>{t("清除筛选","Clear filters")}</button></div>}
    </div>
    <div className="reg-directory-foot"><button className="mint" onClick={()=>open("sources")}>{t("查看全部来源","All sources")} <Icon name="arrowUp"/></button>
      <span role="status" className={!error&&!filters.q&&filters.type==="all"&&filters.region==="all"&&list.page===1?"sr-only":""}>{error?t("更新暂不可用，可重新筛选。","Update unavailable. Try again."):t(`共 ${list.total} 个来源`,`${list.total} sources`)}</span>
      {list.pages>1&&<nav className="reg-pages" aria-label={t("来源分页","Directory pages")}><button disabled={list.page===1} onClick={()=>change({page:list.page-1})} aria-label={t("上一页","Previous page")}>‹</button>
        {pages.map((n,i)=><span key={n}>{i>0&&<small>{n-pages[i-1]>1?"…":"/"}</small>}<button aria-label={t(`第 ${n} 页`,`Page ${n}`)} aria-current={n===list.page?"page":undefined} onClick={()=>change({page:n})}>{String(n).padStart(2,"0")}</button></span>)}
        <button disabled={list.page===list.pages} onClick={()=>change({page:list.page+1})} aria-label={t("下一页","Next page")}>›</button></nav>}
    </div>
  </section>;
}
