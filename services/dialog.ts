import { Alert } from 'react-native';

export function notify(title: string, message: string) {
  Alert.alert(title, message);
}

export function confirmDestructive(title: string, message: string, action: string, onConfirm: () => void) {
  Alert.alert(title, message, [
    { text: 'Cancel', style: 'cancel' },
    { text: action, style: 'destructive', onPress: onConfirm },
  ]);
}
