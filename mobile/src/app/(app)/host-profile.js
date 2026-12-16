import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Alert, Button, Chip, Field, Loading, Screen, SectionLabel } from '../../components/ui';
import { parseError } from '../../lib/api';
import { hostApi } from '../../lib/endpoints';
import { BUSINESS_TYPES, HOST_TYPES, VERIFICATION } from '../../lib/marketplace';
import { colors } from '../../lib/theme';
import useForm from '../../lib/useForm';
import { rules } from '../../lib/validation';

const CNIC = /^\d{5}-\d{7}-\d$/;
const REG_NO = /^[A-Za-z0-9-]{5,20}$/;
const blank = (v) => !v || !String(v).trim();

const schema = {
  displayName: (v) => blank(v) ? 'Display name is required' : v.trim().length < 3 || v.length > 80 ? 'Display name must be 3-80 characters' : null,
  contactPhone: rules.phone,
  address: (v) => blank(v) ? 'Address is required' : v.trim().length < 5 ? 'Address is too short' : null,
  city: (v) => blank(v) ? 'City is required' : null,
  cnic: (v, all) => {
    if (blank(v)) return all.hostType === 'HOME_OWNER' && !all.savedCnic ? 'Home owners must give their CNIC' : null;
    return CNIC.test(v.trim()) ? null : 'CNIC must look like 12345-1234567-1';
  },
  registrationNumber: (v, all) => all.hostType !== 'BUSINESS' ? null
    : blank(v) ? 'NTN / registration number is required' : REG_NO.test(v.trim()) ? null : '5-20 letters, digits or -',
  about: (v) => (v && v.length > 500 ? 'At most 500 characters' : null),
};

/** 3520212345671 → 35202-1234567-1 while typing. */
function formatCnic(text) {
  const d = text.replace(/\D/g, '').slice(0, 13);
  if (d.length <= 5) return d;
  if (d.length <= 12) return `${d.slice(0, 5)}-${d.slice(5)}`;
  return `${d.slice(0, 5)}-${d.slice(5, 12)}-${d.slice(12)}`;
}

