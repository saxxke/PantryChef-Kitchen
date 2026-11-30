import { createRoot } from "react-dom/client";
import { KitchenProvider } from "./context/Kitchen";
import App from "./App";
import "./style.css";
createRoot(document.getElementById("root")!).render(
  <KitchenProvider>
    <App />
  </KitchenProvider>,
);
