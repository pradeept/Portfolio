import { CollectorPostcard } from '@/components/interactive/collector-postcard';
import { StickyPost } from '@/components/interactive/sticky-post';
import { DoodleArrow, DoodleSpark } from '@/components/ui/doodles';
import { ContactLinks } from '@/components/portfolio/contact-links';
import { GithubActivity } from '@/components/portfolio/github-activity';
import { analyticsAttributes } from '@/lib/analytics';
import { konamiCode, konamiKeys } from '@/lib/konami';

export function ContactSection() {
  const stickyEndpoint =
    process.env.SUPABASE_URL?.trim() && process.env.SUPABASE_SECRET_KEY?.trim()
      ? '/api/notes'
      : undefined;

  return (
    <section className="contact" id="contact" aria-labelledby="contact-title">
      <div className="shell">
        <div className="postcard connect-card reveal">
          <span className="mono">06 / Connect</span>
          <div className="postage" aria-hidden="true">
            <span>
              <DoodleSpark />
            </span>
            ONE GOOD HELLO
          </div>
          <div className="postmark" aria-hidden="true" />
          <h2 id="contact-title">
            Let&apos;s <em>connect.</em>
          </h2>
          <p className="connect-note">
            One hello can open a new tab. <DoodleArrow />
          </p>
          <ContactLinks />
        </div>
        <StickyPost endpoint={stickyEndpoint} />
        <footer className="footer mono">
          <span>© 2026 Pradeep Tarakar / still collecting tabs</span>
          <div>
            <CollectorPostcard />
            <a
              href="mailto:hey@pradeept.dev"
              {...analyticsAttributes('contact_clicked', {
                location: 'footer',
                platform: 'email',
              })}
            >
              hey@pradeept.dev <DoodleArrow />
            </a>
            <a
              href="#top"
              {...analyticsAttributes('navigation_clicked', {
                location: 'footer',
                section: 'top',
                destination: '#top',
              })}
            >
              Back to top <DoodleArrow direction="up" />
            </a>
          </div>
          <div className="footer-notes">
            <GithubActivity />
            <figure className="arcade-doodle">
              <figcaption>
                <DoodleArrow direction="down-left" /> An arcade secret… (type the keys)
              </figcaption>
              <span className="arcade-keycaps" aria-hidden="true">
                {konamiCode.map((key, index) => (
                  <kbd key={`${key}-${index}`}>{konamiKeys[key].glyph}</kbd>
                ))}
              </span>
              <span className="sr-only">
                {konamiCode.map((key) => konamiKeys[key].label).join(', ')}
              </span>
            </figure>
          </div>
        </footer>
      </div>
    </section>
  );
}
