import { useEffect, useRef, useState } from 'react';
import { QUESTIONS } from './data/questions';
import { answersAfterScopeChange } from './engine/evaluate';
import { initialAnswers, initialScope } from './model/initial';
import { QuestionScreen } from './screens/QuestionScreen';
import { ResultsScreen } from './screens/ResultsScreen';
import { RubricScreen } from './screens/RubricScreen';
import { ScopeScreen } from './screens/ScopeScreen';

type Screen = 'intro'|'scope'|'question'|'results'|'rubric';

export function App() {
  const [screen, setScreen] = useState<Screen>('intro');
  const [index, setIndex] = useState(0);
  const [scope, setScope] = useState(initialScope);          // what the scope screen shows
  const [answeredScope, setAnsweredScope] = useState(initialScope); // what the answers describe
  const [answers, setAnswers] = useState(initialAnswers);
  const [confirmReset, setConfirmReset] = useState(false);
  const [rubricFrom, setRubricFrom] = useState<Screen>('intro'); // where the rubric's Back button returns to

  const view = confirmReset ? 'reset' : screen === 'question' ? `q${index}` : screen;
  const heading = useRef<HTMLHeadingElement>(null);
  const lastView = useRef(view);
  useEffect(() => {
    if (lastView.current !== view) { heading.current?.focus(); window.scrollTo(0, 0); }
    lastView.current = view;
  }, [view]);

  const proceed = () => {
    setAnswers(a => answersAfterScopeChange(answeredScope, scope, a));
    setAnsweredScope(scope); setConfirmReset(false); setIndex(0); setScreen('question');
  };
  const continueFromScope = () => {
    const hasAnswers = Object.values(answers).some(a => a.kind !== 'unanswered');
    const clears = answersAfterScopeChange(answeredScope, scope, answers) !== answers;
    if (hasAnswers && clears) setConfirmReset(true);
    else if (hasAnswers) { setAnsweredScope(scope); setScreen('question'); }
    else proceed();
  };

  const question = QUESTIONS[index]!;
  const title = confirmReset ? 'Clear your answers?' : screen === 'intro' ? 'Restaurant Spend Readiness Assessment'
    : screen === 'scope' ? 'Choose what to assess' : screen === 'question' ? question.area
    : screen === 'results' ? 'Your readiness result' : 'Scoring rubric and sources';

  return (
    <main>
      <div className="app-shell">
        <header className="topbar no-print">
          <div className="brand-mark" aria-hidden="true">R</div>
          <span>Restaurant spend</span>
          <span className="topbar-meta">{screen === 'intro' ? 'Readiness assessment' : screen === 'question' ? 'Assessment in progress' : title}</span>
        </header>
        {screen === 'question' && (
          <div className="progress">
            <p id="progress-label">Question {index + 1} of {QUESTIONS.length}</p>
            <progress aria-labelledby="progress-label" value={index + 1} max={QUESTIONS.length} />
          </div>
        )}
        <h1 ref={heading} tabIndex={-1}>{title}</h1>

      {screen === 'intro' && (<>
        <div className="intro-grid">
          <section className="intro-copy">
            <p className="eyebrow">Built for Indian restaurant finance teams</p>
            <p className="intro-lead">Know whether your next company-operated outlet is ready to control purchases, approvals and payments.</p>
            <p className="intro-support">Ten questions. 10 minutes. A practical readiness view—not a benchmark.</p>
            <div className="actions intro-actions">
              <button onClick={() => setScreen('scope')}>Start assessment</button>
              <button className="secondary" onClick={() => { setRubricFrom('intro'); setScreen('rubric'); }}>View scoring rubric</button>
            </div>
          </section>
          <aside className="intro-panel" aria-label="What you get">
            <p className="panel-kicker">What you get</p>
            <ol>
              <li><strong>Readiness result</strong><span>Complete, provisional or clearly withheld</span></li>
              <li><strong>Practical next steps</strong><span>Up to three finance priorities</span></li>
              <li><strong>Printable checklist</strong><span>Answers, findings and verification gaps</span></li>
            </ol>
          </aside>
        </div>
        <div className="privacy-note">
          <strong>Private by default.</strong>
          <span> Your answers stay in this browser tab and are cleared when you reload. Nothing is sent or saved.</span>
        </div>
      </>)}

      {screen === 'scope' && !confirmReset && <ScopeScreen scope={scope} onChange={setScope} onContinue={continueFromScope} />}
      {confirmReset && (<>
        <p>You changed the spending-control answer, so your earlier answers may describe different outlets.</p>
        <div className="actions">
          <button onClick={proceed}>Clear answers and continue</button>
          <button className="secondary" onClick={() => { setScope(s => ({ ...s, ownership: answeredScope.ownership, mixedSubsetConfirmed: answeredScope.mixedSubsetConfirmed })); setConfirmReset(false); }}>Keep my previous choice</button>
        </div>
      </>)}

      {screen === 'question' && (
        <QuestionScreen key={question.id} question={question} answer={answers[question.id]}
          onAnswer={a => setAnswers(all => ({ ...all, [question.id]: a }))}
          onBack={() => index === 0 ? setScreen('scope') : setIndex(index - 1)}
          onNext={() => index === QUESTIONS.length - 1 ? setScreen('results') : setIndex(index + 1)}
          onScope={() => setScreen('scope')} />
      )}

      {screen === 'results' && (
        <ResultsScreen scope={answeredScope} answers={answers}
          onEdit={() => { setIndex(0); setScreen('question'); }}
          onScope={() => { setIndex(0); setScreen('scope'); }}
          onRubric={() => { setRubricFrom('results'); setScreen('rubric'); }} />
      )}

      {screen === 'rubric' && <RubricScreen onBack={() => setScreen(rubricFrom)} />}
      </div>
    </main>
  );
}
