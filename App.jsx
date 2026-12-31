import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { content as c, portraitImage, projectImages, tr } from './content.js';
import { createPortfolioMotion } from './motion.js';

const languages = ['uz', 'en', 'ru'];
const greetings = ['Salom', 'Hello', 'Bonjour', 'Hola', 'Ciao', 'Hallo', 'Merhaba', 'Привет', 'Olá', 'Salom'];
const labels = {
  uz: { nav: 'Navigatsiya', language: 'Til', filter: 'Loyiha yo‘nalishlari', close: 'Yopish', open: 'Rasmni kattalashtirish' },
  en: { nav: 'Navigation', language: 'Language', filter: 'Project categories', close: 'Close', open: 'Enlarge image' },
  ru: { nav: 'Навигация', language: 'Язык', filter: 'Категории проектов', close: 'Закрыть', open: 'Увеличить изображение' },
};
const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const getLanguage = () => {
  try {
    const saved = localStorage.getItem('anvarov-language');
    return languages.includes(saved) ? saved : 'uz';
  } catch { return 'uz'; }
};

function Arrow({ character = '↗' }) {
  return <span aria-hidden="true">{character}</span>;
}

function ActionLink({ link, language, className = 'btn', external = false, arrow = true }) {
  return (
    <a className={className} href={link.url} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      <span>{tr(link.label, language)}</span>{arrow && <Arrow />}
    </a>
  );
}

function SectionTitle({ title, language }) {
  return <h2 className="mask-title"><span>{tr(title, language)}</span></h2>;
}

function Chips({ items, language }) {
  return <ul className="chips">{items.map((item, i) => <li key={i}>{tr(item, language)}</li>)}</ul>;
}

function Navigation({ language, setLanguage }) {
  return (
    <header className="topbar">
      <div className="scroll-progress" aria-hidden="true"><span /></div>
      <nav className="nav wrap" aria-label={labels[language].nav}>
        <a className="brand" href="#home"><span className="brand-mark" aria-hidden="true">A</span> ANVAROV<i>.</i></a>
        <div className="links">
          {c.nav.map(item => <a key={item.id} href={`#${item.id}`}><span>{tr(item.label, language)}</span></a>)}
        </div>
        <div className="language" aria-label={labels[language].language}>
          {languages.map(item => <button key={item} type="button" aria-pressed={item === language} onClick={() => setLanguage(item)}>{item.toUpperCase()}</button>)}
        </div>
      </nav>
    </header>
  );
}

function Hero({ language }) {
  return (
    <>
      <section id="home" className="hero">
        <div className="hero-copy">
          <p className="hero-name">{c.hero.name}</p>
          <h1>{c.hero.title} <span className="accent">{c.hero.subtitle}</span></h1>
          <p className="slogan"><span>{tr(c.hero.slogan, language)}</span></p>
          <div className="buttons">
            <ActionLink link={c.hero.buttons[0]} language={language} />
            <ActionLink link={c.hero.buttons[1]} language={language} className="btn secondary" arrow={false} />
          </div>
        </div>
        <figure className="portrait">
          <img id="photo" src={portraitImage} width="1254" height="1254" alt={c.hero.name} />
          <img className="mono" src={portraitImage} alt="" aria-hidden="true" width="1254" height="1254" />
        </figure>
      </section>
      <div className="hero-foot">
        <div><b><span>{tr(c.hero.experience, language)}</span></b> · <span>{tr(c.hero.experienceLabel, language)}</span></div>
        <div><span>{tr(c.hero.specialties, language)}</span></div>
        <a className="scroll-cue" href="#about"><span>{tr(c.hero.scroll, language)}</span><span className="scroll-arrow" aria-hidden="true">↓</span></a>
      </div>
    </>
  );
}

function About({ language }) {
  return (
    <section className="section about-grid" id="about">
      <div>
        <SectionTitle title={c.about.title} language={language} />
        <div className="stats">
          {c.about.stats.map(stat => <div className="stat" key={stat.value}><strong>{stat.value}</strong><span>{tr(stat.label, language)}</span></div>)}
        </div>
      </div>
      <div className="prose reveal">
        {c.about.paragraphs.map((paragraph, i) => <p className={i === 0 ? 'lead' : undefined} key={i}>{tr(paragraph, language)}</p>)}
      </div>
    </section>
  );
}

function Skills({ language }) {
  return (
    <section className="section" id="skills">
      <div className="section-header"><SectionTitle title={c.skills.title} language={language} /></div>
      <div className="skill-grid">
        {c.skills.groups.map((group, i) => <div className="skill reveal" key={i}><h3>{tr(group.title, language)}</h3><Chips items={group.items} language={language} /></div>)}
      </div>
    </section>
  );
}

