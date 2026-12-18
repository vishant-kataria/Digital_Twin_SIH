// One subscription per mounted view. An open socket alone isn't evidence of data.
export function subscribeTelemetry(id, onFrame, setOnline) {
  let socket, retry, watchdog
  let attempts = 0
  let stopped = false

  function disconnect() {
    clearTimeout(watchdog)
    if (socket) {
      socket.onopen = socket.onmessage = socket.onclose = socket.onerror = null
      socket.close()
      socket = null
    }
    if (stopped) return
    setOnline(false)
    const delay = Math.min(60000, 3000 * 2 ** attempts++)
    retry = setTimeout(connect, delay + Math.random() * 1000)
  }

  function connect() {
    if (stopped) return
    try {
      socket = new WebSocket(import.meta.env.VITE_WS_URL || 'ws://localhost:8000')
    } catch {
      disconnect()
      return
    }
    watchdog = setTimeout(disconnect, 75000)
    socket.onclose = socket.onerror = disconnect
    socket.onopen = () => {
      socket.send(JSON.stringify({ type: 'SELECT_DRONE', drone_id: id }))
      clearTimeout(watchdog)
      watchdog = setTimeout(disconnect, 15000)
    }
    socket.onmessage = ({ data }) => {
      let frame
      try { frame = JSON.parse(data) } catch { return }
      if (id === 'FLEET_RADAR') {
        if (!Array.isArray(frame?.fleet_status) || !frame.fleet_status.length ||
            !frame.fleet_status.every(item => typeof item?.id === 'string')) return
      } else if (frame?.drone_id !== id || !Number.isFinite(frame.telemetry?.rpm)) return
      clearTimeout(watchdog)
      watchdog = setTimeout(disconnect, 5000)
      attempts = 0
      onFrame(frame)
      setOnline(true)
    }
  }

  setOnline(false)
  connect()
  return () => {
    stopped = true
    clearTimeout(retry)
    disconnect()
  }
}
