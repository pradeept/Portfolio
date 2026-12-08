import 'server-only';

const username = 'pradeept';
const contributionFeed = `https://github-contributions-api.jogruber.de/v4/${username}?y=last`;
export const githubProfile = `https://github.com/${username}`;

type Contribution = {
  date: string;
  count: number;
  level: 0 | 1 | 2 | 3 | 4;
};

export async function getGithubContributions(): Promise<Contribution[] | null> {
  try {
    const response = await fetch(contributionFeed, {
      next: { revalidate: 3600 },
      signal: AbortSignal.timeout(5000),
    });
    if (!response.ok) throw new Error(`Contribution feed returned ${response.status}`);

    const { contributions }: { contributions: Contribution[] } = await response.json();
    if (!Array.isArray(contributions) || contributions.length < 365) {
      throw new Error('Contribution feed returned less than a year of data');
    }

    const days = contributions.toSorted((a, b) => a.date.localeCompare(b.date));
    const start = Date.parse(days[0].date);
    const isComplete = days.every(({ date, count, level }, index) => {
      return (
        /^\d{4}-\d{2}-\d{2}$/.test(date) &&
        Date.parse(date) === start + index * 86_400_000 &&
        Number.isSafeInteger(count) &&
        count >= 0 &&
        Number.isInteger(level) &&
        level >= 0 &&
        level <= 4
      );
    });
    if (!isComplete) throw new Error('Contribution feed contained invalid calendar days');

    return days;
  } catch (error) {
    console.warn(
      'GitHub contributions unavailable:',
      error instanceof Error ? error.message : error,
    );
    return null;
  }
}
