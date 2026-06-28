import { useEffect, useState } from 'react';
import { playSplash } from '../services/sound';

export default function SplashScreen() {
  const [phase, setPhase] = useState<'enter' | 'show' | 'exit'>('enter');
  const [show, setShow] = useState(true);

  useEffect(() => {
    playSplash();
    const t1 = setTimeout(() => setPhase('show'), 100);
    const t2 = setTimeout(() => setPhase('exit'), 2000);
    const t3 = setTimeout(() => setShow(false), 2700);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);

  if (!show) return null;

  return (
    <div style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'var(--bg-deep)',
      display: 'flex', flexDirection: 'column',
      alignItems: 'center', justifyContent: 'center',
      transition: 'opacity 0.5s ease',
      opacity: phase === 'exit' ? 0 : 1,
    }}>
      <div style={{
        width: 80, height: 80, borderRadius: 20,
        background: 'linear-gradient(135deg, var(--accent), var(--accent-dim))',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontFamily: 'Rajdhani, sans-serif', fontWeight: 700,
        fontSize: 40, color: '#fff',
        boxShadow: `0 0 60px var(--accent-glow), 0 0 120px rgba(255,109,0,0.15)`,
        animation: phase === 'enter' ? 'splashLogo 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) both' : 'none',
        transform: phase === 'show' ? 'scale(1)' : 'scale(0.8)',
        transition: 'transform 0.3s ease',
      }}>
        N
      </div>

      <div style={{
        marginTop: 24, fontSize: 28, fontWeight: 700,
        background: 'linear-gradient(135deg, var(--accent) 0%, #FF9A00 50%, var(--accent-dim) 100%)',
        backgroundSize: '200% auto',
        WebkitBackgroundClip: 'text',
        WebkitTextFillColor: 'transparent',
        backgroundClip: 'text',
        animation: phase === 'enter' ? 'splashText 0.6s ease 0.2s both' : 'none',
        letterSpacing: 2,
      }}>
        NEXPLAY
      </div>

      <div style={{
        marginTop: 8, fontSize: 13, color: 'var(--text-3)',
        fontFamily: 'JetBrains Mono, monospace', letterSpacing: 4,
        textTransform: 'uppercase',
        animation: phase === 'enter' ? 'splashText 0.6s ease 0.4s both' : 'none',
      }}>
        Game Launcher
      </div>

      <div style={{
        marginTop: 48, width: 200, height: 2,
        background: 'var(--bg-raised)', borderRadius: 1, overflow: 'hidden',
        animation: phase === 'enter' ? 'splashText 0.6s ease 0.6s both' : 'none',
      }}>
        <div style={{
          height: '100%', width: '40%',
          background: 'linear-gradient(90deg, var(--accent-dim), var(--accent), #FF9A00)',
          borderRadius: 1,
          animation: 'splashBar 1.5s ease-in-out 0.8s infinite',
        }} />
      </div>

      <style>{`
        @keyframes splashLogo {
          0% { opacity: 0; transform: scale(0.5) rotate(-10deg); }
          100% { opacity: 1; transform: scale(1) rotate(0deg); }
        }
        @keyframes splashText {
          0% { opacity: 0; transform: translateY(12px); }
          100% { opacity: 1; transform: translateY(0); }
        }
        @keyframes splashBar {
          0% { transform: translateX(-100%); width: 30%; }
          50% { width: 60%; }
          100% { transform: translateX(400%); width: 30%; }
        }
      `}</style>
    </div>
  );
}
