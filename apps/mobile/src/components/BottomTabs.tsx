import React from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Home, Car, CalendarPlus, Route, User, Bell, MapPin, Clock } from 'lucide-react-native';
import { colors, radii, clayShadow } from '../theme';

export interface TabItem {
  key: string;
  label: string;
  icon: React.ComponentType<any>;
}

const CUSTOMER_TABS: TabItem[] = [
  { key: 'Home',     label: 'Home',     icon: Home },
  { key: 'Vehicles', label: 'Vehicles', icon: Car },
  { key: 'Book',     label: 'Book',     icon: CalendarPlus },
  { key: 'Trips',    label: 'Trips',    icon: Route },
  { key: 'Profile',  label: 'Profile',  icon: User },
];

const DRIVER_TABS: TabItem[] = [
  { key: 'Home',     label: 'Home',     icon: Home },
  { key: 'Requests', label: 'Requests', icon: Bell },
  { key: 'Trip',     label: 'Trip',     icon: MapPin },
  { key: 'History',  label: 'History',  icon: Clock },
  { key: 'Profile',  label: 'Profile',  icon: User },
];

export function getTabs(role: string): TabItem[] {
  return role === 'DRIVER' ? DRIVER_TABS : CUSTOMER_TABS;
}

interface BottomTabsProps {
  role: string;
  active: string;
  onSelect: (key: string) => void;
}

export function BottomTabs({ role, active, onSelect }: BottomTabsProps) {
  const tabs = getTabs(role);
  return (
    <View style={styles.container}>
      {tabs.map((tab) => {
        const isActive = active === tab.key;
        const Icon = tab.icon;
        return (
          <TouchableOpacity
            key={tab.key}
            style={[styles.item, isActive && styles.itemActive]}
            onPress={() => onSelect(tab.key)}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            activeOpacity={0.7}
          >
            <View style={[styles.iconWrap, isActive && styles.iconWrapActive]}>
              <Icon
                size={20}
                color={isActive ? colors.primary : colors.onSurfaceVariant}
                strokeWidth={isActive ? 2.5 : 2}
              />
            </View>
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surface,
    // Rounded-top corners — clay "floating tray" look
    borderTopLeftRadius: 28,
    borderTopRightRadius: 28,
    paddingHorizontal: 8,
    paddingTop: 10,
    paddingBottom: 18,
    // Clay shadow going upward
    ...clayShadow.bottomNav,
  },

  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 6,
    borderRadius: radii.lg,
    minHeight: 54,
    gap: 3,
  },
  itemActive: {
    // Active tab gets peach pill background
    backgroundColor: colors.secondaryContainer,
    // Subtle inset clay look
    shadowColor: '#A73A05',
    shadowOffset: { width: 2, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 0,
  },

  iconWrap: {
    width: 36,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: radii.sm,
  },
  iconWrapActive: {
    // No extra background — the pill already has it
  },

  label: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
    fontWeight: '600',
    letterSpacing: 0.2,
  },
  labelActive: {
    color: colors.primary,
    fontWeight: '700',
  },
});
