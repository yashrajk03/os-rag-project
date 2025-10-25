import React, { useState } from "react";
import "./App.css";

const OS_CHOICES = [
  { label: "Windows", color: "#3a86ff" },
  { label: "Linux", color: "#60ff8f" },
  { label: "macOS", color: "#ff6188" },
];

function App() {
  const [selectedOS, setSelectedOS] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [context, setContext] = useState("");
  const [loading, setLoading] = useState(false);

  const handleOSChoose = (os) => {
    setSelectedOS(os);
    setAnswer("");
    setQuestion("");
    setContext("");
  };

  const handleAsk = async (e) => {
    e.preventDefault();
    setLoading(true);
    setAnswer("");
    setContext("");

    try {
      const resp = await fetch("http://localhost:5000/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ question }),
      });
      const data = await resp.json();
      if (data.answer) {
        setAnswer(data.answer);
        setContext(data.context_preview);
      } else {
        setAnswer("No answer received from backend.");
      }
    } catch (err) {
      setAnswer("Error connecting to backend.");
    }

    setLoading(false);
  };

  return (
    <div className="App">
      <AnimatedBg />
      <div className="main-container">
        <h1 className="brand-title">⚡ OS-RAG Assistant</h1>
        {!selectedOS ? (
          <div className="os-card">
            <h2 className="choose-title">Choose your Operating System</h2>
            <div className="os-choices">
              {OS_CHOICES.map((os) => (
                <button
                  key={os.label}
                  className="os-btn"
                  style={{
                    "--os-color": os.color,
                  }}
                  onClick={() => handleOSChoose(os.label)}
                >
                  {os.label}
                </button>
              ))}
            </div>
            <p className="subtitle">Experience futuristic OS Q&A!</p>
          </div>
        ) : (
          <form className="card glass search-section" onSubmit={handleAsk}>
            <button
              type="button"
              className="os-select-again"
              onClick={() => setSelectedOS("")}
            >
              ← Change OS
            </button>
            <div className="os-header">
              <span
                className="os-dot"
                style={{ background: OS_CHOICES.find((os) => os.label === selectedOS).color }}
              />
              <span className="os-selected">{selectedOS}</span>
            </div>
            <input
              className="searchbar"
              type="text"
              required
              placeholder={`Ask an ${selectedOS} question...`}
              autoFocus
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              disabled={loading}
            />
            <button className="ask-btn" type="submit" disabled={loading || !question.trim()}>
              {loading ? (
                <span className="loader"></span>
              ) : (
                <>
                  <span>Search</span>
                  <span className="arrow">→</span>
                </>
              )}
            </button>
            {answer && (
              <div className="answer-card">
                <div className="answer-title">Model Answer</div>
                <div className="answer-text">{answer}</div>
                <details className="ctx-details">
                  <summary>Show Retrieved Context</summary>
                  <div className="context-snippet">{context}</div>
                </details>
              </div>
            )}
          </form>
        )}
      </div>
    </div>
  );
}

// Animated background circles
function AnimatedBg() {
  return (
    <div className="animated-bg">
      <div className="bg-circle circle1"></div>
      <div className="bg-circle circle2"></div>
      <div className="bg-circle circle3"></div>
    </div>
  );
}

export default App;
