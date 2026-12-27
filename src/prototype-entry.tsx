import React from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/plus-jakarta-sans';
import { Prototype } from './prototype/Prototype';
import './prototype/design.css';
import './prototype/responsive.css';
createRoot(document.getElementById('root')!).render(<React.StrictMode><Prototype /></React.StrictMode>);
import './prototype/studio.css';
