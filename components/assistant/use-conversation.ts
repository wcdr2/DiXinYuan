"use client";

import { useEffect, useRef, useState } from "react";
import { conversationKey, getOrigin, readTab, writeTab } from "@/lib/ai/browser-session";
import { boundedHistory, questionLimit, type AIChatRequestMessage, type AIChatResponseBody, type ChatEvent } from "@/lib/ai/types";
import type { Locale } from "@/lib/types";

export interface Turn extends AIChatResponseBody {
  id: string; question: string; status: "pending" | "done" | "error" | "stopped"; vote?: "up" | "down";
}
interface Conversation { turns: Turn[]; selected: string; draft: string }
const empty: Conversation = {turns:[],selected:"",draft:""};
export function useConversation(locale: Locale) {
  const [state,setState]=useState<Conversation>(empty);
  const [ready,setReady]=useState(false);
  const active=useRef<AbortController|null>(null);
  const fail=locale==="zh"?"连接中断，已保留找到的材料。":"Connection interrupted. Available evidence has been kept.";
  useEffect(()=>{
    const saved=readTab<Conversation>(conversationKey);
    if (saved && Array.isArray(saved.turns) && typeof saved.draft==="string") {
      setState({...saved,turns:saved.turns.map(turn=>turn.status==="pending"?{...turn,status:"stopped"}:turn)});
    }
    setReady(true);
    return ()=>{active.current?.abort();active.current=null};
  },[]);
  useEffect(()=>{if(ready) writeTab(conversationKey,state)},[state,ready]);
  const selected=state.turns.find(t=>t.id===state.selected) ?? state.turns.at(-1);
  function edit(id: string, change:(turn:Turn)=>Turn) {
    setState(s=>({...s,turns:s.turns.map(t=>t.id===id?change(t):t)}));
  }
  function stop() {
    if (!active.current) return;
    active.current.abort();active.current=null;
    setState(s=>({...s,turns:s.turns.map(t=>t.status==="pending"?{...t,status:"stopped"}:t)}));
  }
  function reset() { stop();setState(empty); }
  async function ask(raw: string, retryId?: string) {
    const question=raw.trim();
    if (!ready || !question || question.length>questionLimit || active.current) return;
    const controller=new AbortController(); active.current=controller;
    const id=retryId || (globalThis.crypto?.randomUUID?.() ?? Date.now().toString(36)+"-"+Math.random().toString(36).slice(2));
    const turn: Turn={id,question,reply:"",references:[],status:"pending"};
    const index=retryId ? state.turns.findIndex(t=>t.id===retryId) : state.turns.findIndex(t=>t.id===selected?.id)+1;
    const prior=state.turns.slice(0,Math.max(0,index));
    const messages=boundedHistory([...prior.filter(t=>t.status==="done").flatMap((t):AIChatRequestMessage[]=>[
      {role:"user",content:t.question},{role:"assistant",content:[t.reply,...t.references.map(r=>r.label+" · "+r.detail)].join("\n")}]),{role:"user",content:question}]);
    setState(s=>({...s,selected:id,draft:raw===s.draft?"":s.draft,turns:retryId?s.turns.map(t=>t.id===id?turn:t):[...s.turns,turn].slice(-30)}));
    const update=(fn:(t:Turn)=>Turn)=>{if(active.current===controller && !controller.signal.aborted) edit(id,fn)};
    try {
      const origin=new URL(getOrigin(locale).url,location.origin);
      const res=await fetch("/api/ai-chat",{method:"POST",signal:controller.signal,
        headers:{"Content-Type":"application/json",Accept:"application/x-ndjson"},
        body:JSON.stringify({locale,pathname:origin.pathname,search:origin.search.slice(1),messages})});
      if (!res.ok) {
        const data=await res.json().catch(()=>null);
        throw new Error(data?.error || fail);
      }
      if (!res.body) throw new Error(fail);
      const reader=res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buffer="",terminal=false;
      function receive(line:string) {
        if (!line.trim()) return;
        const event:ChatEvent=JSON.parse(line);
        if (event.type==="evidence") update(t=>({...t,references:event.references,meta:event.meta}));
        if (event.type==="text") update(t=>({...t,reply:t.reply+event.text}));
        if (event.type==="done") {terminal=true; update(t=>({...t,status:"done"}));}
        if (event.type==="error") {terminal=true;update(t=>({...t,status:"error",error:event.message}));}
      }
      try {
        while (!terminal) {
          const {value,done}=await reader.read();
          if (done) {receive(buffer);break;}
          const lines=(buffer+value).split("\n");buffer=lines.pop()!;
          lines.forEach(receive);
        }
      } finally {reader.releaseLock();}
      if (!terminal) throw new Error(fail);
    } catch(e) {
      update(t=>({...t,status:"error",error:e instanceof TypeError ? fail : e instanceof Error?e.message:fail}));
    } finally {if(active.current===controller) active.current=null;}
  }
  return {state,selected,ready,ask,stop,reset,busy:state.turns.some(t=>t.status==="pending"),
    draft:(value:string)=>setState(s=>({...s,draft:value})),
    select:(id:string)=>setState(s=>({...s,selected:id})),
    vote:(v:"up"|"down")=>selected && edit(selected.id,t=>({...t,vote:t.vote===v?undefined:v}))};
}
