import type { MetadataRoute } from "next";
export default function sitemap(): MetadataRoute.Sitemap {
  const base="https://kyzen-demo.vercel.app";
  return ["","/pricing","/answers","/ai-instructions","/compare","/compare/peec","/compare/otterly","/compare/profound","/onboarding"].map(p=>({url:base+p,changeFrequency:"weekly" as const,priority:p===""?1:0.8}));
}
