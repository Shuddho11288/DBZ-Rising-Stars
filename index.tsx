import React from 'react';
import ReactDOM from 'react-dom/client';
import './index.css';
import App from './App';

class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; message: string }
> {
  public declare props: Readonly<{ children: React.ReactNode }>;
  public state: { hasError: boolean; message: string } = { hasError: false, message: '' };

  constructor(props: { children: React.ReactNode }) {
    super(props);
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error?.message || 'Unexpected rendering error' };
  }

  componentDidCatch(error: Error) {
    console.error('Tenkaichi Web Arena Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="fixed inset-0 flex flex-col items-center justify-center bg-black text-white p-6 text-center font-sans">
          <h1 className="text-3xl font-black italic text-yellow-400 tracking-wider mb-3">
            DRAGON BALL Z RISING STARS (BETA)
          </h1>
          <p className="text-sm text-gray-300 max-w-md mb-6">
            {this.state.message}
          </p>
          <button
            onClick={() => window.location.reload()}
            className="px-8 py-3 bg-yellow-500 text-black font-black italic uppercase tracking-wider rounded cursor-pointer"
          >
            RELOAD GAME
          </button>
        </div>
      );
    }
    return this.props.children;
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('Could not find root element to mount to');
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </React.StrictMode>
);