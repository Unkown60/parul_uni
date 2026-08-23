'use client';
import { useState } from 'react';
import TopStrip from '@/components/TopStrip';
import Navbar from '@/components/Navbar';
import Hero from '@/components/Hero';
import Stats from '@/components/Stats';
import Faculties from '@/components/Faculties';
import Placements from '@/components/Placements';
import Footer from '@/components/Footer';
import LoginModal from '@/components/LoginModal';
import NameEntry from '@/components/NameEntry';
import PortalInbox from '@/components/PortalInbox';

type AppState = 'idle' | 'modal' | 'name-entry' | 'active';

export default function HomePage() {
  const [appState, setAppState] = useState<AppState>('idle');
  const [displayName, setDisplayName] = useState('');

  function handleErpClick() {
    setAppState('modal');
  }

  function handleLoginSuccess() {
    setAppState('name-entry');
  }

  function handleLoginClose() {
    setAppState('idle');
  }

  function handleNameConfirm(name: string) {
    setDisplayName(name);
    setAppState('active');
  }

  function handleExit() {
    setDisplayName('');
    setAppState('idle');
  }

  // Active chat: full-screen portal replaces the page
  if (appState === 'active') {
    return <PortalInbox displayName={displayName} onExit={handleExit} />;
  }

  // Homepage (always rendered as the base)
  return (
    <>
      <TopStrip />
      <Navbar />
      <main>
        <Hero />
        <Stats />
        <Faculties />
        <Placements />
      </main>
      <Footer onErpClick={handleErpClick} />

      {/* Overlays */}
      {appState === 'modal' && (
        <LoginModal onSuccess={handleLoginSuccess} onClose={handleLoginClose} />
      )}
      {appState === 'name-entry' && (
        <NameEntry onConfirm={handleNameConfirm} />
      )}
    </>
  );
}
