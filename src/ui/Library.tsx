import { useState } from 'react';
import type { Look } from '../model/look';
import { useStore } from '../store';
import { Thumb } from './Thumb';
import { Icon } from './Icon';

const craft = new Set(['stitch', 'matty']);
const print = new Set(['bitmap', 'halftone', 'print', 'ascii', 'hatch', 'riso']);
export type Collection = 'patterns' | 'saved';
export function Library({ collection: tab, collapsed, onCollapse }: { collection: Collection; collapsed: boolean; onCollapse: () => void }) {
  const { look, presets, saved, load, saveAsNew, deleteSaved, photo, setPhotoFile, clearPhoto } = useStore();
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState('all');
  const [error, setError] = useState('');
  const source = tab === 'saved' ? [...saved].reverse() : presets;
  const categories = [...new Set(source.map(labelFor))];
  const search = query.trim().toLowerCase();
  const items = source.filter(p => (tab === 'saved' || category === 'all' || labelFor(p) === category) &&
    `${p.name} ${p.pattern.type} ${labelFor(p)}`.toLowerCase().includes(search));
  const groups = new Map<string, Look[]>();
  for (const p of items) {
    const group = tab === 'saved' ? 'Your collection' : labelFor(p);
    groups.set(group, [...(groups.get(group) ?? []), p]);
  }
  return (
    <aside id="effects-library" className="panel library" aria-label="Preset library" hidden={collapsed}>
      <div className="panelTitle"><h2>{tab === 'patterns' ? 'Effects' : 'Saved looks'}</h2><div className="libraryHeaderActions"><span className="countBadge" aria-label={`${items.length} of ${source.length} looks`}>{items.length === source.length ? source.length : `${items.length} / ${source.length}`}</span><button className="collapseLibrary" title="Collapse effects panel" aria-label="Collapse effects panel" aria-expanded={!collapsed} aria-controls="effects-library" onClick={onCollapse}><Icon name="panelClose" /></button></div></div>
      <div className="libraryTools">
        <label className="search"><Icon name="search" /><input placeholder={tab === 'saved' ? 'Search saved looks' : 'Search effects'} aria-label="Search presets" value={query} onChange={e => setQuery(e.target.value)} />{query && <button className="x" aria-label="Clear search" onClick={() => setQuery('')}><Icon name="close" /></button>}</label>
        {tab === 'patterns' && <label className="categoryFilter"><span>Collection</span><select aria-label="Effect category" value={category} onChange={e => setCategory(e.target.value)}><option value="all">All effects</option>{categories.map(name => <option key={name}>{name}</option>)}</select></label>}
      </div>
      <div className="libraryScroll">
        {[...groups].map(([group, looks]) => <section className="effectGroup" key={group} aria-label={group}>
          <h3>{group}<span>{looks.length}</span></h3>
          <div className="grid">
            {looks.map(p => <div key={p.id + ':' + p.version} className={'card' + (p.id === look.id && (tab !== 'saved' || p.version === look.version) ? ' active' : '')}>
              <button className="thumbBtn" title={p.name + (tab === 'saved' ? ` / v${p.version}` : '')} aria-label={`Apply ${p.name}${tab === 'saved' ? ` version ${p.version}` : ''}`} aria-pressed={p.id === look.id && (tab !== 'saved' || p.version === look.version)} onClick={() => load(p)}>
                <span className="thumbFrame"><Thumb look={p} /></span>
                <span className="effectName">{p.name}{tab === 'saved' && <span className="effectVersion">v{p.version}</span>}</span>
              </button>
              {tab === 'saved' && <button className="deleteLook" title="Delete saved version" aria-label={`Delete ${p.name} version ${p.version}`} onClick={() => deleteSaved(p.id, p.version)}><Icon name="close" /></button>}
            </div>)}
          </div>
        </section>)}
        {!items.length && <div className="emptyLibrary"><Icon name="grid" /><strong>{query || category !== 'all' ? 'No matching looks' : 'A space for your favourites'}</strong><p>{query || category !== 'all' ? 'Try another name or category.' : 'Save a version of your look and find it here.'}</p>{(query || category !== 'all') && <button className="mini" onClick={() => { setQuery(''); setCategory('all'); }}>Clear filters</button>}</div>}
        {tab === 'saved' && <button className="newLook" onClick={() => {const name = prompt('Name your new look', look.name); if(name !== null) saveAsNew(name);}}>+ Save current as a new look</button>}
      </div>
      <div className="imageDock"><div className="dockHeading"><span>Source image</span>{photo && <button className="x" onClick={clearPhoto} aria-label="Remove uploaded image">Remove</button>}</div>
        <label className={'upload' + (photo ? ' has' : '')}><input type="file" accept="image/*" aria-label="Upload image" onChange={e => {const f = e.target.files?.[0]; if(f) {setError(''); setPhotoFile(f).catch(err => setError(err.message));} e.target.value = '';}} /><span className="uploadIcon"><Icon name="upload" /></span><span><strong>{photo ? photo.name : 'Upload an image'}</strong><small>{photo ? `${photo.sourceWidth} \u00d7 ${photo.sourceHeight} source \u00b7 Click to replace` : 'Or drop it onto the canvas'}</small></span></label>{error && <p className="err" role="alert">{error}</p>}
      </div>
    </aside>
  );
}
function labelFor(p: Look) {
  if(p.kind === 'ombre') return 'Gradient & motion';
  if(craft.has(p.pattern.type)) return 'Thread & texture';
  if(print.has(p.pattern.type)) return 'Ink & print';
  if(['hatch','glyph','ascii'].includes(p.pattern.type)) return 'Line & mark';
  if(['voxel','papercut','split','blocks'].includes(p.pattern.type)) return 'Depth & layers';
  if(['soft','glitch'].includes(p.pattern.type)) return 'Light & distortion';
  return 'Pixel & grid';
}
