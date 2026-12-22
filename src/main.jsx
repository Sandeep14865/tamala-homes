import { createRoot } from 'react-dom/client';
import '@fontsource-variable/anek-latin/standard.css';
import App from './App.jsx';
import { startSmooth } from './smooth.js';
import './styles.css';

startSmooth();
createRoot(document.getElementById('root')).render(<App />);
