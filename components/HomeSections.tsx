import Image from "next/image";
import Link from "next/link";
import ContactForm from "./ContactForm";
import ServicesCarousel from "./ServicesCarousel";
import ProcessTimeline from "./ProcessTimeline";
import PortfolioMap from "./PortfolioMap";
import Metrics from "./Metrics";
import IndustriesAccordion from "./IndustriesAccordion";
import { PHONE_DISPLAY, PHONE_HREF, CONTACT_EMAIL } from "@/lib/company";

export const photo = (src: string) =>
  src.startsWith("/") ? src : `https://images.unsplash.com/${src}?auto=format&fit=crop&w=2048&q=80`;

const PHOTOS = {
  lift: "/images/team/hero-lift.jpg",
  rooftop: "/images/team/hero-rooftop.jpg",
  entrance: "/images/team/hero-entrance.jpg",
  industries: "/images/team/industries-entrance.jpg",
  exterior: "/film/stop1.jpg",
  electrical: "/images/team/electrical.jpg",
  plumbing: "/images/team/plumbing.jpg",
  drywall: "/images/team/drywall.jpg",
  flooring: "photo-1624574470112-46944be68409",
  painting: "photo-1693985120993-e9b203ce7631",
};

export function About() {
  return (
    <section id="about" className="x-section">
      <div className="x-wrap x-center" data-reveal>
        <h2 className="x-title">About RBF Maintenance</h2>
        <p className="x-slogan">One team, start to finish</p>
        <div className="x-about-text">
          <p>
            RBF Maintenance handles commercial maintenance and repairs for property and facility managers across
            Illinois, from single service calls to multi-site programs.
          </p>
          <p>
            One team schedules the work, does it and reports back with photos, so you never chase separate vendors
            for one problem.
          </p>
        </div>
      </div>
    </section>
  );
}

const SERVICES = [
  { name: "Electrical", trade: "Electrical", img: PHOTOS.electrical, pos: "55% 35%", text: "Panels, circuits, interior and exterior lighting, and troubleshooting." },
  { name: "Plumbing", trade: "Plumbing", img: PHOTOS.plumbing, pos: "55% 50%", text: "Leaks, drains, valves, fixtures, water heaters and restroom repairs." },
  { name: "HVAC", trade: "HVAC", img: PHOTOS.rooftop, pos: "72% 50%", text: "Repairs, preventive maintenance and rooftop or split-system replacement." },
  { name: "Flooring", trade: "Flooring", img: PHOTOS.flooring, pos: "50% 50%", text: "Tile, LVT, carpet tile and concrete, from repairs to full suites." },
  { name: "Painting", trade: "Painting", img: PHOTOS.painting, pos: "50% 50%", text: "Suites, corridors, common areas and exteriors, plus touch-ups between tenants." },
  { name: "Drywall and build-outs", trade: "Drywall and build-outs", img: PHOTOS.drywall, pos: "45% 40%", text: "Patches and water damage repair through framing, ceilings and suite finish-outs." },
  { name: "Fencing", trade: "Fencing", img: PHOTOS.exterior, pos: "50% 60%", text: "Fence and gate repairs and other fixes around the lot and the outside of the building." },
  { name: "General repairs", trade: "General repairs", img: PHOTOS.entrance, pos: "50% 40%", text: "Door closers, locks and hardware, storefront glass, ceiling tiles and punch lists." },
];

export function Services() {
  return (
    <section id="services" className="x-section x-dark x-svc-section">
      <ServicesCarousel
        items={SERVICES.map((s) => ({
          ...s,
          img: photo(s.img),
          link: `Request ${s.name === "HVAC" ? "HVAC" : s.name.toLowerCase()} service`,
        }))}
      />
      <div className="x-wrap">
        <p className="x-cards-note" data-reveal>
          Also covered: ceiling tiles, punch lists and tenant turn work.
        </p>
      </div>
    </section>
  );
}

export function Stats() {
  return (
    <section className="x-stats" aria-labelledby="stats-title">
      <Image src="/film/stop2.jpg" alt="" fill sizes="100vw" className="x-stats-bg" />
      <div className="x-stats-shade" aria-hidden="true" />
      <div className="x-wrap x-stats-grid">
        <div data-reveal>
          <p className="x-slogan x-slogan--left">How we work</p>
          <h2 id="stats-title" className="x-title">
            <span className="x-stats-line">One request.</span> <span className="x-stats-line x-accent">One team.</span>
          </h2>
          <p className="x-stats-text">
            You send the work order. We schedule it, manage it start to finish and send photos when it&apos;s done.
          </p>
        </div>
        <Metrics
          variant="big"
          items={[
            { value: 8, label: "Trades under one request" },
            { value: 6, label: "Industries served" },
            { value: 1, label: "Point of contact for every job" },
            { value: 100, suffix: "%", label: "Directly managed work" },
          ]}
        />
      </div>
    </section>
  );
}

export function Industries() {
  return (
    <section id="industries" className="x-section">
      <div className="x-wrap x-industries">
        <div className="x-industries-intro" data-reveal>
          <h2 className="x-title">Industries we serve</h2>
          <p className="x-slogan x-slogan--left">Work planned around your operation</p>
          <p className="x-body">
            Property and facility managers count on us to get work done without disrupting tenants, customers or
            operations.
          </p>
          <div className="x-photo x-industries-photo">
            <Image
              src={photo(PHOTOS.industries)}
              alt="RBF technician adjusting a door closer at an office building entrance"
              fill
              sizes="(max-width: 900px) 100vw, 460px"
              style={{ objectPosition: "86% 40%" }}
            />
          </div>
        </div>
        <div data-reveal>
          <IndustriesAccordion />
        </div>
      </div>
    </section>
  );
}

