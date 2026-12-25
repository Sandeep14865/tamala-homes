import { createRoot } from 'react-dom/client';
import App from './App.jsx';

export const show = () => createRoot(document.getElementById('root')).render(<App />);
