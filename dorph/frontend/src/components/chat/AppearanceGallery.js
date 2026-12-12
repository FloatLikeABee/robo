import React, { useEffect, useState } from 'react';
import { applyTheme, resolveThemeId, themeList } from '../../lib/themes/registry';
import { resolveChatTheme } from '../../lib/chatTheme';
import '../../App.css';

function ThemeCard({ theme, selected, onSelect, onKeyDown }) {
  return (
    <button
      type="button"
      className={`appearance-card${selected ? ' is-active' : ''}`}
      role="radio"
      aria-checked={selected}
      aria-label={theme.name}
      data-theme-id={theme.id}
      onClick={() => onSelect(theme.id)}
      onKeyDown={onKeyDown}
    >
      <div className="appearance-card-preview" data-chat-theme={theme.id} aria-hidden>
        <div className="appearance-mini-nav" />
        <div className="appearance-mini-body">
          <div className="appearance-mini-panel" />
          <div className="appearance-mini-chat">
            <span className="appearance-mini-user" />
            <span className="appearance-mini-assistant" />
            <span className="appearance-mini-btn" />
          </div>
        </div>
      </div>
      <div className="appearance-card-copy">
        <strong>{theme.name}</strong>
        <p>{theme.tagline}</p>
        <div className="appearance-card-swatches">
          {theme.swatches.map((hex) => (
            <span key={hex} style={{ background: hex }} />
          ))}
        </div>
        <span className="appearance-card-mood">{theme.mood.join(' · ')}</span>
      </div>
    </button>
  );
}

function Group({ title, items, active, onSelect }) {
  return (
    <div className="appearance-group">
      <h3>{title}</h3>
      <div className="appearance-grid" role="radiogroup" aria-label={title}>
        {items.map((theme, index) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            selected={active === theme.id}
            onSelect={onSelect}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
                event.preventDefault();
                onSelect(items[(index + 1) % items.length].id);
              } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
                event.preventDefault();
                onSelect(items[(index - 1 + items.length) % items.length].id);
              } else if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                onSelect(theme.id);
              }
            }}
          />
        ))}
      </div>
    </div>
  );
}

export default function AppearanceGallery() {
  const [active, setActive] = useState(() => resolveChatTheme());

  useEffect(() => {
    const fn = (event) => setActive(resolveThemeId(event?.detail));
    window.addEventListener('dorph-chat-theme', fn);
    return () => window.removeEventListener('dorph-chat-theme', fn);
  }, []);

  const select = (id) => {
    applyTheme(id);
    setActive(resolveThemeId(id));
  };

  const themes = themeList();
  const dark = themes.filter((theme) => theme.scheme === 'dark');
  const light = themes.filter((theme) => theme.scheme === 'light');

  return (
    <section className="appearance-gallery">
      <header className="appearance-gallery-head">
        <h2 id="appearance-title">Appearance & Themes</h2>
        <p>Switch visual identity instantly. Chat history and files stay put.</p>
      </header>
      <Group title="Dark" items={dark} active={active} onSelect={select} />
      <Group title="Light" items={light} active={active} onSelect={select} />
    </section>
  );
}
