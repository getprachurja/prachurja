import { NextRequest } from "next/server";
import sources from "@/data/plant-photo-sources.json";
import restorationSources from "@/data/restoration-photo-sources.json";
const allSources=[...sources,...restorationSources];

export const runtime = "nodejs";
const normalize=(value:string)=>value.trim().toLowerCase().replace(/_/g," ").replace(/\s+/g," ");

export async function GET(request:NextRequest) {
  const name=normalize(request.nextUrl.searchParams.get("name") ?? "");
  const photo=allSources.find(row=>{
    const synonym=row.botanicalName.match(/\(([^)]+)\)/)?.[1];
    return [row.botanicalName,row.commonName,...(synonym && !synonym.includes('Stock') ? [synonym] : [])].some(label=>normalize(label)===name);
  });
  return Response.redirect(new URL(photo?.imageUrl ?? "/images/plant-photo-unavailable.svg",request.url),307);
}
