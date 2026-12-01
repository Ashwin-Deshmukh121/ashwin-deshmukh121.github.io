import { HashRouter, Route, Routes } from 'react-router-dom';
import { HomePage } from './pages/HomePage.tsx';
import { SeasonPage } from './pages/SeasonPage.tsx';
import { ScorekeeperPage } from './pages/ScorekeeperPage.tsx';

export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/scorekeeper" element={<ScorekeeperPage />} />
        <Route path="/:slug" element={<SeasonPage />} />
      </Routes>
    </HashRouter>
  );
}
