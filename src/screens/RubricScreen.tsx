import { CARDS, OTHER_SOURCES } from '../data/cards';
import { GROUPS, INAPPLICABLE_LABEL, QUESTIONS, UNSURE_LABEL } from '../data/questions';
import { LEVELS } from '../engine/present';
import { EvidenceLink } from './EvidenceLink';

export function RubricScreen({ onBack }: { onBack: () => void }) {
  return (<>
    <p>For reviewers. This shows exactly how answers become a result. Equal weights are a starting design choice, not a validated model.</p>

    <section aria-labelledby="ru-rules">
      <h2 id="ru-rules">How scoring works</h2>
      <ul>
        <li>Each applicable question scores 0, 1 or 2 from the answer descriptions below. Every question has the same weight.</li>
        <li>“{UNSURE_LABEL}” and a skipped question are unknown. Unknown is an evidence gap and is never treated as a zero.</li>
        <li>“{INAPPLICABLE_LABEL}” exists only for Q2 and Q5, and only with a ticked confirmation that the workflow never occurs. A workflow that happens rarely still applies. Excluded questions leave the maximum.</li>
        <li>No unknowns: points earned out of twice the number of applicable questions, with the percentage rounded to a whole number.</li>
        <li>One or two unknowns, with at least eight questions applicable: a provisional range. The lower figure counts unknowns as 0, the upper as 2.</li>
        <li>More than two unknowns: no overall score. Process gaps you did report still produce actions.</li>
        <li>Spending ownership not confirmed: no overall score, ranked actions, product suggestions or handoff.</li>
        <li>Outlet count and opening stage are context only. They never change a score or an action.</li>
        <li>Actions: a Q3 zero comes first, then a Q8 zero, then other zeros in question order, then ones in question order. Q3 and Q8 are never merged. Q1 and Q2 may merge into one action that keeps both findings. At most three actions and three product suggestions are shown.</li>
        <li>Answers stay in this browser tab. Nothing is saved or sent.</li>
      </ul>
    </section>

    <section aria-labelledby="ru-q">
      <h2 id="ru-q">The ten questions and their answer descriptions</h2>
      {QUESTIONS.map(q => (
        <div key={q.id} className="rubricq" role="group" aria-labelledby={`ru-${q.id}`}>
          <h3 id={`ru-${q.id}`}>{q.id}. {q.area}</h3>
          <p className="note">Group: {GROUPS[q.group]}</p>
          <p>{q.prompt}</p>
          <dl>
            {q.anchors.map((text, i) => (<div key={i}><dt>Level {i}: {LEVELS[i]}</dt><dd>{text}</dd></div>))}
          </dl>
          {q.inapplicableConfirmation && <p className="note">“{INAPPLICABLE_LABEL}” requires this confirmation: {q.inapplicableConfirmation}</p>}
        </div>
      ))}
    </section>

    <section aria-labelledby="ru-src">
      <h2 id="ru-src">Product evidence and sources</h2>
      <p>Product suggestions use only the statements below, each with the caveat shown on the result. Documentation checked 11 December 2026. Each link opens the Volopay page in a new tab and carries no answers.</p>
      {Object.entries(CARDS).map(([id, c]) => (
        <div key={id} className="rubricq" role="group" aria-labelledby={`ru-${id}`}>
          <h3 id={`ru-${id}`}>{c.title}</h3>
          <p><strong>Documentation describes:</strong> {c.claim}</p>
          <p><strong>Check for your setup:</strong> {c.caveat}</p>
          <ul className="sources">{c.sources.map(s => <li key={s}><EvidenceLink url={s} /></li>)}</ul>
        </div>
      ))}
      <h3>Also named in the specification, not used for any suggestion in this build</h3>
      <ul className="sources">
        {OTHER_SOURCES.map(s => <li key={s.url}><EvidenceLink url={s.url} label={s.label} /></li>)}
      </ul>
    </section>

    <div className="actions"><button type="button" className="secondary" onClick={onBack}>Back</button></div>
  </>);
}
