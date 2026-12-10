export interface RedirectRule {
  id: string;
  sourcePath: string; // normalised: lowercase, leading slash, no trailing slash
  destination: string; // path or absolute http(s) URL
  statusCode: 301 | 302;
  isEnabled: boolean;
}

/** Example rules (Admin → Redirect Management in Phase 4/5). */
export const seedRedirects: RedirectRule[] = [
  { id: "r1", sourcePath: "/seo-services", destination: "/services/seo", statusCode: 301, isEnabled: true },
  { id: "r2", sourcePath: "/ppc-packages", destination: "/packages/ppc-packages", statusCode: 301, isEnabled: true },
];