function ProjectCard({ item, language, hidden, onPreview }) {
  return (
    <article className="project reveal" id={`project-${item.id}`} data-kind={item.kind} hidden={hidden}>
      <button type="button" className="cover" aria-label={`${labels[language].open}: ${tr(item.title, language)}`} onClick={() => onPreview(item)}>
        <img src={projectImages[item.id]} alt="" loading="lazy" />
        <span className="cover-label">{tr(c.projects.reference, language)}</span>
        <span className="zoom" aria-hidden="true">↗</span>
      </button>
      <div className="project-body">
        <div className="project-type"><span>{tr(item.category, language)}</span>{item.status && <span className="status">{tr(item.status, language)}</span>}</div>
        <h3>{tr(item.title, language)}</h3>
        <p className="desc">{tr(item.desc, language)}</p>
        <Chips items={item.tech} language={language} />
        <div className="project-actions">
          {item.link && <ActionLink link={item.link} language={language} className="btn small" external />}
          {item.details && <details className="details"><summary>{tr(c.projects.detailsLabel, language)}</summary><p>{tr(item.details, language)}</p></details>}
        </div>
      </div>
    </article>
  );
}

function Projects({ language, filter, setFilter, onPreview }) {
  const grid = useRef(null);
  const previous = useRef(filter);
  useEffect(() => {
    if (previous.current === filter) return;
    previous.current = filter;
    const cards = [...grid.current.querySelectorAll('.project:not([hidden])')];
    cards.forEach(card => {
      card.classList.add('visible');
      if (!reduceMotion() && card.animate) card.animate(
        [{ opacity: .4, transform: 'translateY(9px)' }, { opacity: 1, transform: 'translateY(0)' }],
        { duration: 340, easing: 'cubic-bezier(.2,.75,.23,1)' },
      );
    });
  }, [filter]);
  return (
    <section className="section" id="work">
      <div className="section-header">
        <SectionTitle title={c.projects.title} language={language} />
        <div className="filter" aria-label={labels[language].filter}>
          {c.projects.filters.map(item => <button key={item.id} type="button" aria-pressed={item.id === filter} onClick={() => setFilter(item.id)}>{tr(item.label, language)}</button>)}
        </div>
      </div>
      <div className="project-grid" ref={grid}>
        {c.projects.items.map(item => <ProjectCard key={item.id} item={item} language={language} hidden={filter !== 'all' && filter !== item.kind} onPreview={onPreview} />)}
      </div>
    </section>
  );
}

function Creator({ language }) {
  return (
    <section className="section" id="creator">
      <div className="section-header"><SectionTitle title={c.creator.title} language={language} /></div>
      <div className="creator-card reveal">
        <div className="creator-copy">
          <p className="creator-role">{tr(c.creator.role, language)}</p>
          <h3>{c.creator.name}</h3>
          <p className="creator-slogan">{tr(c.creator.slogan, language)}</p>
          <p>{tr(c.creator.desc, language)}</p>
          <ActionLink link={c.creator.link} language={language} external />
        </div>
        <div className="creator-logo" aria-hidden="true"><span className="play" /></div>
      </div>
    </section>
  );
}

function Achievements({ language }) {
  return (
    <section className="section achievement-grid" id="achievements">
      <div><SectionTitle title={c.achievements.title} language={language} /></div>
      <ul className="activity-list reveal">{c.achievements.items.map((item, i) => <li key={i}><span>{tr(item, language)}</span></li>)}</ul>
    </section>
  );
}

function Contact({ language }) {
  return (
    <section className="contact" id="contact">
      <div><SectionTitle title={c.contact.title} language={language} /><p>{tr(c.contact.desc, language)}</p></div>
      <div className="socials">
        {c.contact.socials.map(item => <a className="social" key={item.url} href={item.url} target="_blank" rel="noopener noreferrer">
          <span className="social-icon" aria-hidden="true">{item.icon}</span>
          <span><b>{item.name}</b><small>{item.handle}</small></span><span className="arrow" aria-hidden="true">↗</span>
        </a>)}
      </div>
    </section>
  );
}

function Footer({ language, onReplay, introActive }) {
  return (
    <footer className="footer">
      <span>{c.footer.copyright}</span>
      <button id="again" type="button" disabled={introActive} onClick={onReplay}>{tr(c.footer.replay, language)}</button>
      <a href="#home"><span>{tr(c.footer.top, language)}</span> ↑</a>
    </footer>
  );
}

