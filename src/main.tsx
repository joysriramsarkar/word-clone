import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

// Only Bengali fonts loaded eagerly (no Latin system fonts needed)
import '@fontsource/noto-sans-bengali/400.css';
import '@fontsource/noto-sans-bengali/700.css';
import '@fontsource/hind-siliguri/400.css';
import '@fontsource/hind-siliguri/700.css';
import '@fontsource/mina/400.css';
import '@fontsource/mina/700.css';
import '@fontsource/baloo-da-2/400.css';
import '@fontsource/baloo-da-2/700.css';

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
