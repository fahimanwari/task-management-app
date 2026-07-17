import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import './i18n';
import App from './App.jsx';
import { MembershipProvider } from './context/MembershipContext';
import { LanguageProvider } from './i18n/LanguageContext';

createRoot(document.getElementById('root')).render(
  <StrictMode>
    <LanguageProvider>
      <MembershipProvider>
        <App />
      </MembershipProvider>
    </LanguageProvider>
  </StrictMode>
);
