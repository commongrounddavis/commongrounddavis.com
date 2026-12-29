import type { Route } from "./+types/join";
import { Faq } from "../components/faq";
import { JOIN_FAQ } from "../config/faq";
import { INTEREST_FORM_EMBED_URL, INTEREST_FORM_URL } from "../config/forms";
import { CO_PRESIDENT_ROLE, currentOfficers } from "../config/leadership";
import { pageMeta } from "../config/site";

export function meta(_: Route.MetaArgs) {
  return pageMeta({
    title: "Join",
    description:
      "Join Common Ground Davis, a UC Davis political debate club for students who disagree. Fill out the interest form to apply.",
    path: "/join",
  });
}

export default function Join(): React.ReactNode {
  const coPresidents = currentOfficers().filter(
    (o) => o.role === CO_PRESIDENT_ROLE && o.person.email,
  );

  return (
    <section className="home-section join-page">
      <h1>Join</h1>

      {INTEREST_FORM_URL ? (
        <>
          <p className="join-lead">
            We’re a registered student organization at UC Davis.
            <br />
            Fill out the form below to apply.
          </p>

          <div className="join-cta">
            <a
              href={INTEREST_FORM_URL}
              target="_blank"
              rel="noopener"
              className="button-brand"
            >
              Open in a new tab
            </a>
            <p className="join-embed-note">Form not loading? Use the button.</p>
          </div>

          <iframe
            src={INTEREST_FORM_EMBED_URL}
            title="Common Ground Davis interest form"
            className="join-embed"
            loading="lazy"
          >
            Loading…
          </iframe>
        </>
      ) : (
        <div className="prose-stack" style={{ marginTop: "1.5rem" }}>
          <p>Interest form coming soon. Meanwhile, email a Co-President:</p>
          <div className="contact-row">
            {coPresidents.map(({ person }) => (
              <a key={person.slug} href={`mailto:${person.email}`} target="_blank" rel="noopener">
                {person.name} ({person.email})
              </a>
            ))}
          </div>
        </div>
      )}

      <Faq items={JOIN_FAQ} title="Questions" />
    </section>
  );
}
