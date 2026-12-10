import { content as c } from "@/lib/content";
import ApplyButton from "@/components/ApplyButton";
import ApplyForm from "@/components/ApplyForm";
import ScrollTop from "@/components/ScrollTop";
import Image from "next/image";

export default function Home() {
  const mapUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(c.place)}`;
  return (
    <>
      <header className="nav">
        <a href="#top" className="logo">
          <Image src="/logo.png" alt="" width={40} height={40} className="logo-img" priority />
          <span>{c.name}</span>
        </a>
        <nav aria-label="Навігація">
          <a href="#about">Про захід</a>
          <a href="#program">Програма</a>
          <a href="#apply">Заявка</a>
        </nav>
        <div className="nav-right">
          <a className="nav-ig" href={c.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
            <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="3" width="18" height="18" rx="5" />
              <circle cx="12" cy="12" r="4" />
              <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
            </svg>
            <span className="nav-ig-text">Instagram</span>
          </a>
        </div>
      </header>

      <main id="top">
        <section className="hero">
          <h1>{c.title}</h1>
          <p className="meta">{c.date} · {c.age}</p>
          <p className="lead">{c.lead}</p>
          <p className="how">Запис за формою. Натисніть «Записатися» або читайте детальніше.</p>
          <div className="cta">
            <ApplyButton className="btn btn-big" />
            <a className="btn-ghost" href="#about">Детальніше</a>
          </div>
        </section>

        <section id="about" className="sec">
          <h2>Про захід</h2>
          {c.about.map((t) => <p key={t} className="prose">{t}</p>)}
          <dl className="facts">
            <div><dt>Коли</dt><dd>{c.date}</dd></div>
            <div className="fact-link">
              <dt>Де</dt>
              <dd>
                <a href={mapUrl} target="_blank" rel="noopener noreferrer">
                  <span>{c.place}</span>
                  <span className="hint">📍 Відкрити на карті</span>
                </a>
              </dd>
            </div>
            <div><dt>Для кого</dt><dd>{c.age}</dd></div>
          </dl>
          <p className="invite">{c.parentsInvite}</p>
        </section>

        <section id="program" className="sec sec-green">
          <h2>Що на вас чекає</h2>
          <ul className="grid">
            {c.program.map((p) => (
              <li key={p.title}>
                <span className="ico" aria-hidden="true">{p.icon}</span>
                <h3>{p.title}</h3>
                <p>{p.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <section id="apply" className="sec apply-section">
          <h2>Подати заявку</h2>
          <div className="apply-layout">
            <div className="apply-map">
              <iframe
                src={`https://www.google.com/maps?q=${encodeURIComponent(c.place)}&output=embed`}
                title={`Мапа розташування: ${c.place}`}
                loading="lazy"
                referrerPolicy="no-referrer-when-downgrade"
                allowFullScreen
              />
            </div>
            <div className="apply-form">
              <ApplyForm />
            </div>
          </div>
        </section>

      </main>

      <footer className="foot" id="contacts">
        <a className="nav-ig" href={c.instagram} target="_blank" rel="noopener noreferrer" aria-label="Instagram">
          <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="3" y="3" width="18" height="18" rx="5" />
            <circle cx="12" cy="12" r="4" />
            <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
          </svg>
          <span>Instagram</span>
        </a>
      </footer>
      <ScrollTop />
    </>
  );
}
