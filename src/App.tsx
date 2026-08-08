import { useState } from 'react'
import { BottomNav } from './navigation/BottomNav'
import type { TabId } from './navigation/tabs'
import { PracticeSection } from './screens/practice/PracticeSection'
import { DrillsSection } from './screens/drills/DrillsSection'
import { HistorySection } from './screens/history/HistorySection'
import { ProgressSection } from './screens/progress/ProgressSection'
import { SettingsSection } from './screens/settings/SettingsSection'
import { strings } from './strings'

function ActiveScreen({ tab }: { tab: TabId }) {
  switch (tab) {
    case 'practice':
      return <PracticeSection />
    case 'drills':
      return <DrillsSection />
    case 'history':
      return <HistorySection />
    case 'progress':
      return <ProgressSection />
    case 'settings':
      return <SettingsSection />
  }
}

function App() {
  const [activeTab, setActiveTab] = useState<TabId>('practice')

  return (
    <div className="app-shell">
      <header className="app-header">
        <span className="app-header__title">{strings.appName}</span>
      </header>
      <main className="app-content">
        <ActiveScreen tab={activeTab} />
      </main>
      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
    </div>
  )
}

export default App
