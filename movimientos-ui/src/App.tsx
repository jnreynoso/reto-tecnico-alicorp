import { MovementsPage } from './features/movements/MovementsPage'

export default function App() {
  const manualMode =
    new URLSearchParams(window.location.search).get('manual') === '1'
  return <MovementsPage manualMode={manualMode} />
}
