import type { ReactNode } from 'react';

const REPO = 'https://github.com/laneconductor/laneconductor';
const link = 'underline underline-offset-4';

const Out = ({ href, children }: { href: string; children: ReactNode }) => <a className={link} href={href} target="_blank" rel="noreferrer">{children}</a>;

function Part({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h2 className="text-2xl font-extrabold">{title}</h2>
      <div className="mt-2 flex flex-col gap-2">{children}</div>
    </section>
  );
}

/** What a visitor agrees to, and what happens to their data. It says only what the code does; change both together. */
export function Terms() {
  return (
    <article className="flex max-w-prose flex-col gap-7">
      <div>
        <h1 className="text-4xl font-extrabold">Terms and privacy</h1>
        <p className="mt-2">For the web page LC Boardroom at app.laneconductor.com. By using it you agree to what is written here. Last changed 2 January 2027.</p>
      </div>
      <Part title="What it does">
        <p>It shows the LaneConductor files of a GitHub repository as an office. It only reads: it writes nothing to your repository.</p>
        <p>Its buttons open Claude on the web, or copy a message for it. Whether to send a message is your choice, and what you do in Claude is under Anthropic’s terms.</p>
      </Part>
      <Part title="Your data">
        <p>Your browser reads the repository from GitHub itself, and its files do not pass through a server of ours. Your requests to GitHub are under GitHub’s terms and privacy statement.</p>
        <p>This browser keeps the name of the last repository you opened without signing in, and the files it read from public repositories, so that the next visit downloads less. It also keeps the names of the repositories in My projects, until you remove them there; those added or shown while you are signed in are kept with your user name and shown to that account only. Clearing the site’s data in your browser removes what this browser keeps, and anyone who can use this browser can read it there.</p>
        <p>When you are signed in, we also keep your list of My projects, so that your other devices show it. It is one record in a Google Firebase database (Cloud Firestore) in the United States, filed under your GitHub account number. It holds the names of those repositories, as owner/name, private ones too if you add them: at most 50 names, and nothing else. Names that were added in this browser while nobody was signed in join the list of the next account that signs in here. When you remove a name, it is removed from the record, and a list with no names has no record.</p>
        <p>When you sign in, your GitHub token, your user name and the repository you chose stay in that tab; only My projects, described above, is kept longer. The sign-in ends after 8 hours, or when you close the tab. Files read with it are not written to your disk.</p>
        <p>One step of signing in passes through a small function of ours, because GitHub asks for a secret there. It trades the one-time code for your token, checks that your account is invited, and gives the token to your browser. It does not store or log them.</p>
        <p>To read or save your list, your browser sends your token and, when saving, the names to a second function of ours. It asks GitHub whose token it is, and does not store or log the token.</p>
        <p>For each sign-in, and each reading or saving of a list, the function writes a log line of what happened and why, for example refused because the account is not invited. A line holds no code, token, account number or user name, and no repository name or file content. Google Cloud keeps these lines.</p>
        <p>The page is hosted on Google Firebase, which keeps the usual request logs, such as your internet address and browser. The page has no analytics and no advertising, and sets no cookies of its own.</p>
      </Part>
      <Part title="Who can see what">
        <p>A public repository can be shown by anyone. A private one needs a GitHub sign-in, with your own access, and only in repositories the app is installed on. For now only invited accounts can sign in. The page shows your list of My projects to your account only; whoever runs the page can read the database it is kept in.</p>
      </Part>
      <Part title="No warranty">
        <p>The page is provided as it is, free and without any warranty. What it shows is a reading of files and can be wrong, old or incomplete, so check your repository before you act on it.</p>
        <p>As far as the law allows, we are not liable for any damage or loss from using the page. It can change or stop at any time.</p>
      </Part>
      <Part title="The software">
        <p>The source code is public, under the <Out href={`${REPO}/blob/main/LICENSE`}>Elastic License 2.0</Out>.</p>
      </Part>
      <Part title="Questions">
        <p>The page is run by the copyright holder named in that licence. Ask in the <Out href={`${REPO}/issues`}>issues of the repository</Out>. They are public, so write nothing private there.</p>
      </Part>
      <p><a className={link} href="/">Back to LC Boardroom</a></p>
    </article>
  );
}

/** Under every page. */
export function Foot() {
  return (
    <footer className="mt-12 flex flex-wrap gap-x-6 gap-y-2 border-t-2 border-ink/20 pt-4 text-ink/80">
      <a className={link} href="/?terms">Terms and privacy</a>
      <Out href={REPO}>LaneConductor on GitHub</Out>
    </footer>
  );
}