function Intro({ onRevealStart, onDone }) {
  const [word, setWord] = useState(greetings[0]);
  const overlay = useRef(null);
  useEffect(() => {
    let timer, animation, finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(timer);
      clearTimeout(failsafe);
      onDone();
    };
    const failsafe = setTimeout(finish, 5800);
    if (reduceMotion()) { finish(); return () => clearTimeout(failsafe); }
    let i = 0;
    function step() {
      if (i >= greetings.length) {
        onRevealStart();
        if (!overlay.current?.animate) { finish(); return; }
        animation = overlay.current.animate(
          [{ transform: 'translateY(0)', clipPath: 'ellipse(150% 112% at 50% 0%)' }, { transform: 'translateY(-105%)', clipPath: 'ellipse(75% 100% at 50% 0%)' }],
          { duration: 950, easing: 'cubic-bezier(.76,0,.24,1)', fill: 'forwards' },
        );
        animation.onfinish = finish;
        return;
      }
      setWord(greetings[i++]);
      timer = setTimeout(step, i === 1 || i === greetings.length ? 580 : 215);
    }
    step();
    return () => {
      finished = true;
      clearTimeout(timer);
      clearTimeout(failsafe);
      if (animation) { animation.onfinish = null; animation.cancel(); }
    };
  }, [onRevealStart, onDone]);
  return <div ref={overlay} id="intro" aria-hidden="true"><span id="word">{word}</span></div>;
}

function PreviewDialog({ project, language, onClose }) {
  const dialog = useRef(null);
  useLayoutEffect(() => {
    if (project && !dialog.current.open) dialog.current.showModal();
    if (!project && dialog.current.open) dialog.current.close();
  }, [project]);
  return (
    <dialog ref={dialog} id="preview" aria-labelledby="preview-title" onClose={onClose} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="preview-top">
        <h3 id="preview-title">{project ? tr(project.title, language) : ''}</h3>
        <button type="button" aria-label={labels[language].close} onClick={onClose}>×</button>
      </div>
      <img className="preview-image" src={project ? projectImages[project.id] : undefined} alt="" />
      <p className="preview-note">{tr(c.previewNote, language)}</p>
    </dialog>
  );
}

function Cursor({ language }) {
  return <div className="pointer-follower" aria-hidden="true"><div className="pointer-ring"><div className="pointer-label"><span className="pointer-arrow">↗</span><span>{tr(c.cursor, language)}</span></div></div></div>;
}

export default function App() {
  const [language, setLanguage] = useState(getLanguage);
  const [filter, setFilter] = useState('all');
  const [preview, setPreview] = useState(null);
  const [introActive, setIntroActive] = useState(() => !reduceMotion());
  const [arrived, setArrived] = useState(() => reduceMotion());
  const [introKey, setIntroKey] = useState(0);
  const motion = useRef(null);

  useEffect(() => {
    document.documentElement.lang = language;
    document.title = language === 'ru' ? 'Анваров Мухаммадамин — Full Stack Developer & AI Engineer' : 'Anvarov Muhammadamin — Full Stack Developer & AI Engineer';
    try { localStorage.setItem('anvarov-language', language); } catch { /* storage is optional */ }
    motion.current?.refresh();
  }, [language]);

  useLayoutEffect(() => {
    document.body.classList.toggle('intro-running', introActive);
    motion.current?.refresh();
    return () => document.body.classList.remove('intro-running');
  }, [introActive]);

  useEffect(() => {
    const engine = createPortfolioMotion();
    motion.current = engine;
    return () => { engine.destroy(); motion.current = null; };
  }, []);

  useEffect(() => { motion.current?.refresh(); }, [filter]);

  const revealHero = useCallback(() => setArrived(true), []);
  const finishIntro = useCallback(() => { setArrived(true); setIntroActive(false); }, []);
  const replayIntro = useCallback(() => {
    motion.current?.pause();
    window.scrollTo({ top: 0, behavior: 'instant' });
    if (reduceMotion()) { setArrived(true); return; }
    setArrived(false); setIntroActive(true); setIntroKey(key => key + 1);
  }, []);
  const openPreview = useCallback(project => { motion.current?.pause(); setPreview(project); }, []);
  const closePreview = useCallback(() => { setPreview(null); motion.current?.refresh(); }, []);

  return (
    <>
      <div id="site" className={arrived ? 'arrive' : undefined} inert={introActive ? true : undefined}>
        <Navigation language={language} setLanguage={setLanguage} />
        <main className="wrap">
          <Hero language={language} /><About language={language} /><Skills language={language} />
          <Projects language={language} filter={filter} setFilter={setFilter} onPreview={openPreview} />
          <Creator language={language} /><Achievements language={language} /><Contact language={language} />
          <Footer language={language} introActive={introActive} onReplay={replayIntro} />
        </main>
      </div>
      <Cursor language={language} />
      {introActive && <Intro key={introKey} onRevealStart={revealHero} onDone={finishIntro} />}
      <PreviewDialog project={preview} language={language} onClose={closePreview} />
    </>
  );
}
