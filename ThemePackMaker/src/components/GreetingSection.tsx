import type { ThemeData } from '../types'
import AudioEntryCard from './AudioEntry'
import './GreetingSection.css'

interface Props {
  data: ThemeData
  onChange: (data: ThemeData) => void
}

export default function GreetingSection({ data, onChange }: Props) {
  function updateMorning(entry: typeof data.morning) {
    onChange({ ...data, morning: entry })
  }
  function updateNoon(entry: typeof data.noon) {
    onChange({ ...data, noon: entry })
  }
  function updateNight(entry: typeof data.night) {
    onChange({ ...data, night: entry })
  }

  return (
    <div className="card">
      <h2 className="card-title">问候语</h2>
      <p className="card-desc">分别为早、午、晚设置问候文本和音效</p>

      <div className="greeting-grid">
        <AudioEntryCard
          label="早晨"
          icon="🌅"
          entry={data.morning}
          onChange={updateMorning}
        />
        <AudioEntryCard
          label="午间"
          icon="☀️"
          entry={data.noon}
          onChange={updateNoon}
        />
        <AudioEntryCard
          label="晚间"
          icon="🌙"
          entry={data.night}
          onChange={updateNight}
        />
      </div>
    </div>
  )
}
