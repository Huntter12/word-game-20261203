// Physical keyboard plus the on-screen keyboard. Both feed the same
// callbacks, so a player can type, click, or mix the two freely.
export const KEYBOARD_ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];

/**
 * Build the on-screen keyboard into `container`. `onKey` receives
 * 'enter', 'backspace', or a single letter. `keyMarks` maps a letter
 * to its best feedback so far ('correct' | 'present' | 'absent').
 */
export function buildKeyboard(container, onKey, keyMarks = {}) {
  container.innerHTML = '';
  for (const row of KEYBOARD_ROWS) {
    const rowEl = document.createElement('div');
    rowEl.className = 'kb-row';
    for (const letter of row) {
      const key = document.createElement('button');
      key.type = 'button';
      key.className = 'kb-key';
      key.textContent = letter.toUpperCase();
      key.dataset.letter = letter;
      if (keyMarks[letter]) key.classList.add(`mark-${keyMarks[letter]}`);
      key.addEventListener('click', () => onKey(letter));
      rowEl.appendChild(key);
    }
    container.appendChild(rowEl);
  }
  const actionRow = document.createElement('div');
  actionRow.className = 'kb-row kb-actions';
  const enter = document.createElement('button');
  enter.type = 'button';
  enter.className = 'kb-key kb-wide';
  enter.textContent = 'FORGE ⏎';
  enter.addEventListener('click', () => onKey('enter'));
  const back = document.createElement('button');
  back.type = 'button';
  back.className = 'kb-key kb-wide';
  back.textContent = '⌫ DELETE';
  back.addEventListener('click', () => onKey('backspace'));
  actionRow.appendChild(enter);
  actionRow.appendChild(back);
  container.appendChild(actionRow);
}

/**
 * Attach the physical keyboard. Returns a detach function. `onKey`
 * receives 'enter', 'backspace', or a single letter; `onCommand`
 * receives 'pause' (Escape only — the letter shortcuts H/S/P/M/R are
 * resolved by the caller, which must disambiguate them from typed
 * letters, since every one of them can start a blend word).
 */
export function attachKeyboard(onKey, onCommand) {
  function handler(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return;
    const key = event.key;
    if (/^[a-zA-Z]$/.test(key)) {
      event.preventDefault();
      onKey(key.toLowerCase());
    } else if (key === 'Enter') {
      event.preventDefault();
      onKey('enter');
    } else if (key === 'Backspace') {
      event.preventDefault();
      onKey('backspace');
    } else if (key === 'Escape') {
      onCommand('pause');
    }
  }
  window.addEventListener('keydown', handler);
  return () => window.removeEventListener('keydown', handler);
}

/** Best feedback seen per letter across all guesses, for key colouring. */
export function keyMarksFor(guesses) {
  const rank = { correct: 3, present: 2, absent: 1 };
  const marks = {};
  for (const guess of guesses) {
    for (let i = 0; i < guess.word.length; i += 1) {
      const letter = guess.word[i];
      const mark = guess.feedback[i];
      if ((rank[marks[letter]] ?? 0) < rank[mark]) marks[letter] = mark;
    }
  }
  return marks;
}
