import Link from 'next/link'
import { Bricolage_Grotesque, Public_Sans } from 'next/font/google'
import styles from '@/components/landing/landing.module.css'
import { HeroScene } from '@/components/landing/hero-scene'
import { FooterScene } from '@/components/landing/footer-scene'
import { SyncDemo } from '@/components/landing/sync-demo'
import { RedirectIfSignedIn } from '@/components/landing/redirect-if-signed-in'
import { ThemeSwitch } from '@/components/landing/theme-switch'

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display' })
const body = Public_Sans({ subsets: ['latin'], variable: '--font-body' })

const REPO_URL = 'https://github.com/AbhijeetP21/ClipSync'

function Grip() {
  return (
    <svg className={styles.grip} viewBox="0 0 24 24" aria-hidden="true">
      {[6, 12, 18].flatMap((y) =>
        [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.6" fill="currentColor" />),
      )}
    </svg>
  )
}

function PdfGlyph({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 60" aria-hidden="true" width="40" height="50">
      <path d="M4 2h28l12 12v42a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" style={{ fill: 'var(--paper)', stroke: 'var(--line-strong)', strokeWidth: 2 }} />
      <path d="M32 2v12h12" style={{ fill: 'none', stroke: 'var(--line-strong)', strokeWidth: 2 }} />
      <rect x="9" y="38" width="30" height="12" rx="3" style={{ fill: 'var(--accent)' }} />
      <text x="24" y="47.5" textAnchor="middle" fontSize="9" fontWeight="700" style={{ fill: 'var(--paper)' }}>PDF</text>
    </svg>
  )
}

export default function Home() {
  return (
    <div className={`${styles.page} ${display.variable} ${body.variable}`}>
      <RedirectIfSignedIn />

      {/* 1. Opening */}
      <header className={styles.stage}>
        <nav className={styles.menu} aria-label="Main">
          <Link href="/" rel="home" className={styles.brand}>
            ClipSync
          </Link>
          <div className={styles.menuLinks}>
            <a href="#demo">See it work</a>
            <a href={REPO_URL} target="_blank" rel="noopener noreferrer">
              Source
            </a>
            <Link href="/login">Sign in</Link>
          </div>
          <ThemeSwitch />
        </nav>
        <div className={styles.work}>
          <HeroScene />
        </div>
        <h1 className={styles.title}>Copy on your phone. Paste on your laptop.</h1>
        <div className={styles.side}>
          <p className={styles.context}>
            ClipSync keeps the text, code, images and PDFs you copy in one private clipboard
            (protected by database-level security) that updates on every device you sign in to.
          </p>
          <div className={styles.action}>
            <Link href="/login" className={styles.button}>
              Start syncing
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* 2. Live demo */}
        <section id="demo" className={styles.section} aria-labelledby="demo-title">
          <div className={styles.wrap}>
            <div className={styles.kindsHead}>
              <h2 id="demo-title" className={styles.heading}>
                Try it right here
              </h2>
              <p className={styles.lede}>
                Write something on the phone and send it. It lands at the top of the laptop&apos;s
                clipboard, ready to copy.
              </p>
            </div>
            <SyncDemo />
          </div>
        </section>

        {/* 3. What it holds */}
        <section id="kinds" className={styles.section} aria-labelledby="kinds-title">
          <div className={styles.wrap}>
            <div className={styles.kindsHead}>
              <h2 id="kinds-title" className={styles.heading}>
                Anything you copy, not just text
              </h2>
              <p className={styles.lede}>
                Paste an image or text straight onto the page, or pick files to upload. Several
                files sent together arrive as one batch.
              </p>
            </div>

            <ul className={styles.kinds}>
              <li className={styles.kind}>
                <h3 className={styles.kindName}>Text</h3>
                <p className={styles.kindText}>Notes, links, addresses and anything else you would otherwise message to yourself.</p>
                <div className={styles.sample}>
                  <div className={styles.sampleMeta}>
                    <span>Text</span>
                    <span>Sample</span>
                  </div>
                  <p>Flat 3B, 22 Harbour Road. Buzzer is broken, call when outside.</p>
                </div>
              </li>
              <li className={styles.kind}>
                <h3 className={styles.kindName}>Code</h3>
                <p className={styles.kindText}>Pick one of 21 languages and the snippet keeps its syntax highlighting.</p>
                <div className={styles.sample}>
                  <div className={styles.sampleMeta}>
                    <span>Python</span>
                    <span>Sample</span>
                  </div>
                  <pre className={styles.sampleCode}>
                    <span className={styles.tokKey}>def</span> slugify(title):{'\n'}
                    {'    '}<span className={styles.tokKey}>return</span> title.lower().replace(&quot; &quot;, &quot;-&quot;)
                  </pre>
                </div>
              </li>
              <li className={styles.kind}>
                <h3 className={styles.kindName}>Images</h3>
                <p className={styles.kindText}>Screenshots and photos up to 10 MB each, with a preview and a one-click copy back to your clipboard.</p>
                <div className={styles.sample}>
                  <div className={styles.sampleMeta}>
                    <span>screenshot.png</span>
                    <span>Sample</span>
                  </div>
                  <svg className={styles.sampleThumb} viewBox="0 0 320 120" aria-hidden="true">
                    <rect width="320" height="120" rx="6" style={{ fill: 'var(--line)' }} />
                    <rect x="16" y="16" width="120" height="10" rx="5" style={{ fill: 'var(--line-strong)' }} />
                    <rect x="16" y="40" width="180" height="64" rx="6" style={{ fill: 'var(--paper)' }} />
                    <rect x="212" y="40" width="92" height="64" rx="6" style={{ fill: 'var(--accent)', opacity: 0.85 }} />
                  </svg>
                </div>
              </li>
              <li className={styles.kind}>
                <h3 className={styles.kindName}>PDFs</h3>
                <p className={styles.kindText}>Read them in the app and download them on any device. Up to 10 MB each.</p>
                <div className={`${styles.sample} ${styles.sampleFile}`}>
                  <PdfGlyph />
                  <span>boarding-pass.pdf</span>
                </div>
              </li>
            </ul>
          </div>
        </section>

        {/* 4. Saved pages */}
        <section id="pages" className={`${styles.section} ${styles.band}`} aria-labelledby="pages-title">
          <div className={`${styles.wrap} ${styles.bandGrid}`}>
            <figure className={styles.savedPage} aria-label="Sample saved page">
              <div className={styles.savedHeader}>
                <p className={styles.savedTitle}>Apartment hunt</p>
                <span className={styles.savedTag}>Sample page</span>
              </div>
              <ol className={styles.notes}>
                <li className={styles.note}>
                  <Grip />
                  <div className={styles.noteBody}>
                    <p className={styles.noteKind}>Text</p>
                    <p className={styles.noteText}>Viewing Saturday 11:00, ask about the deposit</p>
                  </div>
                </li>
                <li className={`${styles.note} ${styles.noteDragging}`}>
                  <Grip />
                  <div className={styles.noteBody}>
                    <p className={styles.noteKind}>Image · being moved</p>
                    <p className={styles.noteText}>floor-plan.jpg</p>
                  </div>
                </li>
                <li className={styles.note}>
                  <Grip />
                  <div className={styles.noteBody}>
                    <p className={styles.noteKind}>PDF</p>
                    <p className={styles.noteText}>tenancy-checklist.pdf</p>
                  </div>
                </li>
              </ol>
            </figure>
            <div className={styles.bandCopy}>
              <h2 id="pages-title" className={styles.heading}>
                Keep the clips worth keeping
              </h2>
              <p className={styles.lede}>
                Your clipboard is for now. Saved pages are for later. Save any clip to a named page,
                drag notes into the order you want, and rename the page whenever you like.
              </p>
              <p className={styles.lede}>
                A saved note is its own copy, file included, so clearing your clipboard leaves it alone.
              </p>
            </div>
          </div>
        </section>

        {/* 5. Trash */}
        <section id="trash" className={styles.section} aria-labelledby="trash-title">
          <div className={`${styles.wrap} ${styles.trashGrid}`}>
            <div className={styles.trashFacts}>
              <h2 id="trash-title" className={styles.heading}>
                A week to undo a delete
              </h2>
              <p className={styles.lede}>
                Notes you delete from a saved page wait in the trash for 7 days, files included.
                Restore one with a click, or delete it for good. After 7 days it is removed.
              </p>
            </div>
            <div className={styles.record} aria-label="Sample note in the trash">
              <div className={styles.recordTop}>
                <PdfGlyph className={styles.recordIcon} />
                <div>
                  <p className={styles.recordName}>kitchen-measurements.pdf</p>
                  <p className={styles.recordMeta}>Deleted 2 days ago · 5 days left</p>
                </div>
              </div>
              <div className={styles.meter} aria-hidden="true">
                {Array.from({ length: 7 }, (_, i) => (
                  <span key={i} data-used={i < 2} />
                ))}
              </div>
              <div className={styles.recordActions}>
                <span className={styles.recordMeta}>Restore it, or delete it for good</span>
                <span className={styles.recordMeta}>Sample</span>
              </div>
            </div>
          </div>
        </section>

        {/* 6. Privacy */}
        <section id="privacy" className={styles.section} aria-labelledby="privacy-title">
          <div className={styles.wrap}>
            <h2 id="privacy-title" className={styles.heading}>
              Your clipboard is yours alone
            </h2>
            <dl className={styles.facts}>
              <div className={styles.fact}>
                <dt>Locked to your account</dt>
                <dd>
                  Every clip is tied to your account, and the database itself refuses to show it to
                  anyone else. This is enforced with Postgres row-level security, not just in the app.
                </dd>
              </div>
              <div className={styles.fact}>
                <dt>Private file storage</dt>
                <dd>
                  Images and PDFs sit in a private storage bucket under your account. The app opens
                  them with links that stop working after an hour.
                </dd>
              </div>
              <div className={styles.fact}>
                <dt>No password to leak</dt>
                <dd>Sign in with a link sent to your email, or with your Google account.</dd>
              </div>
            </dl>
          </div>
        </section>

        {/* 7. Compared with messaging yourself */}
        <section id="compare" className={styles.section} aria-labelledby="compare-title">
          <div className={styles.wrap}>
            <div className={styles.kindsHead}>
              <h2 id="compare-title" className={styles.heading}>
                Fewer steps than texting yourself
              </h2>
              <p className={styles.lede}>Moving one snippet from your phone to your laptop.</p>
            </div>
            <div className={styles.compare}>
              <div className={styles.route}>
                <div className={styles.routeHead}>
                  <h3 className={styles.routeName}>Messaging yourself</h3>
                  <span className={styles.routeCount}>5 steps</span>
                </div>
                <ol className={styles.steps}>
                  <li><span><span className={styles.device}>Phone:</span> open a chat app</span></li>
                  <li><span><span className={styles.device}>Phone:</span> find the chat with yourself</span></li>
                  <li><span><span className={styles.device}>Phone:</span> paste and send</span></li>
                  <li><span><span className={styles.device}>Laptop:</span> open the same chat</span></li>
                  <li><span><span className={styles.device}>Laptop:</span> find the message and copy it</span></li>
                </ol>
              </div>
              <div className={`${styles.route} ${styles.routeOurs}`}>
                <div className={styles.routeHead}>
                  <h3 className={styles.routeName}>ClipSync</h3>
                  <span className={styles.routeCount}>2 steps</span>
                </div>
                <ol className={styles.steps}>
                  <li><span><span className={styles.device}>Phone:</span> paste into ClipSync</span></li>
                  <li><span><span className={styles.device}>Laptop:</span> press Copy on the clip</span></li>
                </ol>
              </div>
            </div>
          </div>
        </section>

        {/* 8. Source and next step */}
        <section id="source" className={styles.section} aria-labelledby="source-title">
          <div className={`${styles.wrap} ${styles.closing}`}>
            <div className={styles.closingBlock}>
              <h2 id="source-title" className={styles.heading}>
                Read every line of it
              </h2>
              <p className={styles.lede}>
                ClipSync is built with Next.js and Supabase, and the full source is on GitHub with
                steps to run your own copy. The code is shared under CC BY-NC 4.0.
              </p>
              <p>
                <a className={styles.textLink} href={REPO_URL} target="_blank" rel="noopener noreferrer">
                  View the source on GitHub
                </a>
              </p>
            </div>
            <div className={styles.finalCall}>
              <p className={styles.finalTitle}>Sign in on two devices.</p>
              <p className={styles.lede}>
                Use the same email or Google account on each one, then copy something.
              </p>
              <div className={styles.finalActions}>
                <Link href="/login" className={styles.button}>
                  Start syncing
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Scenic footer */}
      <footer className={styles.footer}>
        <div className={styles.footerInner}>
          <div className={styles.footerTop}>
            <div>
              <p className={styles.footerName}>ClipSync</p>
              <p className={styles.footerLine}>A private clipboard that travels with you, from phone to laptop and back.</p>
            </div>
            <nav className={styles.footerNav} aria-label="Footer">
              <div>
                <p className={styles.footerGroup} id="fg-product">Product</p>
                <ul aria-labelledby="fg-product">
                  <li><a href="#demo">Try the demo</a></li>
                  <li><a href="#kinds">What it saves</a></li>
                  <li><a href="#pages">Saved pages</a></li>
                  <li><a href="#privacy">Privacy</a></li>
                </ul>
              </div>
              <div>
                <p className={styles.footerGroup} id="fg-project">Project</p>
                <ul aria-labelledby="fg-project">
                  <li><a href={REPO_URL} target="_blank" rel="noopener noreferrer">Source code</a></li>
                  <li><a href={`${REPO_URL}#quick-start`} target="_blank" rel="noopener noreferrer">Run your own</a></li>
                  <li><a href={`${REPO_URL}/issues`} target="_blank" rel="noopener noreferrer">Report a problem</a></li>
                </ul>
              </div>
              <div>
                <p className={styles.footerGroup} id="fg-account">Account</p>
                <ul aria-labelledby="fg-account">
                  <li><Link href="/login">Sign in</Link></li>
                </ul>
              </div>
            </nav>
          </div>
          <div className={styles.footerLegal}>
            <p>© 2026 ClipSync</p>
            <p>
              <a href={`${REPO_URL}/blob/main/LICENSE`} target="_blank" rel="noopener noreferrer">
                Code licence: CC BY-NC 4.0
              </a>
            </p>
          </div>
        </div>
        <FooterScene />
      </footer>
    </div>
  )
}
