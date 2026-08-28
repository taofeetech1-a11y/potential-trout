import './App.css';
import { BrowserRouter, Routes, Route, Link } from "react-router-dom";
import Habit from "./habit";
import { LineChart } from 'lucide-react';



function Home() {
  return (
    <>
      <div className="App">
        <header className="App-header">
          <img src="Octocat.png" className="App-logo" alt="logo" />
          <p>
            bamms Codespaces <span className="heart">♥️</span> React
          </p>
          <p className="small">
            Edit <code>src/App.jsx</code> and save to reload.
          </p>
          <p>
            <a
              className="App-link"
              href="https://reactjs.org"
              target="_blank"
              rel="noopener noreferrer"
            >
              Learn React
            </a>

          </p>

<p>
  <Link className="App-link" to="/habit">Habit Tracker</Link>
</p>






        </header>
      </div>
    </>
  );
}


function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Habit />}></Route>
        <Route path="/habit" element={<Habit />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
