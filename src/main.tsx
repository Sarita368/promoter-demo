import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { brand } from "./brand";
import "./styles.css";

// Push the brand colours from brand.ts into CSS variables
const root = document.documentElement;
for (const [key, value] of Object.entries(brand.colors)) {
  root.style.setProperty(`--${key}`, value);
}
document.title = `${brand.demo.enabled ? `${brand.demo.label} | ` : ""}${brand.name}`;

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
);
