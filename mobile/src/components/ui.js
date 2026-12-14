import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import {
  ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, RefreshControl, ScrollView, StyleSheet, Switch, Text,
  TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { colors, gradient, radius } from '../lib/theme';
import { passwordStrength } from '../lib/validation';

/** Dark gradient background with glow, safe-area padding and a keyboard-aware scroll view. */
export function Screen({ children, scroll = true, refreshing, onRefresh, edges = ['top'], contentStyle }) {
  const body = scroll ? (
    <ScrollView
      contentContainerStyle={[styles.screenContent, contentStyle]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
      refreshControl={onRefresh ? (
        <RefreshControl refreshing={!!refreshing} onRefresh={onRefresh} tintColor={colors.brand} colors={[colors.brand]} />
      ) : undefined}
    >
      {children}
    </ScrollView>
  ) : (
    <View style={[{ flex: 1 }, contentStyle]}>{children}</View>
  );
  return (
    <View style={styles.screen}>
      <LinearGradient colors={['#0b2a26', colors.bg, '#04121c']} locations={[0, 0.45, 1]} style={StyleSheet.absoluteFill} />
      <View style={[styles.glow, { top: -120, left: -80, backgroundColor: 'rgba(16,185,129,0.07)' }]} />
      <View style={[styles.glow, { top: 220, right: -140, backgroundColor: 'rgba(34,211,238,0.05)' }]} />
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          {body}
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

export function Logo({ size = 'md' }) {
  const big = size === 'lg';
  return (
    <View style={styles.row}>
      <LinearGradient colors={gradient} style={[styles.logoBox, big && { width: 48, height: 48, borderRadius: 14 }]}>
        <Ionicons name="flash" size={big ? 26 : 18} color={colors.bg} />
      </LinearGradient>
      <Text style={[styles.logoText, big && { fontSize: 22 }]}>
        EV Charge <Text style={{ color: colors.brandLight }}>Network</Text>
      </Text>
    </View>
  );
}

export function Card({ children, style, onPress }) {
  if (!onPress) return <View style={[styles.card, style]}>{children}</View>;
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.card, pressed && { opacity: 0.85 }, style]}>
      {children}
    </Pressable>
  );
}

export function Title({ children, sub }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={styles.title}>{children}</Text>
      {sub ? <Text style={styles.sub}>{sub}</Text> : null}
    </View>
  );
}

export function SectionLabel({ children, right }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between', marginBottom: 8 }]}>
      <Text style={styles.sectionLabel}>{children}</Text>
      {right}
    </View>
  );
}

export function Button({ title, onPress, variant = 'primary', loading, disabled, icon, style, small }) {
  const isDisabled = disabled || loading;
  const content = (
    <View style={[styles.row, { justifyContent: 'center', gap: 8 }]}>
      {loading ? <ActivityIndicator size="small" color={variant === 'primary' ? colors.bg : colors.text} /> : null}
      {!loading && icon ? <Ionicons name={icon} size={16} color={variant === 'primary' ? colors.bg : variantText[variant]} /> : null}
      <Text style={[styles.btnText, { color: variant === 'primary' ? colors.bg : variantText[variant] }, small && { fontSize: 13 }]}>
        {title}
      </Text>
    </View>
  );
  return (
    <Pressable onPress={onPress} disabled={isDisabled}
      style={({ pressed }) => [{ opacity: isDisabled ? 0.55 : pressed ? 0.85 : 1 }, style]}>
      {variant === 'primary' ? (
        <LinearGradient colors={gradient} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={[styles.btn, small && styles.btnSmall, styles.btnGlow]}>
          {content}
        </LinearGradient>
      ) : (
        <View style={[styles.btn, small && styles.btnSmall, variantStyle[variant]]}>{content}</View>
      )}
    </Pressable>
  );
}

const variantText = { secondary: colors.text, danger: '#fff', ghost: colors.brandLight };
const variantStyle = {
  secondary: { backgroundColor: 'rgba(255,255,255,0.06)', borderWidth: 1, borderColor: colors.border },
  danger: { backgroundColor: '#dc2626' },
  ghost: { backgroundColor: 'transparent' },
};

