import type { ReactNode } from "react";
import { safeWebUrl } from "@/lib/source-register";
import type { Locale } from "@/lib/types";

export type Translate = (zh:string,en:string)=>string;
export const translate = (lang:Locale):Translate => (zh,en)=>lang==="zh"?zh:en;
export function WebLink({url,children,className}:{url?:string;children:ReactNode;className?:string}) {
  const href=safeWebUrl(url);
  return href?<a href={href} target="_blank" rel="noopener noreferrer" className={className}>{children}</a>:null;
}
export function stateLabel(code:string,t:Translate) {
  const items:Record<string,[string,string]>={failed:["失败","Failed"],skipped:["已跳过","Skipped"],fetched:["已抓取","Fetched"],
    seeded:["种子数据","Seeded"],running:["运行中","Running"],succeeded:["已完成","Completed"],completed:["已完成","Completed"],partial:["部分完成","Partial"],unknown:["未记录","Unknown"]};
  return items[code]?t(...items[code]):code || "—";
}
export type OpenFile = (view:"source"|"entity"|"log"|"sources"|"entities"|"logs"|"legend",id?:string)=>void;
