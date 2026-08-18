import React, { ReactNode } from 'react';
import {
  View, Text, StyleSheet, SafeAreaView, ScrollView, TouchableOpacity,
} from 'react-native';
import { LogOut, Bell } from 'lucide-react-native';
import { colors, spacing, radii, clayShadow } from '../theme';
import { BottomTabs } from './BottomTabs';
import { useAuth } from '../contexts/AuthContext';

interface ScreenShellProps {
  title: string;
  activeTab: string;
  role: string;
  onTabSelect: (key: string) => void;
  onLogout: () => void;
  children: ReactNode;
  scroll?: boolean;
}

export function ScreenShell({
  title, activeTab, role, onTabSelect, onLogout, children, scroll = true,
}: ScreenShellProps) {
  const { user } = useAuth();
  const initials = (user?.firstName ?? 'U').charAt(0).toUpperCase();

  return (
    <SafeAreaView style={styles.safe}>
      {/* ── Clay Header ─────────────────────────────────────────────────── */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          {/* Avatar */}
          <View style={styles.avatarWrap}>
            <View style={styles.avatar}>
              <Text style={styles.avatarText}>{initials}</Text>
            </View>
          </View>
          <View>
            <Text style={styles.brand}>
              Drive<Text style={styles.brandAccent}>Relay</Text>
            </Text>
            <Text style={styles.title}>{title}</Text>
          </View>
        </View>

        <View style={styles.headerActions}>
          {/* Notification bell */}
          <TouchableOpacity style={styles.iconPill} accessibilityLabel="Notifications">
            <Bell size={18} color={colors.primaryContainer} strokeWidth={2.5} />
          </TouchableOpacity>
          {/* Logout */}
          <TouchableOpacity style={styles.iconPill} onPress={onLogout} accessibilityLabel="Sign out">
            <LogOut size={18} color={colors.onSurfaceVariant} strokeWidth={2} />
          </TouchableOpacity>
        </View>
      </View>

      {/* ── Content ─────────────────────────────────────────────────────── */}
      {scroll ? (
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.contentInner}
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>
      ) : (
        <View style={[styles.scroll, styles.contentInner]}>{children}</View>
      )}

      {/* ── Bottom Nav ──────────────────────────────────────────────────── */}
      <BottomTabs role={role} active={activeTab} onSelect={onTabSelect} />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
  },

  // ── Header ────────────────────────────────────────────────────────────────
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingVertical: spacing.md,
    backgroundColor: colors.surface,
    borderBottomWidth: 0,
    // Clay shadow
    ...clayShadow.header,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  avatarWrap: {
    // Raised clay effect for avatar
    borderRadius: radii.full,
    ...clayShadow.raised,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.primaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  avatarText: {
    color: colors.onPrimary,
    fontWeight: '700',
    fontSize: 15,
  },
  brand: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.onSurface,
    letterSpacing: -0.2,
  },
  brandAccent: {
    color: colors.primary,
  },
  title: {
    fontSize: 19,
    fontWeight: '700',
    color: colors.onSurface,
    marginTop: 1,
    letterSpacing: -0.3,
  },

  // ── Header Actions ────────────────────────────────────────────────────────
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconPill: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    // Subtle raised clay
    shadowColor: '#A73A05',
    shadowOffset: { width: 3, height: 3 },
    shadowOpacity: 0.12,
    shadowRadius: 6,
    elevation: 4,
  },

  // ── Content ───────────────────────────────────────────────────────────────
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentInner: {
    padding: spacing.xl,
    paddingBottom: 36,
  },
});
