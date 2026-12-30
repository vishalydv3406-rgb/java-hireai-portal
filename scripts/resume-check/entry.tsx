import {createRoot} from 'react-dom/client'
import Copilot from './src/Copilot'
createRoot(document.getElementById('root')).render(<Copilot {...window.fixture} pay={()=>''} openJob={()=>{}}/>)
