import { Suspense, type CSSProperties } from 'react';
import { DoodleArrow } from '@/components/ui/doodles';
import { analyticsAttributes } from '@/lib/analytics';
import { getGithubContributions, githubProfile } from '@/lib/github-contributions';

const monthFormatter = new Intl.DateTimeFormat('en', { month: 'short', timeZone: 'UTC' });
const dateFormatter = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
const numberFormatter = new Intl.NumberFormat('en');

async function ContributionCalendar() {
  const days = await getGithubContributions();
  if (!days) return <p>Calendar temporarily unavailable.</p>;

  const firstWeekday = new Date(days[0].date).getUTCDay();
  const weekCount = Math.ceil((firstWeekday + days.length) / 7);
  const total = days.reduce((sum, { count }) => sum + count, 0);
  const gridStyle = { '--weeks': weekCount, '--start-row': firstWeekday + 1 } as CSSProperties;

  return (
    <>
      <div className="contribution-calendar" style={gridStyle} aria-hidden="true">
        <div className="contribution-months">
          {days.map(({ date }, index) => {
            if (!date.endsWith('-01')) return null;
            const week = Math.floor((firstWeekday + index) / 7) + 1;
            return (
              <span key={date} style={{ gridColumn: Math.min(week, weekCount - 2) }}>
                {monthFormatter.format(new Date(date))}
              </span>
            );
          })}
        </div>
        <div className="contribution-days">
          {days.map(({ date, count, level }) => (
            <span
              className="contribution-square"
              data-level={level}
              key={date}
              title={`${dateFormatter.format(new Date(date))} · ${count} ${count === 1 ? 'contribution' : 'contributions'}`}
            />
          ))}
        </div>
      </div>
      <div className="contribution-summary">
        <p>
          {numberFormatter.format(total)} {total === 1 ? 'contribution' : 'contributions'} in the
          last year
        </p>
        <span className="contribution-legend" aria-hidden="true">
          Less
          {[0, 1, 2, 3, 4].map((level) => (
            <span className="contribution-square" data-level={level} key={level} />
          ))}
          More
        </span>
      </div>
    </>
  );
}

export function GithubActivity() {
  return (
    <figure className="github-activity" aria-labelledby="github-activity-title">
      <figcaption id="github-activity-title">
        <a
          href={githubProfile}
          {...analyticsAttributes('profile_clicked', {
            location: 'footer',
            platform: 'github',
            destination: githubProfile,
          })}
          target="_blank"
          rel="noopener noreferrer"
        >
          GitHub activity <DoodleArrow />
        </a>
        <span className="margin-note" aria-hidden="true">
          some tabs became code <DoodleArrow direction="down-left" />
        </span>
      </figcaption>
      <Suspense fallback={<p role="status">Loading GitHub activity…</p>}>
        <ContributionCalendar />
      </Suspense>
    </figure>
  );
}
