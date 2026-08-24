import React, { ReactNode } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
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
      {/* ── Header — strict 3-column: [avatar] | [title] | [actions] ───── */}
      <View style={styles.header}>

        {/* Left: avatar pill */}
        <View style={styles.avatarWrap}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>

        {/* Centre: page title only */}
        <View style={styles.headerCenter}>
          <Text style={styles.title} numberOfLines={1}>{title}</Text>
        </View>

        {/* Right: icon actions */}
        <View style={styles.headerActions}>
          <TouchableOpacity style={styles.iconPill} accessibilityLabel="Notifications">
            <Bell size={17} color={colors.primary} strokeWidth={2.5} />
          </TouchableOpacity>
          <TouchableOpacity style={styles.iconPill} onPress={onLogout} accessibilityLabel="Sign out">
            <LogOut size={17} color={colors.onSurfaceVariant} strokeWidth={2} />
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
    alignItems: 'center',
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm + 2,
    backgroundColor: colors.surfaceContainerLowest,
    ...clayShadow.header,
  },

  // Left column
  avatarWrap: {
    width: 40,
    borderRadius: radii.full,
    ...clayShadow.raised,
    shadowOpacity: 0.10,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surfaceContainerLowest,
  },
  avatarText: {
    color: colors.onPrimary,
    fontWeight: '800',
    fontSize: 15,
  },

  // Centre column
  headerCenter: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: spacing.sm,
  },
  title: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.onSurface,
    letterSpacing: -0.3,
  },

  // Right column
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  iconPill: {
    width: 38,
    height: 38,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#A73A05',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 3,
  },

  // ── Content ───────────────────────────────────────────────────────────────
  scroll: {
    flex: 1,
    backgroundColor: colors.background,
  },
  contentInner: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.lg,
    paddingBottom: 40,
  },
});
