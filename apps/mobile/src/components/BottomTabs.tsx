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
  { key: 'Home', label: 'Home', icon: Home },
  { key: 'Vehicles', label: 'Vehicles', icon: Car },
  { key: 'Book', label: 'Book', icon: CalendarPlus },
  { key: 'Trips', label: 'Trips', icon: Route },
  { key: 'Profile', label: 'Profile', icon: User },
];

const DRIVER_TABS: TabItem[] = [
  { key: 'Home', label: 'Home', icon: Home },
  { key: 'Requests', label: 'Requests', icon: Bell },
  { key: 'Trip', label: 'Trip', icon: MapPin },
  { key: 'History', label: 'History', icon: Clock },
  { key: 'Profile', label: 'Profile', icon: User },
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
            style={styles.item}
            onPress={() => onSelect(tab.key)}
            accessibilityLabel={tab.label}
            accessibilityRole="tab"
            activeOpacity={0.7}
          >
            {/* Icon — color only changes, no pill */}
            <Icon
              size={22}
              color={isActive ? colors.primary : colors.onSurfaceVariant}
              strokeWidth={isActive ? 2.5 : 1.8}
            />

            {/* Label */}
            <Text style={[styles.label, isActive && styles.labelActive]}>
              {tab.label}
            </Text>

            {/* Active indicator dot */}
            <View style={[styles.dot, isActive && styles.dotActive]} />
          </TouchableOpacity>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 4,
    paddingTop: 10,
    paddingBottom: 20,
    ...clayShadow.bottomNav,
  },

  item: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    gap: 3,
    minHeight: 52,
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

  // Small indicator dot below active label
  dot: {
    width: 4,
    height: 4,
    borderRadius: 2,
    backgroundColor: 'transparent',
    marginTop: 1,
  },
  dotActive: {
    backgroundColor: colors.primary,
  },
});
