import type { LogEntry } from '../domain/log'
import { formatNumber } from './number'

/** "150 g", of "2 × snee (71 g)". */
export const quantityText = (entry: LogEntry) =>
  entry.unit === 'g' || entry.unit === 'ml'
    ? `${formatNumber(entry.quantity)} ${entry.unit}`
    : `${formatNumber(entry.quantity, 2)} × ${entry.unit} (${formatNumber(entry.amount)} ${entry.basis})`
