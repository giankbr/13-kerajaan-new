import { About } from "./components/About";
import { GameScreen } from "./components/GameScreen";
import { Home } from "./components/Home";
import { HotseatSetup } from "./components/HotseatSetup";
import { Lobby } from "./components/Lobby";
import { OnlineSetup } from "./components/OnlineSetup";
import { Victory } from "./components/Victory";
import { useGameStore } from "./store/gameStore";
import { KingSelect } from "./world/KingSelect";
import { PortraitStudio } from "./world/portraits";
import { WorldScreen } from "./world/WorldScreen";

export default function App() {
  return (
    <>
      <Screens />
      <PortraitStudio />
    </>
  );
}

function Screens() {
  const screen = useGameStore((s) => s.screen);

  switch (screen) {
    case "home":
      return <Home />;
    case "about":
      return <About />;
    case "setup-hotseat":
      return <HotseatSetup />;
    case "setup-online":
      return <OnlineSetup />;
    case "lobby":
      return <Lobby />;
    case "game":
      return <GameScreen />;
    case "king-select":
      return <KingSelect />;
    case "world":
      return <WorldScreen />;
    case "victory":
      return <Victory />;
    default:
      return <Home />;
  }
}
