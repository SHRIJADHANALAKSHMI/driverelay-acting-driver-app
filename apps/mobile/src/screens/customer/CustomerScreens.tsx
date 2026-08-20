import React, { useCallback, useEffect, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  TextInput,
  ScrollView,
  Alert,
  FlatList,
  Modal,
} from 'react-native';
import * as Location from 'expo-location';
import {
  Car,
  MapPin,
  Navigation,
  Plus,
  ChevronRight,
  ChevronDown,
  LogOut,
  FileText,
  CalendarPlus,
  Shield,
  Zap,
  Trash2,
  Bell,
  HelpCircle,
  CheckCircle2,
  Search,
  Clock,
  User,
  Phone,
  X,
  ShieldCheck,
} from 'lucide-react-native';
import { api } from '../../lib/api';
import { formatVehicleOption } from '../../lib/vehicleSelection';
import { colors, spacing, radii, clayShadow } from '../../theme';
import { ScreenShell } from '../../components/ScreenShell';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigation } from '@react-navigation/native';
import { TripMapView } from '../../components/TripMapView';
import { ADDRESS_PRESETS, isResolvedPlace, placeFromSuggestion, type PlaceSelection } from '../../lib/routeSelection';
import {
  getManufacturers,
  getModels,
  getVehicleType,
  isCatalogMake,
  type VehicleCategory,
} from '../../data/vehicleCatalog';

type ScreenKey = 'Home' | 'Vehicles' | 'Book' | 'Trips' | 'Profile';

interface CustomerTabProps {
  activeTab: ScreenKey;
  onTabSelect: (k: string) => void;
  onLogout: () => void;
}

function useActiveBooking() {
  const [booking, setBooking] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    try {
      const res = await api.get('/bookings/active/customer');
      setBooking(res.data.data);
    } catch {
      /* noop */
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    load();
    const i = setInterval(load, 8000);
    return () => clearInterval(i);
  }, [load]);
  return { booking, loading, reload: load };
}

// ─────────────────────────────────────────────────────────────────────────────
// Shared Clay UI primitives
// ─────────────────────────────────────────────────────────────────────────────

export function ClayCard({ children, style }: { children: React.ReactNode; style?: any }) {
  return <View style={[sharedStyles.clayCard, style]}>{children}</View>;
}

export function ClaySection({
  title,
  action,
  onAction,
  children,
}: {
  title: string;
  action?: string;
  onAction?: () => void;
  children: React.ReactNode;
}) {
  return (
    <View style={{ marginBottom: spacing.xl }}>
      <View style={sharedStyles.sectionHeader}>
        <Text style={sharedStyles.sectionTitle}>{title}</Text>
        {action && (
          <TouchableOpacity onPress={onAction}>
            <Text style={sharedStyles.sectionAction}>{action}</Text>
          </TouchableOpacity>
        )}
      </View>
      {children}
    </View>
  );
}

