import React from 'react';
import { GameCanvas } from './components/GameCanvas';

const App: React.FC = () => {
  return (
    <div className="w-full h-[100dvh] overflow-hidden bg-black">
      <GameCanvas />
    </div>
  );
};

export default App;