import * as React from 'react';
import { cx, useControlled, useEvent } from '../internal/utils';
import { BaseProps } from '../internal/component';
import { useCustom } from '../CustomProvider';

export interface CarouselProps extends BaseProps<HTMLDivElement, 'onSelect'> {
  /** Moves to the next slide on a timer. */
  autoplay?: boolean;
  /** Time between slides in milliseconds. */ autoplayInterval?: number;
  /** Side the dots or bars sit on. */
  placement?: 'top' | 'bottom' | 'left' | 'right';
  /** Look of the slide markers. */
  shape?: 'dot' | 'bar';
  /** Index of the shown slide. */
  activeIndex?: number;
  /** Initial slide when uncontrolled. */ defaultActiveIndex?: number;
  /** Called when a slide is chosen. */
  onSelect?: (index: number, event?: React.ChangeEvent) => void;
  /** Called as a slide change begins. */
  onSlideStart?: (index: number) => void;
  /** Called when a slide change finishes. */
  onSlideEnd?: (index: number) => void;
}
export const Carousel = React.forwardRef<HTMLDivElement, CarouselProps>(function Carousel(
  { as: As = 'div', classPrefix, className, autoplay, autoplayInterval = 4000, placement = 'bottom', shape = 'dot', activeIndex, defaultActiveIndex = 0, onSelect, onSlideStart, onSlideEnd, children, ...rest }, ref,
) {
  const { locale } = useCustom();
  const slides = React.Children.toArray(children);
  const [index, setIndex] = useControlled(activeIndex, defaultActiveIndex);
  const current = slides.length ? index % slides.length : 0;
  const [paused, setPaused] = React.useState(false);
  const vertical = placement === 'left' || placement === 'right';
  const go = useEvent((next: number, event?: React.ChangeEvent) => { onSlideStart?.(next); setIndex(next); onSelect?.(next, event); });
  React.useEffect(() => {
    if (!autoplay || paused || slides.length < 2) return;
    const t = setTimeout(() => go((current + 1) % slides.length), autoplayInterval);
    return () => clearTimeout(t);
  }, [autoplay, paused, current, slides.length, autoplayInterval, go]);
  return (
    <As {...rest} ref={ref} aria-roledescription="carousel" className={cx(classPrefix ?? 'pg-carousel', `pg-carousel-${placement}`, `pg-carousel-${shape}`, className)}
      onMouseEnter={() => setPaused(true)} onMouseLeave={() => setPaused(false)} onFocus={() => setPaused(true)} onBlur={() => setPaused(false)}>
      <div className="pg-carousel-track" onTransitionEnd={() => onSlideEnd?.(current)}
        style={{ flexDirection: vertical ? 'column' : 'row', transform: `translate${vertical ? 'Y' : 'X'}(${-100 * current}%)` }}>
        {slides.map((s, i) => <div key={i} className="pg-carousel-slide" aria-hidden={i !== current} {...(i !== current && { inert: '' as never })}>{s}</div>)}
      </div>
      <div className="pg-carousel-toolbar">
        {slides.map((_, i) => <input key={i} type="radio" checked={i === current} aria-label={`${locale.next} ${i + 1}`} onChange={e => go(i, e)} />)}
      </div>
    </As>
  );
});
