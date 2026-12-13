import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';

// Fase 1: só o motor fisiológico existe. A interface chega na Fase 2.
function App() {
  return (
    <main className="p-6 font-sans">
      <h1 className="text-2xl">Simulador Endócrino</h1>
      <p>Fase 1 concluída: motor fisiológico em <code>src/engine</code>. A interface vem na Fase 2.</p>
    </main>
  );
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
