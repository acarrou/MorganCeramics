import "../app/globals.css";
import { hydrateRoot } from "react-dom/client";
import { Collection } from "./Collection";

const root = document.getElementById("portfolio")!;
hydrateRoot(root, <Collection path={root.dataset.path!} />);
