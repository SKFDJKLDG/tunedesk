import { ref, onMounted, onBeforeUnmount, watch } from '@common/utils/vueTools'
import { formatPlayTime2 } from '@common/utils/common'
import { appSetting } from '@renderer/store/setting'
import { play } from '@renderer/core/player/action'
import { center, nearest, returnDelay, seekSeconds } from '@renderer/core/lyricPosition'

export default ({ isPlay, lyric, playProgress }) => {
  const dom_lyric = ref(null)
  const dom_lyric_text = ref(null)
  const isMsDown = ref(false)
  const isStopScroll = ref(false)
  const timeStr = ref('')
  let lines = []
  let delay
  let timer
  let drag
  let target
  let destination

  const seconds = line => seekSeconds(line.time, lyric.offset, lyric.tempOffset, playProgress.maxPlayTime)
  const locate = () => {
    if (!isStopScroll.value) return
    const el = dom_lyric.value
    target = nearest(lines, el.scrollTop + el.clientHeight / 2)
    if (target) timeStr.value = formatPlayTime2(Math.round(seconds(target)))
  }
  const handleScrollLrc = () => {
    if (isStopScroll.value || !lines.length || !dom_lyric.value) return
    const el = dom_lyric.value
    el.scrollTo({ top: center(lines[lyric.line] ?? lines[0]) - el.clientHeight / 2, behavior: 'smooth' })
  }
  const resume = () => {
    clearTimeout(timer)
    destination = null
    isStopScroll.value = false
    handleScrollLrc()
  }
  const browse = () => {
    clearTimeout(timer)
    isStopScroll.value = !!lines.length
    locate()
    if (!drag) timer = setTimeout(resume, returnDelay)
  }
  const seek = line => {
    if (!line) return
    window.app_event.setProgress(seconds(line))
    if (!isPlay.value) play()
    resume()
  }
  const handleWheel = event => {
    const el = dom_lyric.value
    const delta = event.deltaY * [1, 24, el.clientHeight][event.deltaMode]
    destination = Math.max(0, Math.min(el.scrollHeight - el.clientHeight, (destination ?? el.scrollTop) + delta))
    el.scrollTo({ top: destination, behavior: Math.abs(delta) < 40 ? 'instant' : 'smooth' })
    browse()
  }
  const down = e => {
    if (e.button !== 0) return
    clearTimeout(timer)
    destination = null
    drag = { y: e.clientY, top: dom_lyric.value.scrollTop, line: e.target.closest('.line-content') }
    dom_lyric.value.setPointerCapture(e.pointerId)
  }
  const move = e => {
    if (!drag) return
    const delta = drag.y - e.clientY
    if (!isMsDown.value && Math.abs(delta) < 4) return
    isMsDown.value = true
    dom_lyric.value.scrollTop = drag.top + delta
    browse()
  }
  const up = e => {
    if (!drag) return
    const line = drag.line
    drag = null
    if (!isMsDown.value && line && e.type === 'pointerup') seek(line)
    else if (isStopScroll.value) browse()
    isMsDown.value = false
  }
  const render = () => {
    lines = lyric.lines.map(line => line.dom_line)
    dom_lyric_text.value.replaceChildren(...lines)
    resume()
  }
  const resize = new window.ResizeObserver(() => {
    if (isStopScroll.value) locate()
    else handleScrollLrc()
  })
  watch(() => lyric.lines, render)
  watch(() => lyric.line, (line, previous) => {
    clearTimeout(delay)
    if (line === previous + 1 && appSetting['playDetail.isDelayScroll']) delay = setTimeout(handleScrollLrc, 450)
    else handleScrollLrc()
  })
  onMounted(() => {
    render()
    resize.observe(dom_lyric.value)
    resize.observe(dom_lyric_text.value)
  })
  onBeforeUnmount(() => {
    resize.disconnect()
    clearTimeout(delay)
    clearTimeout(timer)
  })
  return {
    dom_lyric,
    dom_lyric_text,
    isStopScroll,
    isMsDown,
    timeStr,
    down,
    move,
    up,
    locate,
    handleWheel,
    handleSkipPlay: () => seek(target),
    handleScrollLrc,
  }
}
