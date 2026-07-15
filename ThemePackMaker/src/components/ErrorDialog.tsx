import './ErrorDialog.css'

interface Props {
  errors: string[]
  onClose: () => void
}

export default function ErrorDialog({ errors, onClose }: Props) {
  return (
    <div className="dialog-overlay" onClick={onClose}>
      <div className="dialog" onClick={(e) => e.stopPropagation()}>
        <div className="dialog-header">
          <span className="dialog-icon">⚠️</span>
          <h3 className="dialog-title">导出失败</h3>
        </div>
        <div className="dialog-body">
          <p className="dialog-message">以下必填项尚未完成：</p>
          <ul className="error-list">
            {errors.map((err, i) => (
              <li key={i} className="error-item">{err}</li>
            ))}
          </ul>
        </div>
        <div className="dialog-footer">
          <button type="button" className="dialog-btn" onClick={onClose}>
            我知道了
          </button>
        </div>
      </div>
    </div>
  )
}
