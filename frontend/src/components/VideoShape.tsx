export const shapes = [
  {id: 'smart_crop', title: 'Auto', description: 'A portrait crop guided by movement'},
  {id: 'center_fill', title: 'Full screen', description: 'Fill the canvas with a centered crop'},
  {id: 'tall', title: 'Tall', description: 'A tall window with more side detail'},
  {id: 'square', title: 'Square', description: 'A square window inside the portrait canvas'},
  {id: 'wide', title: 'Wide', description: 'A widescreen window for trailers and gameplay'},
  {id: 'fit_center', title: 'Full frame', description: 'Keep the entire source in view'},
  {id: 'gameplay_fit', title: 'Gameplay', description: 'Keep the HUD and full game screen visible'},
] as const;

export function VideoShape({value, onChange}: {value: string; onChange: (shape:string) => void}) {
  return <fieldset className="shape-options">
    <legend>Video shape</legend>
    <p className="setup-hint">Choose how much of the source fits inside the 9:16 Short.</p>
    <div className="shape-grid">
      {shapes.map(shape => <label key={shape.id} className={'shape-card shape-' + shape.id}>
        <input type="radio" name="video-shape" value={shape.id} checked={value === shape.id}
          onChange={() => onChange(shape.id)} />
        <span className="shape-phone" aria-hidden="true"><span /></span>
        <strong>{shape.title}</strong><small>{shape.description}</small>
      </label>)}
    </div>
  </fieldset>;
}

export function ShapeOptions() {
  return <>{shapes.map(shape => <option key={shape.id} value={shape.id}>{shape.title}</option>)}
    <option value="blur_background">Blurred background</option></>;
}
