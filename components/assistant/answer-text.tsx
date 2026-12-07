import { Fragment, type ReactNode } from "react";

// Only render text and supported typography. Navigation comes from verified evidence.
function inline(text:string) {
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`|\[[^\]]+\]\([^)]*\))/g).map((part,i)=>{
    if (part.startsWith("**") && part.endsWith("**")) return <strong key={i}>{part.slice(2,-2)}</strong>;
    if (part.startsWith("`") && part.endsWith("`")) return <code key={i}>{part.slice(1,-1)}</code>;
    if (part.startsWith("[") && part.includes("](")) return <Fragment key={i}>{part.slice(1,part.indexOf("]("))}</Fragment>;
    return part;
  });
}
export function AnswerText({text}:{text:string}) {
  const blocks:ReactNode[]=[];
  let items:string[]=[], ordered=false;
  function flush() {
    if (!items.length) return;
    const List=ordered?"ol":"ul";
    blocks.push(<List key={blocks.length}>{items.map((item,i)=><li key={i}>{inline(item)}</li>)}</List>);
    items=[];
  }
  for (const line of text.split(/\r?\n/)) {
    const m=line.trim().match(/^([-+*]|\d+[.)、])\s+(.+)$/);
    if (m) {
      const next=/^\d/.test(m[1]);
      if(next!==ordered) flush();
      ordered=next; items.push(m[2]);continue;
    }
    flush(); if(!line.trim()) continue;
    const heading=line.match(/^#{1,6}\s+(.+)/);
    blocks.push(heading?<h3 key={blocks.length}>{inline(heading[1])}</h3>:<p key={blocks.length}>{inline(line)}</p>);
  }
  flush();
  return <div className="summary">{blocks}</div>;
}