/** Module 6 — Business Partner Registration / home owner registration. */
export default function HostProfileScreen() {
  const form = useForm({
    hostType: 'HOME_OWNER', displayName: '', businessType: 'CAFE', registrationNumber: '', cnic: '', savedCnic: '',
    contactPhone: '', address: '', city: 'Islamabad', about: '',
  }, schema);
  const { values, setValues } = form;
  const [loading, setLoading] = useState(true);
  const [current, setCurrent] = useState(null);
  const [locked, setLocked] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    hostApi.profile().then((s) => {
      if (s.profile) {
        const p = s.profile;
        setCurrent(p);
        setLocked(!s.canEditIdentity);
        setValues((v) => ({
          ...v, hostType: p.hostType, displayName: p.displayName, businessType: p.businessType || 'CAFE',
          registrationNumber: p.registrationNumber || '', savedCnic: p.cnic || '', contactPhone: p.contactPhone || '',
          address: p.address, city: p.city, about: p.about || '',
        }));
      }
    }).catch((e) => setError(parseError(e).message)).finally(() => setLoading(false));
  }, [setValues]);

  const business = values.hostType === 'BUSINESS';

  const submit = async () => {
    setError('');
    if (!form.validateAll()) { setError('Please correct the highlighted fields'); return; }
    setBusy(true);
    try {
      await hostApi.saveProfile({
        hostType: values.hostType,
        displayName: values.displayName.trim(),
        businessType: business ? values.businessType : null,
        registrationNumber: business ? values.registrationNumber.trim() : null,
        cnic: blank(values.cnic) ? null : values.cnic.trim(),
        contactPhone: values.contactPhone.trim(),
        address: values.address.trim(),
        city: values.city.trim(),
        about: values.about.trim() || null,
      });
      router.back();
    } catch (e) {
      const { message, fieldErrors } = parseError(e);
      form.setErrors(fieldErrors);
      setError(message);
    } finally {
      setBusy(false);
    }
  };

  if (loading) return <Screen edges={[]}><Loading /></Screen>;
  const v = current ? VERIFICATION[current.status] : null;

  return (
    <Screen edges={[]}>
      {current ? (
        <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 12, borderRadius: 12, backgroundColor: v.bg, marginBottom: 16 }}>
          <Ionicons name={v.icon} size={20} color={v.color} />
          <Text style={{ color: v.color, flex: 1, fontSize: 13 }}>
            <Text style={{ fontWeight: '800' }}>{v.label}. </Text>
            {current.status === 'VERIFIED' ? 'Identity details are locked. You can still update contact details and the description.'
              : current.status === 'REJECTED' ? `${current.reviewNote} — fix it below and save to send it again.`
                : 'Saving sends your details for review again.'}
          </Text>
        </View>
      ) : (
        <Text style={{ color: colors.muted, marginBottom: 16, lineHeight: 20 }}>
          Tell drivers who is hosting the charger. An admin checks these details before your listings go live — verified
          hosts get a badge drivers can trust.
        </Text>
      )}
      <Alert>{error}</Alert>

      <SectionLabel>I am a</SectionLabel>
      <View style={{ flexDirection: 'row', gap: 10, marginBottom: 16 }}>
        {HOST_TYPES.map((t) => {
          const on = values.hostType === t.value;
          return (
            <Pressable key={t.value} disabled={locked} onPress={() => form.set('hostType')(t.value)}
              style={{
                flex: 1, padding: 12, borderRadius: 14, borderWidth: on ? 2 : 1, borderColor: on ? colors.brand : colors.border,
                backgroundColor: on ? colors.brandSoft : '#fff', opacity: locked && !on ? 0.4 : 1,
              }}>
              <Ionicons name={t.icon} size={22} color={on ? colors.brand : colors.muted} />
              <Text style={{ color: colors.text, fontWeight: '800', marginTop: 6 }}>{t.label}</Text>
              <Text style={{ color: colors.muted, fontSize: 12, marginTop: 2 }}>{t.hint}</Text>
            </Pressable>
          );
        })}
      </View>

      <Field label={business ? 'Business name' : 'Name shown to drivers'} placeholder={business ? 'Cafe Beans F-7' : "Huzaifa's Garage"}
        {...form.field('displayName')} />

      {business ? (
        <>
          <SectionLabel>Type of business</SectionLabel>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 }}>
            {BUSINESS_TYPES.map((b) => (
              <Chip key={b.value} label={b.label} active={values.businessType === b.value} onPress={() => form.set('businessType')(b.value)} />
            ))}
          </View>
          <Field label="NTN / SECP registration no." placeholder="1234567-8" autoCapitalize="characters" editable={!locked}
            {...form.field('registrationNumber')} />
        </>
      ) : null}

      <Field label={business ? 'Owner / manager CNIC (optional)' : 'CNIC'} placeholder={values.savedCnic || '12345-1234567-1'}
        keyboardType="number-pad" editable={!locked} maxLength={15}
        hint={values.savedCnic ? `Saved as ${values.savedCnic} — leave empty to keep it` : 'Only admins see it, stored encrypted'}
        {...form.field('cnic')} onChangeText={(t) => form.set('cnic')(formatCnic(t))} />
      <Field label="Contact phone" placeholder="03XXXXXXXXX" keyboardType="phone-pad" {...form.field('contactPhone')} />
      <Field label="Address" placeholder="House 12, Street 5, F-10/2" {...form.field('address')} />
      <Field label="City" placeholder="Islamabad" {...form.field('city')} />
      <Field label="About (optional)" placeholder="Covered parking, chai while you wait…" multiline
        {...form.field('about')} />

      <Button title={current ? 'Save details' : 'Submit for verification'} icon="shield-checkmark" loading={busy} onPress={submit} />
    </Screen>
  );
}
