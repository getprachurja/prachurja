import { getChatGPTUser } from "@/app/chatgpt-auth";
import { getPortalRole } from "@/lib/portal-auth";
import source from "@/data/balcony-workbook-source.json";

export async function GET() {
  const user = await getChatGPTUser();
  if (!user || await getPortalRole(user.email) !== "admin") return Response.json({error:"Administrator access required"},{status:403});
  return Response.json(source,{headers:{"Cache-Control":"private, no-store"}});
}
