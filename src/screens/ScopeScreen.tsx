import { useState } from 'react';
import type { Scope } from '../model/types';

function Radios<T extends string>(p: { legend: string; name: string; value: T | null; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <fieldset>
      <legend>{p.legend}</legend>
      {p.options.map(([value, label]) => (
        <label className="option" key={value}>
          <input type="radio" name={p.name} checked={p.value === value} onChange={() => p.onChange(value)} />
          <span>{label}</span>
        </label>
      ))}
    </fieldset>
  );
}

export function ScopeScreen({ scope, onChange, onContinue }: { scope: Scope; onChange: (s: Scope) => void; onContinue: () => void }) {
  const [error, setError] = useState(false);
  return (
    <form onSubmit={e => { e.preventDefault(); if (scope.ownership === null) setError(true); else onContinue(); }}>
      <Radios legend="How many outlets are in India? (optional)" name="band" value={scope.outletBand}
        onChange={outletBand => onChange({ ...scope, outletBand })}
        options={[['under-20','Under 20'],['20-250','20–250'],['251-600','251–600'],['over-600','Over 600'],['unsure','I’m unsure']]} />
      <Radios legend="What stage is your outlet opening at? (optional)" name="stage" value={scope.openingStage}
        onChange={openingStage => onChange({ ...scope, openingStage })}
        options={[['recently-opened','Opened in the past 180 days'],['planned-180-days','Specifically planned within the next 180 days'],['neither','Neither'],['unsure','I’m unsure']]} />
      <Radios legend="Does your Indian entity fund and control spending at the outlets you are assessing?" name="ownership" value={scope.ownership}
        onChange={ownership => { setError(false); onChange({ ...scope, ownership, mixedSubsetConfirmed: false }); }}
        options={[['controls','Yes, for all of them'],['mixed','Mixed network: only for the company-operated outlets'],['no','No'],['unsure','I’m unsure']]} />
      {scope.ownership === 'mixed' && (
        <div className="confirm">
          <label className="option">
            <input type="checkbox" checked={scope.mixedSubsetConfirmed} onChange={e => onChange({ ...scope, mixedSubsetConfirmed: e.target.checked })} />
            <span>I confirm this assessment covers only the company-operated outlets that the Indian entity funds and controls.</span>
          </label>
        </div>
      )}
      {(scope.ownership === 'no' || scope.ownership === 'unsure' || (scope.ownership === 'mixed' && !scope.mixedSubsetConfirmed)) && (
        <p className="note">You can continue, but no overall score will be given until ownership is confirmed.</p>
      )}
      {error && <p className="error" role="alert">Choose an answer about spending control to continue.</p>}
      <div className="actions"><button type="submit">Continue</button></div>
    </form>
  );
}
