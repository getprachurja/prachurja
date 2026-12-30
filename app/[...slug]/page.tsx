import { redirect } from "next/navigation";
import PlatformApp from "@/components/platform-app";
import PortalAccessGate from "@/components/portal-access-gate";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { canAccessPortal, getPortalRole, portalRoute } from "@/lib/portal-auth";
import guide from "@/data/balcony-guide.json";
import catalogue from "@/data/plant-catalogue.json";
import restorationCatalogue from "@/data/restoration-plants.json";

export async function generateMetadata({params}:{params:Promise<{slug?:string[]}>}) {
  const {slug=[]}=await params;
  const combo=slug[0]==="products" ? guide.combos.find(c=>c.slug===slug[1]) : undefined;
  if(combo) return {title:combo.seoTitle,description:combo.metaDescription,keywords:combo.keywords};
  const plant=slug[0]==="plants" ? catalogue.find(p=>p.id===slug[1]) : undefined;
  if(plant) return {title:`${plant.commonName} | Prachurja™`,description:`${plant.botanicalName}. ${plant.installation}. ${plant.sunlight}. Plant + pot + soil mix ₹${plant.retailBundlePrice}.`};
  const tree=slug[0]==="restoration-plants" ? restorationCatalogue.find(p=>p.id===slug[1]) : undefined;
  if(tree) return {title:`${tree.botanicalName} | Prachurja™`,description:`${tree.botanicalName} · ${tree.layer}. Explore the Trees & Restoration Plants collection. Availability and pricing confirmed on enquiry.`};
  if(slug[0]==="nursery") return {title:"Native Products & Plant Nursery | Prachurja™",description:"Explore trees and restoration plants by planting layer, plus three Mumbai balcony plant collections."};
  return {};
}

export const dynamic = "force-dynamic";

const protectedPortals = new Set(["/client", "/partner-portal", "/field", "/admin"]);

export default async function PrototypeRoute({ params }: { params: Promise<{ slug?: string[] }> }) {
  const { slug = [] } = await params;
  const pathname = `/${slug.join("/")}`;
  if (pathname === "/trees-restoration-plants") redirect("/nursery");

  if ((protectedPortals.has(pathname) || pathname === "/portal") &&
      (!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY)) {
    return <main className="portal-gate"><section className="portal-gate-card"><p className="eyebrow">Secure workspace</p><h1>Workspace setup required</h1><p>Authentication and the database must be connected before this portal can be used. No administrative access has been granted.</p><a className="button button-primary" href="/">Return to website</a></section></main>;
  }

  if (pathname === "/portal") {
    const user = await requireChatGPTUser("/portal");
    const role = await getPortalRole(user.email);
    if (role) redirect(portalRoute(role));
    return <PortalAccessGate user={{ name: user.displayName, email: user.email }} />;
  }

  if (protectedPortals.has(pathname)) {
    const user = await requireChatGPTUser(pathname);
    const role = await getPortalRole(user.email);
    if (!role || !canAccessPortal(role, pathname)) {
      return <PortalAccessGate user={{ name: user.displayName, email: user.email }} assignedRole={role} />;
    }
    return <PlatformApp viewer={{ name: user.displayName, email: user.email, role }} />;
  }

  return <PlatformApp />;
}
