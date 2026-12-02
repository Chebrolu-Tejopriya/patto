import { createContext, useContext, useRef, useState } from 'react';
import { Icon } from './Icon';
import { usePreviewArtwork } from './usePreviewArtwork';
import './layout-previews.css';

const LAYOUTS = [
  { id: 'hero', name: 'Studio landing', category: 'Websites', placement: 'Hero artwork' },
  { id: 'social', name: 'In the feed', category: 'Social', placement: 'Square social post' },
  { id: 'mobile', name: 'Daily listening', category: 'Mobile', placement: 'Mobile cover' },
  { id: 'popup', name: 'New collection popup', category: 'Products', placement: 'Storefront modal' },
  { id: 'dashboard', name: 'Workspace', category: 'Apps', placement: 'Welcome card' },
  { id: 'story', name: 'The next drop', category: 'Social', placement: '9:16 story' },
  { id: 'product', name: 'Everyday objects', category: 'Products', placement: 'Product detail card' },
  { id: 'login', name: 'Welcome back', category: 'Websites', placement: 'Split screen' },
  { id: 'onboarding', name: 'A fresh perspective', category: 'Mobile', placement: 'App onboarding' },
  { id: 'poster', name: 'Exhibition poster', category: 'Print', placement: 'Full bleed' },
  { id: 'editorial', name: 'Brand story', category: 'Print', placement: 'Editorial spread' },
] as const;
type Layout = typeof LAYOUTS[number];
type Register = ReturnType<typeof usePreviewArtwork>['register'];
const ArtworkContext = createContext<Register>(() => {});

function Artwork({ className = '' }: { className?: string }) {
  const register = useContext(ArtworkContext);
  return <div className={`mockArtwork ${className}`}><canvas ref={register} aria-hidden="true" /></div>;
}

