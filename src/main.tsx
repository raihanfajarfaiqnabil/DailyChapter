import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/figtree';
import { App } from './App';
import { migratePrivate } from './lib/pmo';
import './styles.css';
import { applyAccent } from './lib/accent';

applyAccent();
migratePrivate();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
