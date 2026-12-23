import * as React from 'react';
import { Input } from 'papergrass';

export interface SidebarProps {
  pages: { group: string; name: string }[];
  current: string;
  /** True while the phone menu covers the page. */
  open: boolean;
  onClose: () => void;
  /** Controls shown under the list, e.g. the theme switches on phones. */
  footer?: React.ReactNode;
}

export function Sidebar({ pages, current, open, onClose, footer }: SidebarProps) {
  const [filter, setFilter] = React.useState('');
  const [closed, setClosed] = React.useState<string[]>([]);
  const list = React.useRef<HTMLDivElement>(null);
  const q = filter.trim().toLowerCase();
  const shown = pages.filter(p => p.name.toLowerCase().includes(q));
  const groups = [...new Set(shown.map(p => p.group))];
  const currentGroup = pages.find(p => p.name === current)?.group;

  React.useEffect(() => { setClosed(c => c.filter(g => g !== currentGroup)); }, [current, currentGroup]);
  React.useEffect(() => {
    list.current?.querySelector('[aria-current]')?.scrollIntoView?.({ block: 'center' });
  }, [current, open]);
  React.useEffect(() => {
    if (!open) return;
    const before = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const key = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', key);
    return () => { document.body.style.overflow = before; document.removeEventListener('keydown', key); };
  }, [open, onClose]);

  return (
    <nav className={`site-side ${open ? 'open' : ''}`} aria-label="Components">
      <div className="site-filter">
        <Input type="search" aria-label="Filter components" placeholder="Filter components" value={filter} onChange={setFilter} />
      </div>
      <div className="site-list" ref={list}>
        {groups.map(g => {
          const items = shown.filter(p => p.group === g);
          const expanded = !!q || !closed.includes(g);
          return (
            <section key={g}>
              <button type="button" className="site-group" aria-expanded={expanded} disabled={!!q}
                onClick={() => setClosed(c => (c.includes(g) ? c.filter(x => x !== g) : [...c, g]))}>
                <span>{g}</span><span className="site-count">{items.length}</span>
              </button>
              {expanded && (
                <div className="site-links">
                  {items.map(p => <a key={p.name} href={`#/${p.name}`} aria-current={p.name === current ? 'page' : undefined} onClick={onClose}>{p.name}</a>)}
                </div>
              )}
            </section>
          );
        })}
        {!shown.length && <p className="site-none">No components match</p>}
      </div>
      {footer && <div className="site-side-footer">{footer}</div>}
    </nav>
  );
}
