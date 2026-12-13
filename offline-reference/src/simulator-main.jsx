import React from 'react';
import {createRoot} from 'react-dom/client';
import SimulatorApp from './sim/Simulator.jsx';
import './styles/raid.css';
import './styles/presentation.css';
import './styles/simulator.css';
createRoot(document.getElementById('root')).render(<SimulatorApp/>);
