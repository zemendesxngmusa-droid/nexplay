import { useEffect, useRef, useState } from 'react';
import { useNavigationStore } from './store/useNavigationStore';
import { useSettingsStore } from './store/useSettingsStore';
import { useGamesStore } from './store/useGamesStore';
import gsap from 'gsap';
import Sidebar from './components/Sidebar';
import ThreeBackground from './components/ThreeBackground';
import SplashScreen from './components/SplashScreen';
import Dashboard from './pages/Dashboard';
import PS2Library from './pages/PS2Library';
import XboxLibrary from './pages/XboxLibrary';
import Downloads from './pages/Downloads';
import Settings from './pages/Settings';
import Toast from './components/Toast';
import { playNav } from './services/sound';
import { startAmbient, stopAmbient } from './services/ambient';
import { importGameDB } from './services/gameDbImport';
import './App.css';

function App() {
  const currentPage = useNavigationStore((s) => s.currentPage);
  const { settings, load: loadSettings } = useSettingsStore();
  const loadGames = useGamesStore((s) => s.load);
  const contentRef = useRef<HTMLDivElement>(null);
  const prevPageRef = useRef(currentPage);
  const [showSplash, setShowSplash] = useState(true);
  const ambientStarted = useRef(false);

  useEffect(() => {
    loadSettings();
    importGameDB().then(() => loadGames());
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => setShowSplash(false), 2700);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (settings.ambientMusic && !ambientStarted.current) {
      startAmbient();
      ambientStarted.current = true;
    } else if (!settings.ambientMusic && ambientStarted.current) {
      stopAmbient();
      ambientStarted.current = false;
    }
  }, [settings.ambientMusic]);

  useEffect(() => {
    if (currentPage !== prevPageRef.current) {
      prevPageRef.current = currentPage;
      playNav();

      if (contentRef.current) {
        const children = contentRef.current.children;
        if (children.length > 0) {
          const el = children[0] as HTMLElement;
          gsap.fromTo(el,
            { opacity: 0, y: 24, scale: 0.98, filter: 'blur(4px)' },
            { opacity: 1, y: 0, scale: 1, filter: 'blur(0px)', duration: 0.5, ease: 'power3.out' }
          );
        }
      }
    }
  }, [currentPage]);

  const renderPage = () => {
    switch (currentPage) {
      case 'dashboard': return <Dashboard />;
      case 'ps2': return <PS2Library />;
      case 'xbox360': return <XboxLibrary />;
      case 'downloads': return <Downloads />;
      case 'settings': return <Settings />;
    }
  };

  return (
    <>
      {showSplash && <SplashScreen />}
      <ThreeBackground />
      {settings.selectedWallpaper && (
        <div style={{
          position: 'fixed', inset: 0, zIndex: -1,
          backgroundImage: `url(/wallpapers/${settings.selectedWallpaper})`,
          backgroundSize: 'cover', backgroundPosition: 'center',
          backgroundAttachment: 'fixed',
          filter: 'brightness(0.25) saturate(0.5)',
        }} />
      )}
      <div className="app-layout">
        <Sidebar />
        <main className="main-content">
          <div ref={contentRef} key={currentPage}>
            {renderPage()}
          </div>
        </main>
        <Toast />
      </div>
    </>
  );
}

export default App;
