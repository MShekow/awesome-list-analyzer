export type SenderLike = { id?: string; tab?: unknown } | undefined;

export function isContentScriptSender(sender: SenderLike, extensionId: string | undefined): boolean {
  return !!extensionId && sender?.id === extensionId && sender.tab != null;
}
