// Shows which check stops the chosen example. Each example's value names
// the check that stops it; a value that names no check clears them all.
const STATE_WORDS = { passed: 'passed', stopped: 'stopped', 'not-reached': 'notReached' };

function stateAt(index, stopIndex) {
  if (stopIndex === -1 || index < stopIndex) return 'passed';
  return index === stopIndex ? 'stopped' : 'not-reached';
}

function show(panel, choice) {
  const checks = [...panel.querySelectorAll('[data-check]')];
  const stopIndex = checks.findIndex((check) => check.dataset.check === choice.value);
  checks.forEach((check, index) => {
    const state = stateAt(index, stopIndex);
    const label = check.querySelector('[data-check-state]');
    check.dataset.state = state;
    label.textContent = label.dataset[STATE_WORDS[state]];
  });
  panel.querySelector('[data-case-result]').textContent = choice.dataset.result;
}

const panel = document.querySelector('[data-checks-panel]');
const picker = panel.querySelector('[data-case-picker]');
picker.hidden = false;
picker.addEventListener('change', (event) => show(panel, event.target));
show(panel, picker.querySelector(':checked'));
