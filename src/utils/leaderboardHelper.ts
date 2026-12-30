import { RecordItem, Profile } from "@/types";

export interface BadgeInfo {
  userId: string;
  rank: number;
  badgeType: "blue" | "grey";
  monthName: string;
  consecutiveMonths: number;
  yearlyTopPerformances: number;
}

export interface MonthlyLeaderboardEntry {
  userId: string;
  name: string;
  codename: string;
  count: number;
}

const getYearMonthKey = (year: number | string, month: number | string): string =>
  `${year}-${String(month).padStart(2, "0")}`;

/**
 * Indexes all valid records in a single O(N) pass: "YYYY-MM" -> (userId -> count).
 */
function buildMonthlyCountsIndex(
  records: RecordItem[],
): Map<string, Map<string, number>> {
  const monthlyIndex = new Map<string, Map<string, number>>();

  for (const r of records) {
    if (!r.submitted_at || !r.user_id) continue;
    const date = new Date(r.submitted_at);
    if (isNaN(date.getTime())) continue;

    const key = getYearMonthKey(date.getFullYear(), date.getMonth() + 1);
    let counts = monthlyIndex.get(key);
    if (!counts) {
      counts = new Map<string, number>();
      monthlyIndex.set(key, counts);
    }
    counts.set(r.user_id, (counts.get(r.user_id) || 0) + 1);
  }

  return monthlyIndex;
}

function rankMonthFromCounts(
  counts: Map<string, number> | undefined,
  profilesList: Profile[],
): MonthlyLeaderboardEntry[] {
  if (!counts || counts.size === 0) return [];

  const ranked: MonthlyLeaderboardEntry[] = [];
  for (const p of profilesList) {
    const count = counts.get(p.id) || 0;
    if (count > 0) {
      ranked.push({
        userId: p.id,
        name: p.full_name || p.username,
        codename: p.username.toUpperCase(),
        count,
      });
    }
  }

  ranked.sort((a, b) => b.count - a.count || a.codename.localeCompare(b.codename));
  return ranked;
}

/**
 * Calculates leaderboard rankings for a specific month and year.
 */
export function getLeaderboardForMonth(
  records: RecordItem[],
  year: string,
  month: string, // '01' through '12'
  profilesList: Profile[],
): MonthlyLeaderboardEntry[] {
  const targetKey = getYearMonthKey(year, month);
  const counts = new Map<string, number>();

  for (const r of records) {
    if (!r.submitted_at || !r.user_id) continue;
    const date = new Date(r.submitted_at);
    if (isNaN(date.getTime())) continue;

    if (getYearMonthKey(date.getFullYear(), date.getMonth() + 1) === targetKey) {
      counts.set(r.user_id, (counts.get(r.user_id) || 0) + 1);
    }
  }

  return rankMonthFromCounts(counts, profilesList);
}

/**
 * Computes all top performer badges (for the previous calendar month)
 * and calculates streaks and annual wins in a single indexed pass over records.
 */
export function calculateTopPerformerBadges(
  records: RecordItem[],
  profilesList: Profile[],
): Record<string, BadgeInfo> {
  const badges: Record<string, BadgeInfo> = {};
  if (records.length === 0 || profilesList.length === 0) return badges;

  const today = new Date();
  const monthlyIndex = buildMonthlyCountsIndex(records);
  const top5Cache = new Map<string, Set<string>>();

  const getTop5SetForKey = (key: string): Set<string> => {
    const cached = top5Cache.get(key);
    if (cached) return cached;

    const rankings = rankMonthFromCounts(monthlyIndex.get(key), profilesList);
    const top5Set = new Set<string>(rankings.slice(0, 5).map((entry) => entry.userId));
    top5Cache.set(key, top5Set);
    return top5Set;
  };

  // Previous month parameters
  const prevMonthDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
  const prevKey = getYearMonthKey(prevMonthDate.getFullYear(), prevMonthDate.getMonth() + 1);
  const prevMonthName = prevMonthDate.toLocaleString("default", {
    month: "long",
  });

  const lastMonthRankings = rankMonthFromCounts(monthlyIndex.get(prevKey), profilesList);
  const top5LastMonth = lastMonthRankings.slice(0, 5);
  if (top5LastMonth.length === 0) return badges;

  // Pre-seed cache for previous month and all 12 months of the current year
  top5Cache.set(prevKey, new Set(top5LastMonth.map((u) => u.userId)));
  const currentYear = today.getFullYear();
  const currentYearTop5Sets = Array.from({ length: 12 }, (_, m) =>
    getTop5SetForKey(getYearMonthKey(currentYear, m + 1)),
  );

  top5LastMonth.forEach((user, index) => {
    const rank = index + 1;
    const badgeType = rank <= 3 ? ("blue" as const) : ("grey" as const);

    // Consecutive months streak ending at the previous month
    let consecutiveMonths = 0;
    const checkDate = new Date(prevMonthDate);

    while (true) {
      const key = getYearMonthKey(checkDate.getFullYear(), checkDate.getMonth() + 1);
      if (getTop5SetForKey(key).has(user.userId)) {
        consecutiveMonths++;
        checkDate.setMonth(checkDate.getMonth() - 1);
      } else {
        break;
      }
    }

    // Yearly Top 5 performances in the current calendar year
    let yearlyTopPerformances = 0;
    for (const monthTop5 of currentYearTop5Sets) {
      if (monthTop5.has(user.userId)) {
        yearlyTopPerformances++;
      }
    }

    badges[user.userId] = {
      userId: user.userId,
      rank,
      badgeType,
      monthName: prevMonthName,
      consecutiveMonths,
      yearlyTopPerformances,
    };
  });

  return badges;
}
