import Link from "next/link";
import { createPageMetadata } from "../page-metadata";

export const metadata = createPageMetadata({
  title: "About Discapp | Free Discord Tools for Communities",
  description: "Discover Discapp, a free, open-source Discord toolkit with 30+ tools for server owners, moderators, and communities, actively developed and growing.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main className="about-page">
      <header className="about-hero">
        <h1>About Discapp</h1>
        <p className="about-lede">
          Discapp is a free toolkit for Discord server owners, moderators, creators, and community members. With more than 30 tools in active development, our goal is to make it easier to build, manage, and improve your community.
        </p>
      </header>

      <div className="about-content">
        <section className="about-section" aria-labelledby="about-what-heading">
          <div className="about-section-heading">
            <h2 id="about-what-heading">What is Discapp?</h2>
          </div>
          <div className="about-copy">
            <p>
              We get it, running a Discord community can be challenging, and finding useful tools shouldn&apos;t be. Discapp brings all the utilities together in one place. Our tools are free, easy to use, and constantly improving everyday.
            </p>
            <p>
              We're proud to say that we've made the largest collection of Discord tools and that's not just a marketing claim! We're on a crusade constantly adding more features and tools to make Discapp better for you!
            </p>
          </div>
        </section>

        <section className="about-section" aria-labelledby="about-who-heading">
          <div className="about-section-heading">
            <h2 id="about-who-heading">Open source for everyone</h2>
          </div>
          <div className="about-copy">
            <p>
              <strong>Community-driven</strong> | Discapp is built by community members who care about Discord and the people who use it. We started the project in response to paywalls, limitations, and missing utilities we encountered elsewhere.
            </p>
            <p>
              <strong>Open source</strong> | Discapp is open source: anyone can inspect the code, contribute, or suggest improvements. Our Discord community welcomes feedback from everyone, including people who contribute code.
            </p>
            <p>
              <strong>Fully private</strong> | Almost all tools can be used without an account, and we process data on your device wherever possible.
            </p>
          </div>
        </section>

        <section className="about-section" aria-labelledby="about-resources-heading">
          <div className="about-section-heading">
            <h2 id="about-resources-heading">Explore Discapp</h2>
          </div>
          <div className="about-copy">
            <p>Browse the <Link href="/">full collection of Discord tools</Link>, read the <Link href="https://docs.discapp.org" target="_blank" rel="noopener noreferrer">documentation</Link>, or catch up on <Link href="/news">product news and updates</Link>.</p>
            <p>Questions, feedback, or an idea for a tool? Join the <Link href="https://discord.gg/zRrTVfuAMN" target="_blank" rel="noopener noreferrer">Discapp Discord community</Link>, explore the project on <Link href="https://github.com/discapp-project/web" target="_blank" rel="noopener noreferrer">GitHub</Link>, or <Link href="mailto:support@discapp.org">contact our support team</Link>.</p>
          </div>
        </section>
      </div>
    </main>
  );
}