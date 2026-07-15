import { useState, useRef, useCallback, useEffect } from 'react'
import { Turnstile } from '@marsidev/react-turnstile'
import type { ThemeData } from '../types'
import { validateTheme } from '../utils/validate'
import { createThemePack } from '../utils/sevenZip'
import ErrorDialog from './ErrorDialog'
import './ExportButton.css'

const TURNSTILE_SITE_KEY = '0x4AAAAAAD2OnwxgCcACoFcu'

interface Props {
  data: ThemeData
}

export default function ExportButton({ data }: Props) {
  const [errors, setErrors] = useState<string[]>([])
  const [exporting, setExporting] = useState(false)
  const [progress, setProgress] = useState('')
  const [verified, setVerified] = useState(false)
  const [showTurnstile, setShowTurnstile] = useState(false)
  const turnstileRef = useRef<React.ComponentRef<typeof Turnstile>>(null)
  const sectionRef = useRef<HTMLDivElement>(null)
  const lastScrollY = useRef(0)

  useEffect(() => {
    let ticking = false

    function handleScroll() {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          const currentY = window.scrollY
          const direction = currentY > lastScrollY.current ? 'down' : 'up'

          if (sectionRef.current) {
            const rect = sectionRef.current.getBoundingClientRect()
            const isVisible = rect.top < window.innerHeight && rect.bottom > 0

            if (direction === 'down' && isVisible) {
              setShowTurnstile(true)
            } else if (direction === 'up' || !isVisible) {
              setShowTurnstile(false)
            }
          }

          lastScrollY.current = currentY
          ticking = false
        })
        ticking = true
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleSuccess = useCallback(() => {
    setVerified(true)
  }, [])

  const handleExpire = useCallback(() => {
    setVerified(false)
  }, [])

  const handleError = useCallback(() => {
    setVerified(false)
  }, [])

  async function handleExport() {
    if (!verified) {
      setErrors(['请先完成人机验证'])
      return
    }

    const validationErrors = validateTheme(data)
    if (validationErrors.length > 0) {
      setErrors(validationErrors.map((e) => e.message))
      return
    }

    setExporting(true)
    setProgress('正在初始化...')

    try {
      await createThemePack(
        data,
        (msg) => setProgress(msg),
      )
      setProgress('导出完成！')
      setTimeout(() => {
        setExporting(false)
        setProgress('')
        turnstileRef.current?.reset()
        setVerified(false)
      }, 2000)
    } catch (err) {
      const msg = err instanceof Error ? err.message : '未知错误'
      setErrors([msg])
      setExporting(false)
      turnstileRef.current?.reset()
      setVerified(false)
    }
  }

  return (
    <>
      <div className="export-section" ref={sectionRef}>
        <div className={`turnstile-wrapper ${showTurnstile ? 'visible' : ''}`}>
          <Turnstile
            ref={turnstileRef}
            siteKey={TURNSTILE_SITE_KEY}
            onSuccess={handleSuccess}
            onExpire={handleExpire}
            onError={handleError}
            options={{ theme: 'light', size: 'normal' }}
          />
        </div>
        <button
          type="button"
          className={`export-btn ${exporting ? 'exporting' : ''}`}
          onClick={handleExport}
          disabled={exporting || !verified}
        >
          {exporting ? (
            <>
              <span className="spinner" />
              {progress || '正在导出...'}
            </>
          ) : (
            '📦 导出主题包'
          )}
        </button>
      </div>

      {errors.length > 0 && (
        <ErrorDialog errors={errors} onClose={() => setErrors([])} />
      )}
    </>
  )
}
