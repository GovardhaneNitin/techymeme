/**
 * @fileoverview Application Entry Point
 *
 * Initializes the React application and mounts it to the DOM.
 * Uses React 18's createRoot API with StrictMode enabled for
 * development warnings and checks.
 *
 * @module index
 */

import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";

/** Get the root DOM element where the React app will be mounted */
const rootElement = document.getElementById("root");

/** Ensure root element exists before attempting to mount */
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

/** Create React root and render the application with StrictMode */
const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
