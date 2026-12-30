import type { ActionEvent } from '@openuidev/react-lang'
import { BuiltinActionType } from '@openuidev/react-lang'
import { copyText } from '../lib/copy'
import { getHostHandlers } from './host'
import type { ToolProviderMap } from './tool-provider'

export type ActionHandlerResult =
  | { kind: 'none' }
  | { kind: 'to_assistant'; message: string; context?: unknown; formState?: Record<string, unknown> }
  | { kind: 'radar_changed' }
  | { kind: 'open_url'; url: string }

export async function handleDomainAction(
  event: ActionEvent,
  tools?: ToolProviderMap,
): Promise<ActionHandlerResult> {
  const handlers = getHostHandlers()

  if (event.type === BuiltinActionType.ContinueConversation || event.type === 'continue_conversation') {
    return {
      kind: 'to_assistant',
      message: String(event.params?.message ?? event.humanFriendlyMessage ?? ''),
      context: event.params?.context,
      formState: event.formState,
    }
  }

  if (event.type === BuiltinActionType.OpenUrl || event.type === 'open_url') {
    const url = String(event.params?.url ?? '')
    if (url) window.open(url, '_blank', 'noreferrer')
    return { kind: 'open_url', url }
  }

  if (event.type === 'CopyText') {
    const text = String(event.params?.text ?? '')
    if (text) {
      await copyText(text)
      handlers.onCopy?.(text)
    }
    return { kind: 'none' }
  }

  if (event.type === 'OpenTerm') {
    const termId = String(event.params?.termId ?? event.formState?.termId ?? '')
    if (termId) handlers.onOpenTerm?.(termId)
    return { kind: 'none' }
  }

  if (event.type === 'OpenCredits') {
    handlers.onOpenCredits?.()
    return { kind: 'none' }
  }

  if (event.type === 'ToggleRadarItem' && tools) {
    const itemId = String(
      event.params?.itemId ?? event.formState?.itemId ?? '',
    )
    if (itemId) {
      await tools.toggle_radar_item({ itemId })
      return { kind: 'radar_changed' }
    }
  }

  return { kind: 'none' }
}
