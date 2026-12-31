import { toKey } from './date';
import type { Data } from './types';

export const FREE_CHATS = 20;
export const EXTRA_CHATS = { count: 10, cost: 50 };
export const BOOST = { hours: 24, cost: 200 };

/** Jatah AI hari ini: gratis ditambah hasil tukar poin pada hari yang sama. */
export const chatQuota = (data: Data, today: string) =>
  FREE_CHATS + EXTRA_CHATS.count * Object.values(data.buys ?? {}).filter((b) => b.item === 'ai-chat' && toKey(new Date(b.at)) === today).length;
