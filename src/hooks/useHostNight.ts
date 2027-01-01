import { useEffect, useState } from 'react'
import { getHostNight, subscribeHostNight } from '../openui/host'

/** Subscribe to OpenUI host night theme so sandboxes update without remount. */
export function useHostNight(): boolean {
  const [night, setNight] = useState(getHostNight)
  useEffect(() => subscribeHostNight(setNight), [])
  return night
}
