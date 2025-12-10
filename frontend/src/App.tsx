import { SocketProvider } from './socket';
import { useGameState } from './state';
import { LobbyScreen, GameScreen, FinishedScreen } from './components/screens';
import { GameMasterView } from './components/gm';
import './styles/globals.css';

function GameRouter() {
  const state = useGameState();

  // GM gets a different view during lobby and in-progress
  if (state.isGM && (state.gameStatus === 'LOBBY' || state.gameStatus === 'IN_PROGRESS')) {
    return <GameMasterView />;
  }

  switch (state.gameStatus) {
    case 'IN_PROGRESS':
      return <GameScreen />;
    case 'FINISHED':
      return <FinishedScreen />;
    case 'IDLE':
    case 'LOBBY':
    default:
      return <LobbyScreen />;
  }
}

function App() {
  return (
    <SocketProvider>
      <GameRouter />
    </SocketProvider>
  );
}

export default App;
