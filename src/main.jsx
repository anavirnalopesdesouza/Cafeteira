import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import LegalReader from './components/LegalReader.jsx';
import './styles/main.css';
import './styles/commerce.css';
import './styles/experience.css';
import './styles/service.css';

createRoot(document.getElementById('root')).render(<React.StrictMode><LegalReader><App /></LegalReader></React.StrictMode>);
