// The hosted app lives at the root. GitHub Pages serves the portfolio under
// the project name and each route has a real index.html.
export const portfolio = process.env.NEXT_PUBLIC_PORTFOLIO === "true";
export const base = portfolio ? process.env.NEXT_PUBLIC_BASE_PATH || "" : "";
export const asset = (path: string) => base + path;
export const route = (path: string) =>
  portfolio && path !== "/" ? base + path + "/" : base + path;
export const commerce = !portfolio;
