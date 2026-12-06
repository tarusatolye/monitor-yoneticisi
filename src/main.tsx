import React from "react";
import ReactDOM from "react-dom/client";
import { App } from "./App";
import { platformSinifi } from "./components/ayarlar";
import "./styles/tw.css";
import "./styles/tarus-taban.css";
import "./styles/tarus.css";
import "./styles/tarus-bilesen.css";
import "./styles/tarus-tema-yamasi.css";
import "./styles/tarus-atomik.css";
import "./styles/tarus-masaustu-ayarlar.css";
import "./styles/app.css";

platformSinifi();

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
