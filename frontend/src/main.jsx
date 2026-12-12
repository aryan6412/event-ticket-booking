import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";

function PlaceholderApp() {
  return (
    <main className="min-h-screen flex items-center justify-center p-6">
      <h1 className="text-2xl font-bold tracking-tight">StagePass</h1>
    </main>
  );
}

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <PlaceholderApp />
  </StrictMode>
);