export function Field({ label, error, hint, style, right, onFocus, onBlur, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, style]}>
      {label ? <Text style={styles.label}>{label}</Text> : null}
      <View style={[styles.inputWrap, focused && styles.inputFocused, error && styles.inputError]}>
        <TextInput
          placeholderTextColor={colors.faint}
          style={styles.input}
          {...props}
          onFocus={(e) => { setFocused(true); onFocus?.(e); }}
          onBlur={(e) => { setFocused(false); onBlur?.(e); }}
        />
        {right}
      </View>
      {error ? <Text style={styles.error}>{error}</Text> : hint ? <Text style={styles.hint}>{hint}</Text> : null}
    </View>
  );
}

const STRENGTH = ['Very weak', 'Weak', 'Fair', 'Good', 'Strong'];
const STRENGTH_COLOR = [colors.red, colors.red, colors.amber, '#84cc16', colors.brand];

export function PasswordField({ showStrength, value, ...props }) {
  const [visible, setVisible] = useState(false);
  const score = passwordStrength(value);
  return (
    <View>
      <Field
        {...props}
        value={value}
        secureTextEntry={!visible}
        autoCapitalize="none"
        autoCorrect={false}
        right={(
          <Pressable onPress={() => setVisible((v) => !v)} hitSlop={10} style={{ paddingHorizontal: 12 }}>
            <Ionicons name={visible ? 'eye-off' : 'eye'} size={18} color={colors.muted} />
          </Pressable>
        )}
      />
      {showStrength && value ? (
        <View style={{ marginTop: -8, marginBottom: 14 }}>
          <View style={[styles.row, { gap: 4 }]}>
            {[0, 1, 2, 3].map((i) => (
              <View key={i} style={{ flex: 1, height: 4, borderRadius: 2, backgroundColor: i < score ? STRENGTH_COLOR[score] : 'rgba(255,255,255,0.1)' }} />
            ))}
          </View>
          <Text style={styles.hint}>Strength: {STRENGTH[score]}</Text>
        </View>
      ) : null}
    </View>
  );
}

const ALERT = {
  error: { bg: colors.redSoft, border: 'rgba(239,68,68,0.3)', color: colors.redLight, icon: 'alert-circle' },
  success: { bg: colors.brandSoft, border: 'rgba(16,185,129,0.3)', color: colors.brandLight, icon: 'checkmark-circle' },
  info: { bg: colors.skySoft, border: 'rgba(56,189,248,0.3)', color: '#bae6fd', icon: 'information-circle' },
};

export function Alert({ type = 'error', children }) {
  if (!children) return null;
  const a = ALERT[type] || ALERT.error;
  return (
    <View style={[styles.alert, { backgroundColor: a.bg, borderColor: a.border }]}>
      <Ionicons name={a.icon} size={18} color={a.color} />
      <Text style={{ color: a.color, flex: 1, fontSize: 14 }}>{children}</Text>
    </View>
  );
}

export function Badge({ label, color = colors.textSoft, bg = 'rgba(255,255,255,0.06)', icon }) {
  return (
    <View style={[styles.badge, { backgroundColor: bg }]}>
      {icon ? <Ionicons name={icon} size={12} color={color} /> : <View style={[styles.dot, { backgroundColor: color }]} />}
      <Text style={[styles.badgeText, { color }]}>{label}</Text>
    </View>
  );
}

export function Chip({ label, active, onPress, icon }) {
  return (
    <Pressable onPress={onPress}
      style={[styles.chip, active && { borderColor: 'rgba(16,185,129,0.6)', backgroundColor: colors.brandSoft }]}>
      {icon ? <Ionicons name={icon} size={14} color={active ? colors.brandLight : colors.textSoft} /> : null}
      <Text style={[styles.chipText, active && { color: colors.brandLight }]}>{label}</Text>
    </Pressable>
  );
}