/** Deliberately non-interactive sample UI; the enclosing card opens its preview. */
function Mockup({ layout }: { layout: Layout }) {
  return <div className={`mockup mock-${layout.id}`} aria-hidden="true">
    {layout.id === 'hero' && <>
      <div className="mockNav"><b>form & field<span className="mockBrandDot" /></b><span>Work &nbsp; Studio &nbsp; Journal</span><span className="mockPill">Let’s talk ↗</span></div>
      <div className="heroCopy"><span className="mockEyebrow">INDEPENDENT DESIGN STUDIO</span><strong>Make room<br />for the unexpected.</strong><p>Distinctive identities for ideas that deserve to be seen.</p><span className="mockButton">Explore our work ↗</span></div>
      <Artwork className="heroArtwork" /><div className="heroCaption"><span>Selected explorations</span><span>01 — 06</span></div>
    </>}
    {layout.id === 'dashboard' && <>
      <div className="mockSidebar"><b>f.</b><span className="mockSidebarActive">◈</span><span>▤</span><span>◷</span><span>＋</span></div>
      <div className="dashboardBody"><div className="mockNav"><b>Overview</b><span>Search anything &nbsp; ⌘ K</span><i className="mockAvatar">A</i></div>
        <div className="dashboardWelcome"><div><span className="mockEyebrow">YOUR CREATIVE SPACE</span><strong>A little focus.<br />A lot of possibility.</strong><span className="mockButton">New project ＋</span></div><Artwork /></div>
        <div className="mockStats"><div><span>Active projects</span><b>12 <small>+3 this week</small></b></div><div><span>In the flow</span><b>28.5 <small>hours this week</small></b></div><div><span>Completed</span><b>84 <small>looking good ↗</small></b></div></div>
        <div className="mockProjectHeading"><b>Your projects</b><span>View all ↗</span></div>
        <div className="mockProject"><i className="mockProjectIcon">F</i><div><b>Form & field</b><span>Brand identity · Updated just now</span></div><span className="mockPill">In progress</span></div>
        <div className="mockProject"><i className="mockProjectIcon">O</i><div><b>Open possibilities</b><span>Digital experience · Updated yesterday</span></div><span className="mockPill">In review</span></div>
      </div>
    </>}
    {layout.id === 'login' && <>
      <div className="loginArtwork"><Artwork /><div className="loginQuote"><b>form & field</b><strong>Your next<br />great idea<br />starts here.</strong><span>A space for things worth making.</span></div></div>
      <div className="loginForm"><span className="mockEyebrow">A FRESH START</span><strong>Welcome back.</strong><p>Good to see you. Make yourself at home.</p><span className="mockInputLabel">Email address</span><div className="mockInput">you@studio.com</div><span className="mockInputLabel">Password</span><div className="mockInput">••••••••</div><span className="mockButton">Continue ↗</span><span className="mockFinePrint">New around here? Create an account</span></div>
    </>}
    {layout.id === 'mobile' && <>
      <div className="mobileBackdrop"><span className="mockEyebrow">A MOMENT FOR YOURSELF</span><strong>Find your<br /><em>own rhythm.</em></strong><span className="mobileEdition">FIELD NOTES / VOL. 01</span></div>
      <div className="mockPhone"><div className="phoneStatus"><b>9:41</b><span>••• ▰</span></div><div className="phoneHeader"><b>Good afternoon.</b><i className="mockAvatar">A</i></div><Artwork className="albumArtwork" /><span className="mockEyebrow">YOUR DAILY MIX</span><strong>Somewhere slower</strong><span className="phoneArtist">Field recordings · 12 tracks</span><div className="phoneProgress"><i /></div><div className="phonePlayback"><span>↶</span><span>◁</span><b>Ⅱ</b><span>▷</span><span>↻</span></div><div className="phoneBottom"><span>Home</span><span>Discover</span><span>Library</span></div></div>
    </>}
    {layout.id === 'social' && <>
      <div className="socialFeed"><div className="socialHeader"><i className="mockAvatar">f.</i><div><b>formandfield</b><span>Original explorations</span></div><span>•••</span></div>
        <div className="socialSquare"><Artwork /><div className="socialPostCopy"><span className="mockEyebrow">THE EVERYDAY, REIMAGINED</span><strong>A different<br />kind of<br /><em>ordinary.</em></strong><span>FORM & FIELD / 001</span></div></div>
        <div className="socialActions"><Icon name="heart" /><Icon name="comment" /><Icon name="arrow" /><Icon name="bookmark" /></div><div className="socialCaption"><b>formandfield</b> A little texture goes a long way.<span>Explore the collection. Link in bio.</span></div>
      </div>
    </>}
    {layout.id === 'story' && <>
      <div className="storyAside"><span className="mockEyebrow">THE SOCIAL EDIT</span><strong>Stop the scroll.<br /><em>Start a story.</em></strong><span>VERTICAL FORMAT / 9:16</span></div>
      <div className="storyFrame"><Artwork /><div className="storyContent"><div className="storyProgress"><i /><i /><i /></div><div className="storyHeader"><i className="mockAvatar">f.</i><b>formandfield</b><span>2h</span><Icon name="close" /></div><div className="storyHeadline"><span className="mockEyebrow">SOMETHING GOOD IS COMING</span><strong>New season.<br />New energy.</strong><span>A fresh collection of everyday favourites.</span></div><span className="storyLink">Explore the drop <Icon name="arrow" /></span></div></div>
    </>}
    {layout.id === 'popup' && <>
      <div className="popupStore"><div className="mockNav"><b>form & field</b><span>Objects &nbsp; Editions &nbsp; About</span><Icon name="bag" /></div><strong>Good things,<br /><em>made for every day.</em></strong><div className="storeSkeleton"><i /><i /><i /></div></div><div className="popupScrim" />
      <div className="offerModal"><div className="offerArtwork"><Artwork /><span>THE<br />EVERYDAY<br />EDIT.</span></div><div className="offerCopy"><span className="mockClose"><Icon name="close" /></span><span className="mockEyebrow">JUST LANDED</span><strong>A little more<br /><em>you.</em></strong><p>Objects with personality.<br />Meet your new everyday favourites.</p><span className="mockButton">Shop the collection <Icon name="arrow" /></span><span className="mockFinePrint">Considered details. Limited editions.</span></div></div>
    </>}
    {layout.id === 'product' && <>
      <div className="productNav mockNav"><b>form & field</b><span>THE OBJECT SHOP</span><Icon name="bag" /></div><div className="productScene"><div className="patternNotebook"><Artwork /><span>FIELD<br />NOTES<small>Ideas belong here.</small></span><i /></div><span className="productEdition">EDITION 001 / A5 NOTEBOOK</span></div>
      <div className="productCopy"><span className="mockEyebrow">MADE FOR YOUR EVERYDAY</span><strong>A place for<br /><em>possibility.</em></strong><p>The everyday notebook.<br />For first thoughts and big ideas.</p><div className="productPrice"><b>₹649</b><span>120 pages · Lay-flat binding</span></div><div className="productFinish"><span>Cover</span><b>Pattern edition</b></div><span className="mockButton">Add to bag <Icon name="bag" /></span><span className="mockFinePrint">Thoughtfully made. Ready to go everywhere.</span></div>
    </>}
    {layout.id === 'onboarding' && <>
      <div className="onboardingAside"><span className="mockEyebrow">MEET YOUR NEXT CHAPTER</span><strong>Small rituals.<br /><em>Fresh perspectives.</em></strong><span>MAKE SPACE FOR WHAT MATTERS.</span></div>
      <div className="mockPhone onboardingPhone"><div className="phoneStatus"><b>9:41</b><span>••• ▰</span></div><span className="onboardingBrand">field.</span><Artwork className="onboardingArtwork" /><strong>A little space<br />for yourself.</strong><p>Find inspiration in the everyday.<br />Make something that feels like you.</p><div className="onboardingDots"><i /><i /><i /></div><span className="mockButton">Find your flow <Icon name="arrow" /></span><span className="onboardingSkip">I already have an account</span></div>
    </>}
    {layout.id === 'poster' && <>
      <Artwork /><div className="posterOverlay"><div className="posterTop"><span>FORM & FIELD<br />AN EXPLORATION OF PATTERN</span><span>EXHIBITION<br />№ 028</span></div><strong>Ordinary<br /><em>becomes</em><br />extraordinary.</strong><div className="posterBottom"><span>New ways of seeing.<br />New things to feel.</span><span>12—28 OCT<br />THE DESIGN HOUSE ↗</span></div></div>
    </>}
    {layout.id === 'editorial' && <>
      <div className="editorialPage"><div className="mockNav"><b>FIELDNOTES</b><span>VOL. 01</span></div><strong>A study in<br /><em>possibility.</em></strong><p>Finding beauty in the spaces between order and imagination.</p><div className="editorialFoot"><span>Stories in texture,<br />colour, and motion.</span><span>001 ↗</span></div></div><div className="editorialArtwork"><Artwork /><span>EVERY PATTERN<br />TELLS A STORY.</span></div>
    </>}
  </div>;
}

