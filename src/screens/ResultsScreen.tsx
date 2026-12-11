import { useEffect, useRef, useState } from 'react';
import { CARDS } from '../data/cards';
import { MAINTENANCE, OWNERSHIP_CHECK } from '../data/catalogue';
import { evaluate } from '../engine/evaluate';
import { actionView, coverageLine, groupViews, question, scopeSummary, scoreDisplay } from '../engine/present';
import type { Answers, Scope } from '../model/types';
import { EvidenceLink } from './EvidenceLink';

interface Props {
  scope: Scope; answers: Answers;
  onEdit: () => void; onScope: () => void; onRubric: () => void;
}

export function ResultsScreen({ scope, answers, onEdit, onScope, onRubric }: Props) {
  const result = evaluate(scope, answers);
  const [handoffOpen, setHandoffOpen] = useState(false);
  const [selectedWorkflow, setSelectedWorkflow] = useState(0);
  const handoffButton = useRef<HTMLButtonElement>(null);
  const handoffHeading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    if (handoffOpen) handoffHeading.current?.focus();
  }, [handoffOpen]);

  const nav = (
    <div className="actions no-print">
      <button type="button" onClick={onEdit}>Edit answers</button>
      <button type="button" className="secondary" onClick={onScope}>Change scope</button>
      <button type="button" className="secondary" onClick={onRubric}>View scoring rubric</button>
      {result.status !== 'invalid' && <button type="button" className="secondary" onClick={() => window.print()}>Print checklist</button>}
    </div>
  );

  if (result.status === 'invalid') {
    return (<>
      <p className="error" role="alert">Some answers need correcting before a result can be shown.</p>
      <ul>{result.errors.map(e => <li key={e.field}>{e.field in answers ? `${e.field} ${question(e.field as keyof Answers).area}` : e.field}: {e.message}</li>)}</ul>
    </>);
  }

  const display = scoreDisplay(result);
  const summary = scopeSummary(scope);
  const ownershipBlocked = result.status === 'suppressed' && result.reason === 'ownership';
  const unknownCount = result.applicable - result.answered;
  const actions = result.actions.map(actionView);
  const workflow = actions[selectedWorkflow];

  return (<>
    <p className="print-only print-title">Restaurant Spend Readiness Assessment · Finance checklist</p>
    <div className="result-toolbar no-print">{nav}</div>
    <section aria-labelledby="r-score" className={`scorebox ${result.status}`}>
      <p className="result-status">{result.status === 'complete' ? 'Complete result' : result.status === 'provisional' ? 'Provisional result' : 'Result withheld'}</p>
      <h2 id="r-score">{display.heading}</h2>
      {display.figure && <p className="figure">{display.figure}</p>}
      <p>{display.note}</p>
      <p>{coverageLine(result)}</p>
      <p className="note"><strong>Scope.</strong> {summary.scope} Answers are self-reported.</p>
      <p className="note">{summary.context}</p>
    </section>

    {ownershipBlocked && (
      <section aria-labelledby="r-own" className="callout">
        <h2 id="r-own">Confirm ownership first</h2>
        <p>{OWNERSHIP_CHECK}</p>
        <p>If your Indian entity pays and controls that expense, use Change scope to confirm it. You will be asked before your answers are cleared, because they must describe the outlets you confirmed.</p>
      </section>
    )}

    {!ownershipBlocked && (
      <section aria-labelledby="r-actions">
        <h2 id="r-actions">Next steps for the next outlet</h2>
        {actions.length > 0 && (
          <ol className="actionlist">
            {actions.map(a => (
              <li key={a.ids.join('+')} className="action">
                <h3>{a.title}</h3>
                {a.priority && <p className="priority">Priority: this check sits immediately before money is committed or released.</p>}
                <p className="label">What you reported</p>
                <ul>{a.reported.map(g => <li key={g.id}><strong>{g.area} ({g.id}), {g.badge}.</strong> {g.text}</li>)}</ul>
                <p className="label">What to change</p>
                <p>{a.next}</p>
                <p className="label">Suggested owner</p>
                <p>{a.owners.join('; ')}</p>
              </li>
            ))}
          </ol>
        )}
        {result.maintenance && <p>No gaps were found in your answers. {MAINTENANCE}</p>}
        {actions.length === 0 && !result.maintenance && <p>None of your answered questions showed a gap. Resolve the evidence gaps below to complete the picture.</p>}
        {result.status === 'suppressed' && result.reason === 'too-many-unknowns' && actions.length > 0 && (
          <p className="note">These actions come only from the answers you gave. Unknown answers are listed under what to verify.</p>
        )}
      </section>
    )}

    {result.verification.length > 0 && (
      <section aria-labelledby="r-verify">
        <h2 id="r-verify">What finance should verify</h2>
        <p>{unknownCount === 1 ? 'This answer is' : 'These answers are'} unknown. {unknownCount === 1 ? 'It is' : 'They are'} an evidence gap, not a zero.</p>
        <ul>{result.verification.map(v => <li key={v.id}><strong>{question(v.id).area} ({v.id}).</strong> {v.step}.</li>)}</ul>
      </section>
    )}

    {result.cards.length > 0 && (
      <section aria-labelledby="r-fit">
        <h2 id="r-fit">Where Volopay might fit</h2>
        <p>The process advice above stands on its own. These are documented capabilities worth evaluating for the gaps you reported. They are not a recommendation to buy.</p>
        <ul className="cards">
          {result.cards.map(pick => {
            const card = CARDS[pick.id];
            return (
              <li key={pick.id} className="card">
                <h3>{card.title}</h3>
                <p className="note">Related to {pick.questionIds.join(', ')}.</p>
                <p className="label">What the documentation describes</p>
                <p>{card.claim}</p>
                <p className="label">Check for your setup</p>
                <p>{card.caveat}</p>
                <p className="label">{card.sources.length === 1 ? 'Source' : 'Sources'}, checked {card.checked}</p>
                <ul className="sources">{card.sources.map(s => <li key={s}><EvidenceLink url={s} /></li>)}</ul>
              </li>
            );
          })}
        </ul>
      </section>
    )}

    {result.handoffEligible && workflow && (
      <section className="no-print" aria-labelledby="r-handoff">
        <h2 id="r-handoff">Optional workflow review</h2>
        <p>Preview how a Volopay conversation about one of your next steps could start.</p>
        <button type="button" className="secondary" ref={handoffButton}
          aria-expanded={handoffOpen} aria-controls="handoff-panel"
          onClick={() => { setSelectedWorkflow(0); setHandoffOpen(open => !open); }}>
          Review one outlet spending workflow with Volopay
        </button>
        <div className="handoff" id="handoff-panel" hidden={!handoffOpen}>
          <h3 ref={handoffHeading} tabIndex={-1}>Simulated Volopay handoff</h3>
          <p>This preview shows what would be shared about the workflow you choose. Nothing is sent, no contact details are collected, and no meeting is booked.</p>
          <label className="label" htmlFor="handoff-workflow">Workflow to review</label>
          <select id="handoff-workflow" value={selectedWorkflow} onChange={event => setSelectedWorkflow(Number(event.target.value))}>
            {actions.map((action, index) => <option key={action.ids.join('+')} value={index}>{action.title}</option>)}
          </select>
          <div aria-live="polite">
            <p className="label">Example agenda</p>
            <ul>
              {workflow.reported.map(finding => <li key={finding.id}><strong>{finding.area} ({finding.id}).</strong> {finding.text}</li>)}
              <li>Discuss this next step. {workflow.next}</li>
              <li>Check whether Volopay could support this step in your setup.</li>
            </ul>
          </div>
          <button type="button" className="secondary" onClick={() => { setHandoffOpen(false); handoffButton.current?.focus(); }}>Done</button>
        </div>
      </section>
    )}

    <section aria-labelledby="r-groups">
      <h2 id="r-groups">{ownershipBlocked ? 'Provisional observations by question group' : 'Your answers by question group'}</h2>
      {groupViews(result, answers).map(g => (
        <div key={g.id} className="group" role="group" aria-labelledby={`g-${g.id}`}>
          <h3 id={`g-${g.id}`}>{g.title}</h3>
          <ul className="findings">
            {g.items.map(f => (
              <li key={f.id} className={`finding ${f.kind}`}>
                <p><strong>{f.area} ({f.id})</strong></p>
                <p className="badge">{f.badge}</p>
                <p>{f.text}</p>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </section>

  </>);
}
