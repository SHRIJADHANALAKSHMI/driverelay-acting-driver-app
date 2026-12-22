import React, { useState } from 'react';
import {
  View, Text, TextInput, TouchableOpacity, StyleSheet,
  ActivityIndicator, Alert, KeyboardAvoidingView, Platform, ScrollView, Linking,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Car, User, ShieldCheck, Eye, EyeOff } from 'lucide-react-native';
import { useAuth } from '../../contexts/AuthContext';
import { colors, spacing, radii, clayShadow } from '../../theme';
import { validateLogin, validateRegistration, type AuthFieldErrors } from './authValidation';

export function LoginScreen() {
  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [role, setRole] = useState<'CUSTOMER' | 'DRIVER'>('CUSTOMER');

  // Form fields
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [phone, setPhone] = useState('');

  const [loading, setLoading] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<AuthFieldErrors>({});
  const { signIn, registerCustomer, registerDriver } = useAuth();

  const clearFieldError = (field: string) => {
    setFieldErrors((current) => {
      const { [field]: _removed, ...rest } = current;
      return rest;
    });
  };

  const navigateForUser = (user: { roles: string[] }) => {
    if (user.roles.includes('ADMIN')) {
      Alert.alert('Admin Account', 'The admin console is available on the web dashboard.');
    } else if (!user.roles.includes('DRIVER') && !user.roles.includes('CUSTOMER')) {
      Alert.alert('Unauthorized', 'This account does not have app access.');
    }
    // AuthContext updates the root navigator. Imperative replace here races with
    // the authenticated navigator being mounted and causes the REPLACE warning.
  };

  const handleLogin = async () => {
    const loginEmail = email.trim();
    const loginPassword = password;
    const errors = validateLogin(loginEmail, loginPassword);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const user = await signIn(loginEmail, loginPassword);
      navigateForUser(user);
    } catch (err: any) {
      console.error('Login error:', err);
      const msg = err.response?.data?.error?.message || 'We could not sign you in. Check your details and try again.';
      Alert.alert('Unable to sign in', msg);
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async () => {
    const errors = validateRegistration({ firstName, lastName, email, phone, password });
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setLoading(true);
    try {
      const payload = {
        email: email.trim(),
        password,
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim() || undefined,
      };

      const user = role === 'DRIVER'
        ? await registerDriver(payload)
        : await registerCustomer(payload);

      Alert.alert('Success!', `Welcome to DriveRelay, ${user.firstName}!`);
      navigateForUser(user);
    } catch (err: any) {
      console.error('Registration error:', err);
      const msg = err.response?.data?.error?.message || 'We could not create your account. Please try again.';
      Alert.alert('Unable to create account', msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      {/* Background decorative blobs */}
      <View style={styles.blobTopRight} />
      <View style={styles.blobBottomLeft} />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ── Brand hero ──────────────────────────────────────────────── */}
          <View style={styles.hero}>
            <View style={styles.logoWrap}>
              <View style={styles.logoCircle}>
                <Car size={30} color={colors.onPrimary} strokeWidth={2.5} />
              </View>
            </View>

            <Text style={styles.title}>
              Drive<Text style={styles.titleAccent}>Relay</Text>
            </Text>
            <Text style={styles.subtitle}>A simpler way to move your vehicle</Text>

            {/* Tagline chips */}
            <View style={styles.chipRow}>
              {['Secure account', 'Clear trip details', 'Driver updates'].map((chip) => (
                <View key={chip} style={styles.chip}>
                  <Text style={styles.chipText}>{chip}</Text>
                </View>
              ))}
            </View>
          </View>

          {/* ── Auth card ────────────────────────────────────────────────── */}
          <View style={styles.card}>
            {/* Mode Switcher Tabs */}
            <View style={styles.tabContainer}>
              <TouchableOpacity
                style={[styles.tabButton, mode === 'login' && styles.tabButtonActive]}
                onPress={() => { setMode('login'); setFieldErrors({}); }}
              >
                <Text style={[styles.tabText, mode === 'login' && styles.tabTextActive]}>Sign In</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.tabButton, mode === 'register' && styles.tabButtonActive]}
                onPress={() => { setMode('register'); setFieldErrors({}); }}
              >
                <Text style={[styles.tabText, mode === 'register' && styles.tabTextActive]}>Register</Text>
              </TouchableOpacity>
            </View>

            {mode === 'login' ? (
              /* ── Login Form ── */
              <View>
                <Text style={styles.cardHeading}>Welcome back</Text>
                <Text style={styles.cardSub}>Sign in to your account</Text>

                {/* Email */}
                <Text style={styles.label}>Email address</Text>
                <View style={[styles.inputWell, focusedField === 'email' && styles.inputWellFocused]}>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={(value) => { setEmail(value); clearFieldError('email'); }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    placeholder="you@example.com"
                    placeholderTextColor={colors.outline}
                    onFocus={() => setFocusedField('email')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
                {fieldErrors.email && <Text style={styles.fieldError}>{fieldErrors.email}</Text>}

                {/* Password */}
                <Text style={styles.label}>Password</Text>
                <View style={[styles.inputWell, styles.passwordWell, focusedField === 'password' && styles.inputWellFocused]}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={password}
                    onChangeText={(value) => { setPassword(value); clearFieldError('password'); }}
                    secureTextEntry={!showPassword}
                    placeholder="Your password"
                    placeholderTextColor={colors.outline}
                    onFocus={() => setFocusedField('password')}
                    onBlur={() => setFocusedField(null)}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((visible) => !visible)} accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={18} color={colors.outline} /> : <Eye size={18} color={colors.outline} />}
                  </TouchableOpacity>
                </View>
                {fieldErrors.password && <Text style={styles.fieldError}>{fieldErrors.password}</Text>}

                {/* Sign in button */}
                <TouchableOpacity
                  style={[styles.btn, loading && { opacity: 0.75 }]}
                  onPress={handleLogin}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.onPrimary} />
                  ) : (
                    <Text style={styles.btnText}>Sign in</Text>
                  )}
                </TouchableOpacity>

                {/* Switch to Register link */}
                <TouchableOpacity
                    onPress={() => { setMode('register'); setFieldErrors({}); }}
                  style={styles.switchLink}
                  activeOpacity={0.7}
                >
                  <Text style={styles.hint}>
                    New to DriveRelay?{' '}
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>
                      Register now
                    </Text>
                  </Text>
                </TouchableOpacity>
              </View>
            ) : (
              /* ── Register Form ── */
              <View>
                <Text style={styles.cardHeading}>Create Account</Text>
                <Text style={styles.cardSub}>Set up your account to get started.</Text>

                {/* Role selection */}
                <Text style={styles.label}>Choose your account type</Text>
                <View style={styles.rolePicker}>
                  <TouchableOpacity
                    style={[styles.roleOption, role === 'CUSTOMER' && styles.roleOptionActive]}
                    onPress={() => setRole('CUSTOMER')}
                  >
                    <User size={16} color={role === 'CUSTOMER' ? colors.onPrimary : colors.onSurface} />
                    <Text style={[styles.roleOptionText, role === 'CUSTOMER' && styles.roleOptionTextActive]}>
                      Vehicle owner
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.roleOption, role === 'DRIVER' && styles.roleOptionActive]}
                    onPress={() => setRole('DRIVER')}
                  >
                    <ShieldCheck size={16} color={role === 'DRIVER' ? colors.onPrimary : colors.onSurface} />
                    <Text style={[styles.roleOptionText, role === 'DRIVER' && styles.roleOptionTextActive]}>
                      Driver
                    </Text>
                  </TouchableOpacity>
                </View>

                {/* Name row */}
                <View style={styles.nameRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>First name</Text>
                    <View style={[styles.inputWell, focusedField === 'fn' && styles.inputWellFocused]}>
                      <TextInput
                        style={styles.input}
                        value={firstName}
                        onChangeText={(value) => { setFirstName(value); clearFieldError('firstName'); }}
                        placeholder="First name"
                        placeholderTextColor={colors.outline}
                        onFocus={() => setFocusedField('fn')}
                        onBlur={() => setFocusedField(null)}
                      />
                    </View>
                    {fieldErrors.firstName && <Text style={styles.fieldError}>{fieldErrors.firstName}</Text>}
                  </View>
                  <View style={{ width: 12 }} />
                  <View style={{ flex: 1 }}>
                    <Text style={styles.label}>Last name</Text>
                    <View style={[styles.inputWell, focusedField === 'ln' && styles.inputWellFocused]}>
                      <TextInput
                        style={styles.input}
                        value={lastName}
                        onChangeText={(value) => { setLastName(value); clearFieldError('lastName'); }}
                        placeholder="Last name"
                        placeholderTextColor={colors.outline}
                        onFocus={() => setFocusedField('ln')}
                        onBlur={() => setFocusedField(null)}
                      />
                    </View>
                    {fieldErrors.lastName && <Text style={styles.fieldError}>{fieldErrors.lastName}</Text>}
                  </View>
                </View>

                {/* Email */}
                <Text style={styles.label}>Email address</Text>
                <View style={[styles.inputWell, focusedField === 'regEmail' && styles.inputWellFocused]}>
                  <TextInput
                    style={styles.input}
                    value={email}
                    onChangeText={(value) => { setEmail(value); clearFieldError('email'); }}
                    keyboardType="email-address"
                    autoCapitalize="none"
                    autoComplete="email"
                    placeholder="name@example.com"
                    placeholderTextColor={colors.outline}
                    onFocus={() => setFocusedField('regEmail')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
                {fieldErrors.email && <Text style={styles.fieldError}>{fieldErrors.email}</Text>}

                {/* Phone */}
                <Text style={styles.label}>Phone number <Text style={styles.optional}>Optional</Text></Text>
                <View style={[styles.inputWell, focusedField === 'phone' && styles.inputWellFocused]}>
                  <TextInput
                    style={styles.input}
                    value={phone}
                    onChangeText={(value) => { setPhone(value); clearFieldError('phone'); }}
                    keyboardType="phone-pad"
                    placeholder="10-digit phone number"
                    placeholderTextColor={colors.outline}
                    onFocus={() => setFocusedField('phone')}
                    onBlur={() => setFocusedField(null)}
                  />
                </View>
                {fieldErrors.phone && <Text style={styles.fieldError}>{fieldErrors.phone}</Text>}

                {/* Password */}
                <Text style={styles.label}>Password <Text style={styles.optional}>At least 8 characters</Text></Text>
                <View style={[styles.inputWell, styles.passwordWell, focusedField === 'regPass' && styles.inputWellFocused]}>
                  <TextInput
                    style={[styles.input, styles.passwordInput]}
                    value={password}
                    onChangeText={(value) => { setPassword(value); clearFieldError('password'); }}
                    secureTextEntry={!showPassword}
                    placeholder="Create a password"
                    placeholderTextColor={colors.outline}
                    onFocus={() => setFocusedField('regPass')}
                    onBlur={() => setFocusedField(null)}
                  />
                  <TouchableOpacity onPress={() => setShowPassword((visible) => !visible)} accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}>
                    {showPassword ? <EyeOff size={18} color={colors.outline} /> : <Eye size={18} color={colors.outline} />}
                  </TouchableOpacity>
                </View>
                {fieldErrors.password && <Text style={styles.fieldError}>{fieldErrors.password}</Text>}

                {/* Register button */}
                <TouchableOpacity
                  style={[styles.btn, loading && { opacity: 0.75 }]}
                  onPress={handleRegister}
                  disabled={loading}
                  activeOpacity={0.85}
                >
                  {loading ? (
                    <ActivityIndicator color={colors.onPrimary} />
                  ) : (
                    <Text style={styles.btnText}>Create Account</Text>
                  )}
                </TouchableOpacity>

                {/* Switch to Login link */}
                <TouchableOpacity
                  onPress={() => { setMode('login'); setFieldErrors({}); }}
                  style={styles.switchLink}
                  activeOpacity={0.7}
                >
                  <Text style={styles.hint}>
                    Already have an account?{' '}
                    <Text style={{ color: colors.primary, fontWeight: '700' }}>
                      Sign in here
                    </Text>
                  </Text>
                </TouchableOpacity>
              </View>
            )}
          </View>

          {/* ── Trust badges ─────────────────────────────────────────────── */}
          <View style={styles.trustRow}>
            {['Protected sign in', 'Transparent trip details', 'Support when you need it'].map((t) => (
              <View key={t} style={styles.trustBadge}>
                <Text style={styles.trustText}>{t}</Text>
              </View>
            ))}
          </View>

          <View style={{ height: 40 }} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  blobTopRight: {
    position: 'absolute',
    top: -60,
    right: -60,
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: colors.secondaryContainer,
    opacity: 0.55,
  },
  blobBottomLeft: {
    position: 'absolute',
    bottom: 60,
    left: -80,
    width: 220,
    height: 220,
    borderRadius: 110,
    backgroundColor: colors.primaryFixed,
    opacity: 0.40,
  },

  scroll: {
    paddingHorizontal: spacing.xl,
    paddingTop: 10,
  },

  hero: {
    alignItems: 'center',
    marginBottom: 20,
    marginTop: 10,
  },
  logoWrap: {
    marginBottom: 14,
    ...clayShadow.raisedLg,
    borderRadius: radii.full,
  },
  logoCircle: {
    width: 70,
    height: 70,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#FFFFFF',
  },
  title: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.onSurface,
    letterSpacing: -0.8,
  },
  titleAccent: {
    color: colors.primary,
  },
  subtitle: {
    fontSize: 14,
    color: colors.onSurfaceVariant,
    marginTop: 4,
    fontWeight: '500',
  },
  chipRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    flexWrap: 'wrap',
    justifyContent: 'center',
  },
  chip: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full,
    paddingHorizontal: 12,
    paddingVertical: 5,
    ...clayShadow.raised,
    shadowOpacity: 0.10,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },

  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.xxl,
    padding: 20,
    ...clayShadow.raisedLg,
    marginBottom: 20,
  },

  tabContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full,
    padding: 4,
    marginBottom: 18,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: radii.full,
    alignItems: 'center',
  },
  tabButtonActive: {
    backgroundColor: colors.surfaceContainerLowest,
    ...clayShadow.raised,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: colors.onSurfaceVariant,
  },
  tabTextActive: {
    color: colors.primary,
    fontWeight: '700',
  },

  cardHeading: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.onSurface,
    marginBottom: 2,
  },
  cardSub: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
    marginBottom: 16,
  },

  label: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
    marginBottom: 5,
    marginTop: 10,
  },

  inputWell: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 2,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  inputWellFocused: {
    borderColor: colors.primary,
    backgroundColor: colors.surfaceContainerLowest,
  },
  input: {
    fontSize: 14,
    color: colors.onSurface,
    paddingVertical: 10,
  },
  passwordWell: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  passwordInput: {
    flex: 1,
  },
  fieldError: {
    color: colors.error,
    fontSize: 11,
    fontWeight: '600',
    marginTop: 4,
  },
  optional: {
    color: colors.outline,
    fontWeight: '500',
  },

  nameRow: {
    flexDirection: 'row',
  },

  rolePicker: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
    marginBottom: 6,
  },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerHigh,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  roleOptionActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  roleOptionText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onSurface,
  },
  roleOptionTextActive: {
    color: colors.onPrimary,
  },

  btn: {
    marginTop: 20,
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingVertical: 14,
    alignItems: 'center',
    justifyContent: 'center',
    ...clayShadow.raisedLg,
    shadowColor: '#FF6F3C',
  },
  btnText: {
    color: colors.onPrimary,
    fontWeight: '700',
    fontSize: 15,
    letterSpacing: 0.2,
  },

  switchLink: {
    marginTop: 14,
    alignItems: 'center',
  },
  hint: {
    fontSize: 13,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 18,
  },

  trustRow: {
    gap: 8,
  },
  trustBadge: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.lg,
    paddingHorizontal: 16,
    paddingVertical: 10,
    ...clayShadow.raised,
    shadowOpacity: 0.09,
  },
  trustText: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.onSurface,
  },
});