type PreviewSettings = { theme: 'light' | 'dark'; fit: 'cover' | 'contain' };

export function PreviewOptions({ theme, fit, onThemeChange, onFitChange }: PreviewSettings & {
  onThemeChange: (theme: PreviewSettings['theme']) => void;
  onFitChange: (fit: PreviewSettings['fit']) => void;
}) {
  return <div className="previewOptions"><label><span>Image</span><select aria-label="Artwork fit" value={fit} onChange={e => onFitChange(e.target.value as PreviewSettings['fit'])}><option value="cover">Fill</option><option value="contain">Fit</option></select></label><div className="previewTheme" role="group" aria-label="Mockup theme"><button aria-label="Light mockups" aria-pressed={theme === 'light'} title="Light mockups" onClick={() => onThemeChange('light')}><Icon name="sun" /></button><button aria-label="Dark mockups" aria-pressed={theme === 'dark'} title="Dark mockups" onClick={() => onThemeChange('dark')}><Icon name="moon" /></button></div></div>;
}

export function LayoutPreviews({ theme, fit }: PreviewSettings) {
  const { register, error } = usePreviewArtwork();
  const [selected, setSelected] = useState<Layout | null>(null);
  const cardRefs = useRef(new Map<string, HTMLButtonElement>());
  const backRef = useRef<HTMLButtonElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const open = (layout: Layout) => {
    setSelected(layout);
    scrollRef.current?.scrollTo({ top: 0 });
    requestAnimationFrame(() => backRef.current?.focus());
  };
  const back = () => {
    const id = selected?.id;
    setSelected(null);
    requestAnimationFrame(() => { if (id) cardRefs.current.get(id)?.focus(); });
  };
  return <section className="layoutPreviews" aria-label="Design previews" data-mock-theme={theme} data-art-fit={fit} onKeyDown={e => {
    if (e.key === 'Escape' && selected) { e.stopPropagation(); back(); }
  }}>
    {selected && <div className="previewTools"><button ref={backRef} className="previewBack" onClick={back}><span aria-hidden="true">←</span> All layouts</button></div>}
    {error ? <p className="err" role="alert">Preview unavailable: {error}</p> : <ArtworkContext value={register}>
      <div ref={scrollRef} className={'previewScroll' + (selected ? ' previewDetail' : '')}>
        {selected ? <><div className="previewDetailHeading"><h2>{selected.name}</h2><span>{selected.placement}</span></div><div className="previewLarge" role="img" aria-label={`${selected.name} layout using your current pattern`}><Mockup layout={selected} /></div></> :
          <div className="previewGrid">{LAYOUTS.map(layout => <button key={layout.id} ref={node => { if (node) cardRefs.current.set(layout.id, node); else cardRefs.current.delete(layout.id); }} className="previewCard" aria-label={`Preview ${layout.name}`} onClick={() => open(layout)}><Mockup layout={layout} /><span className="previewCardCaption"><span><strong>{layout.name}</strong><small>{layout.placement}</small></span><Icon name="arrow" /></span></button>)}</div>}
      </div>
    </ArtworkContext>}
    <div className="previewNote"><span className="liveDot" />Live pattern preview<span>Export saves the pattern only</span></div>
  </section>;
}
