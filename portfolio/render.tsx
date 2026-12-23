import { renderToString } from "react-dom/server";
import { Collection, pages } from "./Collection";

export function renderPages() {
  return pages.map(({ path, title }) => ({
    path,
    title,
    markup: renderToString(<Collection path={path} />),
  }));
}