export function StatusDot({ status }: { status: string }) {
  const isActive = [
    'REQUESTED',
    'SEARCHING_DRIVER',
    'DRIVER_ASSIGNED',
    'DRIVER_EN_ROUTE',
    'DRIVER_ARRIVED',
    'TRIP_STARTED',
    'TRIP_IN_PROGRESS',
  ].includes(status);
  const isComplete = ['TRIP_COMPLETED', 'REPORT_READY', 'REPORT_PROCESSING'].includes(status);
  const color = isComplete ? colors.primary : isActive ? colors.warning : colors.outline;
  return (
    <View style={[sharedStyles.statusRow]}>
      <View style={[sharedStyles.dot, { backgroundColor: color }]} />
      <Text style={[sharedStyles.statusText, { color }]}>{status.replace(/_/g, ' ')}</Text>
    </View>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Home Screen
// ─────────────────────────────────────────────────────────────────────────────
export function CustomerHomeScreen(props: CustomerTabProps) {
  const { user } = useAuth();
  const { booking } = useActiveBooking();
  const [vehicles, setVehicles] = useState<any[]>([]);
  const navigation = useNavigation<any>();

  useEffect(() => {
    api
      .get('/vehicles')
      .then((r) => setVehicles(r.data.data || []))
      .catch(() => {});
  }, []);

  const hour = new Date().getHours();
  const greeting = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const name = user?.firstName ?? 'there';

  return (
    <ScreenShell
      title={`${greeting}!`}
      activeTab={props.activeTab}
      role="CUSTOMER"
      onTabSelect={props.onTabSelect}
      onLogout={props.onLogout}
    >
      {/* ── Hero clay card ───────────────────────────────────────────────── */}
      <View style={styles.heroCard}>
        <View style={styles.heroBlob} />
        <Text style={styles.heroGreeting}>{greeting},</Text>
        <Text style={styles.heroName}>{name}! 👋</Text>
        <Text style={styles.heroSub}>Verified drivers for your own vehicle</Text>

        {vehicles.length > 0 && (
          <View style={styles.heroVehicleStrip}>
            <View style={styles.heroVehicleIcon}>
              <Car size={20} color={colors.primary} strokeWidth={2.5} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={styles.heroVehicleLabel}>
                {vehicles[0].make} {vehicles[0].model}
              </Text>
              <Text style={styles.heroVehicleSub}>{vehicles[0].registrationNumber}</Text>
            </View>
            <View style={styles.heroVehicleChip}>
              <Text style={styles.heroVehicleChipText}>Primary</Text>
            </View>
          </View>
        )}
      </View>

      {/* ── Quick Actions ────────────────────────────────────────────────── */}
      <ClaySection title="Quick Actions">
        <View style={styles.quickGrid}>
          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => props.onTabSelect('Book')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.primaryContainer }]}>
              <CalendarPlus size={22} color={colors.onPrimary} strokeWidth={2.5} />
            </View>
            <Text style={styles.quickLabel}>Book Driver</Text>
            <Text style={styles.quickSub}>For your vehicle</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.quickCard}
            onPress={() => props.onTabSelect('Vehicles')}
            activeOpacity={0.8}
          >
            <View style={[styles.quickIcon, { backgroundColor: colors.secondaryContainer }]}>
              <Car size={22} color={colors.primary} strokeWidth={2.5} />
            </View>
            <Text style={styles.quickLabel}>My Vehicles</Text>
            <Text style={styles.quickSub}>{vehicles.length} registered</Text>
          </TouchableOpacity>
        </View>
      </ClaySection>

      {/* ── Active booking ───────────────────────────────────────────────── */}
      {booking && (
        <ClaySection title="Ongoing Booking">
          <TouchableOpacity
            style={[sharedStyles.clayCard, styles.activeCard]}
            onPress={() => navigation.navigate('ActiveTrip', { bookingId: booking.id })}
            activeOpacity={0.85}
          >
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>
                {booking.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
              </Text>
              <ChevronRight size={18} color={colors.primary} />
            </View>
            <View style={sharedStyles.routeRow}>
              <MapPin size={14} color={colors.primary} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>
                {booking.pickupAddress}
              </Text>
            </View>
            <View style={sharedStyles.routeRow}>
              <Navigation size={14} color={colors.danger} />
              <Text style={sharedStyles.routeText} numberOfLines={1}>
                {booking.destinationAddress}
              </Text>
            </View>
            <StatusDot status={booking.status} />
          </TouchableOpacity>
        </ClaySection>
      )}

      {/* ── My Vehicles list preview ──────────────────────────────────────── */}
      <ClaySection
        title="My Vehicles"
        action={vehicles.length > 0 ? 'Manage' : undefined}
        onAction={() => props.onTabSelect('Vehicles')}
      >
        {vehicles.length === 0 ? (
          <TouchableOpacity
            style={sharedStyles.emptyCard}
            onPress={() => props.onTabSelect('Vehicles')}
          >
            <Car size={28} color={colors.outline} />
            <Text style={sharedStyles.emptyTitle}>No vehicles registered</Text>
            <Text style={sharedStyles.emptyText}>
              Add your car, bike or SUV to start booking verified drivers.
            </Text>
            <Text style={styles.emptyAction}>+ Add Vehicle</Text>
          </TouchableOpacity>
        ) : (
          vehicles.slice(0, 2).map((v) => (
            <TouchableOpacity
              key={v.id}
              style={[sharedStyles.clayCard, { marginBottom: 10 }]}
              onPress={() => props.onTabSelect('Vehicles')}
              activeOpacity={0.85}
            >
              <View style={sharedStyles.row}>
                <View style={sharedStyles.iconCircle}>
                  <Car size={18} color={colors.primary} strokeWidth={2.5} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={sharedStyles.cardTitle}>
                    {v.make} {v.model}
                  </Text>
                  <Text style={sharedStyles.mutedText}>
                    {v.registrationNumber} · {v.vehicleType}
                  </Text>
                </View>
                <ChevronRight size={18} color={colors.outline} />
              </View>
            </TouchableOpacity>
          ))
        )}
      </ClaySection>

      {/* ── Trust section ────────────────────────────────────────────────── */}
      <ClaySection title="Safety & Verification">
        <ClayCard>
          {[
            { icon: '🔒', text: 'Licence-verified drivers — background-checked and rated.' },
            {
              icon: '📸',
              text: 'AI condition inspection before & after trip protects your vehicle.',
            },
            { icon: '📍', text: 'Real-time GPS tracking and trip status updates.' },
          ].map(({ icon, text }, i) => (
            <View
              key={i}
              style={[
                sharedStyles.row,
                i > 0 && {
                  marginTop: 12,
                  paddingTop: 12,
                  borderTopWidth: 1,
                  borderTopColor: colors.outlineVariant,
                },
              ]}
            >
              <Text style={{ fontSize: 20 }}>{icon}</Text>
              <Text style={[sharedStyles.mutedText, { flex: 1, marginTop: 0 }]}>{text}</Text>
            </View>
          ))}
        </ClayCard>
      </ClaySection>
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Vehicles Screen with 4-Step Wizard
// ─────────────────────────────────────────────────────────────────────────────
export function CustomerVehiclesScreen(props: CustomerTabProps) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showWizard, setShowWizard] = useState(false);
  const [wizardStep, setWizardStep] = useState(1);

  // Form state
  const [vehicleCategory, setVehicleCategory] = useState<VehicleCategory>('four_wheeler');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [fuelType, setFuelType] = useState('PETROL');
  const [transmission, setTransmission] = useState('MANUAL');
  const [year, setYear] = useState('2023');
  const [color, setColor] = useState('White');
  const [regNo, setRegNo] = useState('');
  const [regState, setRegState] = useState('TN');
  const [saving, setSaving] = useState(false);
  const [makeSearch, setMakeSearch] = useState('');

  const manufacturers = getManufacturers(vehicleCategory);
  const filteredManufacturers = manufacturers.filter((manufacturer) =>
    manufacturer.toLowerCase().includes(makeSearch.trim().toLowerCase()),
  );
  const modelOptions = getModels(vehicleCategory, make);
  const hasCuratedMake = isCatalogMake(vehicleCategory, make) && modelOptions.length > 0;

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get('/vehicles');
      setVehicles(res.data.data || []);
    } catch {
      /* noop */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const resetForm = () => {
    setShowWizard(false);
    setWizardStep(1);
    setVehicleCategory('four_wheeler');
    setMake('');
    setModel('');
    setRegNo('');
    setMakeSearch('');
  };

  const handleSave = async () => {
    if (!make.trim() || !model.trim() || !regNo.trim()) {
      Alert.alert('Missing details', 'Please complete all vehicle details.');
      return;
    }

    setSaving(true);
    try {
      await api.post('/vehicles', {
        vehicleType: getVehicleType(vehicleCategory),
        make: make.trim(),
        model: model.trim(),
        year: Number(year) || 2023,
        color: color.trim() || 'White',
        registrationNumber: regNo.trim().toUpperCase(),
        registrationState: regState.trim().toUpperCase() || 'TN',
        fuelType,
        transmission,
      });

      Alert.alert('Vehicle Added!', `${make} ${model} has been saved to your garage.`);
      resetForm();
      load();
    } catch (err: any) {
      Alert.alert('Error', err.response?.data?.error?.message || 'Could not add vehicle.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = (id: string, vehicleName: string) => {
    Alert.alert('Delete Vehicle', `Are you sure you want to remove ${vehicleName}?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          try {
            await api.delete(`/vehicles/${id}`);
            load();
          } catch (err: any) {
            Alert.alert('Error', 'Could not delete vehicle.');
          }
        },
      },
    ]);
  };

  return (
    <ScreenShell
      title="My Vehicles"
      activeTab={props.activeTab}
      role="CUSTOMER"
      onTabSelect={props.onTabSelect}
      onLogout={props.onLogout}
    >
      {/* Add vehicle button */}
      <TouchableOpacity
        style={sharedStyles.primaryBtn}
        onPress={() => {
          if (showWizard) resetForm();
          else setShowWizard(true);
        }}
        activeOpacity={0.85}
      >
        <Plus size={18} color={colors.onPrimary} strokeWidth={2.5} />
        <Text style={sharedStyles.primaryBtnText}>{showWizard ? 'Cancel' : 'Add New Vehicle'}</Text>
      </TouchableOpacity>

      {/* 4-Step Add Vehicle Wizard */}
      {showWizard && (
        <ClayCard style={{ marginTop: 16 }}>
          <View style={sharedStyles.rowBetween}>
            <Text style={sharedStyles.cardTitle}>Add Vehicle — Step {wizardStep} of 4</Text>
            <TouchableOpacity onPress={resetForm}>
              <X size={18} color={colors.outline} />
            </TouchableOpacity>
          </View>

          {/* Step 1: Vehicle Category */}
          {wizardStep === 1 && (
            <View style={{ marginTop: 12 }}>
              <Text style={sharedStyles.mutedText}>Select Vehicle Category:</Text>
              <View style={styles.grid2}>
                {[
                  { key: 'two_wheeler', label: 'Two Wheeler' },
                  { key: 'four_wheeler', label: 'Four Wheeler' },
                  { key: 'commercial', label: 'Commercial Vehicle' },
                  { key: 'others', label: 'Others' },
                ].map((item) => (
                  <TouchableOpacity
                    key={item.key}
                    style={[
                      styles.typeOption,
                      vehicleCategory === item.key && styles.typeOptionActive,
                    ]}
                    onPress={() => {
                      const nextCategory = item.key as VehicleCategory;
                      setVehicleCategory(nextCategory);
                      setMake('');
                      setModel('');
                      setMakeSearch('');
                    }}
                  >
                    <Car
                      size={18}
                      color={vehicleCategory === item.key ? colors.onPrimary : colors.primary}
                    />
                    <Text
                      style={[
                        styles.typeOptionText,
                        vehicleCategory === item.key && styles.typeOptionTextActive,
                      ]}
                    >
                      {item.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              <TouchableOpacity style={sharedStyles.primaryBtn} onPress={() => setWizardStep(2)}>
                <Text style={sharedStyles.primaryBtnText}>Continue to Make & Model →</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Step 2: Manufacturer / Make */}
          {wizardStep === 2 && (
            <View style={{ marginTop: 12 }}>
              <Text style={sharedStyles.mutedText}>
                {vehicleCategory === 'others'
                  ? 'Enter manufacturer:'
                  : 'Select or type manufacturer:'}
              </Text>
              {vehicleCategory !== 'others' && (
                <>
                  <View style={sharedStyles.inputWell}>
                    <Search size={16} color={colors.outline} />
                    <TextInput
                      style={sharedStyles.input}
                      placeholder="Search manufacturers"
                      placeholderTextColor={colors.outline}
                      value={makeSearch}
                      onChangeText={setMakeSearch}
                    />
                  </View>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    style={{ marginTop: 8 }}
                  >
                    <View style={styles.chipsRow}>
                      {filteredManufacturers.map((m) => (
                        <TouchableOpacity
                          key={m}
                          style={[styles.chipItem, make === m && styles.chipItemActive]}
                          onPress={() => setMake(m)}
                        >
                          <Text
                            style={[styles.chipItemText, make === m && styles.chipItemTextActive]}
                          >
                            {m}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  </ScrollView>
                </>
              )}
              <View style={sharedStyles.inputWell}>
                <TextInput
                  style={sharedStyles.input}
                  placeholder={
                    vehicleCategory === 'others'
                      ? 'Manufacturer name'
                      : 'Custom or unlisted manufacturer'
                  }
                  placeholderTextColor={colors.outline}
                  value={make}
                  onChangeText={setMake}
                />
              </View>

              <View style={[sharedStyles.row, { gap: 10, marginTop: 14 }]}>
                <TouchableOpacity
                  style={sharedStyles.secondaryBtn}
                  onPress={() => setWizardStep(1)}
                >
                  <Text style={sharedStyles.secondaryBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    sharedStyles.primaryBtn,
                    { flex: 1, marginTop: 0 },
                    !make.trim() && sharedStyles.primaryBtnDisabled,
                  ]}
                  disabled={!make.trim()}
                  onPress={() => setWizardStep(3)}
                >
                  <Text style={sharedStyles.primaryBtnText}>Next →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step 3: Model & Transmission */}
          {wizardStep === 3 && (
            <View style={{ marginTop: 12 }}>
              <Text style={sharedStyles.mutedText}>Vehicle Model & Specs:</Text>
              {hasCuratedMake ? (
                <View style={styles.chipsRow}>
                  {modelOptions.map((modelOption) => (
                    <TouchableOpacity
                      key={modelOption}
                      style={[styles.chipItem, model === modelOption && styles.chipItemActive]}
                      onPress={() => setModel(modelOption)}
                    >
                      <Text
                        style={[
                          styles.chipItemText,
                          model === modelOption && styles.chipItemTextActive,
                        ]}
                      >
                        {modelOption}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              ) : (
                <View style={sharedStyles.inputWell}>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="Model (e.g. Creta, City, Nexon, Swift)"
                    placeholderTextColor={colors.outline}
                    value={model}
                    onChangeText={setModel}
                  />
                </View>
              )}

              <Text style={[sharedStyles.mutedText, { marginTop: 10 }]}>Fuel Type:</Text>
              <View style={styles.chipsRow}>
                {['PETROL', 'DIESEL', 'ELECTRIC', 'CNG', 'HYBRID'].map((f) => (
                  <TouchableOpacity
                    key={f}
                    style={[styles.chipItem, fuelType === f && styles.chipItemActive]}
                    onPress={() => setFuelType(f)}
                  >
                    <Text
                      style={[styles.chipItemText, fuelType === f && styles.chipItemTextActive]}
                    >
                      {f}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <Text style={[sharedStyles.mutedText, { marginTop: 10 }]}>Transmission:</Text>
              <View style={styles.chipsRow}>
                {['MANUAL', 'AUTOMATIC'].map((t) => (
                  <TouchableOpacity
                    key={t}
                    style={[styles.chipItem, transmission === t && styles.chipItemActive]}
                    onPress={() => setTransmission(t)}
                  >
                    <Text
                      style={[styles.chipItemText, transmission === t && styles.chipItemTextActive]}
                    >
                      {t}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>

              <View style={[sharedStyles.row, { gap: 10, marginTop: 14 }]}>
                <TouchableOpacity
                  style={sharedStyles.secondaryBtn}
                  onPress={() => setWizardStep(2)}
                >
                  <Text style={sharedStyles.secondaryBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    sharedStyles.primaryBtn,
                    { flex: 1, marginTop: 0 },
                    !model.trim() && sharedStyles.primaryBtnDisabled,
                  ]}
                  disabled={!model.trim()}
                  onPress={() => setWizardStep(4)}
                >
                  <Text style={sharedStyles.primaryBtnText}>Next →</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Step 4: Number Plate, Year & Color */}
          {wizardStep === 4 && (
            <View style={{ marginTop: 12 }}>
              <Text style={sharedStyles.mutedText}>Registration & Plate Details:</Text>
              <View style={sharedStyles.inputWell}>
                <TextInput
                  style={sharedStyles.input}
                  placeholder="Registration Number (e.g. TN38 AB 4821)"
                  placeholderTextColor={colors.outline}
                  value={regNo}
                  autoCapitalize="characters"
                  onChangeText={(t) => setRegNo(t.toUpperCase())}
                />
              </View>

              <View style={sharedStyles.row}>
                <View style={[sharedStyles.inputWell, { flex: 1 }]}>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="Year (e.g. 2023)"
                    placeholderTextColor={colors.outline}
                    keyboardType="number-pad"
                    value={year}
                    onChangeText={setYear}
                  />
                </View>
                <View style={[sharedStyles.inputWell, { flex: 1 }]}>
                  <TextInput
                    style={sharedStyles.input}
                    placeholder="Colour (e.g. White)"
                    placeholderTextColor={colors.outline}
                    value={color}
                    onChangeText={setColor}
                  />
                </View>
              </View>

              <View style={[sharedStyles.row, { gap: 10, marginTop: 14 }]}>
                <TouchableOpacity
                  style={sharedStyles.secondaryBtn}
                  onPress={() => setWizardStep(3)}
                >
                  <Text style={sharedStyles.secondaryBtnText}>Back</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[sharedStyles.primaryBtn, { flex: 1, marginTop: 0 }]}
                  disabled={saving || !regNo.trim()}
                  onPress={handleSave}
                >
                  {saving ? (
                    <ActivityIndicator color="#FFF" />
                  ) : (
                    <Text style={sharedStyles.primaryBtnText}>Save Vehicle ✓</Text>
                  )}
                </TouchableOpacity>
              </View>
            </View>
          )}

          <View style={styles.vehiclePreview}>
            <Text style={styles.vehiclePreviewLabel}>Vehicle being added</Text>
            <Text style={styles.vehiclePreviewTitle}>
              {make.trim() || 'Manufacturer'} {model.trim() || 'Model'}
            </Text>
            <Text style={styles.vehiclePreviewMeta}>
              {vehicleCategory.replace('_', ' ')} · {fuelType} · {transmission}
            </Text>
          </View>
        </ClayCard>
      )}

      {/* Vehicles list */}
      <View style={{ marginTop: 16 }}>
        {loading ? (
          <ActivityIndicator color={colors.primary} style={{ marginTop: 24 }} size="large" />
        ) : vehicles.length === 0 ? (
          <View style={sharedStyles.emptyCard}>
            <Car size={32} color={colors.outline} />
            <Text style={sharedStyles.emptyTitle}>No vehicles in your garage</Text>
            <Text style={sharedStyles.emptyText}>
              Add your vehicle using the button above to enable seamless bookings.
            </Text>
          </View>
        ) : (
          vehicles.map((v) => (
            <ClayCard key={v.id} style={{ marginBottom: 12 }}>
              <View style={sharedStyles.row}>
                <View style={sharedStyles.iconCircle}>
                  <Car size={20} color={colors.primary} strokeWidth={2.5} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={sharedStyles.cardTitle}>
                    {v.make} {v.model}
                  </Text>
                  <Text style={sharedStyles.mutedText}>
                    {v.registrationNumber} · {v.year} · {v.fuelType} · {v.transmission}
                  </Text>
                </View>
                <TouchableOpacity
                  style={styles.deleteBtn}
                  onPress={() => handleDelete(v.id, `${v.make} ${v.model}`)}
                >
                  <Trash2 size={16} color={colors.danger} />
                </TouchableOpacity>
              </View>
            </ClayCard>
          ))
        )}
      </View>
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Book Screen (Full Booking Flow with Address Presets & Estimates)
// ─────────────────────────────────────────────────────────────────────────────
export function CustomerBookScreen(props: CustomerTabProps) {
  const [vehicles, setVehicles] = useState<any[]>([]);
  const [vehicleId, setVehicleId] = useState('');
  const [vehiclePickerOpen, setVehiclePickerOpen] = useState(false);
  const [tripType, setTripType] = useState<'PERSONAL_DRIVER' | 'VEHICLE_DELIVERY'>(
    'PERSONAL_DRIVER',
  );
  const [pickup, setPickup] = useState('');
  const [destination, setDestination] = useState('');
  const [pickupPlace, setPickupPlace] = useState<PlaceSelection | null>(null);
  const [destinationPlace, setDestinationPlace] = useState<PlaceSelection | null>(null);
  const [pickupSuggestions, setPickupSuggestions] = useState<PlaceSelection[]>([]);
  const [destinationSuggestions, setDestinationSuggestions] = useState<PlaceSelection[]>([]);
  const [searchingField, setSearchingField] = useState<'pickup' | 'destination' | null>(null);
  const [fareEstimate, setFareEstimate] = useState<{ distanceKm: number; durationMinutes: number; estimatedPrice: number } | null>(null);
  const [fareLoading, setFareLoading] = useState(false);
  const [fareError, setFareError] = useState<string | null>(null);
  const [estimateRetry, setEstimateRetry] = useState(0);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [step, setStep] = useState(1);

  // Address presets
  useEffect(() => {
    api
      .get('/vehicles')
      .then((r) => {
        const list = r.data.data || [];
        setVehicles(list);
        if (list.length > 0 && !vehicleId) setVehicleId(list[0].id);
      })
      .catch(() => {});
  }, []);

  const selectedVehicle = vehicles.find((v) => v.id === vehicleId);

  const searchPlaces = useCallback(async (field: 'pickup' | 'destination', query: string) => {
    if (query.trim().length < 3) {
      field === 'pickup' ? setPickupSuggestions([]) : setDestinationSuggestions([]);
      return;
    }
    setSearchingField(field);
    try {
      const response = await api.get('/geo/search', { params: { q: query.trim() } });
      const suggestions = (response.data.data || []).map((place: any) => placeFromSuggestion({
        label: String(place.label), lat: Number(place.lat), lng: Number(place.lng),
      })).filter(isResolvedPlace);
      field === 'pickup' ? setPickupSuggestions(suggestions) : setDestinationSuggestions(suggestions);
    } catch {
      field === 'pickup' ? setPickupSuggestions([]) : setDestinationSuggestions([]);
    } finally {
      setSearchingField(null);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => searchPlaces('pickup', pickup), 400);
    return () => clearTimeout(timer);
  }, [pickup, searchPlaces]);

  useEffect(() => {
    const timer = setTimeout(() => searchPlaces('destination', destination), 400);
    return () => clearTimeout(timer);
  }, [destination, searchPlaces]);

  useEffect(() => {
    if (!isResolvedPlace(pickupPlace) || !isResolvedPlace(destinationPlace)) return;
    const timer = setTimeout(async () => {
      setFareLoading(true);
      setFareError(null);
      try {
        const response = await api.get('/bookings/estimate', { params: {
          pickupLat: pickupPlace.lat, pickupLng: pickupPlace.lng,
          destinationLat: destinationPlace.lat, destinationLng: destinationPlace.lng,
        } });
        setFareEstimate(response.data.data);
      } catch {
        setFareEstimate(null);
        setFareError('Fare estimate unavailable. Please retry.');
      } finally {
        setFareLoading(false);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [pickupPlace, destinationPlace, estimateRetry]);

  const selectPlace = (field: 'pickup' | 'destination', place: PlaceSelection) => {
    if (field === 'pickup') {
      setPickup(place.label); setPickupPlace(place); setPickupSuggestions([]);
    } else {
      setDestination(place.label); setDestinationPlace(place); setDestinationSuggestions([]);
    }
  };

  const useCurrentLocation = async () => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        Alert.alert('Location Permission', 'Allow location access to use your current position.');
        return;
      }
      const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      const { latitude: lat, longitude: lng } = position.coords;
      let label = 'Current Location';
      try {
        const addresses = await Location.reverseGeocodeAsync({ latitude: lat, longitude: lng });
        const address = addresses[0];
        if (address) label = [address.name, address.street, address.city].filter(Boolean).join(', ') || label;
      } catch { /* Coordinate remains valid if reverse geocoding is unavailable. */ }
      selectPlace('pickup', { label, lat, lng });
    } catch {
      Alert.alert('Location Error', 'Could not determine your current location.');
    }
  };

  const submit = async () => {
    if (!vehicleId || !isResolvedPlace(pickupPlace) || !isResolvedPlace(destinationPlace)) {
      Alert.alert(
        'Missing details',
        'Please select a vehicle and specify both pickup and destination.',
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.post('/bookings', {
        vehicleId,
        tripType,
        pickupAddress: pickupPlace.label,
        pickupLat: pickupPlace.lat,
        pickupLng: pickupPlace.lng,
        destinationAddress: destinationPlace.label,
        destinationLat: destinationPlace.lat,
        destinationLng: destinationPlace.lng,
        notes: notes.trim() || undefined,
      });

      Alert.alert(
        'Driver Requested!',
        'We are matching you with a verified driver. You can track the progress in the Trips tab.',
        [{ text: 'View Trip', onPress: () => props.onTabSelect('Trips') }],
      );
    } catch (err: any) {
      Alert.alert(
        'Booking Error',
        err.response?.data?.error?.message || 'Could not create the booking.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScreenShell
      title="Book a Driver"
      activeTab={props.activeTab}
      role="CUSTOMER"
      onTabSelect={props.onTabSelect}
      onLogout={props.onLogout}
    >
      {/* Step Indicator */}
      <View style={styles.stepRow}>
        {['Vehicle & Service', 'Route', 'Review & Confirm'].map((s, i) => (
          <React.Fragment key={s}>
            <View style={styles.stepItem}>
              <View style={[styles.stepDot, i + 1 <= step && styles.stepDotActive]}>
                <Text style={[styles.stepDotText, i + 1 <= step && { color: colors.onPrimary }]}>
                  {i + 1}
                </Text>
              </View>
              <Text
                style={[
                  styles.stepLabel,
                  i + 1 === step && { color: colors.onSurface, fontWeight: '700' },
                ]}
              >
                {s}
              </Text>
            </View>
            {i < 2 && <View style={[styles.stepLine, i + 1 < step && styles.stepLineActive]} />}
          </React.Fragment>
        ))}
      </View>

      {/* Step 1: Vehicle & Service Type */}
      {step === 1 && (
        <View>
          <Text style={sharedStyles.sectionTitle}>Select Service Type</Text>
          <View style={styles.rolePicker}>
            <TouchableOpacity
              style={[styles.roleOption, tripType === 'PERSONAL_DRIVER' && styles.roleOptionActive]}
              onPress={() => setTripType('PERSONAL_DRIVER')}
            >
              <User
                size={16}
                color={tripType === 'PERSONAL_DRIVER' ? colors.onPrimary : colors.onSurface}
              />
              <Text
                style={[
                  styles.roleOptionText,
                  tripType === 'PERSONAL_DRIVER' && styles.roleOptionTextActive,
                ]}
              >
                Personal Driver (Chauffeur)
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.roleOption,
                tripType === 'VEHICLE_DELIVERY' && styles.roleOptionActive,
              ]}
              onPress={() => setTripType('VEHICLE_DELIVERY')}
            >
              <Car
                size={16}
                color={tripType === 'VEHICLE_DELIVERY' ? colors.onPrimary : colors.onSurface}
              />
              <Text
                style={[
                  styles.roleOptionText,
                  tripType === 'VEHICLE_DELIVERY' && styles.roleOptionTextActive,
                ]}
              >
                Vehicle Relocation / Delivery
              </Text>
            </TouchableOpacity>
          </View>

          <Text style={[sharedStyles.sectionTitle, { marginTop: 16 }]}>Select Vehicle</Text>
          {vehicles.length === 0 ? (
            <TouchableOpacity
              style={sharedStyles.emptyCard}
              onPress={() => props.onTabSelect('Vehicles')}
            >
              <Text style={sharedStyles.emptyText}>
                You need to register a vehicle before booking.
              </Text>
              <Text style={styles.emptyAction}>+ Add Vehicle Now</Text>
            </TouchableOpacity>
          ) : (
            <>
              <TouchableOpacity
                style={[styles.vehiclePicker, vehiclePickerOpen && styles.vehiclePickerOpen]}
                onPress={() => setVehiclePickerOpen((open) => !open)}
                accessibilityRole="button"
                accessibilityLabel="Select vehicle"
                accessibilityState={{ expanded: vehiclePickerOpen }}
              >
                <Car size={18} color={colors.primary} />
                <Text style={[styles.vehiclePickerText, !selectedVehicle && styles.vehiclePickerPlaceholder]} numberOfLines={1}>
                  {selectedVehicle ? formatVehicleOption(selectedVehicle) : 'Choose a vehicle'}
                </Text>
                <ChevronDown size={18} color={colors.outline} />
              </TouchableOpacity>

              {vehiclePickerOpen && (
                <View style={styles.vehicleDropdown} accessibilityLabel="Vehicle options">
                  <Text style={styles.vehicleDropdownLabel}>Choose your vehicle</Text>
                  {vehicles.map((v) => (
                    <TouchableOpacity
                      key={v.id}
                      style={[styles.vehiclePickerOption, vehicleId === v.id && styles.vehiclePickerOptionActive]}
                      onPress={() => { setVehicleId(v.id); setVehiclePickerOpen(false); }}
                      accessibilityRole="radio"
                      accessibilityState={{ checked: vehicleId === v.id }}
                    >
                      <Car size={18} color={vehicleId === v.id ? colors.primary : colors.outline} />
                      <View style={{ flex: 1 }}>
                        <Text style={styles.vehiclePickerOptionTitle}>{v.make} {v.model}</Text>
                        <Text style={styles.vehiclePickerOptionMeta}>{v.registrationNumber} · {v.year} · {v.vehicleType}</Text>
                      </View>
                      {vehicleId === v.id && <CheckCircle2 size={20} color={colors.primary} />}
                    </TouchableOpacity>
                  ))}
                </View>
              )}
            </>
          )}

          <TouchableOpacity
            style={[sharedStyles.primaryBtn, !vehicleId && sharedStyles.primaryBtnDisabled]}
            disabled={!vehicleId}
            onPress={() => setStep(2)}
          >
            <Text style={sharedStyles.primaryBtnText}>Continue to Route →</Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Step 2: Route */}
      {step === 2 && (
        <View>
          <Text style={sharedStyles.sectionTitle}>Pickup & Destination</Text>

          <Text style={sharedStyles.mutedText}>Pickup Location</Text>
          <View style={sharedStyles.inputWell}>
            <TextInput
              style={sharedStyles.input}
              placeholder="e.g. 14 Anna Salai, Chennai"
              placeholderTextColor={colors.outline}
              value={pickup}
              onChangeText={(value) => { setPickup(value); setPickupPlace(null); }}
            />
          </View>
          <TouchableOpacity style={styles.currentLocationBtn} onPress={useCurrentLocation}>
            <Navigation size={14} color={colors.primary} />
            <Text style={styles.currentLocationText}>Use current location</Text>
          </TouchableOpacity>
          {searchingField === 'pickup' && <ActivityIndicator size="small" color={colors.primary} />}
          {pickupSuggestions.map((place) => (
            <TouchableOpacity key={`${place.lat}:${place.lng}`} style={styles.suggestionRow} onPress={() => selectPlace('pickup', place)}>
              <MapPin size={14} color={colors.primary} />
              <Text style={styles.suggestionText}>{place.label}</Text>
            </TouchableOpacity>
          ))}

          <Text style={[sharedStyles.mutedText, { marginTop: 12 }]}>Destination</Text>
          <View style={sharedStyles.inputWell}>
            <TextInput
              style={sharedStyles.input}
              placeholder="e.g. Chennai Airport Terminal 2"
              placeholderTextColor={colors.outline}
              value={destination}
              onChangeText={(value) => { setDestination(value); setDestinationPlace(null); }}
            />
          </View>
          {searchingField === 'destination' && <ActivityIndicator size="small" color={colors.primary} />}
          {destinationSuggestions.map((place) => (
            <TouchableOpacity key={`${place.lat}:${place.lng}`} style={styles.suggestionRow} onPress={() => selectPlace('destination', place)}>
              <MapPin size={14} color={colors.danger} />
              <Text style={styles.suggestionText}>{place.label}</Text>
            </TouchableOpacity>
          ))}

          {/* Quick Presets */}
          <Text style={[sharedStyles.mutedText, { marginTop: 12 }]}>
            Quick destination presets:
          </Text>
          <View style={styles.chipsRow}>
            {ADDRESS_PRESETS.map((p) => (
              <TouchableOpacity
                key={p.label}
                style={styles.chipItem}
                onPress={() => selectPlace('destination', p)}
              >
                <Text style={styles.chipItemText}>📍 {p.label}</Text>
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[sharedStyles.mutedText, { marginTop: 12 }]}>Trip Notes (Optional)</Text>
          <View style={[sharedStyles.inputWell, { minHeight: 70 }]}>
            <TextInput
              style={[sharedStyles.input, { textAlignVertical: 'top' }]}
              placeholder="Special instructions for driver (e.g. wait at Gate 3)"
              placeholderTextColor={colors.outline}
              value={notes}
              onChangeText={setNotes}
              multiline
            />
          </View>

          <View style={[sharedStyles.row, { gap: 10, marginTop: 16 }]}>
            <TouchableOpacity style={sharedStyles.secondaryBtn} onPress={() => setStep(1)}>
              <Text style={sharedStyles.secondaryBtnText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                sharedStyles.primaryBtn,
                { flex: 1, marginTop: 0 },
                (!isResolvedPlace(pickupPlace) || !isResolvedPlace(destinationPlace)) && sharedStyles.primaryBtnDisabled,
              ]}
              disabled={!isResolvedPlace(pickupPlace) || !isResolvedPlace(destinationPlace)}
              onPress={() => setStep(3)}
            >
              <Text style={sharedStyles.primaryBtnText}>Review Booking →</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* Step 3: Review & Confirm */}
      {step === 3 && (
        <View>
          <Text style={sharedStyles.sectionTitle}>Confirm Your Booking</Text>
          <ClayCard>
            <Text style={sharedStyles.cardTitle}>
              {tripType === 'PERSONAL_DRIVER' ? 'Personal Chauffeur' : 'Vehicle Delivery'}
            </Text>

            {selectedVehicle && (
              <View
                style={[
                  sharedStyles.row,
                  {
                    marginTop: 8,
                    paddingBottom: 8,
                    borderBottomWidth: 1,
                    borderBottomColor: colors.surfaceContainerHigh,
                  },
                ]}
              >
                <Car size={16} color={colors.primary} />
                <Text style={sharedStyles.cardTitle}>
                  {selectedVehicle.make} {selectedVehicle.model} (
                  {selectedVehicle.registrationNumber})
                </Text>
              </View>
            )}

            <View style={[sharedStyles.routeRow, { marginTop: 10 }]}>
              <MapPin size={16} color={colors.primary} />
              <View style={{ flex: 1 }}>
                <Text style={styles.locationLabel}>Pickup</Text>
                <Text style={sharedStyles.routeText}>{pickup}</Text>
              </View>
            </View>

            <View style={styles.routeDivider} />

            <View style={sharedStyles.routeRow}>
              <Navigation size={16} color={colors.danger} />
              <View style={{ flex: 1 }}>
                <Text style={styles.locationLabel}>Destination</Text>
                <Text style={sharedStyles.routeText}>{destination}</Text>
              </View>
            </View>

            {isResolvedPlace(pickupPlace) && isResolvedPlace(destinationPlace) && (
              <View>
                <Text style={[sharedStyles.mutedText, { marginTop: 12 }]}>Pickup and destination on map</Text>
                <TripMapView
                  pickupLat={pickupPlace.lat}
                  pickupLng={pickupPlace.lng}
                  pickupAddress={pickupPlace.label}
                  destinationLat={destinationPlace.lat}
                  destinationLng={destinationPlace.lng}
                  destinationAddress={destinationPlace.label}
                  height={220}
                />
              </View>
            )}

            {notes ? (
              <Text style={[sharedStyles.mutedText, { marginTop: 10 }]}>📝 Note: {notes}</Text>
            ) : null}

            <View style={styles.priceRow}>
              <Text style={sharedStyles.mutedText}>Estimated Fare</Text>
              {fareLoading ? <ActivityIndicator size="small" color={colors.primary} /> : (
                <Text style={styles.priceText}>{fareEstimate ? `₹${fareEstimate.estimatedPrice}` : '—'}</Text>
              )}
            </View>
            {fareEstimate && <Text style={sharedStyles.mutedText}>{fareEstimate.distanceKm.toFixed(1)} km · approx. {fareEstimate.durationMinutes} min</Text>}
            {fareError && <Text style={styles.fareError}>{fareError}</Text>}
            {fareError && <TouchableOpacity onPress={() => { setFareEstimate(null); setFareError(null); setEstimateRetry((value) => value + 1); }}><Text style={styles.retryText}>Retry estimate</Text></TouchableOpacity>}
          </ClayCard>

          <View style={[sharedStyles.row, { gap: 10, marginTop: 16 }]}>
            <TouchableOpacity style={sharedStyles.secondaryBtn} onPress={() => setStep(2)}>
              <Text style={sharedStyles.secondaryBtnText}>Back</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[sharedStyles.primaryBtn, { flex: 1, marginTop: 0 }]}
              disabled={submitting}
              onPress={submit}
            >
              {submitting ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={sharedStyles.primaryBtnText}>Confirm & Find Driver</Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
      )}
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Trips Screen
// ─────────────────────────────────────────────────────────────────────────────
export function CustomerTripsScreen(props: CustomerTabProps) {
  const { booking, loading } = useActiveBooking();
  const [pastBookings, setPastBookings] = useState<any[]>([]);
  const navigation = useNavigation<any>();

  useEffect(() => {
    api
      .get('/bookings')
      .then((r) => setPastBookings(r.data.data || []))
      .catch(() => {});
  }, []);

  return (
    <ScreenShell
      title="My Trips"
      activeTab={props.activeTab}
      role="CUSTOMER"
      onTabSelect={props.onTabSelect}
      onLogout={props.onLogout}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} style={{ marginTop: 32 }} size="large" />
      ) : (
        <View>
          {booking ? (
            <ClayCard style={[styles.activeCard, { marginBottom: 16 }]}>
              <View style={sharedStyles.rowBetween}>
                <Text style={sharedStyles.cardTitle}>
                  {booking.tripType === 'VEHICLE_DELIVERY' ? 'Vehicle Delivery' : 'Personal Driver'}
                </Text>
                <StatusDot status={booking.status} />
              </View>

              <View style={sharedStyles.routeRow}>
                <MapPin size={14} color={colors.primary} />
                <Text style={sharedStyles.routeText} numberOfLines={1}>
                  {booking.pickupAddress}
                </Text>
              </View>
              <View style={sharedStyles.routeRow}>
                <Navigation size={14} color={colors.danger} />
                <Text style={sharedStyles.routeText} numberOfLines={1}>
                  {booking.destinationAddress}
                </Text>
              </View>

              <TouchableOpacity
                style={[sharedStyles.primaryBtn, { marginTop: 14 }]}
                onPress={() => navigation.navigate('ActiveTrip', { bookingId: booking.id })}
              >
                <Text style={sharedStyles.primaryBtnText}>Open Live Tracking Map →</Text>
              </TouchableOpacity>
            </ClayCard>
          ) : (
            <View style={[sharedStyles.emptyCard, { marginBottom: 16 }]}>
              <Text style={sharedStyles.emptyTitle}>No active trip</Text>
              <Text style={sharedStyles.emptyText}>
                Book a verified driver anytime for your own vehicle.
              </Text>
              <TouchableOpacity
                style={sharedStyles.primaryBtn}
                onPress={() => props.onTabSelect('Book')}
              >
                <Text style={sharedStyles.primaryBtnText}>Book a driver</Text>
              </TouchableOpacity>
            </View>
          )}

          {/* Past trips list */}
          <Text style={sharedStyles.sectionTitle}>Trip History</Text>
          {pastBookings.length === 0 ? (
            <Text style={[sharedStyles.mutedText, { marginTop: 6 }]}>No past bookings found.</Text>
          ) : (
            pastBookings.slice(0, 5).map((b) => (
              <ClayCard key={b.id} style={{ marginTop: 10 }}>
                <View style={sharedStyles.rowBetween}>
                  <Text style={sharedStyles.cardTitle}>
                    {b.tripType === 'VEHICLE_DELIVERY' ? 'Delivery' : 'Personal Driver'}
                  </Text>
                  <Text style={styles.earningBadgeText}>
                    ₹{b.estimatedPrice || b.finalPrice || 350}
                  </Text>
                </View>
                <View style={sharedStyles.routeRow}>
                  <MapPin size={13} color={colors.primary} />
                  <Text style={sharedStyles.mutedText} numberOfLines={1}>
                    {b.pickupAddress}
                  </Text>
                </View>
                <View style={sharedStyles.routeRow}>
                  <Navigation size={13} color={colors.danger} />
                  <Text style={sharedStyles.mutedText} numberOfLines={1}>
                    {b.destinationAddress}
                  </Text>
                </View>
              </ClayCard>
            ))
          )}
        </View>
      )}
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Profile Screen with Support, Notifications & Reports
// ─────────────────────────────────────────────────────────────────────────────
export function CustomerProfileScreen(props: CustomerTabProps) {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotif, setShowNotif] = useState(false);
  const [showSupport, setShowSupport] = useState(false);
  const [ticketSubject, setTicketSubject] = useState('');
  const [ticketMsg, setTicketMsg] = useState('');
  const [supportTickets, setSupportTickets] = useState<any[]>([]);

  useEffect(() => {
    api
      .get('/notifications')
      .then((r) => setNotifications(r.data.data || []))
      .catch(() => {});
    api
      .get('/support')
      .then((r) => setSupportTickets(r.data.data || []))
      .catch(() => {});
  }, []);

  const handleCreateTicket = async () => {
    if (!ticketSubject.trim() || !ticketMsg.trim()) {
      Alert.alert('Missing details', 'Please enter a subject and message.');
      return;
    }
    try {
      await api.post('/support', {
        subject: ticketSubject,
        description: ticketMsg,
        priority: 'MEDIUM',
      });
      Alert.alert('Ticket submitted', 'Our 24/7 support team will assist you shortly.');
      setTicketSubject('');
      setTicketMsg('');
      setShowSupport(false);
      api
        .get('/support')
        .then((r) => setSupportTickets(r.data.data || []))
        .catch(() => {});
    } catch {
      Alert.alert('Error', 'Could not submit support ticket.');
    }
  };

  return (
    <ScreenShell
      title="Profile"
      activeTab={props.activeTab}
      role="CUSTOMER"
      onTabSelect={props.onTabSelect}
      onLogout={props.onLogout}
    >
      {/* Profile Header */}
      <ClayCard>
        <View style={sharedStyles.row}>
          <View style={styles.avatarLarge}>
            <Text style={styles.avatarLargeText}>
              {(user?.firstName ?? 'U').charAt(0).toUpperCase()}
            </Text>
          </View>
          <View style={{ flex: 1 }}>
            <Text style={sharedStyles.cardTitle}>
              {user?.firstName} {user?.lastName}
            </Text>
            <Text style={sharedStyles.mutedText}>{user?.email}</Text>
            <View style={{ flexDirection: 'row', gap: 6, marginTop: 6 }}>
              {(user?.roles ?? ['CUSTOMER']).map((r) => (
                <View key={r} style={styles.roleBadge}>
                  <Text style={styles.roleBadgeText}>{r}</Text>
                </View>
              ))}
            </View>
          </View>
        </View>
      </ClayCard>

      {/* Quick Menu Options */}
      <ClayCard style={{ marginTop: 14 }}>
        <TouchableOpacity style={styles.menuItem} onPress={() => setShowNotif(true)}>
          <View style={styles.menuItemIcon}>
            <Bell size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={sharedStyles.cardTitle}>Notifications</Text>
            <Text style={sharedStyles.mutedText}>{notifications.length} updates</Text>
          </View>
          <ChevronRight size={18} color={colors.outline} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.menuItem,
            { borderTopWidth: 1, borderTopColor: colors.surfaceContainerHigh },
          ]}
          onPress={() => setShowSupport(true)}
        >
          <View style={styles.menuItemIcon}>
            <HelpCircle size={18} color={colors.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={sharedStyles.cardTitle}>24/7 Support Desk</Text>
            <Text style={sharedStyles.mutedText}>Help & ticket management</Text>
          </View>
          <ChevronRight size={18} color={colors.outline} />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.menuItem, { borderTopWidth: 1, borderTopColor: colors.surfaceContainerHigh }]}
          onPress={props.onLogout}
          accessibilityRole="button"
          accessibilityLabel="Sign out"
        >
          <View style={styles.menuItemIcon}><LogOut size={18} color={colors.danger} /></View>
          <View style={{ flex: 1 }}>
            <Text style={[sharedStyles.cardTitle, { color: colors.danger }]}>Sign out</Text>
            <Text style={sharedStyles.mutedText}>Sign out of this account on this device</Text>
          </View>
          <ChevronRight size={18} color={colors.outline} />
        </TouchableOpacity>
      </ClayCard>

      {/* Notifications Modal */}
      <Modal visible={showNotif} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>Notifications</Text>
              <TouchableOpacity onPress={() => setShowNotif(false)}>
                <X size={20} color={colors.outline} />
              </TouchableOpacity>
            </View>
            <ScrollView style={{ maxHeight: 300, marginTop: 10 }}>
              {notifications.length === 0 ? (
                <Text style={[sharedStyles.mutedText, { textAlign: 'center', marginVertical: 20 }]}>
                  No new notifications.
                </Text>
              ) : (
                notifications.map((n) => (
                  <View key={n.id} style={[styles.notifItem, n.isRead && { opacity: 0.6 }]}>
                    <Text style={styles.notifTitle}>{n.title}</Text>
                    <Text style={sharedStyles.mutedText}>{n.body}</Text>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Support Modal */}
      <Modal visible={showSupport} animationType="slide" transparent>
        <View style={styles.modalBg}>
          <View style={styles.modalCard}>
            <View style={sharedStyles.rowBetween}>
              <Text style={sharedStyles.cardTitle}>Contact Support</Text>
              <TouchableOpacity onPress={() => setShowSupport(false)}>
                <X size={20} color={colors.outline} />
              </TouchableOpacity>
            </View>
            <Text style={sharedStyles.mutedText}>Need help with a trip or vehicle?</Text>
            <View style={sharedStyles.inputWell}>
              <TextInput
                style={sharedStyles.input}
                placeholder="Subject"
                placeholderTextColor={colors.outline}
                value={ticketSubject}
                onChangeText={setTicketSubject}
              />
            </View>
            <View style={[sharedStyles.inputWell, { minHeight: 80 }]}>
              <TextInput
                style={[sharedStyles.input, { textAlignVertical: 'top' }]}
                placeholder="Describe your issue..."
                placeholderTextColor={colors.outline}
                value={ticketMsg}
                onChangeText={setTicketMsg}
                multiline
              />
            </View>
            <TouchableOpacity style={sharedStyles.primaryBtn} onPress={handleCreateTicket}>
              <Text style={sharedStyles.primaryBtnText}>Submit Support Request</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScreenShell>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Styles
// ─────────────────────────────────────────────────────────────────────────────

export const sharedStyles = StyleSheet.create({
  clayCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.xl,
    padding: 16,
    ...clayShadow.raised,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.onSurface,
    letterSpacing: -0.2,
  },
  sectionAction: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  rowBetween: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  routeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 6,
  },
  routeText: {
    fontSize: 13,
    color: colors.onSurface,
    flex: 1,
    fontWeight: '500',
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radii.full,
    backgroundColor: colors.secondaryContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onSurface,
  },
  mutedText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontWeight: '500',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 8,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 11,
    fontWeight: '700',
    textTransform: 'uppercase',
  },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.xl,
    padding: 24,
    alignItems: 'center',
    ...clayShadow.raised,
    shadowOpacity: 0.08,
  },
  emptyTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.onSurface,
    marginTop: 10,
  },
  emptyText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    marginTop: 4,
    lineHeight: 18,
  },
  inputWell: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.lg,
    paddingHorizontal: 14,
    paddingVertical: 2,
    marginTop: 6,
    borderWidth: 1.5,
    borderColor: 'transparent',
  },
  input: {
    fontSize: 14,
    color: colors.onSurface,
    paddingVertical: 10,
    fontWeight: '500',
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    borderRadius: radii.full,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    gap: 8,
    marginTop: 14,
    ...clayShadow.raisedLg,
    shadowColor: '#A73A05',
  },
  primaryBtnText: {
    color: colors.onPrimary,
    fontWeight: '700',
    fontSize: 14,
  },
  primaryBtnDisabled: {
    backgroundColor: colors.outlineVariant,
    opacity: 0.6,
  },
  secondaryBtn: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: radii.full,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    ...clayShadow.raised,
  },
  secondaryBtnText: {
    color: colors.onSurface,
    fontWeight: '700',
    fontSize: 14,
  },
});

const styles = StyleSheet.create({
  heroCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.xxl,
    padding: 20,
    marginBottom: 20,
    overflow: 'hidden',
    ...clayShadow.raisedLg,
  },
  heroBlob: {
    position: 'absolute',
    top: -30,
    right: -30,
    width: 120,
    height: 120,
    borderRadius: 60,
    backgroundColor: colors.secondaryContainer,
    opacity: 0.6,
  },
  heroGreeting: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.primary,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  heroName: { fontSize: 24, fontWeight: '800', color: colors.onSurface, marginTop: 2 },
  heroSub: { fontSize: 13, color: colors.onSurfaceVariant, marginTop: 2, fontWeight: '500' },
  heroVehicleStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: colors.surfaceContainerHigh,
    padding: 10,
    borderRadius: radii.lg,
    marginTop: 14,
  },
  heroVehicleIcon: {
    width: 34,
    height: 34,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerLowest,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroVehicleLabel: { fontSize: 13, fontWeight: '700', color: colors.onSurface },
  heroVehicleSub: { fontSize: 11, color: colors.onSurfaceVariant },
  heroVehicleChip: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  heroVehicleChipText: { fontSize: 10, fontWeight: '700', color: colors.onPrimary },
  quickGrid: { flexDirection: 'row', gap: 12 },
  quickCard: {
    flex: 1,
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.xl,
    padding: 16,
    alignItems: 'center',
    ...clayShadow.raised,
  },
  quickIcon: {
    width: 44,
    height: 44,
    borderRadius: radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickLabel: { fontSize: 13, fontWeight: '700', color: colors.onSurface },
  quickSub: { fontSize: 11, color: colors.onSurfaceVariant, marginTop: 2 },
  emptyAction: { fontSize: 13, fontWeight: '700', color: colors.primary, marginTop: 8 },
  activeCard: { borderLeftWidth: 4, borderLeftColor: colors.primary },
  grid2: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 8 },
  typeOption: {
    width: '48%',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerHigh,
    padding: 10,
    borderRadius: radii.md,
  },
  typeOptionActive: { backgroundColor: colors.primary },
  typeOptionText: { fontSize: 12, fontWeight: '600', color: colors.onSurface },
  typeOptionTextActive: { color: colors.onPrimary },
  chipsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6, marginVertical: 8 },
  chipItem: {
    backgroundColor: colors.surfaceContainerHigh,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
  },
  chipItemActive: { backgroundColor: colors.primary },
  chipItemText: { fontSize: 12, fontWeight: '600', color: colors.onSurface },
  chipItemTextActive: { color: colors.onPrimary },
  vehiclePreview: {
    marginTop: 14,
    padding: 12,
    borderRadius: radii.lg,
    backgroundColor: colors.secondaryContainer,
  },
  vehiclePreviewLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  vehiclePreviewTitle: { marginTop: 3, fontSize: 15, fontWeight: '800', color: colors.onSurface },
  vehiclePreviewMeta: {
    marginTop: 3,
    fontSize: 11,
    color: colors.onSurfaceVariant,
    textTransform: 'capitalize',
  },
  deleteBtn: { padding: 8 },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  stepItem: { alignItems: 'center' },
  stepDot: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepDotActive: { backgroundColor: colors.primary },
  stepDotText: { fontSize: 11, fontWeight: '700', color: colors.onSurface },
  stepLabel: { fontSize: 10, color: colors.onSurfaceVariant, marginTop: 4 },
  stepLine: {
    flex: 1,
    height: 2,
    backgroundColor: colors.surfaceContainerHigh,
    marginHorizontal: 6,
    marginBottom: 14,
  },
  stepLineActive: { backgroundColor: colors.primary },
  rolePicker: { flexDirection: 'row', gap: 8, marginVertical: 8 },
  roleOption: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    padding: 10,
    borderRadius: radii.md,
    backgroundColor: colors.surfaceContainerHigh,
  },
  roleOptionActive: { backgroundColor: colors.primary },
  roleOptionText: { fontSize: 11, fontWeight: '700', color: colors.onSurface },
  roleOptionTextActive: { color: colors.onPrimary },
  selectedCard: { borderColor: colors.primary, borderWidth: 1.5 },
  checkmark: {
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  vehiclePicker: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 56, paddingHorizontal: 14, borderRadius: radii.lg, backgroundColor: colors.surfaceContainerLowest, borderWidth: 1.5, borderColor: colors.outlineVariant, ...clayShadow.raised },
  vehiclePickerOpen: { borderColor: colors.primary, borderBottomLeftRadius: 0, borderBottomRightRadius: 0 },
  vehiclePickerText: { flex: 1, color: colors.onSurface, fontSize: 14, fontWeight: '700' },
  vehiclePickerPlaceholder: { color: colors.outline, fontWeight: '500' },
  vehiclePickerOverlay: { flex: 1, justifyContent: 'center', padding: 20, backgroundColor: 'rgba(0,0,0,0.45)' },
  vehiclePickerCard: { maxHeight: '80%', padding: 20, borderRadius: radii.xl, backgroundColor: colors.surfaceContainerLowest, ...clayShadow.raisedLg },
  vehiclePickerOption: { flexDirection: 'row', alignItems: 'center', gap: 10, padding: 12, marginTop: 10, borderRadius: radii.md, backgroundColor: colors.surfaceContainerHigh },
  vehiclePickerOptionActive: { borderWidth: 1.5, borderColor: colors.primary, backgroundColor: colors.primaryContainer },
  vehiclePickerOptionTitle: { color: colors.onSurface, fontSize: 14, fontWeight: '800' },
  vehiclePickerOptionMeta: { color: colors.onSurfaceVariant, fontSize: 11, marginTop: 2 },
  vehicleDropdown: { padding: 12, borderWidth: 1.5, borderTopWidth: 0, borderColor: colors.primary, borderBottomLeftRadius: radii.lg, borderBottomRightRadius: radii.lg, backgroundColor: colors.surfaceContainerLowest },
  vehicleDropdownLabel: { color: colors.onSurfaceVariant, fontSize: 11, fontWeight: '800', textTransform: 'uppercase', marginBottom: 2 },
  locationLabel: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    textTransform: 'uppercase',
  },
  routeDivider: {
    height: 1,
    backgroundColor: colors.surfaceContainerHigh,
    marginVertical: 8,
    marginLeft: 24,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainerHigh,
  },
  priceText: { fontSize: 16, fontWeight: '800', color: colors.primary },
  currentLocationBtn: { flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8, paddingVertical: 4 },
  currentLocationText: { color: colors.primary, fontSize: 12, fontWeight: '700' },
  suggestionRow: { flexDirection: 'row', alignItems: 'center', gap: 8, padding: 10, borderRadius: radii.md, backgroundColor: colors.surfaceContainerHigh, marginTop: 4 },
  suggestionText: { flex: 1, color: colors.onSurface, fontSize: 12 },
  routeMap: { height: 180, marginTop: 8, borderRadius: radii.lg },
  mapFallback: { flexDirection: 'row', gap: 8, alignItems: 'center', marginTop: 12, padding: 10, borderRadius: radii.md, backgroundColor: colors.surfaceContainerHigh },
  mapFallbackText: { flex: 1, color: colors.onSurfaceVariant, fontSize: 11 },
  fareError: { marginTop: 8, color: colors.danger, fontSize: 12 },
  retryText: { marginTop: 4, color: colors.primary, fontWeight: '700', fontSize: 12 },
  earningBadgeText: { fontSize: 13, fontWeight: '700', color: colors.primary },
  avatarLarge: {
    width: 48,
    height: 48,
    borderRadius: radii.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarLargeText: { color: colors.onPrimary, fontSize: 20, fontWeight: '800' },
  roleBadge: {
    backgroundColor: colors.primaryContainer,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radii.full,
  },
  roleBadgeText: { fontSize: 10, fontWeight: '700', color: colors.onPrimary },
  menuItem: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingVertical: 12 },
  menuItemIcon: {
    width: 36,
    height: 36,
    borderRadius: radii.full,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modalBg: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', padding: 20 },
  modalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: radii.xl,
    padding: 20,
    ...clayShadow.raisedLg,
  },
  notifItem: {
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHigh,
  },
  notifTitle: { fontSize: 13, fontWeight: '700', color: colors.onSurface },
});
