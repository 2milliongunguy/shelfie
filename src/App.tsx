import { useState } from "react";
import { Sidebar } from "./components/layout/Sidebar";
import type { Page } from "./components/layout/navigation";
import { CapturesPage } from "./pages/CapturesPage";
import { SettingsPage } from "./pages/SettingsPage";

function App() {
  const [page, setPage] = useState<Page>("captures");

  return (
    <div className="app">
      <Sidebar page={page} onNavigate={setPage} />
      <main className="page">
        {page === "captures" ? <CapturesPage /> : <SettingsPage />}
      </main>
    </div>
  );
}

export default App;
