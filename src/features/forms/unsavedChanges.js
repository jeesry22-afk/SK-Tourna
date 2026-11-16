const guards = new Set();

export function registerUnsavedChanges(readState) {
  guards.add(readState);
  return () => guards.delete(readState);
}

export function confirmUnsavedChanges(confirm = message => window.confirm(message)) {
  const states = [...guards].map(read => read());
  if (states.some(state => state.busy)) return false;
  return !states.some(state => state.dirty) || confirm("Discard your unsaved changes?");
}
