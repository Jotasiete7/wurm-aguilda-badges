export interface BadgeEntry {
  id: string;
  name: string;
  description: string;
  image_url: string;
  category: string;
  rarity: string;
  date_earned: string | null;
  source: string | null;
  owned: boolean;
  serial_number?: number;
  total_count?: number;
  max_supply?: number | null;
}

export interface WalletRpcResponse {
  user: {
    id: string;
    username: string;
    display_name: string | null;
    avatar: string | null;
  } | null;
  total_badges: number;
  badges: BadgeEntry[];
}

export interface RankedUser {
  id: string;
  name: string;
  discordName?: string;
  avatar: string | null;
  counts: {
    Lendaria: number;
    Epica: number;
    Rara: number;
    Comum: number;
  };
  totalScore: number;
  badgeCount: number;
  completion: number;
}
