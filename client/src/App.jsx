import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';

import Home from './pages/Home';

import { Analytics } from "@vercel/analytics/react"

const App = () => {
  return (
    <Router>
      <div className="flex flex-col h-screen">
        <div className="flex-1 overflow-auto">
          <Routes>
            <Route path="/" element={<Home />} />
          </Routes>
        </div>
      </div>
    </Router>
  );
};

export default App;
