import { createRoot } from 'react-dom/client'
import { App } from './App'
import './styles.css'

// StrictMode не включён намеренно: в режиме разработки он дважды запускает эффекты,
// а окна и экран настроек добавляют шаг в историю браузера (кнопка «Назад» на Android).
createRoot(document.getElementById('root')!).render(<App />)
