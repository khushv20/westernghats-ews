import { HashRouter, Route, Routes } from "react-router-dom";
import { Toaster } from "sonner";
import { ProjectProvider } from "@/context/ProjectContext";
import Index from "@/pages/Index";
import NotFound from "@/pages/NotFound";

const App = () => (
  <ProjectProvider>
    <Toaster richColors position="bottom-right" />
    <HashRouter>
      <Routes>
        <Route path="/" element={<Index />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </HashRouter>
  </ProjectProvider>
);

export default App;
