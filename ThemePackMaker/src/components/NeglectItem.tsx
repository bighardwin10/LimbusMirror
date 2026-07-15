import type { ThemeData } from '../types'
import AudioEntryCard from './AudioEntry'

interface Props {
  data: ThemeData
  onChange: (data: ThemeData) => void
}

export default function NeglectItem({ data, onChange }: Props) {
  function updateNeglect(entry: typeof data.neglect) {
    onChange({ ...data, neglect: entry })
  }

  return (
    <div className="card">
      <h2 className="card-title">闲置项</h2>
      <p className="card-desc">用户闲置时播放的台词和音效</p>
      <AudioEntryCard
        label="闲置"
        icon="💤"
        entry={data.neglect}
        onChange={updateNeglect}
      />
    </div>
  )
}