const STEPS = [
  ["Send the request", "Use the online form, call or email. Photos help us scope and price the job faster."],
  [
    "We confirm scope and schedule",
    "A coordinator calls you back, confirms site access and handles vendor paperwork before the visit.",
  ],
  ["We do the work", "We protect the work area during the job and clean up before we leave."],
  ["You get the closeout", "Every completed job comes with photos and service notes."],
];

export function Process() {
  return (
    <section id="how-it-works" className="x-section x-dark">
      <div className="x-wrap x-process">
        <div data-reveal>
          <h2 className="x-title x-title--left">How a job runs</h2>
          <p className="x-slogan x-slogan--left">One coordinator from first call to closeout</p>
          <ProcessTimeline steps={STEPS} />
        </div>
        <figure className="x-report" data-reveal>
          <div className="x-report-head">
            <span className="x-report-title">Closeout report</span>
            <span className="x-report-tag">Sample</span>
          </div>
          <dl className="x-report-meta">
            <div>
              <dt>Work order</dt>
              <dd>1042</dd>
            </div>
            <div>
              <dt>Trade</dt>
              <dd>HVAC</dd>
            </div>
            <div>
              <dt>Property</dt>
              <dd>Retail center, suite B</dd>
            </div>
            <div>
              <dt>Status</dt>
              <dd className="x-report-done">Completed</dd>
            </div>
          </dl>
          <div className="x-report-block">
            <h4>Work performed</h4>
            <p>
              Replaced the condenser fan motor on rooftop unit 3. Checked refrigerant pressures and cleaned the
              coils. Unit is cooling to setpoint.
            </p>
          </div>
          <div className="x-report-photo">
            <Image src={photo(PHOTOS.rooftop)} alt="" fill sizes="(max-width: 900px) 90vw, 420px" style={{ objectPosition: "72% 45%" }} />
            <span>6 photos attached</span>
          </div>
          <ul className="x-report-checks">
            <li>Work area cleaned</li>
            <li>Site contact signed off</li>
            <li>Photos and notes sent to the property manager</li>
          </ul>
          <figcaption className="sr-only">Sample of the closeout report you receive after every job</figcaption>
        </figure>
      </div>
    </section>
  );
}

export function Coverage() {
  return (
    <section id="coverage" className="x-section">
      <div className="x-wrap">
        <div className="x-center" data-reveal>
          <h2 className="x-title">Every site, every system</h2>
          <p className="x-slogan">One call to RBF</p>
          <p className="x-intro x-pf-intro">
            Serving the Chicago area, Rockford, Peoria, Springfield and Champaign, with more states coming. Pick a city and a part
            of the building to see who handles the work.
          </p>
        </div>
        <PortfolioMap />
      </div>
    </section>
  );
}

export function CtaBand() {
  const bg = `/_next/image?url=${encodeURIComponent(photo(PHOTOS.lift))}&w=1600&q=70`;
  return (
    <section className="x-band" style={{ ["--band-bg" as string]: `url("${bg}")` }}>
      <div className="x-band-shade" aria-hidden="true" />
      <div className="x-wrap x-center x-band-inner" data-reveal>
        <h2 className="x-title">Have a work order ready?</h2>
        <p className="x-band-text">Send it over with a few photos and a coordinator will call you to schedule it.</p>
        <div className="x-actions x-actions--center">
          <Link href="/request-service" className="x-btn x-btn--brass">
            Submit a work order
          </Link>
          <a href={PHONE_HREF} className="x-btn x-btn--outline-light">
            Call {PHONE_DISPLAY}
          </a>
        </div>
      </div>
    </section>
  );
}

export function Contact() {
  return (
    <section id="contact" className="x-section x-contact">
      <div className="x-wrap">
        <div className="x-center" data-reveal>
          <h2 className="x-title">Contact us</h2>
          <p className="x-slogan">Call for anything urgent</p>
        </div>
        <div className="x-contact-grid" data-reveal>
          <div className="x-contact-info">
            <a className="x-contact-phone" href={PHONE_HREF}>
              {PHONE_DISPLAY}
            </a>
            <dl className="x-contact-list">
              <div>
                <dt>Email</dt>
                <dd>
                  <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>
                </dd>
              </div>
              <div>
                <dt>Hours</dt>
                <dd>Monday to Friday. Emergency service available.</dd>
              </div>
              <div>
                <dt>Service area</dt>
                <dd>Illinois, with more states coming</dd>
              </div>
            </dl>
          </div>
          <div className="x-form-card">
            <ContactForm />
          </div>
        </div>
      </div>
      <div className="x-wordmark" aria-hidden="true">
        <svg viewBox="0 0 1200 150" preserveAspectRatio="xMidYMax meet">
          <defs>
            <linearGradient id="x-wm-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#1b2a41" stopOpacity="0.2" />
              <stop offset="1" stopColor="#1b2a41" stopOpacity="0.03" />
            </linearGradient>
          </defs>
          <text x="600" y="138" textAnchor="middle" textLength="1180" lengthAdjust="spacingAndGlyphs">
            RBF MAINTENANCE
          </text>
        </svg>
      </div>
    </section>
  );
}
