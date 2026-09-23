import { Logger } from '@nestjs/common';

/**
 * Best-effort delivery wrapper. The transport already swallows SMTP failures,
 * so this guards the remaining path: programmer errors in template code. A
 * broken template must never fail the request that triggered the mail.
 */
export async function notifySafely(
  log: Logger,
  send: () => Promise<unknown>,
  label?: string,
): Promise<void> {
  try {
    await send();
  } catch (error) {
    log.warn(`${label ?? 'Mail'} failed: ${(error as Error).message}`);
  }
}
