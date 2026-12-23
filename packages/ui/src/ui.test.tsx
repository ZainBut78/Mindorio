import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import {
  AdSlot,
  Breadcrumbs,
  Button,
  Header,
  LanguageSwitcher,
  PREFS_INIT_SCRIPT,
  GameBoard,
  BoardThemePicker,
  LargeTextToggle,
  PageLayout,
  Panel,
  RightRail,
} from './index';

describe('ui components (server markup)', () => {
  it('Button renders default and gold variants and links', () => {
    expect(renderToStaticMarkup(<Button>Go</Button>)).toContain('bg-surface');
    const gold = renderToStaticMarkup(
      <Button variant="gold" href="/x">
        Go
      </Button>,
    );
    expect(gold).toContain('<a ');
    expect(gold).toContain('bg-gold');
    expect(gold).toContain('min-h-[2.75rem]');
  });

  it('Button size="icon" is a 44px square without the normal side padding', () => {
    const icon = renderToStaticMarkup(<Button size="icon">+</Button>);
    expect(icon).toContain('min-h-[2.75rem]');
    expect(icon).toContain('min-w-[2.75rem]');
    expect(icon).not.toContain('px-[1.125rem]');
    expect(renderToStaticMarkup(<Button>Go</Button>)).toContain('px-[1.125rem]');
  });

  it('AdSlot reserves the exact fixed sizes', () => {
    const rail = renderToStaticMarkup(<AdSlot variant="rail" label="Ad" />);
    expect(rail).toContain('width:300px');
    expect(rail).toContain('height:250px');
    const mobile = renderToStaticMarkup(<AdSlot variant="mobile" label="Ad" />);
    expect(mobile).toContain('width:320px');
    expect(mobile).toContain('height:50px');
  });

  it('PageLayout and RightRail have ads only with an ad label', () => {
    const page = (adLabel?: string) =>
      renderToStaticMarkup(
        <PageLayout adLabel={adLabel} rail={<RightRail adLabel={adLabel} />}>
          x
        </PageLayout>,
      );
    expect(page('Ad').match(/data-ad-slot/g)).toHaveLength(2);
    expect(page()).not.toContain('data-ad-slot');
  });

  it('Breadcrumbs marks the last item as the current page', () => {
    const html = renderToStaticMarkup(
      <Breadcrumbs
        label="Breadcrumb"
        items={[
          { name: 'Home', href: '/en/' },
          { name: 'Games', href: '/en/games/' },
        ]}
      />,
    );
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="/en/"');
    expect(html).not.toContain('href="/en/games/"');
  });

  it('Header marks the active nav item and has a skip link', () => {
    const html = renderToStaticMarkup(
      <Header
        brand="MINDORIO"
        homeHref="/en/"
        nav={[
          { label: 'Games', href: '/en/games/', active: true },
          { label: 'Brain Test', href: '/en/brain-test/' },
        ]}
        menuLabel="Menu"
        navLabel="Main"
        skipLabel="Skip"
        toggle={null}
        languageMenu={null}
        languageInline={null}
      />,
    );
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('href="#main"');
  });

  it('LanguageSwitcher links to the same page in each locale', () => {
    const html = renderToStaticMarkup(
      <LanguageSwitcher
        current="en"
        label="Language"
        options={[
          { locale: 'en', hreflang: 'en', label: 'English', href: '/en/games/' },
          { locale: 'tr', hreflang: 'tr', label: 'Türkçe', href: '/tr/oyunlar/' },
        ]}
      />,
    );
    expect(html).toContain('href="/tr/oyunlar/"');
    expect(html).toContain('hrefLang="tr"');
  });

  it('LargeTextToggle server markup is unpressed; init script targets the same storage key', () => {
    expect(renderToStaticMarkup(<LargeTextToggle label="Large text" shortLabel="A+" />)).toContain(
      'aria-pressed="false"',
    );
    expect(PREFS_INIT_SCRIPT).toContain('mindorio:largeText');
    expect(PREFS_INIT_SCRIPT).toContain('mindorio:boardTheme');
  });

  it('GameBoard renders the wood rail, gold line and felt variable', () => {
    const html = renderToStaticMarkup(<GameBoard label="Board">x</GameBoard>);
    expect(html).toContain('bg-wood');
    expect(html).toContain('border-gold');
    expect(html).toContain('var(--felt)');
    expect(html).toContain('aria-label="Board"');
  });

  it('BoardThemePicker offers red, green and navy with red selected by default', () => {
    const html = renderToStaticMarkup(
      <BoardThemePicker label="Table" names={{ red: 'Red', green: 'Green', navy: 'Navy' }} />,
    );
    expect(html).toContain('role="radiogroup"');
    expect(html.match(/role="radio"/g)).toHaveLength(3);
    expect(html).toMatch(/aria-checked="true"[^>]*aria-label="Red"/);
  });

  it('Panel renders a link card', () => {
    expect(
      renderToStaticMarkup(
        <Panel as="a" href="/a">
          x
        </Panel>,
      ),
    ).toContain('href="/a"');
  });
});
