import { directoryFilters } from "@/lib/source-register";
import { registerDetail, registerOverview } from "@/lib/source-register-runtime";

export const dynamic = "force-dynamic";
export async function GET(request:Request) {
  const params=new URL(request.url).searchParams;
  try {
    const filters=directoryFilters(params);
    const data=params.has("view")?await registerDetail(params,filters):await registerOverview(filters);
    return Response.json(data,{status:data?200:404,headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Register data unavailable"},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
