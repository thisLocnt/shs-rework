// React Native's Alert does nothing in a browser

export function notify(title: string, message: string) {
  window.alert(`${title}\n${message}`);
}

export function confirmDestructive(title: string, message: string, _action: string, onConfirm: () => void) {
  if (window.confirm(`${title}\n${message}`)) onConfirm();
}
