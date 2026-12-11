import { useRef, useState } from 'react';
import { INAPPLICABLE_LABEL, UNSURE_LABEL, type Question } from '../data/questions';
import type { Answer } from '../model/types';

interface Props { question: Question; answer: Answer; onAnswer: (a: Answer) => void; onBack: () => void; onNext: () => void; onScope: () => void }

export function QuestionScreen({ question: q, answer, onAnswer, onBack, onNext, onScope }: Props) {
  const [error, setError] = useState(false);
  const box = useRef<HTMLInputElement>(null);
  const option = (label: string, checked: boolean, value: Answer) => (
    <label className="option" key={label}>
      <input type="radio" name={q.id} checked={checked} onChange={() => { setError(false); onAnswer(value); }} />
      <span>{label}</span>
    </label>
  );
  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (answer.kind === 'inapplicable' && !answer.confirmedNeverOccurs) { setError(true); box.current?.focus(); }
    else onNext();
  };
  return (
    <form onSubmit={submit}>
      <p className="note">Answer for typical practice at your company-operated outlets over the past 30 days. If the new outlet hasn’t opened yet, use a recent transaction from a comparable company-operated outlet. Choose “I’m unsure” if you don’t have a comparable example.</p>
      <fieldset>
        <legend className="prompt">{q.prompt}</legend>
        {q.anchors.map((text, value) => option(text, answer.kind === 'score' && answer.value === value, { kind: 'score', value: value as 0|1|2 }))}
        {option(UNSURE_LABEL, answer.kind === 'unsure', { kind: 'unsure' })}
        {q.inapplicableConfirmation && option(INAPPLICABLE_LABEL, answer.kind === 'inapplicable', { kind: 'inapplicable', confirmedNeverOccurs: false })}
      </fieldset>
      {answer.kind === 'inapplicable' && (
        <div className="confirm">
          <p>A workflow that happens rarely still applies.</p>
          <label className="option">
            <input ref={box} type="checkbox" checked={answer.confirmedNeverOccurs} aria-invalid={error} aria-describedby={error ? 'na-error' : undefined}
              onChange={e => { setError(false); onAnswer({ kind: 'inapplicable', confirmedNeverOccurs: e.target.checked }); }} />
            <span>{q.inapplicableConfirmation}</span>
          </label>
          {error && <p id="na-error" className="error" role="alert">Tick the confirmation, or choose another answer.</p>}
        </div>
      )}
      {answer.kind === 'unanswered' && <p className="note">If you skip this, it counts as an evidence gap.</p>}
      <div className="actions">
        <button type="button" className="secondary" onClick={onBack}>Back</button>
        <button type="submit">{answer.kind === 'unanswered' ? 'Skip question' : q.id === 'Q10' ? 'Finish' : 'Next'}</button>
        <button type="button" className="link" onClick={onScope}>Change scope</button>
      </div>
    </form>
  );
}
