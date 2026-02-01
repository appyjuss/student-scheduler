import { useState, useEffect } from "react";
import "./App.css";

interface ApiResponse {
  message: string;
  version: string;
  status: string;
}

function App() {
  const [apiData, setApiData] = useState<ApiResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/")
      .then((res) => {
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`);
        }
        return res.json() as Promise<ApiResponse>;
      })
      .then((data: ApiResponse) => {
        setApiData(data);
        setLoading(false);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Unknown error");
        setLoading(false);
      });
  }, []);

  return (
    <div className="App">
      <header className="App-header">
        <h1>Student Scheduler</h1>
        <div className="card">
          <h2>Backend Connection Status</h2>
          {loading && <p>Loading...</p>}
          {error && (
            <div className="error">
              <p>Error connecting to backend:</p>
              <p>{error}</p>
            </div>
          )}
          {apiData && (
            <div className="success">
              <p>✅ Connected to backend successfully!</p>
              <pre>{JSON.stringify(apiData, null, 2)}</pre>
            </div>
          )}
        </div>
      </header>
    </div>
  );
}

export default App;
