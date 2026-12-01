import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/inter';
import '@fontsource-variable/geist';
import '@fontsource-variable/manrope';
import '@fontsource/ibm-plex-sans/400.css';
import '@fontsource/ibm-plex-sans/500.css';
import '@fontsource/ibm-plex-sans/600.css';
import './ui/styles.css';
import App from './App';
import { loadState } from './core/store';

class Boundary extends React.Component<{ children: React.ReactNode }, { err: Error | null }> {
  state = { err: null as Error | null };
  static getDerivedStateFromError(err: Error) { return { err }; }
  render() {
    if (!this.state.err) return this.props.children;
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui', color: '#E9EEF5', background: '#0B1018', height: '100%' }}>
        <h2>Beklenmeyen bir hata oluştu / Something went wrong</h2>
        <p>Verileriniz cihazda güvende. Ana ekrana dönüp tekrar deneyin. / Your data is safe on this device. Return home and try again.</p>
        <pre style={{ whiteSpace: 'pre-wrap', opacity: 0.7 }}>{String(this.state.err?.message)}</pre>
        <button onClick={() => { location.hash = '/'; this.setState({ err: null }); }}>Ana ekran / Home</button>
      </div>
    );
  }
}

void loadState();
createRoot(document.getElementById('root')!).render(<Boundary><App /></Boundary>);