export function ToggleRow({ label, hint, value, onValueChange }) {
  return (
    <View style={[styles.row, { justifyContent: 'space-between', paddingVertical: 6 }]}>
      <View style={{ flex: 1, paddingRight: 12 }}>
        <Text style={{ color: colors.text, fontSize: 15 }}>{label}</Text>
        {hint ? <Text style={styles.hint}>{hint}</Text> : null}
      </View>
      <Switch value={value} onValueChange={onValueChange}
        trackColor={{ false: 'rgba(255,255,255,0.15)', true: colors.brand }} thumbColor="#fff" />
    </View>
  );
}

export function Loading({ style }) {
  return (
    <View style={[{ paddingVertical: 48, alignItems: 'center' }, style]}>
      <ActivityIndicator color={colors.brand} size="large" />
    </View>
  );
}

export function Stars({ value = 0, size = 13 }) {
  return (
    <View style={[styles.row, { gap: 1 }]}>
      {[1, 2, 3, 4, 5].map((i) => {
        const name = value >= i ? 'star' : value >= i - 0.5 ? 'star-half' : 'star-outline';
        return <Ionicons key={i} name={name} size={size} color="#fbbf24" />;
      })}
    </View>
  );
}

export function LinkText({ children, onPress, style }) {
  return (
    <Text onPress={onPress} style={[{ color: colors.brandLight, fontWeight: '600' }, style]} suppressHighlighting>
      {children}
    </Text>
  );
}

export const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.bg },
  screenContent: { padding: 20, paddingBottom: 40 },
  glow: { position: 'absolute', width: 320, height: 320, borderRadius: 160 },
  row: { flexDirection: 'row', alignItems: 'center' },
  logoBox: { width: 34, height: 34, borderRadius: 10, alignItems: 'center', justifyContent: 'center', marginRight: 10 },
  logoText: { color: colors.text, fontSize: 18, fontWeight: '700', letterSpacing: -0.3 },
  card: {
    backgroundColor: colors.card, borderColor: colors.border, borderWidth: 1, borderRadius: radius.lg, padding: 16,
  },
  title: { color: colors.text, fontSize: 26, fontWeight: '800', letterSpacing: -0.5 },
  sub: { color: colors.muted, fontSize: 14, marginTop: 4, lineHeight: 20 },
  sectionLabel: { color: colors.muted, fontSize: 12, fontWeight: '700', letterSpacing: 1, textTransform: 'uppercase' },
  btn: { borderRadius: radius.md, paddingVertical: 14, paddingHorizontal: 18 },
  btnSmall: { paddingVertical: 9, paddingHorizontal: 14 },
  btnGlow: { shadowColor: colors.brand, shadowOpacity: 0.45, shadowRadius: 12, shadowOffset: { width: 0, height: 4 }, elevation: 4 },
  btnText: { fontSize: 15, fontWeight: '700' },
  label: { color: colors.textSoft, fontSize: 14, fontWeight: '600', marginBottom: 6 },
  inputWrap: {
    flexDirection: 'row', alignItems: 'center', backgroundColor: 'rgba(255,255,255,0.05)', borderColor: colors.border,
    borderWidth: 1, borderRadius: radius.md,
  },
  inputFocused: { borderColor: 'rgba(52,211,153,0.7)', backgroundColor: 'rgba(255,255,255,0.07)' },
  inputError: { borderColor: 'rgba(248,113,113,0.7)' },
  input: { flex: 1, color: colors.text, fontSize: 15, paddingHorizontal: 14, paddingVertical: 12 },
  error: { color: colors.redLight, fontSize: 12, marginTop: 5 },
  hint: { color: colors.faint, fontSize: 12, marginTop: 4 },
  alert: {
    flexDirection: 'row', gap: 10, alignItems: 'center', borderWidth: 1, borderRadius: radius.md, padding: 12, marginBottom: 14,
  },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 5, borderRadius: 999, paddingHorizontal: 9, paddingVertical: 4 },
  badgeText: { fontSize: 12, fontWeight: '700' },
  dot: { width: 6, height: 6, borderRadius: 3 },
  chip: {
    flexDirection: 'row', alignItems: 'center', gap: 6, borderWidth: 1, borderColor: colors.border,
    backgroundColor: 'rgba(255,255,255,0.05)', borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8,
  },
  chipText: { color: colors.textSoft, fontSize: 13, fontWeight: '600' },
});
