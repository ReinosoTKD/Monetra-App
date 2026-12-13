export type TransactionType = 'expense' | 'income'

export interface Transaction {
  id: string
  user_id?: string
  title: string
  amount: number
  type: TransactionType
  category: string
  transaction_date: string
  notes?: string | null
  created_at?: string
}

export interface Preferences {
  accent: string
  currency: string
  compact: boolean
  showChart: boolean
  showRecent: boolean
}

export const defaultPreferences: Preferences = {
  accent: '#8b7cff',
  currency: 'USD',
  compact: false,
  showChart: true,
  showRecent: true,
}
