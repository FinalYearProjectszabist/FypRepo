import { router } from 'expo-router';
import { Pressable, Text, View } from 'react-native';
import { colors } from '../lib/theme';
import { Logo, Screen } from './ui';

function Tabs({ tab }) {
  const item = (key, label, href) => {
    const active = tab === key;
    return (
      <Pressable onPress={() => !active && router.replace(href)} hitSlop={8} style={{ alignItems: 'center' }}>
        <Text style={{ color: active ? colors.brand : colors.faint, fontWeight: active ? '800' : '600', fontSize: 15 }}>{label}</Text>
        <View style={{ height: 3, width: 28, borderRadius: 2, marginTop: 6, backgroundColor: active ? colors.accent : 'transparent' }} />
      </Pressable>
    );
  };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'center', gap: 22, marginTop: 26 }}>
      {item('signin', 'Sign In', '/login')}
      <View style={{ width: 1, height: 18, backgroundColor: colors.border }} />
      {item('signup', 'Sign Up', '/signup')}
    </View>
  );
}

/** Sign-in screens: white page, centred logo, Sign In | Sign Up tabs, left-aligned welcome title. */
export default function AuthShell({ title, subtitle, children, footer, tab }) {
  return (
    <Screen white contentStyle={{ flexGrow: 1, paddingHorizontal: 26, paddingTop: 36 }}>
      <View style={{ alignItems: 'center' }}>
        <Logo size="lg" stacked />
      </View>
      {tab ? <Tabs tab={tab} /> : null}
      <View style={{ marginTop: tab ? 28 : 36, marginBottom: 22 }}>
        <Text style={{ color: colors.text, fontSize: 24, fontWeight: '800', lineHeight: 30 }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted, marginTop: 6, lineHeight: 20 }}>{subtitle}</Text> : null}
      </View>
      {children}
      {footer ? <View style={{ marginTop: 22, alignItems: 'center' }}>{footer}</View> : null}
    </Screen>
  );
}
