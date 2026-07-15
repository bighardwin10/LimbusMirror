import { useState } from 'react'
import type { ThemeData } from './types'
import BasicSettings from './components/BasicSettings'
import GreetingSection from './components/GreetingSection'
import ClickItems from './components/ClickItems'
import NeglectItem from './components/NeglectItem'
import ExportButton from './components/ExportButton'
import './App.css'

const initialData: ThemeData = {
  name: '',
  textColor: '#000000',
  wallpaper: null,
  morning: { text: '', audio: null },
  noon: { text: '', audio: null },
  night: { text: '', audio: null },
  clickItems: [{ text: '', audio: null }],
  neglect: { text: '', audio: null },
}

function App() {
  const [data, setData] = useState<ThemeData>(initialData)

  return (
    <div className="app">
      <header className="app-header">
        <h1 className="app-title">主题制作器</h1>
        <p className="app-subtitle">可视化创建主题包，导出为 .7z 格式</p>
      </header>

      <main className="app-main">
        <BasicSettings data={data} onChange={setData} />
        <GreetingSection data={data} onChange={setData} />
        <ClickItems data={data} onChange={setData} />
        <NeglectItem data={data} onChange={setData} />
        <ExportButton data={data} />
      </main>

      <footer className="app-footer">
        <p>Theme Pack Maker &mdash; 基于 JS7z (7-Zip WebAssembly) 构建</p>
      </footer>
    </div>
  )
}

export default App
