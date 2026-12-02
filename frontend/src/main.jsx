import React from 'react';
import { createRoot } from 'react-dom/client';
import { Provider } from 'react-redux';
import { BrowserRouter } from 'react-router-dom';
import { store } from './store';
import { Shell } from './components/Shell.jsx';
import './style.css';
createRoot(document.getElementById('root')).render(<Provider store={store}><BrowserRouter><Shell /></BrowserRouter></Provider>);
