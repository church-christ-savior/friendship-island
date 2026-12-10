import { content as c } from "@/lib/content";
import ApplyButton from "@/components/ApplyButton";
import ApplyForm from "@/components/ApplyForm";
import ScrollTop from "@/components/ScrollTop";
import Image from "next/image";

function TelegramIcon() {
  return (
    <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
      <circle cx="12" cy="12" r="12" fill="#229ED9" />
      <path
        d="m18.9 6.1-2.4 11.3c-.18.8-.66 1-1.34.58l-3.7-2.73-1.79 1.73c-.2.2-.37.37-.75.37l.27-3.4 6.54-5.91c.28-.25-.06-.39-.43-.14l-8.08 5.09-3.48-1.09c-.76-.24-.77-.76.16-1.12L17.48 5.6c.67-.25 1.58.16 1.42.5Z"
        fill="#fff"
      />
    </svg>
  );
}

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
          <a href="#program">На дітей чекає</a>
          <a href="#apply">Реєстрація</a>
          <a href="#contacts">Контакти</a>
        </nav>
        <div className="nav-right">
          <a className="nav-ig" href={c.telegram} target="_blank" rel="noopener noreferrer" aria-label="Telegram-бот">
            <TelegramIcon />
            <span className="nav-ig-text">Telegram</span>
          </a>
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
          <p className="lead">{c.lead}</p>
          <p className="meta">
            <span>{c.date}</span>
          </p>
          <p className="lead">{c.place}</p>
          <p className="how">Запрошуємо провести разом особливий різдвяний день!</p>
          <div className="cta">
            <ApplyButton className="btn btn-big" date={c.date} place={c.place}>Реєстрація через форму →</ApplyButton>
            <a className="btn-ghost" href={c.telegram} target="_blank" rel="noopener noreferrer">Реєстрація через Telegram-бот →</a>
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
          <h2>На дітей чекає!</h2>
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
          <h2>Станьте частиною нашого свята!</h2>
          <p>Щоб зареєструватися, заповніть форму або скористайтеся Telegram-ботом.</p>
          <div className="cta">
            <ApplyButton className="btn btn-big" date={c.date} place={c.place}>Реєстрація через форму →</ApplyButton>
            <a className="btn-ghost" href={c.telegram} target="_blank" rel="noopener noreferrer">Реєстрація через Telegram-бот →</a>
          </div>
          <div className="apply-layout">
            <div className="apply-map">
              <h2>Як нас знайти?</h2>
              <p>{c.place}</p>
              <a className="hint" href={mapUrl} target="_blank" rel="noopener noreferrer">Подивитися на карті →</a>
              <iframe
                src="https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d2599.2037054850302!2d23.510884099999995!3d49.3482929!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x473a4ea4001b86c5%3A0x44f6c52610ef565d!2z0KbQtdGA0LrQstCwINGU0LLQsNC90LPQtdC70YzRgdGM0LrQuNGFINGF0YDQuNGB0YLQuNGP0L0t0LHQsNC_0YLQuNGB0YLRltCy!5e0!3m2!1suk!2sua!4v1796861944225!5m2!1suk!2sua"
                title={`Мапа розташування: ${c.place}`}
                loading="lazy"
                referrerPolicy="strict-origin-when-cross-origin"
                allowFullScreen
              />
            </div>
            <div className="apply-form">
              <h2>Реєстрація на різдвяну зустріч</h2>
              <ApplyForm date={c.date} place={c.place} />
              <p className="apply-alternative">
                Або <a href={c.telegram} target="_blank" rel="noopener noreferrer">зареєструйтеся через Telegram-бот</a>.
              </p>
            </div>
          </div>
        </section>

      </main>

      <footer className="foot" id="contacts">
        <a className="nav-ig" href={c.telegram} target="_blank" rel="noopener noreferrer" aria-label="Telegram-бот">
          <TelegramIcon />
          <span>Telegram-бот</span>
        </a>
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
