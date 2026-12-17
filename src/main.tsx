import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { MockWalletProvider } from "./wallet/MockWalletProvider";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <MockWalletProvider>
      <App />
    </MockWalletProvider>
  </StrictMode>,
);
