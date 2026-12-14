import { Text, View } from 'react-native';
import { colors } from '../lib/theme';
import { Card, Logo, Screen } from './ui';

/** Layout for the sign-in screens: logo, glass card with title, optional footer. */
export default function AuthShell({ title, subtitle, children, footer, hero }) {
  return (
    <Screen contentStyle={{ flexGrow: 1, justifyContent: 'center' }}>
      <View style={{ alignItems: 'center', marginBottom: 24, marginTop: 12 }}>
        <Logo size="lg" />
        {hero ? (
          <Text style={{ color: colors.muted, textAlign: 'center', marginTop: 14, fontSize: 15, lineHeight: 21 }}>
            Charge smarter. <Text style={{ color: colors.brandLight, fontWeight: '700' }}>Drive further.</Text>{'\n'}
            Find, compare and book chargers across Pakistan.
          </Text>
        ) : null}
      </View>
      <Card style={{ padding: 22 }}>
        <Text style={{ color: colors.text, fontSize: 22, fontWeight: '800' }}>{title}</Text>
        {subtitle ? <Text style={{ color: colors.muted, marginTop: 6, marginBottom: 4, lineHeight: 20 }}>{subtitle}</Text> : null}
        <View style={{ marginTop: 18 }}>{children}</View>
      </Card>
      {footer ? <View style={{ marginTop: 20, alignItems: 'center' }}>{footer}</View> : null}
    </Screen>
  );
}
