import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import Elsewhere from "./elsewhere/Elsewhere";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <Elsewhere />
  </StrictMode>,
);
